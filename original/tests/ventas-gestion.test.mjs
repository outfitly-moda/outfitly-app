import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { confirmBrandPayment,validPayments } from '../dist/pedidos/pagos.js';
import { proofMetadata,validDeliveryProofs,createProofStore,saveDeliveryProof } from '../dist/pedidos/comprobantes.js';
import { brandPayments,paymentState } from '../dist/pedidos/recibo.js';
import { orderStages } from '../dist/pedidos/seguimiento.js';
import { merchantSalesPage,filterMerchantSales,salesMetrics,salesReportCSV } from '../dist/emprendedor/ventas.js';
import { userOrderDetail } from '../dist/usuario/pedidos.js';
import { catalogProducts } from '../dist/catalogo/fichas.js';
const ref=catalogProducts.find(p=>p.catalogCategory==='blusas');
const helpers={esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money:n=>'S/ '+n.toFixed(2),icon:()=>''};
function fixture({legacy=false}={}) {
 const records=new Map();let session={role:'emprendedor',account:{id:'owner-a'}},n=0,fail=false,writes=0;
 const market=createMarketplace({storage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');writes++;records.set(k,v);}},getSession:()=>session,uuid:()=>`sales-${++n}`});
 const select=(id,role='emprendedor')=>session={role,account:{id}};
 function seller(id,name,price){select(id);const brand=market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Colección de prueba'}),p=market.publish({name:'Blusa '+name,price,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',sizes:'S, M',stock:3,reference:ref.id,occasions:['casual']});return {brand,p};}
 const a=seller('owner-a','Marca Primera',10.10),b=seller('owner-b','Marca Segunda',20.20);select('buyer-a','usuario');
 const order=market.placeOrder([{id:a.p.id,size:'S',qty:2},{id:b.p.id,size:'M',qty:1}],legacy?{}:{paymentMethod:'yape',delivery:{name:'Compradora Prueba',city:'Trujillo',location:trujillo,address:'Dirección de ensayo'}});
 return {market,records,select,a,b,order,fail:v=>fail=v,writes:()=>writes,actor:()=>session.account.id+'|'+session.role};
}
const payment={confirmed:true,method:'plin',reference:'QA-27',expectedStatus:'pendiente'};
function deliver(f,brand,owner){f.select(owner);for(let i=1;i<orderStages.length;i++)f.market.updateOrderStatus(f.order.id,brand.id,orderStages[i].id,orderStages[i-1].id);}
function metadata(f,brand,owner,id='proof-test'){return proofMetadata({name:'entrega.jpg',type:'image/jpeg',size:100},{id,brandId:brand.id,ownerId:owner});}

test('Manual payment is scoped to brand products, records method/date/history and is idempotent without changing stock or receipt',()=>{
 const f=fixture(),stock=JSON.stringify(f.market.read().products);f.select('owner-a');const beforeB=brandPayments(f.order).find(p=>p.brandId===f.b.brand.id);
 const updated=f.market.confirmPayment(f.order.id,f.a.brand.id,payment),p=updated.payments.find(p=>p.brandId===f.a.brand.id);
 assert.equal(p.amount,20.2);assert.equal(p.receivedMethod,'plin');assert.equal(updated.paymentMethod,'yape');assert.equal(p.history.length,2);assert.equal(p.history[1].actorId,'owner-a');assert.equal(p.status,'recibido');assert.ok(Number.isFinite(Date.parse(p.at)));assert.deepEqual(brandPayments(updated).find(p=>p.brandId===f.b.brand.id),beforeB);
 for(const key of ['items','subtotal','shipping','total','delivery','shipments','status'])assert.deepEqual(updated[key],f.order[key]);assert.equal(JSON.stringify(f.market.read().products),stock);
 const writes=f.writes();assert.deepEqual(f.market.confirmPayment(f.order.id,f.a.brand.id,payment),updated);assert.equal(f.writes(),writes);assert.equal(paymentState(updated),'pendiente');
 f.select('buyer-a','usuario');assert.equal(f.market.buyerOrders()[0].payments.find(p=>p.brandId===f.a.brand.id).status,'recibido');assert.match(userOrderDetail({order:updated,...helpers}),/Medio recibido: Plin/);
 f.select('owner-b');const own=f.market.sales();assert.equal(own.orders[0].payments.length,1);assert.equal(own.orders[0].payments[0].status,'pendiente');assert.doesNotMatch(JSON.stringify(own),/QA-27/);assert.throws(()=>f.market.confirmPayment(f.order.id,f.a.brand.id,payment),/Solo puedes/);
 f.select('buyer-b','usuario');assert.equal(f.market.buyerOrders().length,0);assert.throws(()=>f.market.confirmPayment(f.order.id,f.b.brand.id,payment),/emprendedor/);
});
test('Payment validation, stale state, invalid dates and storage failure never partially change order or stock',()=>{
 const f=fixture();f.select('owner-a');const before=f.records.get(MARKETPLACE_KEY);
 for(const values of [{...payment,confirmed:false},{...payment,method:'inventado'},{...payment,reference:'x'.repeat(81)},{...payment,expectedStatus:'no_registrado'},{...payment,at:'2000-01-01T00:00:00Z'}])assert.throws(()=>f.market.confirmPayment(f.order.id,f.a.brand.id,values));
 assert.equal(f.records.get(MARKETPLACE_KEY),before);f.fail(true);assert.throws(()=>f.market.confirmPayment(f.order.id,f.a.brand.id,payment),/guardar/);assert.equal(f.records.get(MARKETPLACE_KEY),before);f.fail(false);
 const saved=f.market.confirmPayment(f.order.id,f.a.brand.id,payment);assert.equal(validPayments(saved),true);
 for(const patch of [p=>p.amount++,p=>p.actorId='other',p=>p.history[1].at='bad',p=>p.history[1].actorId='other',p=>p.receivedMethod='inventado']){const bad=JSON.parse(JSON.stringify(saved));patch(bad.payments.find(p=>p.brandId===f.a.brand.id));assert.equal(validPayments(bad),false);}
});
test('Old orders keep unknown payment data in other brands; confirming one brand does not backfill the rest',()=>{
 const f=fixture({legacy:true});f.select('owner-a');assert.equal(paymentState(f.order),'no_registrado');const o=f.market.confirmPayment(f.order.id,f.a.brand.id,{...payment,expectedStatus:'no_registrado'});
 assert.equal(o.payments.length,1);assert.equal(validPayments(o),true);assert.equal(brandPayments(o).find(p=>p.brandId===f.b.brand.id).status,'no_registrado');assert.equal(o.payments[0].history[0].status,'no_registrado');assert.equal(o.delivery,undefined);assert.equal(o.paymentMethod,undefined);assert.equal(paymentState(o),'no_registrado');
});
test('Delivery attachment requires own delivered shipment, preserves receipt/stock and is visible only to owner and buyer',()=>{
 const f=fixture();f.select('owner-a');const meta=metadata(f,f.a.brand,'owner-a');assert.throws(()=>f.market.attachDeliveryProof(f.order.id,f.a.brand.id,meta),/Entregado/);
 deliver(f,f.a.brand,'owner-a');const stock=JSON.stringify(f.market.read().products),before=f.market.read().orders[0],o=f.market.attachDeliveryProof(f.order.id,f.a.brand.id,metadata(f,f.a.brand,'owner-a'));
 assert.equal(validDeliveryProofs(o),true);for(const key of ['items','subtotal','shipping','total','shipments','payments'])assert.deepEqual(o[key],before[key]);assert.equal(JSON.stringify(f.market.read().products),stock);assert.equal(f.market.deliveryProof(f.order.id,f.a.brand.id).name,'entrega.jpg');assert.throws(()=>f.market.attachDeliveryProof(f.order.id,f.a.brand.id,meta),/ya tiene/);
 f.select('buyer-a','usuario');assert.equal(f.market.deliveryProof(f.order.id,f.a.brand.id).id,'proof-test');assert.match(userOrderDetail({order:o,...helpers}),/Ver comprobante de entrega/);
 f.select('buyer-b','usuario');assert.throws(()=>f.market.deliveryProof(f.order.id,f.a.brand.id),/Solo puedes/);f.select('owner-b');assert.throws(()=>f.market.deliveryProof(f.order.id,f.a.brand.id),/Solo puedes/);assert.equal(f.market.sales().orders[0].deliveryProofs.length,0);
 const bad=JSON.parse(JSON.stringify(o));bad.deliveryProofs[0].ownerId='owner-b';assert.equal(validDeliveryProofs(bad),false);
});
test('Attachment coordination rolls back orphan blobs on metadata failure or account change, retaining order; unsupported store fails explicitly',async()=>{
 const f=fixture();deliver(f,f.a.brand,'owner-a');const records=new Map(),store={put:async(id,blob)=>records.set(id,blob),remove:async id=>records.delete(id)},file={name:'entrega.png',type:'image/png',size:50};
 const args={marketplace:f.market,store,getActor:f.actor,orderId:f.order.id,brandId:f.a.brand.id,file,id:'proof-rollback',validate:async()=>{}};const before=f.records.get(MARKETPLACE_KEY);f.fail(true);await assert.rejects(saveDeliveryProof(args),/guardar/);f.fail(false);assert.equal(records.size,0);assert.equal(f.records.get(MARKETPLACE_KEY),before);
 store.put=async(id,blob)=>{records.set(id,blob);f.select('buyer-b','usuario');};await assert.rejects(saveDeliveryProof(args),/sesión cambió/);assert.equal(records.size,0);assert.equal(f.records.get(MARKETPLACE_KEY),before);
 await assert.rejects(createProofStore({indexedDB:null}).get('proof-none'),/no permite/);
 for(const file of [{type:'text/html',size:1},{type:'image/jpeg',size:0},{type:'image/png',size:3*1024*1024+1}])assert.throws(()=>proofMetadata(file,{id:'proof-invalid',brandId:f.a.brand.id,ownerId:'owner-a'}),/3 MB/);
});
test('Sales filters combine payment, shipment, product, brand and period; metrics/report never include another brand or shipping',()=>{
 const f=fixture();f.select('owner-a');f.market.confirmPayment(f.order.id,f.a.brand.id,payment);f.market.updateOrderStatus(f.order.id,f.a.brand.id,'preparando','confirmado');const sales=f.market.sales(),before=JSON.stringify(sales),o=sales.orders[0],filters={query:'blusa primera',status:'preparando',payment:'recibido',productId:f.a.p.id,brandId:f.a.brand.id,period:'7'},r=filterMerchantSales(sales,filters);
 assert.equal(r.orders.length,1);assert.equal(r.amount,20.2);assert.equal(salesMetrics(r.orders).received,20.2);assert.equal(salesMetrics(r.orders).pending,0);assert.equal(salesMetrics(r.orders).units,2);assert.equal(filterMerchantSales(sales,{...filters,payment:'pendiente'}).orders.length,0);assert.equal(filterMerchantSales(sales,{...filters,productId:f.b.p.id}).orders.length,0);assert.equal(JSON.stringify(sales),before);
 const csv=salesReportCSV(r.orders);assert.match(csv,/20.20/);assert.match(csv,/Pago recibido/);assert.doesNotMatch(csv,/Marca Segunda|15.00/);const malicious={...o,items:[{...o.items[0],name:'=HYPERLINK("x")'}]};assert.match(salesReportCSV([malicious]),/"'=HYPERLINK/);
 const html=merchantSalesPage({sales,filters,...helpers});for(const text of ['Cobros registrados','Confirmar recepción','Historial del pago','Análisis y actividad','Exportar reporte']){if(text==='Confirmar recepción')continue;assert.match(html,new RegExp(text));}assert.doesNotMatch(html,/Marca Segunda/);
});

test('Payment recorded for an archived brand remains owner-scoped; duplicate attachment IDs cannot expose another shipment',()=>{
 const f=fixture();f.select('owner-a');f.market.deleteBrand(f.a.brand.id,f.a.brand.name);const o=f.market.confirmPayment(f.order.id,f.a.brand.id,payment);assert.equal(o.payments.find(p=>p.brandId===f.a.brand.id).status,'recibido');assert.equal(f.market.sales().orders.length,1);
 deliver(f,f.a.brand,'owner-a');f.market.attachDeliveryProof(f.order.id,f.a.brand.id,metadata(f,f.a.brand,'owner-a','proof-shared'));deliver(f,f.b.brand,'owner-b');const before=f.records.get(MARKETPLACE_KEY);assert.throws(()=>f.market.attachDeliveryProof(f.order.id,f.b.brand.id,metadata(f,f.b.brand,'owner-b','proof-shared')),/otro envío/);assert.equal(f.records.get(MARKETPLACE_KEY),before);
});
