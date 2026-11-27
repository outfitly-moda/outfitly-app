import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { products } from '../dist/data.js';
import { changeCartLine,inspectCart } from '../dist/usuario/carrito.js';
import { variantId,colorLabel } from '../dist/catalogo/variantes.js';
import { brandPayments,paymentState,orderSummaryText,validOrderExtras } from '../dist/pedidos/recibo.js';
import { orderStages } from '../dist/pedidos/seguimiento.js';
const delivery={name:'Compradora Prueba',city:'Trujillo',location:trujillo,address:'Dirección de prueba 123',phone:'999000111',reference:'Entrada de prueba'};
const values={name:'Blusa de prueba',category:'blusas',style:'elegante',price:'50.10',sizes:'S, M',stock:'8',material:'Algodón',features:'Manga corta',reference:products[0].id,occasions:['casual']};
function fixture(){const records=new Map();let session={role:'emprendedor',account:{id:'marca-a'}},n=0,fail=false;const market=createMarketplace({storage:{getItem:key=>records.get(key)||null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}},getSession:()=>session,uuid:()=>`compra-${++n}`});return {market,records,user:(id,role='usuario')=>session={role,account:{id}},fail:()=>fail=true};}
function seller(f,id,name){f.user(id,'emprendedor');const brand=f.market.registerBrand({name,city:'Trujillo',location:trujillo,category:'ropa',description:'Prendas de prueba.'});return {brand,p:f.market.publish(values)};}
function place(f,lines,intent='cart-compra-1'){f.user('compradora');return f.market.placeOrder(lines,{paymentMethod:'yape',intentId:intent,delivery});}
test('Cart changes merge matching sizes, recheck aggregate stock, never mutate stock, and preserve invalid entries for correction',()=>{
  const p={...products[0],stockBySize:{S:3,M:2},sizes:['S','M']},before=JSON.parse(JSON.stringify(p));
  const cart=[{id:p.id,size:'S',qty:1},{id:p.id,size:'M',qty:1}];
  const changed=changeCartLine(cart,[p],0,{size:'M'});
  assert.equal(changed.length,1);assert.equal(changed[0].qty,2);assert.equal(changed[0].variantId,variantId(p,'M'));assert.equal(changed[0].color,colorLabel(p));
  assert.throws(()=>changeCartLine(cart,[p],0,{size:'M',qty:2}),/Solo hay/);
  for(const qty of [0,-1,1.5,21])assert.throws(()=>changeCartLine(cart,[p],0,{qty}));
  assert.throws(()=>changeCartLine(cart,[p],0,{color:'Inventado'}));
  assert.equal(inspectCart(changed,[p]).valid,true);
  assert.equal(inspectCart(changed,[{...p,stockBySize:{S:3,M:0}}]).valid,false);
  assert.equal(inspectCart([{id:'retirado',size:'M',qty:1}],[p]).valid,false);
  assert.deepEqual(p,before);assert.deepEqual(cart,[{id:p.id,size:'S',qty:1},{id:p.id,size:'M',qty:1}]);
});
test('Delivery, pending brand payments, receipt and stock commit together; retries keep original receipt and historical orders',()=>{
  const f=fixture(),a=seller(f,'marca-a','Marca Uno'),b=seller(f,'marca-b','Marca Dos');
  const lines=[{id:a.p.id,size:'M',qty:2},{id:b.p.id,size:'S',qty:1}],order=place(f,lines);
  assert.deepEqual(order.delivery,delivery);assert.equal(order.total,165.30);assert.equal(order.subtotal,150.30);assert.equal(order.shipping,15);
  assert.deepEqual(brandPayments(order).map(p=>[p.status,p.amount]),[['pendiente',100.20],['pendiente',50.10]]);assert.equal(paymentState(order),'pendiente');
  assert.equal(f.market.read().products.find(p=>p.id===a.p.id).stockBySize.M,6);
  const before=f.records.get(MARKETPLACE_KEY);
  assert.throws(()=>f.market.placeOrder(lines,{paymentMethod:'yape',delivery,expectedTotal:1}),/precios cambiaron/);assert.equal(f.records.get(MARKETPLACE_KEY),before);
  const retry=f.market.placeOrder(lines,{paymentMethod:'plin',intentId:'cart-compra-1',delivery:{...delivery,address:'Otra dirección'}});
  assert.deepEqual(retry,order);assert.equal(f.records.get(MARKETPLACE_KEY),before);
  assert.throws(()=>f.market.placeOrder(lines,{paymentMethod:'yape',delivery:{...delivery,address:''}}));assert.equal(f.records.get(MARKETPLACE_KEY),before);
  const second=place(f,[{id:b.p.id,size:'M',qty:1}],'cart-compra-2');assert.notEqual(second.id,order.id);assert.equal(f.market.buyerOrders().length,2);assert.deepEqual(f.market.buyerOrders().find(o=>o.id===order.id),order);
  f.user('otra');assert.equal(f.market.buyerOrders().length,0);
  f.user('compradora');const atomic=f.records.get(MARKETPLACE_KEY);f.fail();assert.throws(()=>place(f,lines,'cart-fallo'),/guardar/);assert.equal(f.records.get(MARKETPLACE_KEY),atomic);
});
test('Requests and delivered-only editable reviews are account isolated, idempotent, and cannot alter receipt or stock',()=>{
  const f=fixture(),a=seller(f,'marca-a','Marca de Atención'),order=place(f,[{id:a.p.id,size:'M',qty:1}]);
  const receipt=JSON.stringify([order.items,order.subtotal,order.shipping,order.total]),stocks=JSON.stringify(f.market.read().products);
  assert.throws(()=>f.market.saveReview(order.id,{productId:a.p.id,rating:5,comment:'Bien'}),/entregado/);
  assert.throws(()=>f.market.createRequest(order.id,{brandId:a.brand.id,type:'devolucion',message:'Revisar'}),/entregado/);
  const request={brandId:a.brand.id,type:'consulta',message:'¿Cuándo se prepara?'};
  const requested=f.market.createRequest(order.id,request);assert.equal(requested.requests.length,1);assert.equal(f.market.createRequest(order.id,request).requests.length,1);
  f.user('otra');assert.throws(()=>f.market.createRequest(order.id,request),/tus pedidos/);assert.throws(()=>f.market.saveReview(order.id,{productId:a.p.id,rating:5}),/tus compras/);
  f.user('marca-a','emprendedor');let changed=requested;
  for(const stage of orderStages.slice(1))changed=f.market.updateOrderStatus(order.id,a.brand.id,stage.id,changed.status);
  assert.deepEqual(changed.requests,requested.requests);assert.deepEqual(changed.delivery,delivery);assert.deepEqual(changed.payments,order.payments);
  f.user('compradora');assert.throws(()=>f.market.createRequest(order.id,{...request,type:'cancelacion'}),/antes/);
  f.market.saveReview(order.id,{productId:a.p.id,rating:5,comment:'Buen producto'});f.market.saveReview(order.id,{productId:a.p.id,rating:4,comment:'Actualizada'});
  const saved=f.market.buyerOrders()[0];assert.equal(saved.reviews.length,1);assert.equal(saved.reviews[0].rating,4);
  assert.equal(JSON.stringify([saved.items,saved.subtotal,saved.shipping,saved.total]),receipt);assert.equal(JSON.stringify(f.market.read().products),stocks);
  const text=orderSummaryText(saved);assert.match(text,/S\/ 65.10/);assert.match(text,/Pago pendiente/);assert.match(text,/Entregado/);assert.doesNotMatch(text,new RegExp(order.id));
});
test('Legacy receipts remain readable without inferred delivery/payment; malformed new metadata is rejected',()=>{
  const f=fixture(),a=seller(f,'marca-a','Marca Histórica');f.user('compradora');
  const old=f.market.placeOrder([{id:a.p.id,size:'M',qty:1}]);const before=f.records.get(MARKETPLACE_KEY);
  assert.equal(paymentState(old),'no_registrado');assert.match(orderSummaryText(old),/Entrega: No registrado/);assert.equal(f.records.get(MARKETPLACE_KEY),before);
  assert.equal(validOrderExtras({...old,payments:[{brandId:a.brand.id,status:'recibido',amount:0,at:old.date}]}),false);
  assert.equal(validOrderExtras({...old,delivery:{...delivery},paymentMethod:'yape'}),true);
});
