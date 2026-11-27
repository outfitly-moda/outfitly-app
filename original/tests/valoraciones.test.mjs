import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarketplace,MARKETPLACE_KEY} from '../dist/emprendedor/publicaciones.js';
import {reviewEligible,reviewRevision,validReviews,productReviews} from '../dist/pedidos/valoraciones-datos.js';
import {reviewPage,productReviewsSection} from '../dist/usuario/valoracion.js';
import {orderStages} from '../dist/pedidos/seguimiento.js';
import {catalogProducts} from '../dist/catalogo/fichas.js';
const ref=catalogProducts.find(p=>p.catalogCategory==='blusas');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fixture(){
 const data=new Map();let session,n=0,fail=false,writes=0;
 const select=(id,role='usuario')=>session={role,account:{id}};
 const market=createMarketplace({storage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v);writes++;}},getSession:()=>session,uuid:()=>`review-test-${++n}`});
 function seller(id,name){select(id,'emprendedor');const brand=market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Marca de ensayo'}),p=market.publish({name:'Blusa '+name,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',price:20.5,sizes:'S, M',stock:9,reference:ref.id,occasions:['casual']});return {brand,p};}
 const a=seller('owner-a','Marca Primera'),b=seller('owner-b','Marca Segunda');
 const place=(buyer='buyer-a')=>{select(buyer);return market.placeOrder([{id:a.p.id,size:'S',qty:1},{id:b.p.id,size:'M',qty:1}]);};
 const order=place();
 const deliver=(o=order,seller=a,owner='owner-a')=>{select(owner,'emprendedor');let current=market.read(true).orders.find(x=>x.id===o.id);for(const stage of orderStages.slice(1))current=market.updateOrderStatus(o.id,seller.brand.id,stage.id,current.shipments.find(s=>s.brandId===seller.brand.id).status);select(o.buyerId);return current;};
 const save=(rating=5,comment='Opinión de ensayo',extra={})=>market.saveReview(order.id,{productId:a.p.id,rating,comment,...extra});
 return {market,data,select,a,b,order,place,deliver,save,fail:v=>fail=v,writes:()=>writes};
}
const invariant=order=>{const {reviews,...rest}=order;return JSON.stringify(rest);};
test('Only buyer and delivered brand can review, cancelled and legacy without delivery stay ineligible',()=>{
 const f=fixture();assert.throws(()=>f.save(),/entregado/);f.deliver();assert.throws(()=>f.save(5,'Otra',{productId:f.b.p.id}),/entregado/);
 f.select('other');assert.throws(()=>f.save(),/tus compras/);f.select('owner-a','emprendedor');assert.throws(()=>f.save(),/tus compras/);f.select('buyer-a');assert.throws(()=>f.save(5,'Otra',{productId:'foreign-product'}),/entregado/);f.save();
 assert.equal(reviewEligible({...f.order,shipments:undefined},f.a.p.id),false);
 const delivered=f.market.buyerOrders()[0];assert.equal(reviewEligible({...delivered,requests:[{brandId:f.a.brand.id,type:'cancelacion',status:'aprobada'}]},f.a.p.id),false);
});
test('Review save/edit/idempotent retry preserve all receipt, messages, requests, payment, stages and stock',()=>{
 const f=fixture();f.deliver();f.select('owner-a','emprendedor');f.market.confirmPayment(f.order.id,f.a.brand.id,{confirmed:true,method:'plin',reference:'ENSAYO-REVIEW',expectedStatus:'no_registrado'});f.select('buyer-a');f.market.createRequest(f.order.id,{brandId:f.a.brand.id,type:'consulta',message:'Consulta de ensayo'});f.market.sendMessage(f.order.id,{brandId:f.a.brand.id,text:'Mensaje de ensayo',intentId:'send-review-test'});
 const before=f.market.read(true),receipt=invariant(before.orders[0]);const first=f.save(),writes=f.writes();assert.equal(f.save().reviews.length,1);assert.equal(f.writes(),writes);
 const revision=reviewRevision(first.reviews[0]),second=f.save(4,'Experiencia actualizada',{expectedRevision:revision});assert.equal(second.reviews.length,1);assert.equal(second.reviews[0].createdAt,first.reviews[0].createdAt);assert.equal(second.reviews[0].revision,2);
 assert.equal(invariant(second),receipt);const after=f.market.read(true);assert.deepEqual(after.products,before.products);assert.deepEqual(after.stockOverrides,before.stockOverrides);assert.deepEqual(after.brands,before.brands);
});
test('Repeating a purchase keeps one review per buyer/product, another buyer adds one real rating',()=>{
 const f=fixture();f.deliver();f.save(5);const second=f.place();f.deliver(second);f.market.saveReview(second.id,{productId:f.a.p.id,rating:3,comment:'Nueva opinión'});assert.equal(f.market.buyerOrders().flatMap(o=>o.reviews||[]).length,1);
 const other=f.place('buyer-b');f.deliver(other);f.market.saveReview(other.id,{productId:f.a.p.id,rating:5,comment:'Otra compradora'});const summary=f.market.productReviews(f.a.p.id);assert.equal(summary.count,2);assert.equal(summary.average,4);assert.equal(summary.distribution.find(d=>d.rating===3).count,1);
 const raw=JSON.stringify(summary);for(const forbidden of ['buyer-a','buyer-b',f.order.id,'owner-a','total','address','buyerId','orderId'])assert.equal(raw.includes(forbidden),false);
});
test('Stale tabs cannot overwrite changes; failed writes and invalid input preserve stored data',()=>{
 const f=fixture();f.deliver();const first=f.save(),revision=reviewRevision(first.reviews[0]);f.save(4,'Otra pestaña',{expectedRevision:revision});const before=f.data.get(MARKETPLACE_KEY);
 assert.throws(()=>f.save(2,'Borrador sin perder',{expectedRevision:revision}),/otra pestaña/);assert.equal(f.data.get(MARKETPLACE_KEY),before);
 for(const rating of [0,6,1.5,'',null,true,NaN,Infinity])assert.throws(()=>f.save(rating),/1 a 5/);
 assert.throws(()=>f.save(5,'x'.repeat(601)),/600/);assert.throws(()=>f.save(5,{}),/600/);assert.equal(f.data.get(MARKETPLACE_KEY),before);
 f.fail(true);assert.throws(()=>f.save(2,'Reintentar'),/guardar/);assert.equal(f.data.get(MARKETPLACE_KEY),before);f.fail(false);f.save(2,'Reintentar');assert.equal(f.market.productReviews(f.a.p.id).average,2);
});
test('First save races reject stale creation and identical double submits perform one write',()=>{
 const f=fixture();f.deliver();f.save(5,'Inicial',{expectedRevision:'none'});const writes=f.writes();assert.throws(()=>f.save(3,'Desde formulario viejo',{expectedRevision:'none'}),/otra pestaña/);f.save(5,'Inicial',{expectedRevision:'none'});assert.equal(f.writes(),writes);
});
test('Legacy reviews stay readable without migration; malformed metadata is rejected and public projection deduplicates',()=>{
 const f=fixture();const delivered=f.deliver();const legacy={...delivered,reviews:[{productId:f.a.p.id,rating:4,comment:'Histórica',at:new Date().toISOString()}]};assert.equal(validReviews(legacy),true);
 const newer={...legacy,id:'OF-other',reviews:[{...legacy.reviews[0],rating:2,at:new Date(Date.now()+1000).toISOString()}]};assert.equal(productReviews([legacy,newer],f.a.p.id).count,1);assert.equal(productReviews([legacy,newer],f.a.p.id).average,2);
 for(const patch of [{rating:9},{comment:'x'.repeat(601)},{at:'invalid'},{revision:0},{createdAt:'bad'},{productId:'foreign'}])assert.equal(validReviews({...legacy,reviews:[{...legacy.reviews[0],...patch}]}),false);
 assert.equal(validReviews({...legacy,reviews:[...legacy.reviews,...legacy.reviews]}),false);assert.equal(validReviews({...legacy,reviews:null}),false);assert.equal(validReviews(f.order),true);
});
test('Archived product/brand retains purchased review and read projection does not write',()=>{
 const f=fixture();f.deliver();f.save();f.select('owner-a','emprendedor');f.market.deleteBrand(f.a.brand.id,f.a.brand.name);f.select('buyer-a');const writes=f.writes();assert.equal(f.market.productReviews(f.a.p.id).count,1);assert.equal(f.market.productReviews('unknown').average,null);assert.equal(f.writes(),writes);f.save(4,'Tras el retiro de la marca');assert.equal(f.market.productReviews(f.a.p.id).count,1);
});
test('Review presentation escapes user text and exposes labelled radios, empty state, count and no invented opinions',()=>{
 const f=fixture(),order=f.deliver();const saved=f.save(4,'<img src=x onerror=alert(1)>');const html=reviewPage({order:saved,reviews:saved.reviews,esc,saved:true});assert.match(html,/type="radio"/);assert.match(html,/aria-label="4 estrellas/);assert.match(html,/Valoración guardada/);assert.doesNotMatch(html,/<img src=x/);assert.match(html,/&lt;img/);
 const empty=reviewPage({order:f.order,esc});assert.match(empty,/Espera a recibir/);assert.doesNotMatch(empty,/id="order-review-form"/);const section=productReviewsSection(f.market.productReviews(f.a.p.id),esc);assert.match(section,/1 valoración/);assert.match(section,/Compradora/);assert.doesNotMatch(section,/<img src=x/);assert.match(productReviewsSection(f.market.productReviews('unknown'),esc),/aún no tiene valoraciones/);
});

test('A return after delivery does not erase the experience or change eligibility; per-product fields preserve distinct variants',()=>{
 const f=fixture(),order=f.deliver(),returned={...order,requests:[{brandId:f.a.brand.id,type:'devolucion',status:'recibida'}]};assert.equal(reviewEligible(returned,f.a.p.id),true);
 const repeated={...order,items:[...order.items,{...order.items[0],size:'M'}]};const html=reviewPage({order:repeated,esc});assert.match(html,/Talla S/);assert.match(html,/Talla M/);assert.equal((html.match(/data-review-fields=/g)||[]).length,1);
 const both=f.deliver(order,f.b,'owner-b');assert.equal((reviewPage({order:both,esc}).match(/data-review-fields=/g)||[]).length,2);
});
