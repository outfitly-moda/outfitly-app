import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { validRequests,requestOpen,requestTracking } from '../dist/pedidos/solicitudes-datos.js';
import { requestsPage,requestCreatePage } from '../dist/pedidos/solicitudes.js';
import { salesMetrics,filterMerchantSales } from '../dist/emprendedor/ventas.js';
import { routeAccess } from '../dist/auth/navegacion.js';
import { orderStages } from '../dist/pedidos/seguimiento.js';
import { catalogProducts } from '../dist/catalogo/fichas.js';
const ref=catalogProducts.find(p=>p.catalogCategory==='blusas'),helpers={esc:s=>String(s??'').replace(/</g,'&lt;'),money:n=>'S/ '+n.toFixed(2)};
function fixture({variants=false}={}){
 const records=new Map();let session,n=0,writes=0,fail=false;
 const select=(id,role='emprendedor')=>session={role,account:{id}};
 const market=createMarketplace({storage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');writes++;records.set(k,v);}},getSession:()=>session,uuid:()=>`requests-${++n}`});
 function seller(id,name,price){select(id);const brand=market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Prueba de atención'}),p=market.publish({name:'Blusa '+name,price,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',sizes:'S, M',stock:3,reference:ref.id,occasions:['casual'],...(variants?{colors:'Borgoña, Negro',variants:[{size:'S',color:'Borgoña',stock:3},{size:'M',color:'Borgoña',stock:3},{size:'S',color:'Negro',stock:2},{size:'M',color:'Negro',stock:2}]}:{})});return {brand,p};}
 const a=seller('owner-a','Primera Marca',10.10),b=seller('owner-b','Segunda Marca',20.20);select('buyer-a','usuario');
 const order=market.placeOrder([{id:a.p.id,size:'S',qty:2,...(variants?{color:'Borgoña'}:{})},{id:b.p.id,size:'M',qty:1,...(variants?{color:'Negro'}:{})}],{paymentMethod:'yape',delivery:{name:'Compradora Ensayo',city:'Trujillo',location:trujillo,address:'Dirección de prueba'}});
 return {market,records,select,a,b,order,fail:v=>fail=v,writes:()=>writes};
}
const response=(status='aprobada',expectedStatus='pendiente')=>({status,expectedStatus,message:'Prendas y motivo revisados.',confirmed:true});
const receipt=o=>JSON.stringify([o.items,o.subtotal,o.shipping,o.total,o.payments,o.shipments]);
function request(f,type='cancelacion',brand=f.a.brand){f.select('buyer-a','usuario');return f.market.createRequest(f.order.id,{brandId:brand.id,type,message:'Solicito revisar estas prendas.'}).requests.at(-1);}
function deliver(f,brand=f.a.brand,owner='owner-a'){f.select(owner);for(let i=1;i<orderStages.length;i++)f.market.updateOrderStatus(f.order.id,brand.id,orderStages[i].id,orderStages[i-1].id);}

test('Cancellation approval restores exact colour/size once atomically, preserves receipt and other brands, stops dispatch',()=>{
 const f=fixture({variants:true}),r=request(f);f.select('owner-a');const before=f.market.read().orders[0],other=f.market.read().products.find(p=>p.id===f.b.p.id);
 const saved=f.market.resolveRequest(f.order.id,r.id,response());assert.equal(validRequests(saved),true);assert.equal(receipt(saved),receipt(before));assert.equal(saved.requests[0].history.length,2);assert.equal(salesMetrics(f.market.sales().orders).pending,0);assert.equal(requestTracking(f.market.sales().orders[0]).status,'cancelado');assert.equal(filterMerchantSales(f.market.sales(),{status:'cancelado'}).orders.length,1);assert.equal(filterMerchantSales(f.market.sales(),{status:'confirmado'}).orders.length,0);assert.equal(filterMerchantSales(f.market.sales(),{payment:'pendiente'}).orders.length,0);
 const p=f.market.read().products.find(p=>p.id===f.a.p.id);assert.equal(p.variants.find(v=>v.size==='S'&&v.color==='Borgoña').stock,3);assert.equal(p.variants.find(v=>v.size==='S'&&v.color==='Negro').stock,2);assert.deepEqual(f.market.read().products.find(p=>p.id===f.b.p.id),other);
 const writes=f.writes();f.market.resolveRequest(f.order.id,r.id,response());assert.equal(f.writes(),writes);assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.brand.id,'preparando','confirmado'),/cancelado/);const recorded=f.market.confirmPayment(f.order.id,f.a.brand.id,{confirmed:true,method:'yape',expectedStatus:'pendiente'});assert.equal(recorded.payments.find(p=>p.brandId===f.a.brand.id).status,'recibido');assert.equal(f.market.read().products.find(p=>p.id===f.a.p.id).variants.find(v=>v.size==='S'&&v.color==='Borgoña').stock,3);
 f.select('buyer-a','usuario');assert.equal(f.market.requests().orders[0].requests[0].status,'aprobada');assert.throws(()=>request(f),/canceladas/);
});
test('Return approval does not restock; receipt does, one time, with separate manually confirmed refund',()=>{
 const f=fixture();assert.throws(()=>request(f,'devolucion'),/entregado/);deliver(f);f.market.confirmPayment(f.order.id,f.a.brand.id,{confirmed:true,method:'plin',reference:'Cobro',expectedStatus:'pendiente'});const r=request(f,'devolucion');f.select('owner-a');const before=f.market.read(),stocks=JSON.stringify(before.products),savedReceipt=receipt(before.orders[0]);
 f.market.resolveRequest(f.order.id,r.id,response());assert.equal(JSON.stringify(f.market.read().products),stocks);assert.throws(()=>f.market.recordRefund(f.order.id,r.id,{confirmed:true,method:'plin',reference:'REF-28'}),/recepción/);
 const received=f.market.resolveRequest(f.order.id,r.id,response('recibida','aprobada'));assert.equal(receipt(received),savedReceipt);assert.equal(received.requests[0].history.length,3);assert.equal(f.market.read().products.find(p=>p.id===f.a.p.id).stockBySize.S,3);
 const writes=f.writes();f.market.resolveRequest(f.order.id,r.id,response('recibida','aprobada'));assert.equal(f.writes(),writes);assert.throws(()=>f.market.recordRefund(f.order.id,r.id,{confirmed:false,method:'plin',reference:'REF-28'}),/Confirma/);
 const refunded=f.market.recordRefund(f.order.id,r.id,{confirmed:true,method:'plin',reference:'REF-28'});assert.equal(refunded.requests[0].refund.amount,20.2);assert.equal(receipt(refunded),savedReceipt);const w=f.writes();f.market.recordRefund(f.order.id,r.id,{confirmed:true,method:'plin',reference:'REF-28'});assert.equal(f.writes(),w);assert.equal(validRequests(refunded),true);assert.equal(salesMetrics(f.market.sales().orders).refunded,20.2);
 const html=requestsPage({...f.market.requests(),...helpers});assert.match(html,/Reembolso registrado/);assert.doesNotMatch(html,/Segunda Marca/);
});
test('Ownership, legacy pending consultations, rejection, and stale resolutions are enforced',()=>{
 const f=fixture(),r=request(f);f.select('owner-b');assert.equal(f.market.requests().orders[0].requests.length,0);assert.throws(()=>f.market.resolveRequest(f.order.id,r.id,response()),/tu marca/);assert.throws(()=>f.market.recordRefund(f.order.id,r.id,{confirmed:true}),/tu marca/);
 f.select('buyer-b','usuario');assert.equal(f.market.requests().orders.length,0);assert.throws(()=>f.market.createRequest(f.order.id,{brandId:f.a.brand.id,type:'consulta',message:'Prueba'}),/tus pedidos/);
 f.select('owner-a');const stocks=JSON.stringify(f.market.read().products);assert.throws(()=>f.market.resolveRequest(f.order.id,r.id,response('recibida')),/no está disponible/);assert.throws(()=>f.market.resolveRequest(f.order.id,r.id,response('aprobada','rechazada')),/cambió/);
 f.market.resolveRequest(f.order.id,r.id,response('rechazada'));assert.equal(JSON.stringify(f.market.read().products),stocks);assert.throws(()=>f.market.resolveRequest(f.order.id,r.id,response()),/cambió/);
 const raw=JSON.parse(f.records.get(MARKETPLACE_KEY));raw.orders[0].requests.push({id:'request-legacy',type:'consulta',brandId:f.a.brand.id,status:'pendiente',at:new Date().toISOString(),message:'Consulta anterior'});f.records.set(MARKETPLACE_KEY,JSON.stringify(raw));
 const result=f.market.resolveRequest(f.order.id,'request-legacy',response('resuelta'));assert.equal(result.requests.at(-1).history[0].actorId,'buyer-a');assert.equal(result.requests[0].status,'rechazada');assert.equal(requestOpen(result.requests.at(-1)),false);assert.equal(validRequests(result),true);
});
test('Dispatch race, unavailable variants, stock capacity and quota never partially approve or restock',()=>{
 const f=fixture(),r=request(f);f.select('owner-a');for(const stage of orderStages.slice(1,4))f.market.updateOrderStatus(f.order.id,f.a.brand.id,stage.id,orderStages[orderStages.indexOf(stage)-1].id);
 let before=f.records.get(MARKETPLACE_KEY);assert.throws(()=>f.market.resolveRequest(f.order.id,r.id,response()),/antes/);assert.equal(f.records.get(MARKETPLACE_KEY),before);
 const g=fixture({variants:true}),q=request(g);g.select('owner-a');before=g.records.get(MARKETPLACE_KEY);g.fail(true);assert.throws(()=>g.market.resolveRequest(g.order.id,q.id,response()),/guardar/);assert.equal(g.records.get(MARKETPLACE_KEY),before);g.fail(false);
 const raw=JSON.parse(before),p=raw.products.find(p=>p.id===g.a.p.id);p.variants.find(v=>v.size==='S'&&v.color==='Borgoña').stock=999;p.stockBySize.S=1001;g.records.set(MARKETPLACE_KEY,JSON.stringify(raw));const full=g.records.get(MARKETPLACE_KEY);assert.throws(()=>g.market.resolveRequest(g.order.id,q.id,response()),/reponer/);assert.equal(g.records.get(MARKETPLACE_KEY),full);
 const h=fixture(),z=request(h);h.select('owner-a');const data=JSON.parse(h.records.get(MARKETPLACE_KEY)),prod=data.products.find(p=>p.id===h.a.p.id);prod.sizes=['M'];prod.stockBySize={M:3};h.records.set(MARKETPLACE_KEY,JSON.stringify(data));const missing=h.records.get(MARKETPLACE_KEY);assert.throws(()=>h.market.resolveRequest(h.order.id,z.id,response()),/Restaura esa combinación/);assert.equal(h.records.get(MARKETPLACE_KEY),missing);
});
test('Archived brand/product can be reviewed and restocked without republishing; old unknown payment is not invented',()=>{
 const f=fixture(),r=request(f);f.select('owner-a');f.market.changePublicationStatus(f.a.p.id,'archived');f.market.deleteBrand(f.a.brand.id,f.a.brand.name);f.market.resolveRequest(f.order.id,r.id,response());assert.equal(f.market.read().products.some(p=>p.id===f.a.p.id),false);assert.equal(f.market.read(true).products.find(p=>p.id===f.a.p.id).stockBySize.S,3);assert.throws(()=>f.market.recordRefund(f.order.id,r.id,{confirmed:true,method:'yape',reference:'refund'}),/pago recibido/);
});
test('Metadata validation rejects forged owner/refund/date/history; shared page is protected by session for either role',()=>{
 const f=fixture(),r=request(f);f.select('owner-a');const saved=f.market.resolveRequest(f.order.id,r.id,response());
 for(const mutate of [o=>o.requests[0].history[1].actorId='owner-b',o=>o.requests[0].stockRestoredAt='2000-01-01',o=>o.requests[0].history.push({status:'aprobada'}),o=>o.requests[0].refund={amount:20.2,method:'plin',reference:'forged',actorId:'owner-a',at:new Date().toISOString()}]){const bad=JSON.parse(JSON.stringify(saved));mutate(bad);assert.equal(validRequests(bad),false);}
 assert.equal(routeAccess('solicitudes',null).allowed,false);for(const role of ['usuario','emprendedor'])assert.equal(routeAccess('solicitudes',{role}).allowed,true);
 assert.match(requestCreatePage({order:f.order,brandId:f.a.brand.id,type:'cancelacion',...helpers}),/todas estas prendas/);assert.match(requestsPage({...f.market.requests(),...helpers}),/Historial de solicitudes/);
});

test('All lines of a brand restore together, creation is duplicate-safe, and a rejected case may be submitted again',()=>{
 const f=fixture();f.select('buyer-a','usuario');const o=f.market.placeOrder([{id:f.a.p.id,size:'S',qty:1},{id:f.a.p.id,size:'M',qty:2}],{paymentMethod:'yape'});
 const values={brandId:f.a.brand.id,type:'cancelacion',message:'Cancelar ambas tallas de esta marca.'};const submitted=f.market.createRequest(o.id,values),r=submitted.requests[0],count=f.writes();assert.equal(f.market.createRequest(o.id,values).requests.length,1);assert.equal(f.writes(),count);assert.throws(()=>f.market.createRequest(o.id,{...values,message:'Otro motivo'}),/abierta/);
 f.select('owner-a');f.market.resolveRequest(o.id,r.id,response('rechazada'));f.select('buyer-a','usuario');const retry=f.market.createRequest(o.id,values);assert.equal(retry.requests.length,2);f.select('owner-a');const final=f.market.resolveRequest(o.id,retry.requests.at(-1).id,response());const p=f.market.read().products.find(p=>p.id===f.a.p.id);assert.equal(p.stockBySize.S,1);assert.equal(p.stockBySize.M,3);assert.equal(final.items.length,2);assert.equal(final.total,o.total);
});
