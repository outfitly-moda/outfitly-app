import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace, MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { products, money } from '../dist/data.js';
import { orderStages, orderTracking, shipmentsForOrder, validOrderTracking, advanceShipment, orderCode } from '../dist/pedidos/seguimiento.js';
import { userOrdersPage, userOrderDetail } from '../dist/usuario/pedidos.js';
import { merchantSalesPage, filterMerchantSales } from '../dist/emprendedor/ventas.js';
const values={name:'Blusa Aurora',category:'blusas',style:'elegante',price:'59.90',sizes:'S, M',stock:'5',material:'Algodón',features:'Corte recto',reference:products[0].id,occasions:['trabajo']};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const context={esc,money,icon:()=>'',brandName:()=>''};
test('Short presentation references stay stable and searchable without replacing stored receipt IDs',()=>{
  const f=fixture(),before=JSON.stringify(f.order),code=orderCode(f.order.id);
  assert.match(code,/^OF-[A-Z0-9]{10}$/);
  assert.equal(orderCode(f.order.id),code);
  assert.notEqual(orderCode(f.order.id+'-other'),code);
  const html=userOrdersPage({...context,orders:[f.order]});
  assert.ok(html.includes(`data-id="${f.order.id}"`));
  assert.ok(html.includes(`class="orders-id">${code}</th>`));
  assert.ok(userOrderDetail({...context,order:f.order}).includes(`tracking-order-id">${code}</p>`));
  f.setUser('merchant-a');
  const sales=f.market.sales();
  assert.equal(filterMerchantSales(sales,{query:code.toLowerCase()}).orders[0].id,f.order.id);
  assert.equal(filterMerchantSales(sales,{query:f.order.id}).orders[0].id,f.order.id);
  assert.equal(JSON.stringify(f.order),before);
});
function fixture() {
  const records=new Map();let session={role:'emprendedor',account:{id:'merchant-a'}},sequence=0,fail=false;
  const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}};
  const market=createMarketplace({storage,getSession:()=>session,uuid:()=> 'tracking-'+(++sequence)});
  const a=market.registerBrand({name:'Aurora Seguimiento',city:'Trujillo',location:trujillo,category:'ropa',description:'Prendas versátiles.'}),p=market.publish(values);
  const setUser=(id,role='emprendedor')=>{session={role,account:{id}};};
  setUser('buyer-a','usuario');
  const order=market.placeOrder([{id:p.id,size:'M',qty:1}],{paymentMethod:'plin',intentId:'cart-tracking'});
  return {records,market,a,p,order,setUser,failWrite:value=>{fail=value;}};
}
test('New orders start confirmed with a dated shipment per brand and no fabricated later events',()=>{
  const f=fixture(),order=f.market.buyerOrders()[0],tracking=orderTracking(order);
  assert.equal(tracking.status,'confirmado');assert.equal(tracking.shipments.length,1);
  assert.deepEqual(tracking.shipments[0].history,[{status:'confirmado',at:order.date}]);
  assert.equal(tracking.timeline[0].at,order.date);
  assert.ok(tracking.timeline.slice(1).every(stage=>!stage.at&&!stage.complete));
  assert.equal(validOrderTracking(order),true);
  f.setUser('another-buyer','usuario');assert.deepEqual(f.market.buyerOrders(),[]);
});
test('The merchant advances every stage, preserving receipt and stock; delivery is terminal and repeated updates are idempotent',()=>{
  const f=fixture();f.setUser('merchant-a');
  const inventory=f.market.read().products[0].stockBySize;
  for(let index=1;index<orderStages.length;index++) {
    const updated=f.market.updateOrderStatus(f.order.id,f.a.id,orderStages[index].id,orderStages[index-1].id);
    assert.equal(updated.status,orderStages[index].id);
    assert.equal(updated.shipments[0].history.length,index+1);
    assert.equal(validOrderTracking(updated),true);
    for(const key of ['id','buyerId','date','items','subtotal','shipping','total','paymentMethod','intentId'])assert.deepEqual(updated[key],f.order[key]);
    assert.deepEqual(f.market.read().products[0].stockBySize,inventory);
    assert.equal(f.market.sales().orders[0].status,orderStages[index].id);
    f.setUser('buyer-a','usuario');assert.equal(f.market.buyerOrders()[0].status,orderStages[index].id);f.setUser('merchant-a');
  }
  const before=f.records.get(MARKETPLACE_KEY);
  f.market.updateOrderStatus(f.order.id,f.a.id,'entregado','en_reparto');assert.equal(f.records.get(MARKETPLACE_KEY),before);
  assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.id,'en_reparto','entregado'),/siguiente estado/);
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
});
test('Multi-brand orders expose each shipment, aggregate the least advanced stage and isolate merchant updates',()=>{
  const f=fixture();f.setUser('merchant-b');
  const b=f.market.registerBrand({name:'Brisa Seguimiento',city:'Lima',location:lima,category:'ropa',description:'Prendas frescas.'}),q=f.market.publish(values);
  f.setUser('buyer-a','usuario');const order=f.market.placeOrder([{id:f.p.id,size:'M',qty:1},{id:q.id,size:'M',qty:1}]);
  f.setUser('merchant-a');
  for(let index=1;index<orderStages.length;index++)f.market.updateOrderStatus(order.id,f.a.id,orderStages[index].id,orderStages[index-1].id);
  f.setUser('buyer-a','usuario');let current=f.market.buyerOrders().find(saved=>saved.id===order.id);
  assert.equal(current.status,'confirmado');assert.equal(current.shipments.find(s=>s.brandId===f.a.id).status,'entregado');
  f.setUser('merchant-b');let sales=f.market.sales();assert.ok(sales.orders.every(order=>order.items.every(line=>line.ownerId==='merchant-b')));
  assert.ok(sales.orders.every(order=>order.shipments.every(s=>s.ownerId==='merchant-b')));
  assert.throws(()=>f.market.updateOrderStatus(order.id,f.a.id,'preparando','confirmado'),/Solo puedes/);
  for(let index=1;index<orderStages.length;index++) {
    f.market.updateOrderStatus(order.id,b.id,orderStages[index].id,orderStages[index-1].id);
    f.setUser('buyer-a','usuario');current=f.market.buyerOrders().find(saved=>saved.id===order.id);assert.equal(current.status,orderStages[index].id);f.setUser('merchant-b');
  }
  assert.equal(current.shipping,order.shipping);assert.equal(current.total,order.total);
  const html=userOrderDetail({...context,order:current});assert.ok(html.includes('Envíos por marca'));assert.ok(html.includes('Aurora Seguimiento'));assert.ok(html.includes('Brisa Seguimiento'));
  assert.equal(filterMerchantSales(f.market.sales(),{brandId:f.a.id}).orders.length,0);
});
test('Unauthorized profiles, skipped stages, unknown states, stale screens and failed writes never change the order',()=>{
  const f=fixture(),before=f.records.get(MARKETPLACE_KEY);
  assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.id,'preparando','confirmado'),/perfil de emprendedor/);
  f.setUser('unrelated-merchant');assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.id,'preparando','confirmado'),/Solo puedes/);
  f.setUser('merchant-a');
  for(const [status,expected] of [['en_camino','confirmado'],['inventado','confirmado'],['preparando','preparando']])assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.id,status,expected));
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
  f.failWrite(true);assert.throws(()=>f.market.updateOrderStatus(f.order.id,f.a.id,'preparando','confirmado'),/guardar los cambios/);f.failWrite(false);
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
  assert.throws(()=>advanceShipment(f.order,{brandId:f.a.id,status:'preparando',expectedStatus:'confirmado',actorId:'merchant-a',at:'2000-01-01T00:00:00.000Z'}),/fecha/);
});
test('Legacy receipts remain readable without rewriting history; updating creates tracking atomically from their original date',()=>{
  const f=fixture(),data=JSON.parse(f.records.get(MARKETPLACE_KEY));delete data.orders[0].shipments;delete data.orders[0].status;
  f.records.set(MARKETPLACE_KEY,JSON.stringify(data));const before=f.records.get(MARKETPLACE_KEY);
  const order=f.market.buyerOrders()[0];assert.equal(order.status,'confirmado');assert.equal(order.shipments[0].history[0].at,f.order.date);
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
  f.setUser('merchant-a');f.market.updateOrderStatus(order.id,f.a.id,'preparando','confirmado');assert.equal(f.market.read().orders[0].shipments[0].history.length,2);
  f.market.deleteBrand(f.a.id,f.a.name);f.market.updateOrderStatus(order.id,f.a.id,'listo_para_envio','preparando');assert.equal(f.market.sales().orders[0].status,'listo_para_envio');
});
test('Corrupt tracking cannot invent delivery, change shipment ownership, remove brands or omit dates',()=>{
  const f=fixture(),original=f.records.get(MARKETPLACE_KEY);
  const patches=[order=>{order.status='entregado';},order=>{order.shipments[0].ownerId='another';},order=>{order.shipments=[];},order=>{order.shipments[0].history[0].at='invalid';},order=>{order.shipments[0].status='entregado';},order=>{order.shipments.push(order.shipments[0]);}];
  for(const patch of patches) {
    const data=JSON.parse(original);patch(data.orders[0]);assert.equal(validOrderTracking(data.orders[0]),false);f.records.set(MARKETPLACE_KEY,JSON.stringify(data));assert.throws(()=>f.market.read(),/leer las publicaciones/);
  }
});
test('Order summaries open tracking and purchase details safely, with normal customer copy and readable old orders',()=>{
  const f=fixture(),order=f.market.buyerOrders()[0];order.items[0].name='<script>alert(1)</script>';
  const summary=userOrdersPage({...context,orders:[order]});assert.ok(summary.includes('data-action="view-order"'));assert.ok(summary.includes('Confirmado'));
  const detail=userOrderDetail({...context,order});
  for(const text of ['Lo que compraste','Cantidad','Precio unitario','Importe','Subtotal','Envío','Plin','&lt;script&gt;','Listo para salir','En destino','Pendiente'])assert.ok(detail.includes(text),text);
  assert.ok(!detail.includes('<script>'));assert.ok(!/fictici|simulad|demostración/i.test(detail));
  const legacy=userOrderDetail({...context,order:{id:'OF-1-old',date:order.date,total:50}});assert.ok(legacy.includes('no está disponible'));assert.ok(legacy.includes('Confirmado'));
  f.setUser('merchant-a');const merchant=merchantSalesPage({...context,sales:f.market.sales()});assert.ok(merchant.includes('Marcar como En preparación'));assert.ok(!merchant.includes('Marcar como Entregado'));
});
