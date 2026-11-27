import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplace,MARKETPLACE_KEY,validatePublication } from '../dist/emprendedor/publicaciones.js';
import { createPublicationDraftStore,validateVariants,validateGallery,validRegistrationDetails,aggregateStock } from '../dist/emprendedor/registro-datos.js';
import { catalogProducts } from '../dist/catalogo/fichas.js';
import { productVariants,selectedVariant,productGallery } from '../dist/catalogo/variantes.js';
import { inspectCart,changeCartLine } from '../dist/usuario/carrito.js';
import { filterCatalog } from '../dist/catalogo/busqueda.js';
import { cartAdditionError } from '../dist/catalogo/fichas.js';
import { registrationForm } from '../dist/emprendedor/registro.js';

const photo=catalogProducts.find(p=>p.catalogCategory==='blusas').photo;
const values={name:'Blusa de prueba',category:'blusas',style:'elegante',price:'49.90',sizes:'S, M',colors:'Borgoña, Negro',stock:0,stockBySize:{},material:'Algodón',description:'Descripción de prueba',features:'Manga larga\nCuello camisero',occasions:['casual','trabajo'],photos:[photo],variants:[{size:'S',color:'Borgoña',stock:1},{size:'M',color:'Borgoña',stock:0},{size:'S',color:'Negro',stock:3},{size:'M',color:'Negro',stock:2}],publicationIntent:'draft-test-25'};
const brand={name:'Taller Propio',city:'Trujillo',location:trujillo,category:'ropa',description:'Ropa de prueba.'};
function fixture(){let actor={role:'emprendedor',account:{id:'owner-a'}},fail=false,n=0,brandId='brand-a';const records=new Map(),storage={getItem:k=>records.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');records.set(k,v);},removeItem:k=>{if(fail)throw Error('quota');records.delete(k);}};const opts={storage,getSession:()=>actor,uuid:()=>`test-${++n}`},market=createMarketplace(opts),drafts=createPublicationDraftStore({...opts,getBrandId:()=>brandId});return {market,drafts,records,select:(id,role='emprendedor')=>actor={role,account:{id}},setBrand:id=>brandId=id,fail:value=>fail=value,snapshot:()=>records.get(MARKETPLACE_KEY),reload:()=>createMarketplace(opts)};}

test('Registration creates explicit size × colour stock, gallery and description, and rereads without inventing units',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish(values),saved=f.reload().read().products[0];
  assert.deepEqual(p.stockBySize,{S:4,M:2});assert.deepEqual(saved.variants,values.variants);assert.equal(saved.stock,6);assert.equal(saved.description,values.description);assert.deepEqual(productGallery(saved),[photo]);assert.equal(productVariants(saved).length,4);assert.equal(selectedVariant(saved,'M').color,'Negro');assert.throws(()=>selectedVariant(saved,'M','Borgoña'),/agotada/);
  assert.ok(validRegistrationDetails(saved));
  assert.equal(f.market.publish({...values,name:'Changed during retry'}).id,p.id);assert.equal(f.market.inventory().products.length,1);
});
test('Invalid variants, duplicate colours, fractions, negatives, missing combinations and mismatched photos never write',()=>{
  const f=fixture();f.market.registerBrand(brand);const before=f.snapshot();
  for(const patch of [{colors:'Negro, negro'},{variants:values.variants.slice(1)},{variants:[...values.variants.slice(0,3),values.variants[0]]},{variants:values.variants.map((v,i)=>i? v:{...v,stock:-1})},{variants:values.variants.map((v,i)=>i? v:{...v,stock:1.5})},{variants:values.variants.map((v,i)=>i? v:{...v,stock:''})},{description:'x'.repeat(301)},{photos:[]},{photos:[photo,photo]},{photos:['https://example.test/no.png']},{photos:[catalogProducts.find(p=>p.type==='shoes').photo]}])assert.throws(()=>f.market.publish({...values,...patch}));
  assert.equal(f.snapshot(),before);assert.throws(()=>validateVariants(['S'],'<script>',[{size:'S',color:'<script>',stock:1}]));
  assert.throws(()=>validateGallery(['data:image/png;base64,A']));assert.throws(()=>validateGallery(['data:image/png;base64,'+'A'.repeat(1398104)]));
});
test('Variants can total more than 999 per size while each combination remains capped, and corruption is not silently discarded',()=>{
  const f=fixture();f.market.registerBrand(brand);f.market.publish({...values,variants:values.variants.map(v=>({...v,stock:999}))});assert.equal(f.reload().read().products[0].stockBySize.S,1998);
  const data=JSON.parse(f.snapshot());data.products[0].variants[0].stock=1000;f.records.set(MARKETPLACE_KEY,JSON.stringify(data));assert.throws(()=>f.reload().read(),/leer/);
});
test('Gallery enforces the exact decoded two-MiB total as well as the individual limit',()=>{
  const data='A'.repeat(1398102)+'==',a='data:image/png;base64,'+data,b='data:image/webp;base64,'+data;
  assert.equal(validateGallery([a,b]).length,2);assert.throws(()=>validateGallery([a,b,'data:image/jpeg;base64,AAAA']),/2 MB/);
});
test('Private incomplete draft is isolated by account, brand and role, reloadable, and quota failure preserves the last save',()=>{
  const f=fixture(),id=f.drafts.newId();assert.equal(f.drafts.load(),null);f.drafts.save(id,{name:'Sin terminar',price:'',colors:'',photos:[]});
  assert.equal(f.drafts.load().values.name,'Sin terminar');f.select('owner-b');assert.equal(f.drafts.load(),null);f.select('owner-a');f.setBrand('brand-b');assert.equal(f.drafts.load(),null);f.setBrand('brand-a');assert.equal(f.drafts.load().id,id);
  f.fail(true);assert.throws(()=>f.drafts.save(id,{name:'changed'}),/guardar/);assert.equal(f.drafts.load().values.name,'Sin terminar');f.fail(false);
  f.select('buyer','usuario');assert.throws(()=>f.drafts.load(),/emprendedora/);f.select('owner-a');f.drafts.clear('draft-other');assert.ok(f.drafts.load());f.drafts.clear(id);assert.equal(f.drafts.load(),null);
});
test('Publishing is idempotent if draft cleanup fails; failed publication writes preserve inventory, receipts and draft',()=>{
  const f=fixture();f.market.registerBrand(brand);f.drafts.save(values.publicationIntent,values);const before=f.snapshot();f.fail(true);assert.throws(()=>f.market.publish(values),/guardar/);assert.equal(f.snapshot(),before);assert.equal(f.drafts.load().id,values.publicationIntent);f.fail(false);
  const p=f.market.publish(values);f.fail(true);assert.throws(()=>f.drafts.clear(values.publicationIntent));f.fail(false);assert.equal(f.market.publish(values).id,p.id);assert.equal(f.market.inventory().products.length,1);f.drafts.clear(values.publicationIntent);assert.equal(f.drafts.load(),null);
});
test('A draft prepared before registering a brand can be resumed by that account and is removed only after publishing',()=>{
  const f=fixture();f.setBrand(null);f.drafts.save('draft-before-brand',{name:'Por completar',photos:[]});f.setBrand('new-brand');assert.equal(f.drafts.load().id,'draft-before-brand');
  f.select('other');assert.equal(f.drafts.load(),null);f.select('owner-a');f.drafts.save('draft-before-brand',{name:'Completado',photos:[photo]});assert.equal(f.drafts.load().values.name,'Completado');f.drafts.clear('draft-before-brand');assert.equal(f.drafts.load(),null);f.setBrand(null);assert.equal(f.drafts.load(),null);
});
test('Cart keeps colours independent and merges only identical variants; availability and colour filters use the same matrix',()=>{
  const p={...validatePublication(values),id:'product-a',price:49.90},pool=[p];
  const cart=[{id:p.id,size:'S',color:'Borgoña',qty:1},{id:p.id,size:'S',color:'Negro',qty:2}];assert.equal(inspectCart(cart,pool).valid,true);
  assert.equal(changeCartLine(cart,pool,1,{qty:3})[1].color,'Negro');assert.throws(()=>changeCartLine(cart,pool,0,{color:'Negro',qty:2}),/Solo hay 3/);
  assert.equal(changeCartLine(cart,pool,0,{color:'Negro'}).length,1);assert.equal(changeCartLine(cart,pool,0,{color:'Negro'})[0].qty,3);
  assert.ok(cartAdditionError(p,'S',cart,1,'Borgoña'));assert.equal(cartAdditionError(p,'M',cart,1,'Negro'),null);
  assert.equal(filterCatalog([p],[],{color:'Negro',size:'M',availability:'available'}).items.length,1);assert.equal(filterCatalog([p],[],{color:'Borgoña',size:'M',availability:'available'}).items.length,0);
});
test('Checkout discounts only the chosen variants atomically, blocks aggregate overselling and preserves prior receipts on edit/restock',()=>{
  const f=fixture();f.market.registerBrand(brand);const p=f.market.publish(values);f.select('buyer','usuario');
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'S',qty:1},{id:p.id,size:'S',color:'Borgoña',qty:1}]),/Existencias insuficientes/);
  const cart=[{id:p.id,size:'S',color:'Borgoña',qty:1},{id:p.id,size:'S',color:'Negro',qty:2}],before=f.snapshot();f.fail(true);assert.throws(()=>f.market.placeOrder(cart),/guardar/);assert.equal(f.snapshot(),before);f.fail(false);
  const order=f.market.placeOrder(cart,{intentId:'cart-colours-25'});assert.equal(order.subtotal,149.70);assert.equal(order.total,164.70);assert.deepEqual(order.items.map(i=>i.color),['Borgoña','Negro']);assert.deepEqual(f.market.placeOrder(cart,{intentId:'cart-colours-25'}),order);
  assert.throws(()=>f.market.placeOrder([{id:p.id,size:'S',color:'Borgoña',qty:1}]),/Existencias insuficientes/);
  f.select('owner-a');let current=f.market.inventory().products[0];assert.deepEqual(current.variants.map(v=>v.stock),[0,0,1,2]);assert.deepEqual(current.stockBySize,{S:1,M:2});
  f.market.restock(p.id,'S',2,'Negro');current=f.market.inventory().products[0];assert.deepEqual(current.variants.map(v=>v.stock),[0,0,3,2]);
  assert.throws(()=>f.market.restock(p.id,'S',1),/color/);
  f.market.update(p.id,{...values,price:'59.90',variants:current.variants});assert.equal(f.market.inventory().products[0].photos[0],photo);
  f.select('buyer','usuario');assert.deepEqual(f.market.buyerOrders()[0],order);assert.deepEqual(f.market.placeOrder(cart,{intentId:'cart-colours-25'}),order);
  f.select('other');assert.throws(()=>f.market.update(p.id,values),/tu marca/);assert.throws(()=>f.market.restock(p.id,'S',1,'Negro'),/tu marca/);
});
test('Multiple brand sectors allow clothing and footwear with specific discovery categories',()=>{
  const f=fixture();f.market.registerBrand({...brand,categories:['ropa','calzado']});f.market.publish(values);const shoe=catalogProducts.find(p=>p.type==='shoes');
  assert.equal(f.market.publish({...values,publicationIntent:'draft-test-shoes',category:shoe.catalogCategory,photos:[shoe.photo],sizes:'37',colors:'Negro',variants:[{size:'37',color:'Negro',stock:0}]}).type,'shoes');
});
test('Long Unicode size/colour identities survive checkout and receipt reload without collisions',()=>{
  const f=fixture();f.market.registerBrand(brand);const size='大'.repeat(12),color='赤'.repeat(30),p=f.market.publish({...values,sizes:size,colors:color,variants:[{size,color,stock:1}]});
  f.select('buyer','usuario');const order=f.market.placeOrder([{id:p.id,size,color,qty:1}]);assert.equal(order.items[0].color,color);assert.deepEqual(f.reload().buyerOrders()[0],order);
});
test('Form offers functional draft, photo and stock controls and escapes all stored content',()=>{
  const p={...validatePublication(values),catalogCategory:'blusas',styles:['elegante'],name:'<script>alert(1)</script>'};const html=registrationForm({product:p,icon:()=>''});
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('data-variant-stock'));assert.ok(html.includes('name="photos" multiple'));assert.ok(html.includes('data-preview-gallery'));assert.ok(html.includes('Guardar cambios'));
  assert.ok(registrationForm({icon:()=>''}).includes('Guardar borrador'));
});
