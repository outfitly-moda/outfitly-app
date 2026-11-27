import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarketplace,MARKETPLACE_KEY} from '../dist/emprendedor/publicaciones.js';
import {notificationsFor,createNotificationStore,filterNotifications,notificationLimit} from '../dist/pedidos/notificaciones-datos.js';
import {notificationsPage,notificationResults} from '../dist/pedidos/notificaciones.js';
import {routeAccess} from '../dist/auth/navegacion.js';
import {orderStages} from '../dist/pedidos/seguimiento.js';
import {catalogProducts} from '../dist/catalogo/fichas.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ref=catalogProducts.find(p=>p.catalogCategory==='blusas');
function fixture(){
 const db=new Map();let session,n=0,writes=0,fail=false;
 const select=(id,role='usuario')=>session={role,account:{id}};
 const storage={getItem:k=>db.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');db.set(k,v);writes++;}};
 const market=createMarketplace({storage,getSession:()=>session,uuid:()=>`notice-test-${++n}`}),reader=createNotificationStore(storage);
 function seller(id,name){select(id,'emprendedor');const brand=market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Marca de ensayo'}),p=market.publish({name:'Blusa '+name,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',price:20.5,sizes:'S, M',stock:8,reference:ref.id,occasions:['casual']});return {brand,p};}
 const a=seller('owner-a','Marca Primera'),b=seller('owner-b','Marca Segunda');select('buyer-a');
 const order=market.placeOrder([{id:a.p.id,size:'S',qty:1},{id:b.p.id,size:'M',qty:2}],{paymentMethod:'yape',delivery:{name:'Compradora de ensayo',city:'Trujillo',location:trujillo,address:'Dirección privada de ensayo'}});
 const deliver=()=>{select('owner-a','emprendedor');let o=market.read(true).orders[0];for(const stage of orderStages.slice(1))o=market.updateOrderStatus(order.id,a.brand.id,stage.id,o.shipments.find(s=>s.brandId===a.brand.id).status);return o;};
 const notices=()=>market.notifications().events;
 return {market,reader,db,storage,select,a,b,order,deliver,notices,session:()=>session,fail:v=>fail=v,writes:()=>writes};
}

test('Recorded events generate stable notices isolated by account, profile and brand without writing receipts',()=>{
 const f=fixture(),raw=f.db.get(MARKETPLACE_KEY),writes=f.writes(),buyer=f.notices();assert.equal(buyer.length,2);assert.deepEqual(f.notices(),buyer);assert.equal(f.writes(),writes);assert.equal(f.db.get(MARKETPLACE_KEY),raw);
 f.select('other');assert.equal(f.notices().length,0);f.select('owner-a','emprendedor');const seller=f.notices();assert.equal(seller.length,1);assert.equal(seller[0].brandId,f.a.brand.id);assert.doesNotMatch(JSON.stringify(seller),/Marca Segunda|Dirección privada|buyer-a|Compradora de ensayo/);
 f.select('owner-a');assert.equal(f.notices().length,0);f.select('unknown','emprendedor');assert.equal(f.notices().length,0);
 assert.throws(()=>notificationsFor([f.order],null),/Inicia/);assert.throws(()=>notificationsFor([f.order],{role:'admin',account:{id:'owner-a'}}),/Inicia/);
 assert.equal(routeAccess('notificaciones',null).allowed,false);for(const role of ['usuario','emprendedor'])assert.equal(routeAccess('notificaciones',{role}).allowed,true);
});
test('Shipping stages and registered payment notify buyer only; fallback stages do not invent events',()=>{
 const f=fixture();f.deliver();f.market.confirmPayment(f.order.id,f.a.brand.id,{method:'plin',confirmed:true,expectedStatus:'pendiente',reference:'ENSAYO'});assert.equal(f.notices().filter(e=>e.type==='envios'||e.type==='pagos').length,0);
 f.select('buyer-a');const events=f.notices();assert.equal(events.filter(e=>e.type==='envios').length,6);assert.equal(events.filter(e=>e.type==='pagos').length,1);assert.equal(events.filter(e=>e.type==='envios'&&e.brandId===f.b.brand.id).length,0);
 const old={...f.order,shipments:undefined,payments:undefined,status:'confirmado'};assert.equal(notificationsFor([old],f.session()).events.length,2);
});
test('Incoming messages notify only the counterpart; reading a notification never marks the conversation read',()=>{
 const f=fixture();f.market.sendMessage(f.order.id,{brandId:f.a.brand.id,text:'Texto privado de ensayo',intentId:'send-notice-one'});assert.equal(f.notices().filter(e=>e.type==='mensajes').length,0);
 f.select('owner-a','emprendedor');const event=f.notices().find(e=>e.type==='mensajes');assert.ok(event);assert.doesNotMatch(JSON.stringify(event),/Texto privado/);const before=f.db.get(MARKETPLACE_KEY);f.reader.markRead(f.session(),[event.id],f.notices());assert.equal(f.db.get(MARKETPLACE_KEY),before);assert.equal(f.market.messageThreads().threads[0].unread,1);
 f.select('owner-b','emprendedor');assert.equal(f.notices().filter(e=>e.type==='mensajes').length,0);f.select('owner-a','emprendedor');f.market.sendMessage(f.order.id,{brandId:f.a.brand.id,text:'Respuesta de ensayo',intentId:'send-notice-two'});f.select('buyer-a');assert.equal(f.notices().filter(e=>e.type==='mensajes').length,1);
});
test('Requests route to the owner, resolutions and refunds to the buyer, preserving other brand isolation',()=>{
 const f=fixture();const requested=f.market.createRequest(f.order.id,{brandId:f.a.brand.id,type:'cancelacion',message:'Ensayo de cancelación'}),request=requested.requests[0];f.select('owner-b','emprendedor');assert.equal(f.notices().filter(e=>e.type==='solicitudes').length,0);
 f.select('owner-a','emprendedor');assert.equal(f.notices().find(e=>e.type==='solicitudes').target.requestId,request.id);
 f.market.confirmPayment(f.order.id,f.a.brand.id,{method:'yape',confirmed:true,expectedStatus:'pendiente'});f.market.resolveRequest(f.order.id,request.id,{status:'aprobada',expectedStatus:'pendiente',message:'Aprobada en ensayo',confirmed:true});f.market.recordRefund(f.order.id,request.id,{method:'yape',reference:'ENSAYO-REFUND',confirmed:true});f.select('buyer-a');const events=f.notices();assert.equal(events.filter(e=>e.type==='solicitudes').length,1);assert.ok(events.find(e=>e.title==='Reembolso registrado'));assert.equal(events.find(e=>e.title==='Reembolso registrado').target.kind,'request');
});
test('Latest review revision is a new own-brand event, same-value save never duplicates alerts',()=>{
 const f=fixture();f.deliver();f.select('buyer-a');f.market.saveReview(f.order.id,{productId:f.a.p.id,rating:4,comment:'Ensayo'});f.select('owner-a','emprendedor');const first=f.notices().find(e=>e.type==='valoraciones');assert.ok(first);f.reader.markRead(f.session(),[first.id],f.notices());
 f.select('buyer-a');f.market.saveReview(f.order.id,{productId:f.a.p.id,rating:4,comment:'Ensayo'});f.select('owner-a','emprendedor');assert.equal(f.notices().find(e=>e.type==='valoraciones').id,first.id);
 f.select('buyer-a');f.market.saveReview(f.order.id,{productId:f.a.p.id,rating:5,comment:'Actualizada'});f.select('owner-a','emprendedor');const changed=f.notices().find(e=>e.type==='valoraciones');assert.notEqual(changed.id,first.id);assert.equal(changed.title,'Valoración actualizada');assert.equal(Object.hasOwn(f.reader.read(f.session()),changed.id),false);f.select('owner-b','emprendedor');assert.equal(f.notices().filter(e=>e.type==='valoraciones').length,0);
});
test('Read state persists per account/profile, merges across store instances and retries without extra writes',()=>{
 const f=fixture(),events=f.notices(),before=f.db.get(MARKETPLACE_KEY),fresh=createNotificationStore(f.storage);f.reader.markRead(f.session(),[events[0].id],events);const writes=f.writes();f.reader.markRead(f.session(),[events[0].id],events);assert.equal(f.writes(),writes);fresh.markRead(f.session(),[events[1].id],events);assert.equal(Object.keys(f.reader.read(f.session())).length,2);assert.equal(f.db.get(MARKETPLACE_KEY),before);
 f.select('buyer-b');assert.deepEqual(f.reader.read(f.session()),{});assert.throws(()=>f.reader.markRead(f.session(),[events[0].id],events),/cuenta/);f.select('buyer-a','emprendedor');assert.deepEqual(f.reader.read(f.session()),{});f.select('buyer-a');assert.equal(Object.keys(f.reader.read(f.session())).length,2);
 const selfOrder={...f.order,buyerId:'owner-a'};f.select('owner-a');const ownBuyer=notificationsFor([selfOrder],f.session()).events;f.reader.markRead(f.session(),[ownBuyer.find(e=>e.brandId===f.a.brand.id).id],ownBuyer);f.select('owner-a','emprendedor');const ownSeller=notificationsFor([selfOrder],f.session()).events;assert.equal(ownSeller.length,1);assert.equal(Object.hasOwn(f.reader.read(f.session()),ownSeller[0].id),false);
});
test('Marking snapshot all read excludes new arrivals; read failures do not claim success or corrupt business data',()=>{
 const f=fixture(),snapshot=f.notices();f.select('owner-a','emprendedor');f.market.sendMessage(f.order.id,{brandId:f.a.brand.id,text:'Un nuevo mensaje',intentId:'send-new'});f.select('buyer-a');const current=f.notices(),fresh=current.find(e=>e.type==='mensajes');f.reader.markRead(f.session(),snapshot.map(e=>e.id),current);assert.equal(Object.hasOwn(f.reader.read(f.session()),fresh.id),false);
 const before=f.db.get(MARKETPLACE_KEY),readBefore=f.db.get(f.reader.key(f.session()));f.fail(true);assert.throws(()=>f.reader.markRead(f.session(),[fresh.id],current),/guardar/);assert.equal(f.db.get(f.reader.key(f.session())),readBefore);assert.equal(f.db.get(MARKETPLACE_KEY),before);f.fail(false);
 assert.throws(()=>f.reader.markRead(f.session(),['foreign-event'],current),/cuenta/);f.db.set(f.reader.key(f.session()),'{bad');assert.throws(()=>f.reader.read(f.session()),/recuperar/);assert.equal(f.db.get(MARKETPLACE_KEY),before);assert.equal(f.db.get(f.reader.key(f.session())),'{bad');
 const blocked=createNotificationStore({getItem:()=>{throw Error();}});assert.throws(()=>blocked.read(f.session()),/consultar/);
});
test('Archived brands preserve their recorded notices; absent data and invalid dates do not create activity',()=>{
 const f=fixture(),before=f.notices();f.select('owner-a','emprendedor');f.market.deleteBrand(f.a.brand.id,f.a.brand.name);assert.equal(f.notices().filter(e=>e.brandId===f.a.brand.id).length,1);f.select('buyer-a');assert.deepEqual(f.notices(),before);
 assert.equal(notificationsFor([{...f.order,date:'invalid',shipments:undefined,payments:undefined}],f.session()).events.length,0);assert.equal(notificationsFor([],f.session()).events.length,0);
});
test('Latest 300 cap and 15-row pagination are explicit; combined filters search accents, type and unread',()=>{
 const f=fixture(),orders=Array.from({length:165},(_,i)=>({...f.order,id:'OF-'+i+'-notice',date:new Date(Date.now()+i*1000).toISOString()})),data=notificationsFor(orders,f.session());assert.equal(data.total,330);assert.equal(data.events.length,notificationLimit);assert.equal(data.limited,true);
 const events=[{...data.events[0],title:'Envío preparado',type:'envios'},{...data.events[1],title:'Mensaje',type:'mensajes'}];assert.equal(filterNotifications(events,{}, {query:'envio',type:'envios',status:'unread'}).length,1);assert.equal(filterNotifications(events,{[events[0].id]:'date'},{status:'unread'}).length,1);
 const html=notificationResults({events:data.events,read:{},filters:{page:2},esc,icon:()=>''});assert.equal((html.match(/data-notice-id=/g)||[]).length,15);assert.match(html,/Página 2 de 20/);assert.match(notificationsPage({...data,role:'usuario',read:{},esc,icon:()=>''}),/300 avisos más recientes de 330/);
});
test('Notification presentation escapes input, labels unread state, handles empty/error and uses real destination buttons',()=>{
 const f=fixture(),events=f.notices().map(e=>({...e,title:'<img src=x>',description:'<script>bad</script>'}));const html=notificationsPage({events,role:'usuario',read:{},esc,icon:()=>''});assert.doesNotMatch(html,/<script>|<img src=x>/);assert.match(html,/&lt;script&gt;/);assert.match(html,/Sin leer/);assert.match(html,/Ver pedido/);assert.match(html,/Marcar como leída/);
 assert.match(notificationResults({events,read:Object.fromEntries(events.map(e=>[e.id,new Date().toISOString()])),filters:{status:'unread'},esc,icon:()=>''}),/Estás al día/);assert.match(notificationsPage({events:[],role:'usuario',esc,icon:()=>''}),/Todavía no tienes/);assert.match(notificationsPage({error:'Error de ensayo',role:'usuario',esc,icon:()=>''}),/Volver a intentar/);assert.match(notificationResults({events,read:{},filters:{query:'no-match'},esc,icon:()=>''}),/No hay avisos con estos filtros/);
});
