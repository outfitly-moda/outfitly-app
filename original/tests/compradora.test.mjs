import test from 'node:test';
import assert from 'node:assert/strict';
import { products,brands,occasions,styles,money } from '../dist/data.js';
import { filterCatalog,emptyFilters,catalogCategoryState } from '../dist/catalogo/busqueda.js';
import { productVariants,selectedVariant,colorLabel,productGallery } from '../dist/catalogo/variantes.js';
import { suggestedProducts,userHome } from '../dist/usuario/inicio.js';
import { creatorPage } from '../dist/usuario/creador.js';
import { collectionHeader } from '../dist/usuario/coleccion.js';
import { favoritesPage,savedPage } from '../dist/usuario/guardados.js';
import { productDetail } from '../dist/usuario/descubrimiento.js';
import { recommendForFlow,replaceFlowPiece,replacementOptions } from '../dist/outfits/alternativas.js';
import { createMarketplace,MARKETPLACE_KEY } from '../dist/emprendedor/publicaciones.js';
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const args={esc,money,visual:p=>`<img alt="${esc(p.name)}">`,occasionLabels:occasions,pool:products,heading:()=>'',empty:()=>'<p>Vacío</p>'};
const answers={occasion:'universidad',styles:['minimalista','casual'],clothingSize:'M',shoeSize:'38',pantsSize:'',budget:200};
test('Combined discovery uses the stock of the selected size, actual colour and mapped occasion',()=>{
 const p=products[0],before=JSON.stringify(products);
 const f={...emptyFilters(),brand:p.brand,query:'blusa satinada',type:p.catalogCategory,style:p.styles[0],size:'M',color:colorLabel(p),occasion:'cita',minPrice:p.price,maxPrice:p.price,availability:'available'};
 assert.deepEqual(filterCatalog(products,brands,f).items,[p]);
 assert.equal(filterCatalog(products,brands,{...f,size:'XL'}).items.length,0);
 assert.deepEqual(filterCatalog(products,brands,{...f,size:'XL',availability:'soldout'}).items,[p]);
 assert.equal(filterCatalog(products,brands,{...f,color:'No existe'}).items.length,0);
 assert.equal(catalogCategoryState(products,{brand:'dayana',type:'blusas'}).value,'all');
 assert.equal(JSON.stringify(products),before);
});
test('Existing products adapt to colour/size identities without manufacturing photos or stock',()=>{
 for(const p of products) {
  const variants=productVariants(p);
  assert.equal(variants.length,p.sizes.length);
  assert.equal(new Set(variants.map(v=>v.id)).size,p.sizes.length);
  assert.equal(variants.reduce((sum,v)=>sum+v.stock,0),p.stock);
  for(const v of variants)if(v.stock)assert.equal(selectedVariant(p,v.size,v.color).stock,p.stockBySize[v.size]);
  assert.deepEqual(productGallery(p),[p.photo]);
 }
 assert.throws(()=>selectedVariant(products[0],'M','Otro color'));
 assert.throws(()=>selectedVariant(products[0],'XL'));
 assert.throws(()=>selectedVariant({...products[0],unavailable:true},'M'));
 assert.equal(colorLabel({colorName:'Referencial'}),'Sin especificar');
 const p={...products[0],photos:[products[1].photo,products[0].photo,'javascript:alert(1)']};
 assert.deepEqual(productGallery(p),[p.photo,products[1].photo]);
});
test('Home suggestions and activity derive only from the provided active account',()=>{
 const state={looks:[],favorites:[],orders:[],followedBrands:['dayana']};
 assert.ok(suggestedProducts(products,{},state).every(p=>p.brand==='dayana'));
 const html=userHome({account:{name:'Ana'},state,...args,icon:()=>'',products,card:p=>p.name});
 assert.ok(!html.includes('Lucía'));
 assert.ok(html.includes('Cuando compres'));
 assert.ok(!/clóset|closet/i.test(html));
});
test('Signed in creator reuses result, consent, individual replacements and valid selections',()=>{
 const r=recommendForFlow(products,answers);
 assert.ok(r.valid);
 const html=creatorPage({preferences:answers,result:r,accepted:false,esc,money,visual:args.visual,styles,occasions});
 for(const action of ['look-change','save-look','regenerate','buy-look'])assert.ok(html.includes('data-action="'+action+'"'));
 assert.ok(!html.includes('data-action="journey-'));
 assert.ok(html.includes('name="styles"'));
 const target=r.items[0],choices=replacementOptions(products,answers,r.items.map(p=>p.id),target.id,!!r.alternative);
 if(choices.length){const changed=replaceFlowPiece(products,answers,r.items.map(p=>p.id),target.id,choices[0].product.id,!!r.alternative);assert.ok(changed.total<=200);assert.ok(changed.items.filter(p=>p.id!==choices[0].product.id).every(p=>r.items.includes(p)));}
});
test('Collections use the original mark and only their products, and omit absent contacts',()=>{
 const brand=brands[0],html=collectionHeader({brand,products,followed:true,...args});
 assert.ok(html.includes('Siguiendo'));
 assert.ok(html.includes(brand.name));
 assert.ok(!html.includes('Instagram'));
 assert.ok(html.includes('No registrada'));
 const count=products.filter(p=>p.brand===brand.id).length;
 assert.ok(html.includes(count+' productos'));
});
test('Favourites distinguish garments, outfits and withdrawn publications without losing the saved record',()=>{
 const state={favorites:['missing'],favoriteSnapshots:{},looks:[],favoriteLooks:[],deletedLooks:[]};
 const html=favoritesPage({state,tab:'products',card:()=>'',...args});
 assert.ok(html.includes('Prenda retirada'));
 assert.ok(html.includes('Quitar de favoritos'));
 const r=recommendForFlow(products,answers),look={id:'look-test',style:'minimalista',occasion:'universidad',items:r.items};
 state.looks=[look];state.favoriteLooks=['look-test'];
 assert.ok(favoritesPage({state,tab:'outfits',...args}).includes('outfit-composition'));
 state.deletedLooks=[look];
 assert.ok(savedPage({state,...args}).includes('Deshacer última eliminación'));
});
test('Detail disables unavailable sizes and keeps photos, actual colour and price together',()=>{
 const p=products[0],html=productDetail({p,brand:brands.find(b=>b.id===p.brand),favorite:false,...args});
 assert.match(html,/value="XL" disabled/);
 assert.ok(html.includes(colorLabel(p)));
 assert.ok(html.includes('Agregar al carrito'));
 assert.ok(!html.includes('gallery-thumbs'));
});
test('Order validates explicit variant, keeps historical cart compatibility and records immutable selection',()=>{
 const records=new Map(),storage={getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v)},buyer={account:{id:'buyer-test'},role:'usuario'};
 const market=createMarketplace({storage,getSession:()=>buyer,uuid:()=> 'test-order'}),p=products[0];
 const v=selectedVariant(p,'M');
 const before=records.get(MARKETPLACE_KEY);
 assert.throws(()=>market.placeOrder([{id:p.id,size:'M',qty:1,color:'Otro',variantId:v.id}]));
 assert.equal(records.get(MARKETPLACE_KEY),before);
 const order=market.placeOrder([{id:p.id,size:'M',qty:1,color:v.color,variantId:v.id}],{intentId:'cart-new'});
 assert.equal(order.items[0].variantId,v.id);
 assert.equal(order.items[0].color,v.color);
 assert.equal(market.placeOrder([{id:p.id,size:'M',qty:1}],{intentId:'cart-new'}).id,order.id);
 assert.throws(()=>market.placeOrder([{id:p.id,size:'M',qty:1,color:'Otro',variantId:v.id}],{intentId:'cart-new'}));
 const saved=records.get(MARKETPLACE_KEY);
 assert.throws(()=>market.placeOrder([{id:p.id,size:'M',qty:1,color:v.color},{id:p.id,size:'M',qty:1,color:'Otro'}]));
 assert.equal(records.get(MARKETPLACE_KEY),saved);
});
