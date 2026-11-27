import { productVariants,productGallery,productColors } from '../catalogo/variantes.js';
import { splitOptions } from './registro-datos.js';
const text=value=>String(value??'').trim().replace(/\s+/g,' ');
const numeric=value=>value!==null&&String(value??'').trim()!==''&&Number.isFinite(Number(value))?Number(value):{invalid:String(value??'')};
export const editFieldLabels={name:'Nombre',price:'Precio',category:'Categoría',style:'Estilo',material:'Material',description:'Descripción',features:'Características',sizes:'Tallas',colors:'Colores',variants:'Existencias',occasions:'Ocasiones',photos:'Fotos y portada'};
export function productEditValues(p) {
  return {stock:0,stockBySize:{},name:p.name,price:p.price,category:p.catalogCategory,style:p.styles?.[0],material:p.material,description:p.description||'',features:(p.features||[]).join('\n'),sizes:(p.sizes||[]).join(', '),colors:productColors(p).join(', '),variants:productVariants({...p,unavailable:false}).map(({size,color,stock})=>({size,color,stock})),photos:productGallery(p),occasions:p.occasions||[]};
}
export function editSnapshot(values) {
  return {name:text(values.name),price:numeric(values.price),category:values.category,style:values.style,material:text(values.material),description:text(values.description),features:String(values.features??'').split(/\r?\n/).map(text).filter(Boolean),sizes:splitOptions(values.sizes),colors:splitOptions(values.colors),variants:(values.variants||[]).map(v=>({size:v.size,color:v.color,stock:numeric(v.stock)})).sort((a,b)=>JSON.stringify([a.color,a.size]).localeCompare(JSON.stringify([b.color,b.size]))),occasions:[...new Set(values.occasions||[])].sort(),photos:values.photos||[]};
}
export const editingRevision=p=>JSON.stringify([p.id,p.ownerId,p.brand,p.publicationStatus||'active',p.updatedAt||'',p.statusChangedAt||'',editSnapshot(productEditValues(p))]);
function same(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));}
export function productEditChanges(product,values) {
  const before=editSnapshot(productEditValues(product)),after=editSnapshot(values);
  return Object.entries(editFieldLabels).filter(([key])=>!same(before[key],after[key])).map(([key,label])=>({key,label,before:before[key],after:after[key]}));
}
export function removedProductVariants(product,values) {
  return productVariants({...product,unavailable:false}).filter(v=>!(values.variants||[]).some(next=>next.size===v.size&&next.color===v.color)).map(({size,color,stock})=>({size,color,stock}));
}
