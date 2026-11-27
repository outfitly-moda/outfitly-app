import { catalogProducts } from '../catalogo/fichas.js';

export class RegistrationError extends Error {
  constructor(message,field){super(message);this.fields=field?{[field]:message}:{};}
}
export const splitOptions = value => String(value??'').split(',').map(v=>v.trim().replace(/\s+/g,' ')).filter(Boolean);
export const stockField = (size,color) => 'variant-'+encodeURIComponent(color)+'-'+encodeURIComponent(size);
const fail=(field,message)=>{throw new RegistrationError(message,field);};
const photoBytes=src=>{const data=src.slice(src.indexOf(',')+1),padding=data.endsWith('==')?2:data.endsWith('=')?1:0;return data.length*3/4-padding;};
export const validPhoto = src => {
  if(typeof src!=='string')return false;
  if(catalogProducts.some(p=>p.photo===src))return true;
  if(src.length>1400000||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(src))return false;
  const data=src.slice(src.indexOf(',')+1),padding=data.endsWith('==')?2:data.endsWith('=')?1:0;
  return data.length%4===0&&data.length*3/4-padding<=1024*1024;
};
export function validateGallery(photos,{required=true}={}) {
  if(!Array.isArray(photos)||photos.length>5||(required&&!photos.length)||photos.some(src=>!validPhoto(src))||new Set(photos).size!==photos.length)fail('photos','Añade entre 1 y 5 fotos diferentes, JPG, PNG o WebP de hasta 1 MB cada una.');
  if(photos.filter(src=>src.startsWith('data:')).reduce((sum,src)=>sum+photoBytes(src),0)>2*1024*1024)fail('photos','Las fotos adjuntas pueden ocupar hasta 2 MB en total. Usa imágenes más ligeras.');
  return [...photos];
}
export function validateVariants(sizes,colors,variants) {
  const names=splitOptions(colors),keys=names.map(c=>c.toLocaleLowerCase('es'));
  if(!names.length||names.length>8||new Set(keys).size!==names.length||names.some(c=>c.length>30||/[<>\u0000-\u001f]/.test(c)))fail('colors','Escribe entre 1 y 8 colores diferentes, separados por comas (máximo 30 caracteres cada uno).');
  if(!Array.isArray(variants)||variants.length!==sizes.length*names.length)fail('colors','Revisa las existencias de todas las combinaciones de talla y color.');
  const result=[];
  for(const color of names)for(const size of sizes){
    const matches=variants.filter(v=>v?.size===size&&v.color===color),v=matches[0];
    if(matches.length!==1||!['number','string'].includes(typeof v.stock)||String(v.stock).trim()===''||!Number.isInteger(Number(v.stock))||Number(v.stock)<0||Number(v.stock)>999)fail(stockField(size,color),'Cada combinación debe tener existencias enteras entre 0 y 999.');
    result.push({size,color,stock:Number(v.stock)});
  }
  return result;
}
export const aggregateStock = (sizes,variants) => Object.fromEntries(sizes.map(size=>[size,variants.filter(v=>v.size===size).reduce((sum,v)=>sum+v.stock,0)]));
export function validRegistrationDetails(p) {
  try {
    if(p.description!==undefined&&(typeof p.description!=='string'||p.description.length>300))return false;
    if(p.photos!==undefined&&(validateGallery(p.photos)[0]!==p.photo))return false;
    if(p.variants!==undefined){
      const colors=[...new Set(p.variants.map(v=>v.color))].join(',');
      const variants=validateVariants(p.sizes,colors,p.variants),stocks=aggregateStock(p.sizes,variants);
      if(p.sizes.some(s=>stocks[s]!==p.stockBySize[s]))return false;
    }
    if(p.publicationIntent!==undefined&&!/^draft-[a-z0-9-]{1,80}$/.test(p.publicationIntent))return false;
    return true;
  }catch{return false;}
}

// One explicit draft per account and active brand. It never enters the public marketplace.
export function createPublicationDraftStore({storage=globalThis.localStorage,getSession,getBrandId,uuid=()=>crypto.randomUUID()}={}) {
  function scope(){const s=getSession?.();if(s?.role!=='emprendedor'||!s.account?.id)throw new RegistrationError('Entra como emprendedora para guardar un borrador.');return `outfitly-product-draft-v1:${s.account.id}:${getBrandId?.()||'sin-marca'}`;}
  function keys(){const key=scope();return [...new Set([key,key.replace(/:[^:]+$/,':sin-marca')])];}
  function decode(raw){if(!raw)return null;const d=JSON.parse(raw);if(!d||!/^draft-[a-z0-9-]{1,80}$/.test(d.id)||!d.values||!Number.isFinite(Date.parse(d.savedAt))||raw.length>3000000)throw Error();return d;}
  function load(){try {for(const key of keys()){const draft=decode(storage.getItem(key));if(draft)return draft;}return null;}catch(error){if(error instanceof RegistrationError)throw error;throw new RegistrationError('No pudimos recuperar tu borrador. No se ha reemplazado.');}}
  return {
    newId:()=> 'draft-'+uuid(),load,
    save(id,values){if(!/^draft-[a-z0-9-]{1,80}$/.test(id))throw new RegistrationError('No pudimos identificar el borrador.');const data={id,values,savedAt:new Date().toISOString()},json=JSON.stringify(data);if(json.length>3000000)throw new RegistrationError('El borrador es demasiado grande. Reduce el peso de las fotos.');try{storage.setItem(scope(),json);}catch{throw new RegistrationError('No pudimos guardar el borrador. Revisa el espacio del navegador; tus cambios siguen en pantalla.');}return data;},
    clear(id){try{for(const key of keys())if(decode(storage.getItem(key))?.id===id)storage.removeItem(key);}catch{throw new RegistrationError('El producto se publicó, pero el borrador no se pudo limpiar. Volver a publicarlo no lo duplicará.');}},
  };
}
