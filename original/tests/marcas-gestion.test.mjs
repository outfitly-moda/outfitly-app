import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace, MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { filterMerchantSales } from '../dist/emprendedor/ventas.js';
import { products } from '../dist/data.js';
import { merchantCatalogPage } from '../dist/emprendedor/catalogo.js';
import { orderSupport } from '../dist/usuario/atencion.js';

const details={name:'Marca Original',city:'Trujillo',location:trujillo,category:'ropa',description:'Colección para cada día.'};
const garment={name:'Blusa Propia',category:'blusas',style:'elegante',material:'Algodón',features:'Manga corta',sizes:'S, M',stock:3,price:50,reference:products[0].id,occasions:['casual']};
function fixture(){
  const records=new Map();let session={role:'emprendedor',account:{id:'owner-a'}},sequence=0,fail=false;
  const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}};
  const create=()=>createMarketplace({storage,getSession:()=>session,uuid:()=> 'brand-test-'+(++sequence)});
  return {market:create(),create,records,select:(id,role='emprendedor')=>{session={role,account:{id}};},fail:value=>{fail=value;},snapshot:()=>records.get(MARKETPLACE_KEY)};
}

test('Editing a brand updates its live products but keeps identities, stocks and purchase snapshots',()=>{
  const f=fixture(),b=f.market.registerBrand(details),p=f.market.publish(garment);
  f.select('buyer','usuario');const receipt=f.market.placeOrder([{id:p.id,size:'M',qty:1}]);
  f.select('owner-a');const before=f.market.read().products[0];
  const edited=f.market.updateBrand(b.id,{...details,name:'Marca Renovada',city:'Lima',location:lima,description:'Nueva descripción.'});
  assert.equal(edited.id,b.id);assert.equal(edited.ownerId,b.ownerId);
  const current=f.create().read().products[0];
  assert.equal(current.id,p.id);assert.equal(current.brand,b.id);assert.equal(current.price,p.price);
  assert.deepEqual(current.stockBySize,before.stockBySize);assert.equal(current.source.Tienda,'Marca Renovada');
  assert.equal(f.market.sales().orders[0].items[0].brandName,'Marca Original');
  f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],receipt);
});

test('Editing rejects reserved and duplicate names, invalid fields and other owners without writing',()=>{
  const f=fixture(),a=f.market.registerBrand(details);
  f.select('owner-b');const b=f.market.registerBrand({...details,name:'Otra Marca'});f.select('owner-a');
  for(const name of ['Dayana',' otra   MARCA '])assert.throws(()=>f.market.updateBrand(a.id,{...details,name}),error=>Boolean(error.fields?.name));
  const snapshot=f.snapshot();
  assert.throws(()=>f.market.updateBrand(a.id,{...details,location:null}),error=>Boolean(error.fields?.departmentCode));
  assert.throws(()=>f.market.updateBrand(b.id,details),/tu marca/);
  assert.throws(()=>f.market.deleteBrand(b.id,b.name),/tu marca/);
  assert.equal(f.snapshot(),snapshot);
  f.select('owner-a','usuario');assert.throws(()=>f.market.updateBrand(a.id,details),/perfil de emprendedor/);
});

test('Deleting removes the brand and listings from discovery, rejects purchase and preserves sales and receipts',()=>{
  const f=fixture(),b=f.market.registerBrand(details),p=f.market.publish(garment);
  f.select('buyer','usuario');const receipt=f.market.placeOrder([{id:p.id,size:'M',qty:1}]);
  f.select('owner-a');const before=f.snapshot();
  assert.throws(()=>f.market.deleteBrand(b.id,'incorrecto'),error=>Boolean(error.fields?.confirmation));assert.equal(f.snapshot(),before);
  f.market.deleteBrand(b.id,b.name);const data=f.create().read();
  assert.equal(data.brands.length,0);assert.equal(data.products.length,0);
  assert.equal(data.archivedBrands[0].id,b.id);assert.equal(data.archivedProducts[0].id,p.id);
  assert.equal(data.archivedProducts[0].stockBySize.M,2);
  assert.equal(f.market.sales().brand,null);assert.equal(f.market.sales().amount,50);assert.equal(f.market.sales().orders.length,1);
  f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],receipt);
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'M',qty:1}]),/Existencias insuficientes/);
});

test('Archived products survive unrelated writes and restore with their original IDs and stock',()=>{
  const f=fixture(),a=f.market.registerBrand(details),p=f.market.publish(garment);
  f.market.deleteBrand(a.id,a.name);
  f.select('owner-b');const b=f.market.registerBrand({...details,name:'Marca Segunda'});f.market.publish(garment);
  assert.equal(f.market.read().archivedProducts[0].id,p.id);
  assert.throws(()=>f.market.restoreBrand(a.id),/tuya/);
  f.select('owner-a');assert.equal(f.market.archivedBrands().length,1);
  const c=f.market.registerBrand({...details,name:'Nueva Colección'});
  assert.throws(()=>f.market.restoreBrand(a.id),/marca activa/);
  f.market.deleteBrand(c.id,c.name);const restored=f.market.restoreBrand(a.id);
  assert.equal(restored.id,a.id);assert.equal(restored.deletedAt,undefined);
  const current=f.create().read().products.find(item=>item.id===p.id);
  assert.equal(current.brand,a.id);assert.deepEqual(current.stockBySize,p.stockBySize);
  assert.ok(f.market.read().brands.some(item=>item.id===b.id));
});

test('Brand operations are atomic on storage failure and may be retried safely',()=>{
  const f=fixture(),b=f.market.registerBrand(details);f.market.publish(garment);
  const original=f.snapshot();f.fail(true);
  assert.throws(()=>f.market.updateBrand(b.id,{...details,name:'Editada'}),/guardar/);
  assert.throws(()=>f.market.deleteBrand(b.id,b.name),/guardar/);assert.equal(f.snapshot(),original);
  f.fail(false);f.market.deleteBrand(b.id,b.name);const archived=f.snapshot();f.fail(true);
  assert.throws(()=>f.market.restoreBrand(b.id),/guardar/);assert.equal(f.snapshot(),archived);
  f.fail(false);f.market.restoreBrand(b.id);assert.equal(f.market.read().products.length,1);
});

test('Sales stay private across accounts and can distinguish historical and active brands',()=>{
  const f=fixture(),a=f.market.registerBrand(details),p=f.market.publish(garment);
  f.select('buyer','usuario');f.market.placeOrder([{id:p.id,size:'S',qty:1}]);
  f.select('owner-a');f.market.deleteBrand(a.id,a.name);
  const b=f.market.registerBrand({...details,name:'Marca Nueva'}),q=f.market.publish({...garment,price:70});
  f.select('buyer','usuario');f.market.placeOrder([{id:q.id,size:'M',qty:1}]);
  f.select('owner-a');const sales=f.market.sales();assert.equal(sales.amount,120);assert.equal(sales.brands.length,2);
  assert.equal(filterMerchantSales(sales,{brandId:a.id}).amount,50);
  assert.equal(filterMerchantSales(sales,{brandId:b.id}).amount,70);
  f.select('other');assert.equal(f.market.sales().orders.length,0);assert.equal(f.market.archivedBrands().length,0);
});


test('Brand media and optional contacts survive reload, rename, archive and restore without changing the receipt or stock',()=>{
  const f=fixture(),b=f.market.registerBrand(details),p=f.market.publish(garment);
  f.select('buyer','usuario');const receipt=f.market.placeOrder([{id:p.id,size:'M',qty:1}]);
  f.select('owner-a');const stock=f.market.read().products[0].stockBySize;
  const image='data:image/png;base64,aGVsbG8=';
  const saved=f.market.updateBrand(b.id,{...details,logo:image,cover:image,instagram:'https://www.instagram.com/mi.marca/',whatsapp:'+51 999 888 777'});
  assert.equal(saved.instagram,'@mi.marca');assert.equal(saved.whatsapp,'+51999888777');
  const reloaded=f.create().read().brands[0];assert.equal(reloaded.logo,image);assert.equal(reloaded.cover,image);
  f.market.updateBrand(b.id,{...details,name:'Renovada'});assert.equal(f.market.read().brands[0].logo,image);
  f.market.deleteBrand(b.id,'Renovada');f.market.restoreBrand(b.id);
  assert.equal(f.market.read().brands[0].instagram,'@mi.marca');assert.deepEqual(f.market.read().products[0].stockBySize,stock);
  f.market.updateBrand(b.id,{...details,logo:'',cover:'',instagram:'',whatsapp:''});
  assert.equal(f.market.read().brands[0].logo,'');assert.equal(f.market.read().brands[0].whatsapp,'');
  f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],receipt);
});

test('Invalid brand images and contact links reject the entire edit and storage failure preserves existing identity',()=>{
  const f=fixture(),b=f.market.registerBrand(details),before=f.snapshot();
  for(const patch of [{logo:'https://site.test/logo.jpg'},{cover:'data:image/svg+xml;base64,abc'},{logo:'data:image/png;base64,'+'a'.repeat(1400000)},{instagram:'javascript:alert(1)'},{instagram:'https://instagram.com.evil.test/name'},{instagram:'@foo..bar'},{whatsapp:'123'},{whatsapp:'+51 <script>'},{logo:null}]){
    assert.throws(()=>f.market.updateBrand(b.id,{...details,...patch}),error=>Boolean(error.fields));assert.equal(f.snapshot(),before);
  }
  f.fail(true);assert.throws(()=>f.market.updateBrand(b.id,{...details,instagram:'@propia'}),/guardar/);assert.equal(f.snapshot(),before);
  f.fail(false);f.select('other');assert.throws(()=>f.market.updateBrand(b.id,{...details,instagram:'@otra'}),/tu marca/);assert.equal(f.snapshot(),before);
});


test('The brand preview contains only its own products and order contact shows only purchased brands',()=>{
  const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const brand={id:'brand-a',...details,name:'<Mi marca>'};
  const html=merchantCatalogPage({section:'mi-marca',brand,products:[{id:'a',brand:'brand-a',name:'Propia',photo:'own.jpg'},{id:'b',brand:'brand-b',name:'Otra cuenta',photo:'private.jpg'}],esc,icon:()=>'',card:()=>''});
  assert.ok(html.includes('own.jpg'));assert.ok(!html.includes('private.jpg'));assert.ok(html.includes('&lt;Mi marca&gt;'));
  const empty=merchantCatalogPage({section:'mi-marca',brand:null,products:[{brand:'brand-b',photo:'private.jpg'}],esc,icon:()=>'',card:()=>''});assert.ok(!empty.includes('private.jpg'));
  const order={id:'order-test',items:[{brandId:'brand-a',brandName:'Nombre histórico',amount:50,qty:1,unitPrice:50}]};
  const support=orderSupport({order,mode:'order-contact',esc,storeBrands:[{id:'brand-a',instagram:'@propia'},{id:'brand-b',instagram:'@otra'}]});
  assert.ok(support.includes('@propia'));assert.ok(support.includes('Nombre histórico'));assert.ok(!support.includes('@otra'));
});
