import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarketplace,MARKETPLACE_KEY} from '../dist/emprendedor/publicaciones.js';
import {validMessages,appendMessage,readMessages,createMessageDraftStore} from '../dist/pedidos/mensajes-datos.js';
import {messagesPage,filterThreads} from '../dist/pedidos/mensajes.js';
import {routeAccess} from '../dist/auth/navegacion.js';
import {catalogProducts} from '../dist/catalogo/fichas.js';
const ref=catalogProducts.find(p=>p.catalogCategory==='blusas');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fixture(){
 const data=new Map();let session,n=0,fail=false,writes=0;
 const select=(id,role='emprendedor')=>session={role,account:{id}};
 const market=createMarketplace({storage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v);writes++;}},getSession:()=>session,uuid:()=>`message-test-${++n}`});
 function seller(id,name){select(id);const brand=market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Marca de ensayo'}),product=market.publish({name:'Blusa '+name,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',price:20.5,sizes:'S, M',stock:3,reference:ref.id,occasions:['casual']});return {brand,product};}
 const a=seller('owner-a','Marca Primera'),b=seller('owner-b','Marca Segunda');select('buyer-a','usuario');
 const order=market.placeOrder([{id:a.product.id,size:'S',qty:1},{id:b.product.id,size:'M',qty:2}],{paymentMethod:'yape',delivery:{name:'Compradora de ensayo',city:'Trujillo',location:trujillo,address:'Dirección de ensayo'}});
 const send=(text='Consulta sobre mi pedido',intentId='send-first',brandId=a.brand.id)=>market.sendMessage(order.id,{brandId,text,intentId});
 return {market,data,select,a,b,order,send,fail:v=>fail=v,writes:()=>writes,session:()=>session};
}
const invariant=order=>{const {messages,...rest}=order;return JSON.stringify(rest);};
test('Messages bind sender to session and brand, persist with replies/read receipts, and never change receipt, stock, payments or requests',()=>{
 const f=fixture(),before=f.market.read(),stock=JSON.stringify(before.products),receipt=invariant(before.orders[0]);
 const first=f.send('¿Podemos coordinar mi entrega?'),m=first.messages[0];assert.equal(m.senderRole,'usuario');assert.equal(m.senderId,'buyer-a');assert.equal(m.readAt,undefined);assert.equal(invariant(f.market.read().orders[0]),receipt);assert.equal(JSON.stringify(f.market.read().products),stock);
 f.select('owner-a');let threads=f.market.messageThreads().threads;assert.equal(threads.length,1);assert.equal(threads[0].unread,1);assert.equal(threads[0].items.length,1);assert.equal(threads[0].amount,20.5);assert.doesNotMatch(JSON.stringify(threads),/Marca Segunda|address|Dirección/);
 f.market.markMessagesRead(f.order.id,f.a.brand.id,[m.id]);f.send('Sí, coordinemos la entrega.','send-reply');f.select('buyer-a','usuario');threads=f.market.messageThreads().threads;const thread=threads.find(t=>t.brandId===f.a.brand.id);assert.equal(thread.messages.length,2);assert.equal(thread.messages[0].readBy.role,'emprendedor');assert.equal(thread.unread,1);
 const read=f.market.markMessagesRead(f.order.id,f.a.brand.id,[thread.messages[1].id]);assert.equal(read.messages[1].readBy.id,'buyer-a');assert.equal(invariant(f.market.read().orders[0]),receipt);assert.equal(JSON.stringify(f.market.read().products),stock);assert.equal(validMessages(f.market.read().orders[0]),true);
 const writes=f.writes();f.market.markMessagesRead(f.order.id,f.a.brand.id,[thread.messages[1].id]);assert.equal(f.writes(),writes);
});
test('Different buyers, brands and profile roles cannot read, impersonate or mark foreign messages',()=>{
 const f=fixture(),saved=f.send(),id=saved.messages[0].id;f.select('owner-b');assert.equal(f.market.messageThreads().threads[0].messages.length,0);assert.throws(()=>f.send(),/propios/);assert.throws(()=>f.market.markMessagesRead(f.order.id,f.a.brand.id,[id]),/propios/);
 f.select('buyer-b','usuario');assert.equal(f.market.messageThreads().threads.length,0);assert.throws(()=>f.send(),/propios/);f.select('buyer-a','emprendedor');assert.equal(f.market.messageThreads().threads.length,0);assert.throws(()=>f.send(),/propios/);
 f.select('owner-a');assert.throws(()=>f.market.markMessagesRead(f.order.id,f.b.brand.id,[id]),/propios/);f.select('buyer-a','usuario');assert.throws(()=>f.market.markMessagesRead(f.order.id,f.a.brand.id,[id]),/recibidos/);
 assert.equal(routeAccess('mensajes',null).allowed,false);assert.equal(routeAccess('mensajes/order/brand',null).allowed,false);for(const role of ['usuario','emprendedor'])assert.equal(routeAccess('mensajes/order/brand',{role}).allowed,true);
});
test('Retry is idempotent, new intents may repeat text, empty/long content and storage failure leave data/draft unchanged',()=>{
 const f=fixture();const first=f.send(),writes=f.writes();assert.deepEqual(f.send(),first);assert.equal(f.writes(),writes);assert.throws(()=>f.send('Texto modificado'),/otro texto/);let before=f.data.get(MARKETPLACE_KEY);
 for(const text of [' ','x'.repeat(1001)])assert.throws(()=>f.send(text,'send-invalid'),/1,000/);assert.equal(f.data.get(MARKETPLACE_KEY),before);
 f.fail(true);assert.throws(()=>f.send('Texto para reintentar','send-retry'),/guardar/);assert.equal(f.data.get(MARKETPLACE_KEY),before);f.fail(false);f.send('Texto para reintentar','send-retry');assert.equal(f.send('Consulta sobre mi pedido','send-new').messages.length,3);
 f.select('owner-a');f.fail(true);before=f.data.get(MARKETPLACE_KEY);assert.throws(()=>f.market.markMessagesRead(f.order.id,f.a.brand.id,[first.messages[0].id]),/guardar/);assert.equal(f.data.get(MARKETPLACE_KEY),before);
});
test('Each append reads current data so two participants keep both messages; receipt metadata and limits reject forged history',()=>{
 const f=fixture();f.send();const first=f.market.read().orders[0];f.select('owner-a');f.send('Respuesta de marca','send-second');const second=f.market.read().orders[0];assert.equal(second.messages.length,2);
 for(const mutate of [o=>o.messages[0].senderId='other',o=>o.messages[0].brandId='foreign-brand',o=>o.messages[0].senderRole='admin',o=>o.messages[0].at='bad',o=>o.messages[0].readAt=new Date().toISOString(),o=>o.messages.push({...o.messages[0]}),o=>o.messages[1].intentId='bad']){const bad=JSON.parse(JSON.stringify(second));mutate(bad);assert.equal(validMessages(bad),false);}
 assert.equal(validMessages(f.order),true);assert.throws(()=>appendMessage(first,{brandId:f.a.brand.id,text:'Backdated',intentId:'send-date'},f.session(),'message-date','2000-01-01T00:00:00Z'),/fecha/);
 assert.throws(()=>readMessages(first,f.a.brand.id,[first.messages[0].id],f.session(),'2000-01-01T00:00:00Z'),/fecha/);
 let full=second;for(let i=2;i<100;i++)full=appendMessage(full,{brandId:f.a.brand.id,text:'Mensaje '+i,intentId:'send-limit-'+i},f.session(),'message-limit-'+i);assert.equal(validMessages(full),true);assert.throws(()=>appendMessage(full,{brandId:f.a.brand.id,text:'Otro',intentId:'send-over'},f.session(),'message-over'),/límite/);
});
test('Archived brands and cancelled orders keep conversations without reopening shipments or restocking',()=>{
 const f=fixture();f.market.createRequest(f.order.id,{brandId:f.a.brand.id,type:'cancelacion',message:'Cancelar prendas'});f.select('owner-a');f.market.resolveRequest(f.order.id,f.market.read().orders[0].requests[0].id,{status:'aprobada',expectedStatus:'pendiente',message:'Revisión terminada',confirmed:true});f.market.deleteBrand(f.a.brand.id,f.a.brand.name);const before=f.market.read(true),stock=JSON.stringify(before.products),saved=invariant(before.orders[0]);f.send('Coordinemos la atención posterior.','send-after');assert.equal(invariant(f.market.read(true).orders[0]),saved);assert.equal(JSON.stringify(f.market.read(true).products),stock);assert.equal(f.market.messageThreads().threads.length,1);
});
test('Legacy reference products do not get an invented owner or a false successful send',()=>{
 const f=fixture();f.select('buyer-a','usuario');const p=catalogProducts.find(p=>p.sizes.some(s=>p.stockBySize[s]>0)),size=p.sizes.find(s=>p.stockBySize[s]>0),o=f.market.placeOrder([{id:p.id,size,qty:1}]);const t=f.market.messageThreads().threads.find(t=>t.orderId===o.id);assert.equal(t.canSend,false);assert.throws(()=>f.market.sendMessage(o.id,{brandId:p.brand,text:'Consulta',intentId:'send-reference'}),/cuenta vinculada/);assert.equal(f.market.read().orders.find(x=>x.id===o.id).messages,undefined);
});
test('Drafts survive re-creation, remain private by account/profile/thread, and are retained in memory on quota failure',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},store=createMessageDraftStore(storage),draft={text:'Borrador privado',intentId:'send-draft'};store.set('buyer-a:usuario','order-a','brand-a',draft);assert.deepEqual(createMessageDraftStore(storage).get('buyer-a:usuario','order-a','brand-a'),draft);
 for(const [actor,o,b] of [['buyer-b:usuario','order-a','brand-a'],['buyer-a:emprendedor','order-a','brand-a'],['buyer-a:usuario','order-b','brand-a'],['buyer-a:usuario','order-a','brand-b']])assert.equal(store.get(actor,o,b).text,'');store.clear('buyer-a:usuario','order-a','brand-a');assert.equal(store.get('buyer-a:usuario','order-a','brand-a').text,'');
 const broken=createMessageDraftStore({setItem:()=>{throw Error('quota');}});assert.equal(broken.set('a','b','c',draft),false);assert.deepEqual(broken.get('a','b','c'),draft);
});
test('Inbox filters, honest read state, escaped text, unavailable/empty/error views and role scoped product context render correctly',()=>{
 const f=fixture();f.send('<img src=x onerror=alert(1)>','send-safe');f.select('owner-a');const {threads,role}=f.market.messageThreads(),t=threads[0],args={threads,role,selected:{orderId:t.orderId,brandId:t.brandId},esc,money:n=>'S/ '+n.toFixed(2)};
 assert.equal(filterThreads(threads,{unread:true,query:'primera blusa'}).length,1);assert.equal(filterThreads(threads,{query:'no existe'}).length,0);
 const html=messagesPage(args);assert.match(html,/&lt;img src=x/);assert.doesNotMatch(html,/<img src=x/);assert.match(html,/Historial de mensajes/);assert.doesNotMatch(html,/Marca Segunda/);assert.match(messagesPage({...args,selected:{orderId:'foreign',brandId:'foreign'}}),/Conversación no disponible/);assert.match(messagesPage({...args,threads:[]}),/Tus conversaciones aparecerán aquí/);assert.match(messagesPage({...args,error:'No pudimos leer'}),/No pudimos leer/);
 f.market.markMessagesRead(f.order.id,f.a.brand.id,[t.messages[0].id]);f.select('buyer-a','usuario');const updated=f.market.messageThreads();assert.match(messagesPage({...args,...updated}),/Leído ·/);
});


test('A purchase from the same account still separates buyer and merchant roles for author and read receipts',()=>{
 const f=fixture();f.select('owner-a','usuario');const o=f.market.placeOrder([{id:f.a.product.id,size:'M',qty:1}]);const first=f.market.sendMessage(o.id,{brandId:f.a.brand.id,text:'Consulta de mi perfil comprador',intentId:'send-self'});f.select('owner-a');const t=f.market.messageThreads().threads.find(t=>t.orderId===o.id);assert.equal(t.unread,1);const read=f.market.markMessagesRead(o.id,f.a.brand.id,[first.messages[0].id]);assert.equal(read.messages[0].readBy.role,'emprendedor');assert.equal(read.messages[0].senderRole,'usuario');assert.equal(read.messages[0].readBy.id,read.messages[0].senderId);
});

test('Messages interleaved in a multi-brand order remain in distinct histories for each merchant and the buyer',()=>{
 const f=fixture();f.send('Consulta privada a Primera','send-a');f.send('Consulta privada a Segunda','send-b',f.b.brand.id);f.select('owner-a');const response=f.send('Respuesta de Primera','send-reply-a');assert.doesNotMatch(JSON.stringify(response),/privada a Segunda/);assert.doesNotMatch(JSON.stringify(f.market.messageThreads()),/privada a Segunda/);f.select('owner-b');f.send('Respuesta de Segunda','send-reply-b',f.b.brand.id);const b=f.market.messageThreads().threads;assert.equal(b.length,1);assert.equal(b[0].messages.length,2);assert.doesNotMatch(JSON.stringify(b),/privada a Primera|Respuesta de Primera/);f.select('buyer-a','usuario');const threads=f.market.messageThreads().threads;assert.equal(threads.length,2);assert.equal(threads.find(t=>t.brandId===f.a.brand.id).messages.length,2);assert.equal(threads.find(t=>t.brandId===f.b.brand.id).messages.length,2);
});
