import {trujillo,lima} from './fixtures/peru.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { products, brands, cartAdditionError, catalogCategories } from '../dist/data.js';
import { filterCatalog, emptyFilters, catalogCategoryOptions, catalogCategoryState } from '../dist/catalogo/busqueda.js';
import { createMarketplace, MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
import { validateBrand, brandCategories } from '../dist/emprendedor/marcas.js';
import { merchantCatalogPage } from '../dist/emprendedor/catalogo.js';
const brandValues={name:'Aurora Demo',city:'Trujillo',location:trujillo,category:'ropa',description:'Prendas cómodas para cada día.'};
const values = { name: 'Blusa Aurora demo', price: '59.90', category: 'blusas', style: 'elegante', material: 'Algodón (demo)', sizes: 'S, M, L', stock: '2', features: 'Corte recto\nMangas cortas', occasions: ['casual','trabajo'], reference: products[0].id };
function fixture() {
  const records = new Map(); let session = { account: { id: 'cuenta-uno' }, role: 'emprendedor' }, sequence = 0;
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key,value) => records.set(key,value) };
  const create = () => createMarketplace({ storage, getSession: () => session, uuid: () => 'demo-'+(++sequence) });
  return { records, storage, create, market: create(), setSession: s => { session=s; } };
}
test('Search matches garments and brands without accents or case and combines every filter', () => {
  assert.equal(filterCatalog(products,brands,{...emptyFilters(),query:'  R. VELÓ   JEAN '}).items[0].name,'Jean baggy');
  assert.equal(filterCatalog(products,brands,{query:'grafico'}).items[0].name,'Polo gráfico');
  const filters = { ...emptyFilters(), query:'yosa blusa', type:'blusas', brand:'yosa-boutique', style:'elegante', minPrice:'79.90',maxPrice:'79.90' };
  assert.deepEqual(filterCatalog(products,brands,filters).items.map(p=>p.id),[products[0].id]);
  assert.equal(filterCatalog(products,brands,{...filters,maxPrice:'79.89',minPrice:''}).items.length,0);
  assert.equal(filterCatalog(products,brands,{query:'nunca-existe'}).items.length,0);
});
test('Price ranges include their bounds, allow zero and reject invalid or reversed limits', () => {
  const zero = {...products[0],price:0};
  assert.deepEqual(filterCatalog([zero],brands,{minPrice:'0',maxPrice:'0'}).items,[zero]);
  for(const filters of [{minPrice:'-1'}, {maxPrice:'NaN'}, {minPrice:'Infinity'}, {minPrice:'80',maxPrice:'50'}]) assert.ok(filterCatalog(products,brands,filters).error);
  assert.equal(filterCatalog(products,brands,emptyFilters()).items.length,products.length);
});

test('Discovery offers eight nonempty groups and every visible product belongs to exactly one', () => {
  const options=catalogCategoryOptions(products);
  assert.deepEqual(Object.values(options),['Blusas y tops','Pantalones y shorts','Faldas','Vestidos y enterizos','Conjuntos','Abrigos y casacas','Calzado','Bolsos y accesorios']);
  const grouped=Object.keys(options).flatMap(type=>{
    const items=filterCatalog(products,brands,{type}).items;
    assert.ok(items.length>0);
    return items.map(p=>p.id);
  });
  assert.equal(grouped.length,products.length);
  assert.equal(new Set(grouped).size,products.length);
  assert.deepEqual(catalogCategoryOptions([]),{});
  for(const catalogCategory of Object.keys(catalogCategories)) {
    const single=[{catalogCategory}];
    const ids=Object.keys(catalogCategoryOptions(single));
    assert.equal(ids.length,1,`Category ${catalogCategory} must have one discovery group`);
    assert.deepEqual(filterCatalog(single,[],{type:ids[0]}).items,single);
  }
});

test('Grouped filters combine detailed categories with brand, query, style and price', () => {
  const shoes=filterCatalog(products,brands,{type:'grupo-calzado'}).items;
  assert.deepEqual([...new Set(shoes.map(p=>p.catalogCategory))].sort(),['balerinas','botines','mocasines','sandalias','tacones','zapatillas']);
  assert.ok(shoes.every(p=>p.type==='shoes'));
  const filtered=filterCatalog(products,brands,{type:'grupo-superiores',brand:'yosa-boutique',query:'blusa',style:'elegante',minPrice:'79.90',maxPrice:'79.90'});
  assert.deepEqual(filtered.items.map(p=>p.id),[products[0].id]);
  assert.equal(filterCatalog(products,brands,{type:'grupo-calzado',brand:'r-velo'}).items.length,0);
});

test('Brand category choices contain only its actual detailed product categories; all brands keep the compact groups', () => {
  const footwear={balerinas:'Balerinas',botines:'Botines',mocasines:'Mocasines',sandalias:'Sandalias',tacones:'Tacones',zapatillas:'Zapatillas'};
  assert.deepEqual(catalogCategoryOptions(products,'dayana'),footwear);
  assert.deepEqual(catalogCategoryOptions(products,'steef-tolentino'),footwear);
  for(const brand of brands) {
    const options=catalogCategoryOptions(products,brand.id);
    assert.deepEqual(Object.keys(options).sort(),[...new Set(products.filter(p=>p.brand===brand.id).map(p=>p.catalogCategory))].sort());
    for(const type of Object.keys(options)) {
      const items=filterCatalog(products,brands,{brand:brand.id,type}).items;
      assert.ok(items.length>0);
      assert.ok(items.every(p=>p.brand===brand.id&&p.catalogCategory===type));
    }
  }
  assert.deepEqual(catalogCategoryOptions(products,'all'),catalogCategoryOptions(products));
  assert.equal(Object.keys(catalogCategoryOptions(products,'all')).length,8);
  assert.deepEqual(catalogCategoryOptions(products,'marca-sin-productos'),{});
});

test('Changing brand clears incompatible categories, keeps valid choices and restores all groups without mutating other filters', () => {
  const filters={...emptyFilters(),brand:'dayana',type:'sandalias',query:'sandalias',style:'verano',minPrice:'40',maxPrice:'60'};
  const before=JSON.stringify(filters);
  assert.equal(catalogCategoryState(products,filters).value,'sandalias');
  assert.equal(JSON.stringify(filters),before);
  assert.equal(catalogCategoryState(products,{...filters,brand:'steef-tolentino'}).value,'sandalias');
  assert.equal(catalogCategoryState(products,{...filters,brand:'yosa-boutique'}).value,'all');
  const all=catalogCategoryState(products,{...filters,brand:'all'});
  assert.equal(all.value,'all');assert.equal(Object.keys(all.options).length,8);
  assert.equal(catalogCategoryState(products,{brand:'all',type:'grupo-calzado'}).value,'grupo-calzado');
  assert.equal(catalogCategoryState(products,{brand:'r-velo',type:'blusas'}).value,'blusas');
  assert.equal(catalogCategoryState(products,{brand:'yosa-boutique',type:'blusas'}).value,'blusas');
  assert.equal(catalogCategoryState(products,{brand:'marca-sin-productos',type:'blusas'}).value,'all');
});

test('Entrepreneur categories follow published products rather than its declared sector and disappear when the brand is retired', () => {
  const f=fixture(),brand=f.market.registerBrand({...brandValues,categories:['ropa','calzado']});
  f.market.publish(values);
  const shoe=products.find(p=>p.catalogCategory==='mocasines');
  f.market.publish({...values,name:'Mocasines Aurora',category:'mocasines',sizes:'36, 37, 38',reference:shoe.id});
  let active=f.market.read();
  assert.deepEqual(catalogCategoryOptions([...products,...active.products],brand.id),{blusas:'Blusas',mocasines:'Mocasines'});
  assert.deepEqual(catalogCategoryOptions([...products,...active.products],'dayana'),catalogCategoryOptions(products,'dayana'));
  f.market.deleteBrand(brand.id,brand.name);
  active=f.market.read();
  assert.deepEqual(catalogCategoryOptions([...products,...active.products],brand.id),{});
});

test('Discovery groups follow the published catalog, including new categories and sold-out products', () => {
  const f=fixture();f.market.registerBrand(brandValues);
  const saved=f.market.publish({...values,name:'Bikini Marina',category:'bikinis',stock:'0',reference:'',photo:'data:image/png;base64,iVBORw0KGgo='});
  const published=f.market.read().products;
  assert.deepEqual(Object.values(catalogCategoryOptions(published)),['Ropa de baño']);
  assert.deepEqual(filterCatalog(published,f.market.read().brands,{type:'grupo-bano'}).items.map(p=>p.id),[saved.id]);
  assert.equal(Object.keys(catalogCategoryOptions([...products,...published])).length,9);
  assert.equal(Object.keys(catalogCategoryOptions(products)).length,8);
});
test('Publishing requires the entrepreneur profile and its own registered brand', () => {
  const f=fixture();
  assert.throws(()=>f.market.publish(values),/Registra tu marca/);
  f.setSession({account:{id:'cuenta-uno'},role:'usuario'});
  assert.throws(()=>f.market.registerBrand(brandValues),/perfil de emprendedor/);
  assert.throws(()=>f.market.publish(values),/perfil de emprendedor/);
  f.setSession({account:{id:'cuenta-uno'},role:'emprendedor'});
  f.market.registerBrand(brandValues,brands);
  assert.throws(()=>f.market.registerBrand({...brandValues,name:'Otra marca'}),/ya tiene una marca/);
  f.setSession({account:{id:'cuenta-dos'},role:'emprendedor'});
  assert.throws(()=>f.market.publish(values),/Registra tu marca/);
  assert.throws(()=>f.market.registerBrand({...brandValues,name:' aurora demo ',city:'Lima',location:lima}),/ya está usado/);
  assert.throws(()=>f.market.registerBrand({...brandValues,name:'Dayana',city:'Lima',location:lima},brands),/ya está usado/);
});
test('Updated reference names stay reserved and new footwear uses numeric sizes in merchant publications', () => {
  const f=fixture();
  for(const brand of brands) assert.throws(()=>f.market.registerBrand({...brandValues,name:brand.name}),/ya está usado/);
  f.market.registerBrand({...brandValues,category:'calzado'});
  for(const category of ['balerinas','tacones']) {
    const reference=products.find(p=>p.catalogCategory===category);
    const saved=f.market.publish({...values,name:`Calzado ${category}`,category,sizes:'36, 37, 38',reference:reference.id});
    assert.equal(saved.type,'shoes');assert.deepEqual(saved.sizes,['36','37','38']);
    assert.equal(cartAdditionError(saved,'37',[]),null);
    assert.ok(cartAdditionError(saved,'M',[]));
  }
});
test('Published products persist, join all catalog filters and retain cart stock rules for other users', () => {
  const f=fixture(), brand=f.market.registerBrand(brandValues,brands);
  const saved=f.market.publish(values);
  f.setSession({account:{id:'otro-usuario'},role:'usuario'});
  const loaded=f.create().read(), p=loaded.products[0];
  assert.equal(p.id,saved.id); assert.equal(p.brand,brand.id);
  assert.equal(p.price,59.90); assert.equal(p.stock,6);
  assert.deepEqual(p.sizes,['S','M','L']); assert.equal(p.source.Tienda,'Aurora Demo');
  const filters={query:'aurora blusa',type:'blusas',brand:brand.id,style:'elegante',minPrice:'59.90',maxPrice:'59.90'};
  assert.deepEqual(filterCatalog([...products,p],[...brands,...loaded.brands],filters).items,[p]);
  assert.equal(cartAdditionError(p,'S',[],2),null);
  assert.ok(cartAdditionError(p,'S',[{id:p.id,size:'S',qty:2}]));
  assert.equal(f.market.read().products.length,1);
});
test('Publication rejects malformed prices, empty/duplicate sizes, incompatible images and fractional stock', () => {
  const f=fixture(); f.market.registerBrand(brandValues);
  const invalid=[{price:''},{price:'-1'},{price:'1.005'},{price:'NaN'},{price:'100000'},{sizes:''},{sizes:'S, S'},{sizes:'<script>'},{stock:'1.5'},{stock:'-1'},{material:''},{features:''},{occasions:[]},{photo:'javascript:alert(1)'},{reference:products.find(p=>p.type==='shoes').id}];
  for(const patch of invalid) assert.throws(()=>f.market.publish({...values,...patch}));
  assert.equal(f.market.read().products.length,0);
  f.market.publish({...values,price:'0',stock:'0'});
  const p=f.market.read().products[0]; assert.equal(p.price,0);assert.equal(p.stock,0);assert.ok(cartAdditionError(p,'S',[]));
});
test('New footwear categories can be published and filtered as shoes with matching reference images', () => {
  const f=fixture();f.market.registerBrand({...brandValues,category:'calzado'});
  for(const category of ['mocasines','botines']) {
    const reference=products.find(p=>p.catalogCategory===category);
    const saved=f.market.publish({...values,name:reference.name,category,reference:reference.id,sizes:'36, 37, 38'});
    const loaded=f.market.read().products.find(p=>p.id===saved.id);
    assert.equal(loaded.type,'shoes');
    assert.equal(loaded.photo,reference.photo);
    assert.deepEqual(filterCatalog([loaded],f.market.read().brands,{type:category}).items,[loaded]);
    assert.ok(cartAdditionError(loaded,'M',[]));
    assert.equal(cartAdditionError(loaded,'38',[]),null);
  }
});

test('Storage failures report errors and corrupted publications are not silently discarded', () => {
  const f=fixture(); f.market.registerBrand(brandValues);f.market.publish(values);
  const data=JSON.parse(f.records.get(MARKETPLACE_KEY));data.products[0].photo='https://unauthorized.example/image.png';f.records.set(MARKETPLACE_KEY,JSON.stringify(data));
  assert.throws(()=>f.market.read(),/leer las publicaciones/);
  const broken=createMarketplace({storage:{getItem:()=>null,setItem:()=>{throw Error('quota');}},getSession:()=>({account:{id:'test'},role:'emprendedor'}),uuid:()=> 'test-id'});
  assert.throws(()=>broken.registerBrand(brandValues),/almacenamiento/);
});

test('Brand registration validates all four fields without writing incomplete records',()=>{
  const f=fixture();
  for(const field of ['name','categories','description']) {
    for(const value of ['',null,{},[]]) {
      assert.throws(()=>f.market.registerBrand({...brandValues,[field]:value}),error=>Boolean(error.fields?.[field]));
      assert.equal(f.market.read().brands.length,0);
    }
  }
  for(const patch of [{name:'x'.repeat(61)},{location:{...trujillo,departmentCode:'99'}},{categories:['desconocida']},{categories:'ropa'},{description:'x'.repeat(601)}]) assert.throws(()=>validateBrand({...brandValues,...patch}));
  const normalized=validateBrand({...brandValues,name:'  Aurora   Nueva ',city:'  Trujillo ',description:'  Ropa local.\nHecha para ti.  '});
  assert.equal(normalized.name,'Aurora Nueva');assert.equal(normalized.city,'Trujillo');
  assert.equal(normalized.description,'Ropa local.\nHecha para ti.');
  for(const category of ['ropa','calzado','accesorios']) assert.equal(validateBrand({...brandValues,category}).category,category);
});

test('Every merchant owns a new stable brand; the four Word reference names are reserved by the service',()=>{
  const f=fixture();
  for(const b of brands) assert.throws(()=>f.market.registerBrand({...brandValues,name:`  ${b.name.toUpperCase()}  `}),/ya está usado/);
  const original=brands.map(b=>({...b})),first=f.market.registerBrand(brandValues);
  assert.deepEqual(brands,original);
  const reloaded=f.create().read().brands[0];
  for(const field of ['id','ownerId','name','city','category','description']) assert.equal(reloaded[field],first[field]);
  f.setSession({account:{id:'cuenta-dos'},role:'emprendedor'});
  assert.throws(()=>f.market.publish(values),/Registra tu marca/);
  assert.throws(()=>f.market.registerBrand({...brandValues,name:' ÁURORA   DEMO '}),/ya está usado/);
  const second=f.market.registerBrand({...brandValues,name:'Otra propuesta',category:'accesorios'});
  assert.notEqual(second.id,first.id);assert.equal(second.ownerId,'cuenta-dos');
  assert.equal(f.market.read().brands.length,2);
});

test('Earlier brand records remain readable while malformed new brand metadata is rejected',()=>{
  const f=fixture();
  const legacy={id:'marca-antigua',ownerId:'cuenta-uno',name:'Marca anterior',city:'Lima'};
  f.records.set(MARKETPLACE_KEY,JSON.stringify({brands:[legacy],products:[]}));
  assert.equal(f.market.read().brands[0].category,undefined);
  assert.equal(f.market.read().brands[0].description,undefined);
  assert.throws(()=>f.market.registerBrand(brandValues),/ya tiene una marca/);
  for(const patch of [{category:'inventada'},{description:null},{description:''},{description:'x'.repeat(601)}]) {
    f.records.set(MARKETPLACE_KEY,JSON.stringify({brands:[{...legacy,...patch}],products:[]}));
    assert.throws(()=>f.market.read(),/leer las publicaciones/);
  }
});

test('Brand page exposes the registration fields and safely displays stored brand details',()=>{
  const esc=text=>String(text??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const context={section:'mi-marca',products:[],esc,icon:()=>'',card:()=>''};
  const form=merchantCatalogPage(context);
  for(const field of ['name','departmentCode','provinceCode','districtCode','categories','description']) assert.ok(form.includes(`name="${field}"`));
  const page=merchantCatalogPage({...context,brand:{...brandValues,description:'<script>alert(1)</script>'}});
  assert.ok(page.includes('&lt;script&gt;'));assert.ok(!page.includes('<script>'));
  assert.ok(page.includes('Ropa'));assert.ok(!page.includes('id="brand-form"'));
});
