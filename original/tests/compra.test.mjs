import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { paymentMethods, validateCheckout, selectOutfitItems, purchaseSummary, recoverPurchasedCart } from '../dist/usuario/compra.js';
import { userOrdersPage, userOrderDetail } from '../dist/usuario/pedidos.js';
import { photoForPiece, ownOutfitPreview } from '../dist/usuario/outfits-anteriores.js';
import { products, money, recommend } from '../dist/data.js';
const details={name:'Ana',city:'Trujillo',location:trujillo,address:'Av. Universidad 123',paymentMethod:'yape'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

test('Initial closet photos resolve for existing saved pieces while preserving uploaded photos and catalog data',()=>{
  const ids=['c-p1','c-p2','c-p5','c-p7','c-p4','c-p11'];
  const paths=ids.map(id=>photoForPiece({id,owned:true}));
  assert.equal(new Set(paths).size,6);
  for(const path of paths)assert.match(path,/^assets\/closet\/[a-z-]+\.jpg$/);
  for(const id of ids) {
    const piece={id,owned:true,photo:'data:image/jpeg;base64,YWJj'};
    assert.equal(photoForPiece(piece),piece.photo);
    assert.equal(photoForPiece({id,owned:false}),undefined);
  }
  assert.equal(photoForPiece({id:'c-nueva',owned:true}),undefined);
  assert.equal(photoForPiece({id:'c-otra',owned:true,photo:'foto-personal'}),'foto-personal');
  assert.equal(photoForPiece({id:'c-p1',photo:'assets/catalogo/original.png'}),'assets/catalogo/original.png');
});

test('Historical owned outfits remain readable without reactivating creation, editing or purchase actions',()=>{
  const look={id:'look-own',source:'closet',items:[{id:'c-p1',owned:true,name:'Camisa <propia>'}]};
  const before=JSON.stringify(look);
  const html=ownOutfitPreview(look,{esc,visual:piece=>`<img src="${photoForPiece(piece)}" alt="">`});
  assert.ok(html.includes('Camisa &lt;propia&gt;'));
  assert.ok(html.includes('assets/closet/camisa-lino.jpg'));
  assert.ok(!/href=|data-action=|<form|<button|<input/.test(html));
  assert.equal(JSON.stringify(look),before);
});

test('A payment selection and valid delivery fields are required, without financial data',()=>{
  for(const paymentMethod of Object.keys(paymentMethods))assert.deepEqual(validateCheckout({...details,paymentMethod}),{...details,paymentMethod});
  for(const patch of [{paymentMethod:''},{paymentMethod:'unknown'},{name:''},{address:''},{location:{...trujillo,country:'XX'}},{name:'x'.repeat(81)},{address:'x'.repeat(161)}])assert.throws(()=>validateCheckout({...details,...patch}));
  assert.deepEqual(Object.keys(validateCheckout({...details,cardNumber:'not used'})).sort(),['address','city','location','name','paymentMethod']);
});
test('The buyer can select individual outfit pieces, while empty, duplicate and foreign IDs are rejected',()=>{
  const items=products.slice(0,3);
  assert.deepEqual(selectOutfitItems(items,[items[1].id]),[items[1]]);
  for(const ids of [[],[items[0].id,items[0].id],['no-existe'],null])assert.throws(()=>selectOutfitItems(items,ids));
});
test('Cart summaries calculate each quantity, totals and shipping in cents, including zero prices',()=>{
  const pool=[{...products[0],price:30.10},{...products[1],price:40.20}];
  const summary=purchaseSummary([{id:pool[0].id,size:pool[0].sizes[0],qty:2},{id:pool[1].id,size:pool[1].sizes[0],qty:1}],pool);
  assert.equal(summary.subtotal,100.40);assert.equal(summary.shipping,15);assert.equal(summary.total,115.40);
  assert.equal(summary.items[0].amount,60.20);
  const free=purchaseSummary([{id:pool[0].id,size:pool[0].sizes[0],qty:1}],[{...pool[0],price:0}]);assert.equal(free.total,0);
  for(const cart of [[],[{id:'no-existe',size:'M',qty:1}],[{id:pool[0].id,size:'M',qty:-1}],[{id:pool[0].id,size:'M',qty:21}]])assert.throws(()=>purchaseSummary(cart,pool));
});
test('A durable receipt clears a stale cart after a failed private cache save, only for that buyer and intent',()=>{
  const state={cart:[{id:'pub-uno',size:'M',qty:1}],cartIntent:'cart-uno'};
  assert.deepEqual(recoverPurchasedCart(state,[{intentId:'cart-uno',buyerId:'ana'}],'ana'),{cart:[],cartIntent:null});
  assert.deepEqual(recoverPurchasedCart(state,[{intentId:'cart-uno',buyerId:'otra'}],'ana'),state);
  assert.deepEqual(recoverPurchasedCart(state,[{intentId:'cart-otro',buyerId:'ana'}],'ana'),state);
});
test('Owned clothes can generate an outfit without asking for purchase sizes or a budget',()=>{
  const pool=[{id:'own-top',owned:true,type:'top',price:0,styles:['minimalista'],occasions:['casual']},{id:'own-bottom',owned:true,type:'bottom',price:0,styles:['minimalista'],occasions:['casual']}];
  const result=recommend(pool,{occasion:'casual',style:'minimalista'});
  assert.equal(result.valid,true);assert.equal(result.total,0);assert.equal(result.selectedSizes['own-top'],'');
});
test('History renders purchased line snapshots, quantities, shipping, method and legacy orders safely',()=>{
  const date=new Date().toISOString(),orders=[{id:'OF-123-test',date,total:35,subtotal:20,shipping:15,paymentMethod:'plin',items:[{name:'<script>',brandName:'Aurora',brandId:'marca-test',size:'M',qty:2,unitPrice:10,amount:20}]},{id:'OF-122-antiguo',date,total:40}];
  const context={esc,money,icon:()=>'',brandName:()=>''};
  const html=(userOrdersPage({...context,orders})+orders.map(order=>userOrderDetail({...context,order})).join('')).replace(/\u00a0/g,' ');
  for(const expected of ['&lt;script&gt;','Aurora','Cantidad','S/ 20.00','S/ 15.00','Plin','no está disponible'])assert.ok(html.includes(expected),expected);
  assert.ok(!html.includes('<script>'));
});
