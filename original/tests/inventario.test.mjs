import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { inventorySelection,inventoryPage } from '../dist/emprendedor/inventario.js';
import { publicationState,stockSummary } from '../dist/emprendedor/estado-producto.js';
import { products } from '../dist/data.js';
import { inspectCart } from '../dist/usuario/carrito.js';

const details={name:'Colección Propia',city:'Trujillo',location:trujillo,category:'ropa',description:'Marca de prueba de inventario.'};
const values={name:'Blusa Ámbar',category:'blusas',style:'elegante',material:'Algodón',features:'Manga corta',sizes:'S, M, L',stock:3,stockBySize:{S:3,M:0,L:5},price:50,reference:products[0].id,occasions:['casual']};
function fixture(){
  const records=new Map();let session={role:'emprendedor',account:{id:'owner-a'}},n=0,fail=false;
  const market=createMarketplace({storage:{getItem:key=>records.get(key)||null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}},getSession:()=>session,uuid:()=>`inventory-${++n}`});
  return {market,records,select:(id,role='emprendedor')=>session={role,account:{id}},snapshot:()=>records.get(MARKETPLACE_KEY),fail:value=>fail=value};
}
test('Inventory combines accent-insensitive search, own facets, size, status, stock and inclusive prices without mutations',()=>{
  const f=fixture(),a=f.market.registerBrand(details),p=f.market.publish(values),q=f.market.publish({...values,name:'Blusa Nube',price:80,stockBySize:{S:5,M:5,L:5}});
  f.select('owner-b');f.market.registerBrand({...details,name:'Otra Marca'});f.market.publish({...values,name:'AJENA',category:'pantalones',reference:products.find(p=>p.type==='bottom').id});
  f.select('owner-a');const own=f.market.inventory(),before=f.snapshot();
  assert.equal(own.products.length,2);assert.ok(!JSON.stringify(own).includes('AJENA'));
  const mixed={brand:a,products:[...f.market.read().products,{...p,id:'forged',ownerId:'owner-b'}]};
  const selected=inventorySelection({...mixed,filters:{query:'ambar ALGODON',category:'blusas',size:'M',stock:'low',minPrice:'50',maxPrice:'50'}});
  assert.deepEqual(selected.matches.map(p=>p.id),[p.id]);assert.deepEqual(selected.categories,['blusas']);assert.deepEqual(selected.sizes,['L','M','S']);
  assert.deepEqual(selected.metrics,{published:2,available:2,units:23,attention:1});
  assert.deepEqual(stockSummary(p),{units:8,low:['S'],empty:['M'],state:'low'});
  assert.equal(inventorySelection({...own,filters:{stock:'empty'}}).matches.length,0);
  assert.equal(inventorySelection({...own,filters:{stock:'partial'}}).matches.length,1);
  assert.equal(inventorySelection({...own,filters:{stock:'attention'}}).matches.length,1);
  assert.equal(inventorySelection({...own,filters:{sort:'price-desc'}}).rows[0].id,q.id);
  assert.ok(inventorySelection({...own,filters:{minPrice:'90',maxPrice:'50'}}).errors.maxPrice);
  assert.ok(inventorySelection({...own,filters:{minPrice:'-1'}}).errors.minPrice);
  assert.equal(inventorySelection({brand:null,products:mixed.products}).own.length,0);
  assert.equal(f.snapshot(),before);
});
test('Pagination is stable and never substitutes dates, data or foreign records; rendering escapes names',()=>{
  const brand={id:'brand-a',ownerId:'owner-a'},items=Array.from({length:26},(_,n)=>({id:`p-${n}`,brand:brand.id,ownerId:brand.ownerId,name:`Prenda ${String(n).padStart(2,'0')}`,catalogCategory:'blusas',styles:['elegante'],sizes:['M'],stockBySize:{M:4},price:n,photo:'assets/test.png'}));
  const d=inventorySelection({brand,products:items,filters:{sort:'name',page:2}});assert.equal(d.rows.length,12);assert.equal(d.rows[0].name,'Prenda 12');assert.equal(d.pages,3);
  assert.equal(inventorySelection({brand,products:items,filters:{page:100}}).rows.length,2);
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const html=inventoryPage({inventory:{brand,products:[{...items[0],name:'<script>alert(1)</script>'}]},esc,icon:()=>'',money:v=>`S/ ${v.toFixed(2)}`});
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('aria-label="Reponer'));
});
test('Pausing and retiring hide a publication from discovery, stale cart checkout and dashboard without changing stock or receipts',()=>{
  const f=fixture();f.market.registerBrand(details);const p=f.market.publish(values);
  f.select('buyer','usuario');const receipt=f.market.placeOrder([{id:p.id,size:'S',qty:1}],{intentId:'cart-inventory-1'});
  f.select('owner-a');const stock={...f.market.inventory().products[0].stockBySize};
  f.market.changePublicationStatus(p.id,'paused');
  assert.equal(f.market.read().products.length,0);assert.equal(f.market.read().pausedProducts[0].id,p.id);assert.equal(f.market.dashboard().metrics.publishedCount,0);
  assert.equal(f.market.dashboard().metrics.orderAmount,50);assert.equal(publicationState(f.market.inventory().products[0]),'paused');
  const unavailable=f.market.read().pausedProducts.map(p=>({...p,unavailable:true}));assert.ok(inspectCart([{id:p.id,size:'S',qty:1}],unavailable).errors.length);
  f.select('buyer','usuario');assert.throws(()=>f.market.placeOrder([{id:p.id,size:'S',qty:1}]),/Existencias insuficientes/);assert.deepEqual(f.market.buyerOrders()[0],receipt);
  assert.deepEqual(f.market.placeOrder([{id:p.id,size:'S',qty:1}],{intentId:'cart-inventory-1'}),receipt);
  f.select('owner-a');f.market.changePublicationStatus(p.id,'archived');assert.equal(f.market.read().archivedProducts[0].id,p.id);
  assert.equal(f.market.inventory().products.length,1);assert.throws(()=>f.market.restock(p.id,'M',2),/tu marca/);assert.throws(()=>f.market.update(p.id,values),/tu marca/);
  f.market.restoreProduct(p.id);assert.equal(publicationState(f.market.inventory().products[0]),'paused');assert.deepEqual(f.market.inventory().products[0].stockBySize,stock);
  f.market.changePublicationStatus(p.id,'active');assert.equal(f.market.read().products[0].id,p.id);assert.deepEqual(f.market.read().products[0].stockBySize,stock);
  f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],receipt);
});
test('Publication operations require ownership and active brand, are atomic on quota failure and no-op when unchanged',()=>{
  const f=fixture(),brand=f.market.registerBrand(details),p=f.market.publish(values),before=f.snapshot();
  f.market.changePublicationStatus(p.id,'active');assert.equal(f.snapshot(),before);
  f.select('owner-b');assert.deepEqual(f.market.inventory().products,[]);assert.throws(()=>f.market.changePublicationStatus(p.id,'paused'),/tu marca/);assert.equal(f.snapshot(),before);
  f.select('owner-a','usuario');assert.throws(()=>f.market.inventory(),/perfil de emprendedor/);assert.throws(()=>f.market.changePublicationStatus(p.id,'paused'),/perfil de emprendedor/);
  f.select('owner-a');assert.throws(()=>f.market.changePublicationStatus(p.id,'fake'),/válido/);assert.equal(f.snapshot(),before);
  f.fail(true);assert.throws(()=>f.market.changePublicationStatus(p.id,'archived'),/guardar/);assert.equal(f.snapshot(),before);
  f.fail(false);f.market.changePublicationStatus(p.id,'archived');const retired=f.snapshot();f.fail(true);assert.throws(()=>f.market.restoreProduct(p.id),/guardar/);assert.equal(f.snapshot(),retired);
  f.fail(false);f.market.deleteBrand(brand.id,brand.name);assert.deepEqual(f.market.inventory().products,[]);assert.throws(()=>f.market.restoreProduct(p.id),/tu marca/);
  f.market.restoreBrand(brand.id);f.market.restoreProduct(p.id);assert.equal(f.market.read().products.length,1);
});


test('Malformed publication metadata fails closed and never overwrites unreadable inventory',()=>{
  const f=fixture();f.market.registerBrand(details);const p=f.market.publish(values);
  const data=JSON.parse(f.snapshot());data.products[0].publicationStatus='invisible-inventado';f.records.set(MARKETPLACE_KEY,JSON.stringify(data));
  const invalid=f.snapshot();assert.throws(()=>f.market.inventory(),/leer las publicaciones/);assert.throws(()=>f.market.changePublicationStatus(p.id,'active'),/leer las publicaciones/);assert.equal(f.snapshot(),invalid);
});
