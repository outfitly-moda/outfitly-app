import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { products, brands, styles, catalogCategories, findProduct, stockFor, cartLimit, cartAdditionError } from '../dist/data.js';
import { sourceCatalog } from '../dist/catalogo/fuente.js';
import { fullCatalogProducts } from '../dist/catalogo/fichas.js';
import { selectedProductIds } from '../dist/catalogo/seleccion.js';
test('All fifty Excel rows retain original fields and stable unique IDs', () => {
  assert.equal(fullCatalogProducts.length, 50);
  assert.equal(new Set(fullCatalogProducts.map(p => p.id)).size, 50);
  assert.equal(brands.length, 9);
  assert.equal(Object.keys(styles).length, 11);
  for(const record of sourceCatalog) {
    const p = fullCatalogProducts.find(p => p.id === record.id);
    assert.deepEqual(p.originalSource, record.source);
    assert.deepEqual(p.source, { ...record.source, Tienda: brands.find(b => b.id === p.brand).name });
    assert.equal(p.name, record.source.Producto);
    assert.equal(p.price, record.source.Precio);
    assert.equal(brands.find(b => b.id === p.brand).name, p.source.Tienda);
    assert.equal(catalogCategories[p.catalogCategory], record.source['Categoría']);
    assert.equal(styles[p.styles[0]], record.source.Estilo);
  }
  assert.equal(Math.round(fullCatalogProducts.reduce((sum,p)=>sum+p.price,0)*100),441100);
});
test('Updated logo brands have at least ten references each, restricted to their sector', () => {
  assert.equal(products.length,101);
  assert.equal(new Set(selectedProductIds).size,101);
  assert.deepEqual(products.map(p=>p.id),selectedProductIds);
  assert.deepEqual(brands.map(b=>b.name),['Steef Tolentino','Dayana','R. Veló','Yosana','Artemisa','Lila Studio','Marea','By Vale','Ciclo']);
  assert.deepEqual(brands.slice(0,4).map(b=>b.categoryLabel),['Calzado de mujer','Calzado de mujer','Ropa de mujer','Ropa de mujer']);
  for(const brand of brands) {
    const collection=products.filter(p=>p.brand===brand.id);
    assert.ok(collection.length>=10,brand.name);
    assert.equal(new Set(collection.map(p=>p.photo)).size,collection.length,`Repeated design within ${brand.name}`);
    assert.ok(collection.every(p=>brand.allowedTypes.includes(p.type)),`Sector of ${brand.name}`);
    const [x,y,width,height]=brand.logoCrop;
    assert.ok(x>=0&&y>=0&&width>0&&height>0&&x+width<=1254&&y+height<=1254);
    assert.ok(existsSync(new URL('../dist/'+brand.logo,import.meta.url)));
  }
  for(const p of products.filter(p=>['steef-tolentino','dayana'].includes(p.brand))) assert.equal(p.type,'shoes');
  for(const p of products.filter(p=>['r-velo','yosa-boutique'].includes(p.brand))) assert.notEqual(p.type,'shoes');
  for(const category of ['Sandalias','Zapatillas','Mocasines','Botines']) assert.ok(products.some(p=>p.source['Categoría']===category));
  for(const id of ['steef-tolentino','dayana']) assert.equal(products.filter(p=>p.brand===id).length,10);
  assert.equal(products.filter(p=>p.origin==='editorial-demo').length,65);
  assert.equal(products.filter(p=>p.id.startsWith('cat-')).length,36);
  for (const p of products) {
    assert.deepEqual(Object.keys(p.source).sort(),['Categoría','Estilo','Precio','Producto','Tienda']);
    assert.ok(Number.isFinite(p.price)&&p.price>=0);
  }
  for(const p of fullCatalogProducts.filter(p=>!selectedProductIds.includes(p.id))) {
    assert.deepEqual(findProduct(p.id).source,p.source);
    assert.equal(findProduct(p.id).photo,null);
  }
});

test('Photograph descriptions and product colors agree, with light, dark and saturated options', () => {
  const images=JSON.parse(readFileSync(new URL('../dist/catalogo/imagenes.json',import.meta.url)));
  assert.equal(images.length,products.length);
  for(const p of products) {
    const image=images.find(entry=>entry.id===p.id);
    assert.ok(image, `Missing image metadata: ${p.name}`);
    assert.equal(image.colorName,p.colorName);
    assert.equal(image.color,p.color);
    assert.equal(image.path,p.photo);
    const bytes=readFileSync(new URL('../dist/'+p.photo,import.meta.url));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.ok(bytes.readUInt32BE(16)>=700 && bytes.readUInt32BE(20)>=700);
  }
  assert.ok(new Set(products.map(p=>p.color)).size>=15);
  assert.ok(products.filter(p=>/marfil|arena|champagne|natural/i.test(p.colorName)).length<products.length/5);
});
test('Every reference has complete fictional attributes and a traceable generated photograph', () => {
  for(const p of products) {
    assert.equal(p.audience, 'women');
    assert.equal(p.detailsAreFictional, true);
    assert.equal(p.isDemoData, true);
    assert.ok(p.material && p.features.length && p.sizes.length);
    assert.equal(p.stock, p.sizes.reduce((sum,size)=>sum+stockFor(p,size),0));
    assert.ok(p.sizes.every(size => Number.isInteger(stockFor(p,size)) && stockFor(p,size) >= 0));
    assert.match(p.imageLabel, /No es una fotografía oficial/);
    assert.equal(p.photo, `assets/catalogo/${p.photoReferenceId || p.id}.png`);
    assert.ok(existsSync(new URL('../dist/'+p.photo,import.meta.url)), `Missing photo: ${p.name}`);
  }
});
test('Demo stock limits additions per product and size and rejects sold-out sizes', () => {
  const p = products[0], size=p.sizes[0], unavailable=p.sizes.find(size=>stockFor(p,size)===0);
  assert.equal(cartAdditionError(p,size,[]),null);
  assert.ok(cartAdditionError(p,size,[{id:p.id,size,qty:cartLimit(p,size)}]));
  assert.ok(cartAdditionError(p,unavailable,[]));
  assert.ok(cartAdditionError(p,'inventada',[]));
  assert.ok(cartAdditionError(p,size,[],1.5));
  assert.equal(cartAdditionError(p,size,[{id:p.id,size:p.sizes[1],qty:cartLimit(p,p.sizes[1])}]),null);
});
test('Previous saved products remain resolvable without adding them to the new catalogue', () => {
  assert.equal(findProduct('p1').name,'Camisa de lino natural');
  assert.equal(findProduct('p1').legacy,true);
  assert.ok(!products.some(p=>p.id==='p1'));
  const report=JSON.parse(readFileSync(new URL('../dist/catalogo/validacion.json',import.meta.url)));
  assert.equal(report.validRows,50);
  assert.equal(report.errors.length,0);
});
