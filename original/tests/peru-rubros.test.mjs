import test from 'node:test';
import assert from 'node:assert/strict';
import {trujillo,lima} from './fixtures/peru.mjs';
import {departments,provinces,districts,validateLocation,locationInput,locationLabel,locationFields} from '../dist/ubicacion/peru.js';
import {validateBrand,validBrandDetails} from '../dist/emprendedor/marcas.js';
import {categoryGroup,categoryAllowed,groupsForBrand} from '../dist/emprendedor/rubros.js';
import {validateCheckout} from '../dist/usuario/compra.js';
import {validateUserProfile,recommendationPreferences} from '../dist/usuario/preferencias.js';
import {validOrderExtras,orderSummaryText} from '../dist/pedidos/recibo.js';
import {createMarketplace,MARKETPLACE_KEY} from '../dist/emprendedor/publicaciones.js';
import {catalogProducts,catalogCategories} from '../dist/catalogo/fichas.js';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const brand={name:'Marca Perú',location:trujillo,categories:['ropa','calzado'],description:'Colección local.'};
const top=catalogProducts.find(p=>p.catalogCategory==='blusas'),shoe=catalogProducts.find(p=>p.catalogCategory==='sandalias');
const garment={name:'Blusa Perú',category:'blusas',style:'elegante',material:'Algodón',features:'Manga larga',price:35.50,sizes:'S, M',stock:3,reference:top.id,occasions:['casual']};
function fixture(){const records=new Map();let id=0,session={role:'emprendedor',account:{id:'owner-a'}};const options={getSession:()=>session,uuid:()=>`peru-${++id}`,storage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v)}};return {market:createMarketplace(options),reload:()=>createMarketplace(options),records,select:(id,role='emprendedor')=>session={role,account:{id}},snapshot:()=>records.get(MARKETPLACE_KEY)};}

test('The reference table preserves INEI string codes, unique parents and Alto Trujillo',()=>{
 assert.equal(Object.keys(departments).length,25);assert.equal(Object.keys(provinces).length,196);assert.equal(Object.keys(districts).length,1891);
 for(const code of Object.keys(provinces))assert.ok(Object.hasOwn(departments,code.slice(0,2)));
 for(const code of Object.keys(districts))assert.ok(Object.hasOwn(provinces,code.slice(0,4)));
 assert.equal(districts['130112'],'ALTO TRUJILLO');
 assert.deepEqual(validateLocation(trujillo),trujillo);
 assert.match(locationLabel(lima),/Lima · Lima · Lima · Perú/);
 for(const patch of [null,{}, {...trujillo,country:'US'},{...trujillo,departmentCode:13},{...trujillo,provinceCode:'1501'},{...trujillo,districtCode:'150101'},{...trujillo,districtCode:'999999'}])assert.throws(()=>validateLocation(patch));
 assert.equal(locationInput({}),null);assert.deepEqual(locationInput(trujillo),trujillo);
 const html=locationFields({value:trujillo,esc,required:true});assert.ok(html.includes('130101'));assert.ok(!html.includes('value="150101"'));
 const legacy=locationFields({legacyCity:'<Lima>',esc});assert.ok(legacy.includes('&lt;Lima>'));assert.ok(!legacy.includes('value="150101" selected'));
});

test('New forms require Peru, profiles remain optional and legacy data is not geocoded',()=>{
 assert.throws(()=>validateBrand({...brand,location:null}));
 assert.equal(validateBrand(brand).city,'Trujillo');assert.equal(validateBrand({...brand,location:lima,city:'Paris'}).city,'Lima');
 assert.ok(validBrandDetails({city:'Ciudad anterior'}));assert.equal(locationLabel(undefined,'Ciudad anterior'),'Ciudad anterior');
 const user={name:'Usuaria Prueba',email:'prueba@example.test',city:'Ciudad anterior'};
 const old=validateUserProfile(user).profile;assert.equal(old.location,undefined);assert.equal(old.city,'Ciudad anterior');
 const current=validateUserProfile({...user,location:lima}).profile;assert.deepEqual(current.location,lima);assert.equal(current.city,'Lima');
 assert.deepEqual(recommendationPreferences(current),recommendationPreferences(old));
 assert.throws(()=>validateUserProfile({...user,location:{...lima,provinceCode:'1301'}}));
 const delivery={name:'Entrega Prueba',address:'Dirección de ensayo',paymentMethod:'yape',location:trujillo};
 assert.deepEqual(validateCheckout(delivery).location,trujillo);
 assert.throws(()=>validateCheckout({...delivery,location:undefined,city:'Trujillo'}));
 assert.equal(validateCheckout({...delivery,location:undefined,city:'Trujillo'},{allowLegacy:true}).location,undefined);
});

test('Optional profile locations reject malformed values instead of silently removing saved information',()=>{
 const user={name:'Usuaria Prueba',email:'prueba@example.test',city:'Trujillo'};
 for(const location of [false,0,'',true,[],{},'Perú'])assert.throws(()=>validateUserProfile({...user,location}),e=>!!e.fields?.departmentCode);
 for(const location of [null,undefined])assert.equal(validateUserProfile({...user,location}).profile.location,undefined);
});

test('Several brand sectors control concrete product categories, removal and reactivation atomically',()=>{
 const f=fixture(),b=f.market.registerBrand(brand),p=f.market.publish(garment);
 const q=f.market.publish({...garment,name:'Sandalias Perú',category:'sandalias',sizes:'37, 38',reference:shoe.id});
 assert.deepEqual(groupsForBrand(f.reload().inventory().brand),['ropa','calzado']);
 const before=f.snapshot();assert.throws(()=>f.market.updateBrand(b.id,{...brand,categories:['ropa']}),/productos activos/);assert.equal(f.snapshot(),before);
 f.market.changePublicationStatus(q.id,'paused');f.market.updateBrand(b.id,{...brand,categories:['ropa']});
 const paused=f.snapshot();assert.throws(()=>f.market.changePublicationStatus(q.id,'active'),/rubro/);assert.equal(f.snapshot(),paused);
 assert.throws(()=>f.market.publish({...garment,category:'sandalias',sizes:'37',reference:shoe.id}),/rubros/);assert.equal(f.snapshot(),paused);
 assert.throws(()=>f.market.update(p.id,{...garment,category:'sandalias',sizes:'37',reference:shoe.id}),/rubros/);assert.equal(f.snapshot(),paused);
 f.market.updateBrand(b.id,{...brand,categories:['ropa','calzado','accesorios']});f.market.changePublicationStatus(q.id,'active');
 assert.deepEqual(f.reload().read().products.find(x=>x.id===p.id).stockBySize,p.stockBySize);
 f.select('other');const snapshot=f.snapshot();assert.throws(()=>f.market.updateBrand(b.id,brand),/tu marca/);assert.equal(f.snapshot(),snapshot);
 for(const id of Object.keys(catalogCategories))assert.ok(['ropa','calzado','accesorios'].includes(categoryGroup(id)));
 assert.equal(categoryAllowed({categories:['ropa']},'sandalias'),false);assert.equal(categoryAllowed({categories:['accesorios']},'sombreros'),true);
});

test('Removing footwear after pausing it preserves purchased lines, sales, identities and all remaining stock',()=>{
 const f=fixture(),b=f.market.registerBrand(brand),topA=f.market.publish(garment),shoeA=f.market.publish({...garment,name:'Sandalias históricas',category:'sandalias',sizes:'37, 38',stock:4,price:89.90,reference:shoe.id});
 f.select('buyer','usuario');const receipt=f.market.placeOrder([{id:topA.id,size:'M',qty:1},{id:shoeA.id,size:'38',qty:1}],{intentId:'cart-remove-sector',paymentMethod:'plin',delivery:{name:'Compradora Ensayo',address:'Dirección de ensayo',location:trujillo}});
 f.select('owner-a');const before=f.snapshot(),inventory=f.market.inventory().products,sales=f.market.sales();
 assert.throws(()=>f.market.updateBrand(b.id,{...brand,categories:['ropa']}),/productos activos/);assert.equal(f.snapshot(),before);
 f.market.changePublicationStatus(shoeA.id,'paused');f.market.updateBrand(b.id,{...brand,categories:['ropa']});
 const reload=f.reload(),after=reload.inventory();assert.deepEqual(after.brand.categories,['ropa']);assert.equal(after.products.length,2);
 for(const old of inventory){const current=after.products.find(p=>p.id===old.id);assert.ok(current);for(const key of ['name','price','brand','ownerId','photo','sizes','stockBySize','variants'])assert.deepEqual(current[key],old[key],key);}
 assert.equal(after.products.find(p=>p.id===shoeA.id).publicationStatus,'paused');assert.ok(!reload.read().products.some(p=>p.id===shoeA.id));assert.ok(reload.read().products.some(p=>p.id===topA.id));
 assert.deepEqual(reload.sales().orders,sales.orders);assert.equal(reload.sales().amount,sales.amount);assert.equal(reload.sales().units,2);
 const stable=f.snapshot();assert.throws(()=>reload.changePublicationStatus(shoeA.id,'active'),/rubro/);assert.equal(f.snapshot(),stable);
 f.select('buyer','usuario');assert.deepEqual(f.reload().buyerOrders(),[receipt]);assert.equal(f.snapshot(),stable);
});

test('Structured delivery survives reload/retry, old receipts remain readable and brand changes preserve stock and totals',()=>{
 const f=fixture(),b=f.market.registerBrand(brand),p=f.market.publish(garment);f.select('buyer','usuario');
 const order=f.market.placeOrder([{id:p.id,size:'M',qty:1}],{intentId:'cart-peru',paymentMethod:'yape',delivery:{name:'Entrega Prueba',address:'Dirección de ensayo',location:trujillo}});
 assert.deepEqual(f.reload().buyerOrders()[0],order);assert.match(orderSummaryText(order),/Trujillo · Trujillo · La Libertad · Perú/);
 const old={...order,delivery:{name:order.delivery.name,address:order.delivery.address,city:'Trujillo'}};assert.ok(validOrderExtras(old));
 assert.equal(validOrderExtras({...order,delivery:{...order.delivery,location:{...lima,provinceCode:'1301'}}}),false);
 const rearranged={...order,delivery:{...order.delivery,location:{districtCode:'130101',provinceCode:'1301',departmentCode:'13',country:'PE'}}};assert.ok(validOrderExtras(rearranged));
 const stock=f.market.read().products[0].stockBySize;
 assert.deepEqual(f.market.placeOrder([{id:p.id,size:'M',qty:1}],{intentId:'cart-peru'}),order);
 f.select('owner-a');f.market.updateBrand(b.id,{...brand,location:lima,categories:['ropa','calzado','accesorios']});assert.deepEqual(f.market.read().products[0].stockBySize,stock);
 f.select('buyer','usuario');assert.deepEqual(f.reload().buyerOrders()[0],order);
});

test('A multi-brand purchase persists complete delivery and discounts only the purchased variants once',()=>{
 const f=fixture(),a=f.market.registerBrand(brand),topA=f.market.publish(garment),shoeA=f.market.publish({...garment,name:'Sandalias compra',category:'sandalias',sizes:'37, 38',stock:2,price:49.90,reference:shoe.id});
 f.select('owner-b');const b=f.market.registerBrand({...brand,name:'Marca Segunda Perú',location:lima,categories:['ropa']}),topB=f.market.publish({...garment,price:20.10});
 f.select('buyer','usuario');const cart=[{id:topA.id,size:'M',qty:2},{id:shoeA.id,size:'37',qty:1},{id:topB.id,size:'S',qty:1}],delivery={name:'Compradora Ensayo',address:'Dirección de ensayo',location:trujillo};
 const snapshot=f.snapshot();
 assert.throws(()=>f.market.placeOrder(cart,{paymentMethod:'plin',delivery:{...delivery,location:{...trujillo,districtCode:lima.districtCode}}}),e=>!!e.fields?.districtCode);assert.equal(f.snapshot(),snapshot);
 const order=f.market.placeOrder(cart,{intentId:'cart-multiple-peru',paymentMethod:'plin',delivery});
 assert.equal(order.subtotal,141);assert.equal(order.shipping,15);assert.equal(order.total,156);assert.deepEqual(order.delivery.location,trujillo);
 const after=f.snapshot();assert.deepEqual(f.reload().buyerOrders()[0],order);assert.deepEqual(f.market.placeOrder(cart,{intentId:'cart-multiple-peru'}),order);assert.equal(f.snapshot(),after);
 const current=f.market.read().products;assert.deepEqual(current.find(p=>p.id===topA.id).stockBySize,{S:3,M:1});assert.deepEqual(current.find(p=>p.id===shoeA.id).stockBySize,{'37':1,'38':2});assert.deepEqual(current.find(p=>p.id===topB.id).stockBySize,{S:2,M:3});
 f.select('owner-a');assert.equal(f.market.sales().amount,120.90);assert.ok(f.market.sales().orders[0].items.every(line=>line.brandId===a.id));
 f.select('owner-b');assert.equal(f.market.sales().amount,20.10);assert.ok(f.market.sales().orders[0].items.every(line=>line.brandId===b.id));
 f.select('unrelated','usuario');assert.deepEqual(f.market.buyerOrders(),[]);assert.equal(f.snapshot(),after);
});

test('Legacy mixed brands can complete location and sectors without losing products, while failed writes preserve everything',()=>{
 const f=fixture(),b=f.market.registerBrand(brand),p=f.market.publish(garment),data=JSON.parse(f.snapshot());
 delete data.brands[0].location;delete data.brands[0].categories;data.brands[0].category='moda-mixta';data.brands[0].city='Ciudad anterior';
 f.records.set(MARKETPLACE_KEY,JSON.stringify(data));const previous=f.snapshot();assert.equal(f.reload().inventory().brand.city,'Ciudad anterior');assert.equal(f.snapshot(),previous);
 assert.throws(()=>f.market.updateBrand(b.id,{...brand,location:undefined}));assert.equal(f.snapshot(),previous);
 const saved=f.market.updateBrand(b.id,brand);assert.equal(saved.id,b.id);assert.deepEqual(saved.location,trujillo);assert.deepEqual(f.market.read().products[0].stockBySize,p.stockBySize);
 const stable=f.snapshot(),failing=createMarketplace({storage:{getItem:k=>f.records.get(k)||null,setItem:()=>{throw Error('quota');}},getSession:()=>({role:'emprendedor',account:{id:'owner-a'}})});
 assert.throws(()=>failing.updateBrand(b.id,{...brand,location:lima,categories:['ropa','calzado','accesorios']}),/guardar/);assert.equal(f.snapshot(),stable);
 assert.deepEqual(f.reload().inventory().brand.location,trujillo);
});
