import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace, MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { products, money } from '../dist/data.js';
import { merchantCatalogPage } from '../dist/emprendedor/catalogo.js';
import { merchantSalesPage, filterMerchantSales } from '../dist/emprendedor/ventas.js';
import { publicationValues } from '../dist/emprendedor/editor.js';
const brand={name:'Aurora Comercio',city:'Trujillo',location:trujillo,category:'ropa',description:'Prendas versátiles.'};
const values={name:'Blusa Aurora',category:'blusas',style:'elegante',price:'59.90',sizes:'S, M, L',stock:'5',material:'Algodón',features:'Corte recto\nManga corta',reference:products[0].id,occasions:['casual','trabajo']};
const esc=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fixture() {
  const records=new Map();let session={role:'emprendedor',account:{id:'cuenta-a'}},sequence=0,fail=false;
  const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}};
  const market=createMarketplace({storage,getSession:()=>session,uuid:()=> 'comercio-'+(++sequence)});
  return {records,storage,market,setUser:(id,role='emprendedor')=>{session={role,account:{id}};},failWrite:value=>{fail=value;}};
}

test('Publications belong to the women collection, preserve legacy records and reject another audience without writes',()=>{
  const f=fixture();f.market.registerBrand(brand);
  const p=f.market.publish(values);
  assert.equal(p.audience,'women');
  assert.equal(f.market.read().products[0].audience,'women');
  const before=f.records.get(MARKETPLACE_KEY);
  assert.throws(()=>f.market.publish({...values,audience:'men'}),/para mujeres/);
  assert.throws(()=>f.market.update(p.id,{...values,audience:'men'}),/para mujeres/);
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
  const old=JSON.parse(before);delete old.products[0].audience;
  f.records.set(MARKETPLACE_KEY,JSON.stringify(old));
  const legacy=f.market.read().products[0];
  assert.equal(legacy.audience,'women');assert.equal(legacy.id,p.id);
  assert.deepEqual(legacy.stockBySize,p.stockBySize);
  assert.equal(JSON.parse(f.records.get(MARKETPLACE_KEY)).products[0].audience,undefined);
});

test('Redistributing reference products preserves stock by product ID and historical order brand snapshots',()=>{
  const f=fixture();f.setUser('compradora-historica','usuario');
  const p=products[0],size=p.sizes[0];
  f.market.placeOrder([{id:p.id,size,qty:1}]);
  const stored=JSON.parse(f.records.get(MARKETPLACE_KEY));
  stored.orders[0].items[0].brandId='artemisa';stored.orders[0].items[0].brandName='Artemisa';
  delete stored.orders[0].shipments; // This fixture represents a receipt saved before tracking existed.
  f.records.set(MARKETPLACE_KEY,JSON.stringify(stored));
  const before=f.records.get(MARKETPLACE_KEY),receipt=f.market.buyerOrders()[0];
  assert.equal(receipt.items[0].brandId,'artemisa');assert.equal(receipt.items[0].brandName,'Artemisa');
  const current=f.market.referenceProducts().find(item=>item.id===p.id);
  assert.equal(current.brand,'yosa-boutique');assert.equal(current.stockBySize[size],p.stockBySize[size]-1);
  assert.equal(f.records.get(MARKETPLACE_KEY),before);
  const legacyProduct=f.market.referenceProducts().find(item=>item.id==='p1');
  const newReceipt=f.market.placeOrder([{id:legacyProduct.id,size:legacyProduct.sizes[0],qty:1}]);
  assert.equal(newReceipt.items[0].brandName,'Yosana');assert.equal(newReceipt.items[0].brandId,'yosa-boutique');
});
test('Registration carries independent per-size quantities and identifies the invalid field without publishing',()=>{
  const f=fixture();f.market.registerBrand(brand);
  const fields=new Map(Object.entries({...values,occasion:'casual','stock-S':'1','stock-M':'2','stock-L':'0'}));
  fields.getAll=name=>name==='occasion'?['casual']:[];
  const entered=publicationValues(null,fields),p=f.market.publish(entered);
  assert.deepEqual(p.stockBySize,{S:1,M:2,L:0});
  const original=f.records.get(MARKETPLACE_KEY);
  for(const [field,patch] of [['name',{name:''}],['price',{price:'-1'}],['sizes',{sizes:'M, M'}],['stock-M',{stockBySize:{S:1,M:-1,L:0}}],['reference',{reference:''}],['occasion',{occasions:[]}]]) {
    assert.throws(()=>f.market.publish({...entered,...patch}),error=>Boolean(error.fields?.[field]));
    assert.equal(f.records.get(MARKETPLACE_KEY),original);
  }
});

test('Sales filters use inclusive Lima calendar days, preserve source data and exclude shipping from totals',()=>{
  const line={name:'Camisa Índigo',size:'M',qty:2,unitPrice:20.10,amount:40.20};
  const sales={brand:{id:'a',name:'Marca A'},amount:120.60,units:6,orders:[
    {id:'OF-1-today',date:'2026-10-19T17:00:00Z',items:[line],subtotal:40.20,shipping:15},
    {id:'OF-2-boundary',date:'2026-10-13T05:00:00Z',items:[line],subtotal:40.20,shipping:15},
    {id:'OF-3-earlier',date:'2026-10-13T04:59:59Z',items:[line],subtotal:40.20,shipping:15},
  ]};
  const snapshot=JSON.stringify(sales),now=Date.parse('2026-10-19T18:00:00Z');
  const week=filterMerchantSales(sales,{period:'7'},now);
  assert.deepEqual(week.orders.map(o=>o.id),['OF-1-today','OF-2-boundary']);
  assert.equal(week.amount,80.40);assert.equal(week.units,4);
  assert.equal(filterMerchantSales(sales,{query:'camisa indigo'},now).orders.length,3);
  assert.equal(filterMerchantSales(sales,{query:'OF-2'},now).orders.length,1);
  assert.equal(filterMerchantSales(sales,{query:'inexistente'},now).amount,0);
  assert.equal(filterMerchantSales(sales,{period:'30'},now).orders.length,3);
  assert.equal(JSON.stringify(sales),snapshot);
});

test('Editing retains stable identity and owner while updating information, prices and stock by size',()=>{
  const f=fixture();const b=f.market.registerBrand(brand),p=f.market.publish(values);
  f.market.update(p.id,{...values,name:'Blusa renovada',price:'65.55',sizes:'S, M, XL',stock:'3',stockBySize:{S:'1',M:'0',L:'9'}});
  const edited=f.market.read().products[0];
  assert.equal(edited.id,p.id);assert.equal(edited.ownerId,'cuenta-a');assert.equal(edited.brand,b.id);assert.equal(edited.createdAt,p.createdAt);
  assert.equal(edited.name,'Blusa renovada');assert.equal(edited.price,65.55);assert.equal(edited.source.Precio,65.55);
  assert.deepEqual(edited.stockBySize,{S:1,M:0,XL:3});assert.equal(edited.stock,4);assert.equal(edited.photo,p.photo);
  f.market.update(p.id,{...values,reference:'',stockBySize:{S:0,M:2,L:3}});
  assert.equal(f.market.read().products[0].photo,p.photo);
});
test('Ownership and profile checks apply to editing and replenishment, including reference products',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish(values);
  f.setUser('cuenta-b');f.market.registerBrand({...brand,name:'Otra marca'});
  for(const id of [p.id,products[0].id,'pub-no-existe']) {
    assert.throws(()=>f.market.update(id,values),/tu marca/);
    assert.throws(()=>f.market.restock(id,'S',1),/tu marca/);
  }
  f.setUser('cuenta-a','usuario');
  assert.throws(()=>f.market.update(p.id,values),/perfil de emprendedor/);
  assert.throws(()=>f.market.restock(p.id,'S',1),/perfil de emprendedor/);
  assert.equal(f.market.read().products[0].price,59.90);
});
test('Editing rejects negative and fractional stock, invalid prices and incompatible images without changing records',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish(values),original=f.records.get(MARKETPLACE_KEY);
  for(const patch of [{stockBySize:{S:-1}},{stockBySize:{S:1.2}},{stockBySize:{S:''}},{stockBySize:{S:1000}},{price:-1},{price:1.005},{sizes:'S, S'},{category:'sandalias'}]) {
    assert.throws(()=>f.market.update(p.id,{...values,...patch}));
    assert.equal(f.records.get(MARKETPLACE_KEY),original);
  }
});
test('Replenishment adds only to the selected size and rejects non-positive values and stock overflow',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish({...values,stock:0});
  f.market.restock(p.id,'M','7');assert.deepEqual(f.market.read().products[0].stockBySize,{S:0,M:7,L:0});
  for(const quantity of [-1,0,'',null,'NaN','Infinity',1.5,1000]) assert.throws(()=>f.market.restock(p.id,'M',quantity));
  assert.throws(()=>f.market.restock(p.id,'XS',1),/talla/);
  f.market.restock(p.id,'M',992);assert.equal(f.market.read().products[0].stockBySize.M,999);
  assert.throws(()=>f.market.restock(p.id,'M',1),/999/);
});
test('Mixed-brand orders preserve purchase snapshots, separate shipping and expose only each merchant lines',()=>{
  const f=fixture();const a=f.market.registerBrand(brand),p=f.market.publish(values);
  f.setUser('cuenta-b');const b=f.market.registerBrand({...brand,name:'Marca B'}),q=f.market.publish({...values,name:'Prenda B',price:'20.10'});
  f.setUser('comprador','usuario');
  const order=f.market.placeOrder([{id:p.id,size:'M',qty:2},{id:q.id,size:'S',qty:1},{id:products[0].id,size:products[0].sizes[0],qty:1}]);
  assert.equal(order.shipping,15);assert.equal(order.subtotal,119.80+20.10+products[0].price);
  assert.equal(Math.round(order.total*100),Math.round(order.subtotal*100)+1500);
  assert.equal(f.market.buyerOrders()[0].id,order.id);
  assert.equal(f.market.read().products.find(item=>item.id===p.id).stockBySize.M,3);
  f.setUser('cuenta-a');const sales=f.market.sales();
  assert.equal(sales.brand.id,a.id);assert.equal(sales.amount,119.80);assert.equal(sales.units,2);
  assert.equal(sales.orders[0].items.length,1);assert.equal(sales.orders[0].shipping,15);
  f.market.update(p.id,{...values,name:'Nombre nuevo',price:99,stockBySize:{S:5,M:3,L:5}});
  assert.equal(f.market.sales().orders[0].items[0].name,'Blusa Aurora');assert.equal(f.market.sales().amount,119.80);
  f.setUser('cuenta-b');assert.equal(f.market.sales().brand.id,b.id);assert.equal(f.market.sales().amount,20.10);
  assert.ok(f.market.sales().orders[0].items.every(line=>line.ownerId==='cuenta-b'));
  f.setUser('otro-comprador','usuario');assert.deepEqual(f.market.buyerOrders(),[]);
});
test('Order stock checks aggregate duplicate lines and prevent partial orders and negative inventory',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish({...values,stock:2});
  const q=f.market.publish({...values,name:'Agotada',stock:0});f.setUser('comprador','usuario');
  const original=f.records.get(MARKETPLACE_KEY);
  for(const cart of [[{id:p.id,size:'M',qty:2},{id:p.id,size:'M',qty:1}],[{id:p.id,size:'M',qty:1},{id:q.id,size:'M',qty:1}],[{id:p.id,size:'XS',qty:1}],[{id:p.id,size:'M',qty:-1}]]) {
    assert.throws(()=>f.market.placeOrder(cart));assert.equal(f.records.get(MARKETPLACE_KEY),original);
  }
  const order=f.market.placeOrder([{id:p.id,size:'M',qty:1},{id:p.id,size:'M',qty:1}]);
  assert.equal(order.items.length,1);assert.equal(order.items[0].qty,2);
  assert.equal(f.market.read().products[0].stockBySize.M,0);
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'M',qty:1}]),/Existencias insuficientes/);
});
test('Stock and receipts commit atomically; write failure preserves both and allows retry',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish(values);f.setUser('comprador','usuario');
  const original=f.records.get(MARKETPLACE_KEY);f.failWrite(true);
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'M',qty:1}]),/almacenamiento/);
  assert.equal(f.records.get(MARKETPLACE_KEY),original);assert.deepEqual(f.market.buyerOrders(),[]);
  f.failWrite(false);f.market.placeOrder([{id:p.id,size:'M',qty:1}]);
  assert.equal(f.market.read().products[0].stockBySize.M,4);assert.equal(f.market.buyerOrders().length,1);
});
test('Legacy marketplace remains readable; empty sales, corrupted receipts and wrong roles are explicit',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish({...values,price:0});
  const legacy=JSON.parse(f.records.get(MARKETPLACE_KEY));delete legacy.orders;f.records.set(MARKETPLACE_KEY,JSON.stringify(legacy));
  assert.deepEqual(f.market.sales().orders,[]);assert.throws(()=>f.market.placeOrder([{id:p.id,size:'S',qty:1}]),/como usuario/);
  f.setUser('comprador','usuario');assert.throws(()=>f.market.sales(),/perfil de emprendedor/);
  const free=f.market.placeOrder([{id:p.id,size:'S',qty:1}]);assert.equal(free.total,0);assert.equal(free.shipping,0);
  const corrupted=JSON.parse(f.records.get(MARKETPLACE_KEY));corrupted.orders[0].items[0].qty=-1;f.records.set(MARKETPLACE_KEY,JSON.stringify(corrupted));
  assert.throws(()=>f.market.read(),/leer las publicaciones/);
});
test('Entrepreneurs without a brand can see empty inventory, registration and the sales panel without other stores data',()=>{
  const f=fixture();f.market.registerBrand(brand);const published=f.market.publish(values);
  const all=[...products,...f.market.read().products];
  f.setUser('sin-marca');
  for(const section of ['productos','registrar-producto']) {
    const page=merchantCatalogPage({section,brand:null,products:all,esc,icon:()=>'',card:()=>''});
    assert.ok(page.includes('Registrar producto'));
    assert.ok(!page.includes('Primero registra tu marca.'));
    assert.ok(!page.includes(published.id));
    if(section==='productos') { assert.ok(page.includes('Productos publicados'));assert.ok(page.includes('Tu colección empieza con una prenda.')); }
    else assert.ok(page.includes('id="publication-form"'));
  }
  const sales=f.market.sales(),page=merchantSalesPage({sales,esc,icon:()=>'',money});
  assert.deepEqual(sales.orders,[]);
  for(const text of ['Importe de pedidos','Cobros registrados','Pagos pendientes','Historial de ventas','Aplicar filtros','Tu primera venta está por llegar.']) assert.ok(page.includes(text));
  assert.ok(!page.includes('Primero registra tu marca.'));
  assert.throws(()=>f.market.publish(values),/Registra tu marca antes de publicar/);
});

test('Management lists exclusively the current brand and sales HTML escapes purchase snapshots',()=>{
  const f=fixture();const a=f.market.registerBrand(brand),p=f.market.publish(values);
  f.setUser('cuenta-b');f.market.registerBrand({...brand,name:'Marca B'});const q=f.market.publish({...values,name:'Prenda oculta'});
  const page=merchantCatalogPage({section:'productos',brand:a,products:[...products,...f.market.read().products],esc,icon:()=>'',card:()=>''});
  assert.ok(page.includes(p.id));assert.ok(!page.includes(q.id));assert.ok(!page.includes('Prenda oculta'));assert.ok(page.includes('Reponer stock'));
  const html=merchantSalesPage({sales:{brand:a,amount:10,units:1,orders:[{id:'OF-123-test',date:new Date().toISOString(),shipping:15,subtotal:10,items:[{name:'<script>',size:'S',qty:1,unitPrice:10,amount:10}]}]},esc,icon:()=>'',money});
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('Envío total del pedido'));
});

test('Order retries with the same buyer and cart intent reuse the saved receipt without another stock decrement',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish({...values,stock:1});f.setUser('ana','usuario');
  const cart=[{id:p.id,size:'M',qty:1}],options={intentId:'cart-retry',paymentMethod:'yape'};
  const first=f.market.placeOrder(cart,options),second=f.market.placeOrder(cart,options);
  assert.equal(first.id,second.id);assert.equal(f.market.buyerOrders().length,1);assert.equal(f.market.read().products[0].stockBySize.M,0);
  assert.equal(first.paymentMethod,'yape');assert.equal(first.status,'confirmado');
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'M',qty:2}],options),/otras prendas/);
  assert.throws(()=>f.market.placeOrder(cart,{intentId:'cart-new',paymentMethod:''}),/medio de pago/);
  f.setUser('otro','usuario');assert.throws(()=>f.market.placeOrder(cart,options),/Existencias/);
});

test('Reference catalogue inventory is discounted durably, remains independent of canonical source and blocks overselling',()=>{
  const f=fixture();f.setUser('ana','usuario');const p=products[0],size=p.sizes[0],before=p.stockBySize[size];
  f.market.placeOrder([{id:p.id,size,qty:before}],{paymentMethod:'tarjeta',intentId:'cart-reference'});
  assert.equal(f.market.referenceProducts().find(item=>item.id===p.id).stockBySize[size],0);
  assert.equal(p.stockBySize[size],before);
  assert.throws(()=>f.market.placeOrder([{id:p.id,size,qty:1}],{paymentMethod:'efectivo',intentId:'cart-other'}),/Existencias insuficientes/);
  const last=f.market.read().orders[0];assert.equal(last.paymentMethod,'tarjeta');assert.equal(last.items[0].brandName,p.source.Tienda);
});

test('Expanded footwear stock and receipts survive reload while previous purchases stay intact',()=>{
  const f=fixture();f.setUser('ana','usuario');
  const original=products[0],shoe=products.find(p=>p.id==='demo-100001');
  const first=f.market.placeOrder([{id:original.id,size:'S',qty:1}]);
  const afterFirst=f.market.referenceProducts().find(p=>p.id===original.id).stockBySize.S;
  const second=f.market.placeOrder([{id:shoe.id,size:'38',qty:1}],{paymentMethod:'yape',intentId:'cart-new-shoes'});
  assert.equal(second.items[0].brandName,'Dayana');
  assert.equal(second.items[0].unitPrice,79.90);
  const reloaded=createMarketplace({storage:f.storage,getSession:()=>({role:'usuario',account:{id:'ana'}})});
  assert.ok(reloaded.buyerOrders().some(order=>order.id===first.id));
  assert.ok(reloaded.buyerOrders().some(order=>order.id===second.id));
  assert.equal(reloaded.referenceProducts().find(p=>p.id===shoe.id).stockBySize['38'],shoe.stockBySize['38']-1);
  assert.equal(reloaded.referenceProducts().find(p=>p.id===original.id).stockBySize.S,afterFirst);
});

test('Invalid payment, malformed stock overrides and failed writes never create a confirmation or reduce stock',()=>{
  const f=fixture();f.setUser('ana','usuario');const p=products[0],cart=[{id:p.id,size:p.sizes[0],qty:1}];
  assert.throws(()=>f.market.placeOrder(cart,{paymentMethod:'invalid'}),/medio de pago/);assert.equal(f.market.buyerOrders().length,0);
  f.failWrite(true);assert.throws(()=>f.market.placeOrder(cart,{paymentMethod:'yape',intentId:'cart-fail'}),/guardar/);
  assert.equal(f.market.buyerOrders().length,0);assert.equal(f.market.referenceProducts()[0].stockBySize[p.sizes[0]],p.stockBySize[p.sizes[0]]);
  f.failWrite(false);f.records.set(MARKETPLACE_KEY,JSON.stringify({brands:[],products:[],stockOverrides:{[p.id]:{[p.sizes[0]]:-1}}}));
  assert.throws(()=>f.market.read(),/leer/);
});
