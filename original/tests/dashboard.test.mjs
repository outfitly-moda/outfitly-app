import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { merchantDashboard } from '../dist/emprendedor/resumen.js';
import { entrepreneurHome,dashboardDetail } from '../dist/emprendedor/inicio.js';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { products } from '../dist/data.js';
const now=Date.parse('2026-10-21T15:00:00Z');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const helpers={esc,money:n=>'S/ '+n.toFixed(2),icon:()=>'<svg></svg>',visual:p=>`<img alt="${esc(p.name)}">`};
const line=(ownerId,brandId,productId,qty,price,name=productId)=>({ownerId,brandId,productId,brandName:brandId,name,size:'S',qty,unitPrice:price,amount:Math.round(price*100)*qty/100});
function source(){return {ownerId:'owner-a',now,brands:[{id:'brand-a',ownerId:'owner-a',name:'Marca <A>',city:'Trujillo',location:trujillo,description:'Prendas propias'},{id:'old-a',ownerId:'owner-a',name:'Anterior',deletedAt:'2026-10-01T12:00:00Z'},{id:'brand-b',ownerId:'owner-b',name:'Otra marca'}],products:[{id:'p-a',ownerId:'owner-a',brand:'brand-a',name:'Blusa propia',price:10.1,sizes:['S','M','L'],stockBySize:{S:2,M:0,L:4},createdAt:'2026-10-20T12:00:00Z'},{id:'p-old',ownerId:'owner-a',brand:'old-a',name:'Producto archivado',price:10.05,sizes:['S'],stockBySize:{S:2}},{id:'p-b',ownerId:'owner-b',brand:'brand-b',name:'Producto ajeno',price:900,sizes:['S'],stockBySize:{S:1}}],orders:[
  {id:'OF-1-mixed',date:'2026-10-21T12:00:00Z',items:[line('owner-a','brand-a','p-a',2,10.1),line('owner-b','brand-b','p-b',1,900)],shipping:15,total:935.2,paymentMethod:'yape',delivery:{address:'PRIVATE'},payments:[{brandId:'brand-a',status:'pendiente',amount:20.2,at:'2026-10-21T12:00:00Z'},{brandId:'brand-b',status:'recibido',amount:900,at:'2026-10-21T12:00:00Z'}],requests:[{id:'request-own',brandId:'brand-a',type:'consulta',message:'Mensaje <propio>',at:'2026-10-21T14:00:00Z',status:'pendiente'},{id:'request-other',brandId:'brand-b',type:'consulta',message:'PRIVATE REQUEST',at:'2026-10-21T14:00:00Z',status:'pendiente'}]},
  {id:'OF-2-old',date:'2026-04-01T12:00:00Z',items:[line('owner-a','old-a','p-old',1,10.05)],shipping:15,total:25.05,paymentMethod:'tarjeta'},
  {id:'OF-3-paid',date:'2026-10-01T03:00:00Z',items:[line('owner-a','brand-a','p-a',3,10.1)],shipping:15,total:45.3,paymentMethod:'plin',payments:[{brandId:'brand-a',status:'recibido',amount:30.3,at:'2026-10-01T06:00:00Z'}]},
  {id:'OF-4-other',date:'2026-10-21T13:00:00Z',items:[line('owner-b','brand-b','p-b',1,900)],shipping:15,total:915}
]};}
test('Dashboard isolates both owners and brands, separates receipts/payments/requests and preserves archived history without mutations',()=>{
  const input=source(),before=JSON.stringify(input),d=merchantDashboard(input);
  assert.equal(d.metrics.orderAmount,60.55);assert.equal(d.metrics.receivedAmount,30.3);assert.equal(d.metrics.pendingAmount,20.2);assert.equal(d.metrics.unknownPaymentCount,1);assert.equal(d.metrics.pendingRequestCount,1);assert.equal(d.metrics.orderCount,3);assert.equal(d.metrics.units,6);assert.equal(d.metrics.publishedCount,1);
  assert.equal(d.lowStock.length,1);assert.equal(d.soldOut.length,1);assert.equal(d.featured[0].soldUnits,5);assert.equal(d.featured[0].stock,6);
  assert.equal(d.orders[0].items.length,1);assert.equal(d.orders[0].payments.length,1);assert.equal(d.orders[0].requests.length,1);assert.equal(d.orders[0].shipments.length,1);
  assert.doesNotMatch(JSON.stringify(d),/owner-b|brand-b|PRIVATE|p-b/);assert.equal(JSON.stringify(input),before);
  assert.deepEqual(d.months.map(m=>m.key),['2026-05','2026-06','2026-07','2026-08','2026-09','2026-10']);
  assert.equal(d.months[4].orders,30.3);assert.equal(d.months[4].received,0);assert.equal(d.months[5].orders,20.2);assert.equal(d.months[5].received,30.3);assert.equal(d.months[0].orders,0);
  assert.throws(()=>merchantDashboard({brands:input.brands}),/cuenta/);
});
test('Cross-owner lines in an owned brand cannot inflate registered payments and price changes never rewrite receipt totals',()=>{
  const input=source();input.orders[0].items.push(line('owner-b','brand-a','foreign',1,500));input.orders[0].payments[0].amount=520.2;input.products[0].price=999;
  const d=merchantDashboard(input);assert.equal(d.metrics.orderAmount,60.55);assert.equal(d.metrics.receivedAmount,30.3);assert.equal(d.metrics.unknownPaymentCount,2);assert.equal(d.metrics.pendingAmount,0);assert.equal(d.featured[0].price,999);assert.equal(d.orders[0].subtotal,20.2);
});
test('Dashboard and drilldowns escape content, show exact monthly data and do not manufacture empty chart or activity',()=>{
  const d=merchantDashboard(source()),html=entrepreneurHome({account:{name:'<script>'},dashboard:d,...helpers});
  assert.match(html,/Marca &lt;A&gt;/);assert.match(html,/&lt;script&gt;/);assert.match(html,/S\/ 60.55/);assert.match(html,/S\/ 30.30/);assert.match(html,/Ver importes por mes/);assert.doesNotMatch(html,/Producto ajeno|PRIVATE|<script>/);
  const requests=dashboardDetail({dashboard:d,mode:'dashboard-requests',...helpers});assert.match(requests,/Mensaje &lt;propio&gt;/);assert.doesNotMatch(requests,/PRIVATE/);
  const payments=dashboardDetail({dashboard:d,mode:'dashboard-payments',...helpers});assert.match(payments,/No registrado/);assert.match(payments,/Pago recibido/);assert.match(payments,/Pago pendiente/);
  const empty=merchantDashboard({ownerId:'new-owner',now}),emptyHTML=entrepreneurHome({account:{name:'Nueva'},dashboard:empty,...helpers});
  assert.equal(empty.metrics.orderAmount,0);assert.equal(empty.activity.length,0);assert.equal(empty.metrics.receivedAmount,0);assert.match(emptyHTML,/No hay pedidos ni cobros/);assert.doesNotMatch(emptyHTML,/dashboard-bar orders-bar/);assert.match(emptyHTML,/#productos/);assert.match(emptyHTML,/#ventas/);
});
test('Marketplace dashboard reads one account, retains archived receipts, rejects user access and performs no storage writes',()=>{
  const records=new Map();let session={role:'emprendedor',account:{id:'merchant-a'}},n=0;
  const market=createMarketplace({storage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v)},getSession:()=>session,uuid:()=>`dashboard-${++n}`});
  const a=market.registerBrand({name:'Marca Tablero',city:'Trujillo',location:trujillo,category:'ropa',description:'Prendas propias.'});
  const p=market.publish({name:'Blusa Tablero',category:'blusas',style:'elegante',price:'75.20',sizes:'S, M',stock:'3',material:'Algodón',features:'Mangas cortas',reference:products[0].id,occasions:['casual']});
  session={role:'usuario',account:{id:'buyer'}};const receipt=market.placeOrder([{id:p.id,size:'M',qty:1}],{paymentMethod:'yape',delivery:{name:'Prueba',city:'Trujillo',location:trujillo,address:'Dirección de prueba'}});market.createRequest(receipt.id,{brandId:a.id,type:'consulta',message:'Consulta propia'});assert.throws(()=>market.dashboard(now),/emprendedor/);
  session={role:'emprendedor',account:{id:'merchant-b'}};assert.equal(market.dashboard(now).metrics.orderCount,0);
  session={role:'emprendedor',account:{id:'merchant-a'}};let before=records.get(MARKETPLACE_KEY),d=market.dashboard(now);assert.equal(d.metrics.orderAmount,75.2);assert.equal(d.metrics.receivedAmount,0);assert.equal(d.metrics.pendingAmount,75.2);assert.equal(d.metrics.pendingRequestCount,1);assert.equal(records.get(MARKETPLACE_KEY),before);
  market.deleteBrand(a.id,a.name);before=records.get(MARKETPLACE_KEY);d=market.dashboard(now);assert.equal(d.brand,null);assert.equal(d.metrics.publishedCount,0);assert.equal(d.metrics.orderAmount,75.2);assert.equal(d.metrics.pendingRequestCount,1);assert.equal(records.get(MARKETPLACE_KEY),before);
  records.set(MARKETPLACE_KEY,'broken');assert.throws(()=>market.dashboard(now),/leer/);
});
