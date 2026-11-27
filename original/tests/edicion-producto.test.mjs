import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { productEditValues,productEditChanges,editingRevision,removedProductVariants } from '../dist/emprendedor/edicion-datos.js';
import { editProductPage } from '../dist/emprendedor/edicion.js';
import { catalogProducts } from '../dist/catalogo/fichas.js';
import { routeAccess } from '../dist/auth/navegacion.js';
import { inspectCart } from '../dist/usuario/carrito.js';

const ref=catalogProducts.find(p=>p.catalogCategory==='blusas');
const values={name:'Blusa Rubí',price:89.90,category:'blusas',style:'elegante',material:'Satín',features:'Manga larga',description:'Descripción guardada',sizes:'S, M',colors:'Borgoña, Negro',stock:0,variants:[{size:'S',color:'Borgoña',stock:2},{size:'M',color:'Borgoña',stock:1},{size:'S',color:'Negro',stock:0},{size:'M',color:'Negro',stock:3}],photos:[ref.photo],occasions:['casual','trabajo']};
function fixture(){const records=new Map();let session={role:'emprendedor',account:{id:'owner-a'}},n=0,fail=false;const market=createMarketplace({getSession:()=>session,uuid:()=>`edit-${++n}`,storage:{getItem:key=>records.get(key)||null,setItem:(key,value)=>{if(fail)throw Error('quota');records.set(key,value);}}});const brand=market.registerBrand({name:'Taller Edición',city:'Trujillo',location:trujillo,category:'ropa',description:'Colección de prueba'});return {market,brand,select:(id,role='emprendedor')=>session={role,account:{id}},fail:v=>fail=v,snapshot:()=>records.get(MARKETPLACE_KEY)};}
const editValues=p=>({...productEditValues(p),expectedRevision:editingRevision(p)});

test('Editing keeps identity, brand, variants, gallery, stock and historical receipts while changing current name/price',()=>{
 const f=fixture(),p=f.market.publish(values);f.select('buyer','usuario');const order=f.market.placeOrder([{id:p.id,size:'M',color:'Borgoña',qty:1}],{intentId:'cart-edit'});f.select('owner-a');const before=f.market.inventory().products[0];
 const changed=f.market.update(p.id,{...editValues(before),name:'Blusa actualizada',price:'94.90'});assert.equal(changed.id,p.id);assert.equal(changed.ownerId,p.ownerId);assert.equal(changed.brand,p.brand);assert.deepEqual(changed.variants,before.variants);assert.deepEqual(changed.photos,before.photos);assert.deepEqual(changed.stockBySize,before.stockBySize);assert.equal(f.market.inventory().products.length,1);
 f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],order);assert.equal(order.items[0].name,'Blusa Rubí');assert.equal(order.items[0].unitPrice,89.90);assert.deepEqual(f.market.placeOrder([{id:p.id,size:'M',color:'Borgoña',qty:1}],{intentId:'cart-edit'}),order);
});
test('No-op edits and restored fields do not write or change timestamps, including legacy single-colour records',()=>{
 const f=fixture(),p=f.market.publish(values),before=f.snapshot();const noChange={...editValues(p),price:'89.900',features:' Manga larga \n',occasions:['trabajo','casual']};
 assert.equal(productEditChanges(p,noChange).length,0);f.market.update(p.id,noChange);assert.equal(f.snapshot(),before);
 const legacy=f.market.publish({...values,variants:undefined,photos:undefined,reference:ref.id,stock:2});const old=f.snapshot();f.market.update(legacy.id,editValues(legacy));assert.equal(f.snapshot(),old);assert.equal(f.market.inventory().products.find(p=>p.id===legacy.id).variants,undefined);
});
test('Stale editor snapshots cannot overwrite a sale, restock, edit, pause or retire; another product changing does not block editing',()=>{
 for(const operation of ['sale','restock','update','pause','retire']){
  const f=fixture(),p=f.market.publish(values),initial=editValues(p);
  if(operation==='sale'){f.select('buyer','usuario');f.market.placeOrder([{id:p.id,size:'S',color:'Borgoña',qty:1}]);f.select('owner-a');}
  if(operation==='restock')f.market.restock(p.id,'M',2,'Negro');
  if(operation==='update')f.market.update(p.id,{...initial,price:99.90});
  if(operation==='pause')f.market.changePublicationStatus(p.id,'paused');
  if(operation==='retire')f.market.changePublicationStatus(p.id,'archived');
  const before=f.snapshot();assert.throws(()=>f.market.update(p.id,{...initial,name:'Edición antigua'}),operation==='retire'?/tu marca/:/cambió/);assert.equal(f.snapshot(),before);
 }
 const f=fixture(),p=f.market.publish(values);f.market.publish({...values,name:'Otra prenda'});assert.equal(f.market.update(p.id,{...editValues(p),name:'Cambio propio'}).name,'Cambio propio');
});
test('Variant removal is explicit and scoped to the original revision; it never rewrites sold size/colour snapshots',()=>{
 const f=fixture(),p=f.market.publish(values);f.select('buyer','usuario');const order=f.market.placeOrder([{id:p.id,size:'M',color:'Negro',qty:1}]);f.select('owner-a');const current=f.market.inventory().products[0],input={...editValues(current),sizes:'S',variants:current.variants.filter(v=>v.size==='S')};const before=f.snapshot();
 assert.equal(removedProductVariants(current,input).length,2);assert.throws(()=>f.market.update(p.id,input),/Confirma/);assert.equal(f.snapshot(),before);
 f.market.update(p.id,{...input,confirmVariantRemoval:true});assert.deepEqual(f.market.inventory().products[0].sizes,['S']);
 f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],order);assert.ok(!inspectCart([{id:p.id,size:'M',color:'Negro',qty:1}],f.market.read().products).valid);
});
test('Photo order/replacement and all editable fields persist together; failed or invalid saves leave every record intact',()=>{
 const f=fixture(),p=f.market.publish(values),photo2='data:image/png;base64,AAAA',photo3='data:image/webp;base64,AQID';
 const update={...editValues(p),description:'Nueva descripción',material:'Algodón',features:'Corte femenino\nManga corta',style:'casual',occasions:['casual'],photos:[photo2,ref.photo,photo3]};
 const before=f.snapshot();f.fail(true);assert.throws(()=>f.market.update(p.id,update),/guardar/);assert.equal(f.snapshot(),before);f.fail(false);
 for(const patch of [{price:-1},{price:1.005},{photos:[]},{variants:values.variants.map((v,i)=>i?v:{...v,stock:-1})}]){assert.throws(()=>f.market.update(p.id,{...update,...patch}));assert.equal(f.snapshot(),before);}
 const changed=f.market.update(p.id,update);assert.equal(changed.photo,photo2);assert.deepEqual(f.market.inventory().products[0].photos,[photo2,ref.photo,photo3]);assert.deepEqual(changed.variants,p.variants);assert.equal(changed.styles[0],'casual');assert.equal(changed.description,'Nueva descripción');
 const current=f.market.inventory().products[0];f.market.update(p.id,{...editValues(current),photos:[photo3,photo2,ref.photo]});assert.equal(f.market.read().products[0].photo,photo3);
});
test('Ownership, active brand and visibility checks remain enforced for the editor and service',()=>{
 const f=fixture(),p=f.market.publish(values);f.select('other');assert.throws(()=>f.market.update(p.id,editValues(p)),/tu marca/);f.select('owner-a','usuario');assert.throws(()=>f.market.update(p.id,editValues(p)),/emprendedor/);f.select('owner-a');f.market.deleteBrand(f.brand.id,f.brand.name);assert.throws(()=>f.market.update(p.id,editValues(p)),/tu marca/);
 const url='editar-producto/'+p.id;assert.equal(routeAccess(url,null).redirect,'ingresar-emprendedor');assert.equal(routeAccess(url,{role:'usuario'}).redirect,'usuario');assert.equal(routeAccess(url,{role:'emprendedor'}).allowed,true);
 const esc=v=>String(v??'').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const hidden=editProductPage({product:p,brand:{...f.brand,ownerId:'other'},esc,icon:()=>''});assert.ok(!hidden.includes(p.name));
 const own=editProductPage({product:{...p,name:'<script>bad</script>'},brand:f.brand,esc,icon:()=>''});assert.ok(!own.includes('<script>'));assert.ok(own.includes('data-inline="true"'));assert.ok(own.includes('data-reset-product'));assert.ok(own.includes('data-edit-review'));
});
test('Editing a paused product preserves its visibility and a legacy client cannot corrupt an existing gallery',()=>{
 const f=fixture(),p=f.market.publish(values);f.market.changePublicationStatus(p.id,'paused');const current=f.market.inventory().products[0];f.market.update(p.id,{...editValues(current),description:'Actualizada en pausa'});assert.equal(f.market.read().products.length,0);assert.equal(f.market.inventory().products[0].publicationStatus,'paused');
 const now=f.market.inventory().products[0];f.market.update(p.id,{...editValues(now),photos:undefined,photo:'data:image/png;base64,AAAA'});assert.equal(f.market.inventory().products[0].photo,'data:image/png;base64,AAAA');assert.equal(f.market.inventory().products[0].description,'Actualizada en pausa');
});
