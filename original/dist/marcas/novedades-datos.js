import { publicProduct } from '../emprendedor/estado-producto.js';
export const BRAND_NEWS_KEY = 'outfitly-brand-news-v1';
export const newsTypes = { coleccion:'Nueva colección', producto:'Producto destacado', anuncio:'Anuncio de la marca', promocion:'Promoción' };
export const newsStates = { draft:'Borrador', published:'Publicada', archived:'Archivada' };
export class BrandNewsError extends Error { constructor(message,fields={}) { super(message); this.fields=fields; } }
const validId=id=>typeof id==='string'&&/^[a-z0-9-]{1,100}$/.test(id);
const validDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const fieldsOf = record => ({title:record.title,body:record.body,type:record.type,productIds:record.productIds,coverProductId:record.coverProductId,status:record.status});
export function validateNews(values,{products,brandId,status}) {
 const fields={},text=(name,max)=>{const value=typeof values[name]==='string'?values[name].trim():'';if(value.length>max)fields[name]=`Usa como máximo ${max} caracteres.`;return value;};
 const title=text('title',90).replace(/\s+/g,' '),body=text('body',1200),type=values.type;
 if(status==='published'&&!title)fields.title='Escribe un título para tu novedad.';
 if(status==='published'&&!body)fields.body='Cuenta qué quieres compartir con tus compradoras.';
 if(!Object.hasOwn(newsTypes,type))fields.type='Elige un tipo de novedad.';
 const ids=values.productIds??[];
 if(!Array.isArray(ids)||ids.length>4||ids.some(id=>!validId(id)))fields.productIds='Elige hasta cuatro productos de esta marca.';
 const productIds=Array.isArray(ids)?[...new Set(ids)]:[];
 if(productIds.some(id=>!products.some(p=>p.id===id&&p.brand===brandId)))fields.productIds='Solo puedes vincular productos de esta marca.';
 if(status==='published'&&productIds.some(id=>!products.some(p=>p.id===id&&p.brand===brandId&&publicProduct(p))))fields.productIds='Retira los productos pausados o retirados antes de publicar.';
 const coverProductId=values.coverProductId||'';
 if(typeof coverProductId!=='string'||coverProductId&&!productIds.includes(coverProductId))fields.coverProductId='Elige la imagen de uno de los productos vinculados o Sin imagen.';
 if(Object.keys(fields).length)throw new BrandNewsError('Revisa los campos indicados antes de guardar.',fields);
 return {title,body,type,productIds,coverProductId,status};
}
export function createBrandNewsStore({storage,getSession,getCatalog,uuid=()=>globalThis.crypto.randomUUID(),now=()=>Date.now()}) {
 const store=storage||{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
 function read(){
  try{
   const data=JSON.parse(store.getItem(BRAND_NEWS_KEY)||'{"version":1,"news":[]}');
   if(data?.version!==1||!Array.isArray(data.news)||data.news.length>500||!data.news.every(n=>n&&[n.id,n.ownerId,n.brandId,n.intentId].every(validId)&&Number.isSafeInteger(n.revision)&&n.revision>0&&Object.hasOwn(newsStates,n.status)&&Object.hasOwn(newsTypes,n.type)&&typeof n.title==='string'&&n.title.length<=90&&typeof n.body==='string'&&n.body.length<=1200&&(n.status!=='published'||n.title.trim()&&n.body.trim())&&Array.isArray(n.productIds)&&n.productIds.length<=4&&n.productIds.every(validId)&&new Set(n.productIds).size===n.productIds.length&&typeof n.coverProductId==='string'&&(!n.coverProductId||n.productIds.includes(n.coverProductId))&&validDate(n.createdAt)&&validDate(n.updatedAt)&&(!n.publishedAt||validDate(n.publishedAt))&&(n.status!=='published'||validDate(n.publishedAt))))throw Error();
   if(new Set(data.news.map(n=>n.id)).size!==data.news.length||new Set(data.news.map(n=>n.ownerId+':'+n.intentId)).size!==data.news.length)throw Error();
   return data;
  }catch{throw new BrandNewsError('No pudimos leer las novedades guardadas. Revisa el almacenamiento del navegador e inténtalo de nuevo.');}
 }
 function write(data){try{store.setItem(BRAND_NEWS_KEY,JSON.stringify(data));}catch{throw new BrandNewsError('No pudimos guardar la novedad. El almacenamiento puede estar lleno. Tu texto sigue en el formulario.');}}
 function merchant(owner){const session=getSession?.();if(session?.role!=='emprendedor'||!validId(session.account?.id))throw new BrandNewsError('Ingresa como emprendedora para gestionar novedades.');if(owner&&owner!==session.account.id)throw new BrandNewsError('La cuenta activa cambió. Abre el formulario de nuevo.');return session.account.id;}
 function owns(data,id,owner){const news=data.news.find(n=>n.id===id&&n.ownerId===owner);if(!news)throw new BrandNewsError('No encontramos esta novedad entre las de tu marca.');return news;}
 function revision(record,expected){if(expected!==record.revision)throw new BrandNewsError('Esta novedad cambió en otra pestaña. Tu texto se conserva. Carga la versión guardada antes de continuar.');}
 const time=previous=>new Date(Math.max(Number(now()),Date.parse(previous?.updatedAt||'')||0)).toISOString();
 function editor(id){const owner=merchant(),catalog=getCatalog(),record=id?owns(read(),id,owner):null;const brand=catalog.brands.find(b=>b.ownerId===owner&&(record?b.id===record.brandId:!b.deletedAt))||null;
  return {record,brand,ownerId:owner,products:brand?catalog.products.filter(p=>p.ownerId===owner&&p.brand===brand.id):[]};}
 return {
  read,
  editor,
  manager(){const owner=merchant(),catalog=getCatalog();return {brand:catalog.brands.find(b=>b.ownerId===owner&&!b.deletedAt)||null,records:read().news.filter(n=>n.ownerId===owner).map(n=>({...n,brand:catalog.brands.find(b=>b.id===n.brandId&&b.ownerId===owner)||null})).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)||b.id.localeCompare(a.id))};},
  publicNews(){const catalog=getCatalog();return read().news.filter(n=>n.status==='published'&&catalog.brands.some(b=>b.id===n.brandId&&b.ownerId===n.ownerId&&!b.deletedAt)).map(n=>{
   const b=catalog.brands.find(b=>b.id===n.brandId),products=n.productIds.map(id=>catalog.products.find(p=>p.id===id&&p.brand===b.id&&publicProduct(p))).filter(Boolean).map(p=>({id:p.id,name:p.name,photo:p.photo,price:p.price}));
   return {id:n.id,brandId:b.id,brand:{id:b.id,name:b.name,city:b.city,logo:b.logo||'',initials:b.initials||b.name.slice(0,2),published:true},title:n.title,body:n.body,type:n.type,publishedAt:n.publishedAt,updatedAt:n.updatedAt,products,unavailableCount:n.productIds.length-products.length,photo:products.find(p=>p.id===n.coverProductId)?.photo||''};
  }).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||b.id.localeCompare(a.id));},
  save(values,{id=null,expectedRevision=0,ownerId,intentId}={}){
   const owner=merchant(ownerId),data=read(),catalog=getCatalog();
   const previous=id?owns(data,id,owner):null;
   if(previous)revision(previous,expectedRevision);
   if(previous?.status==='archived')throw new BrandNewsError('Restaura esta novedad como borrador antes de editarla.');
   const brand=catalog.brands.find(b=>b.id===values.brandId&&b.ownerId===owner&&!b.deletedAt);
   if(!brand||previous&&previous.brandId!==brand.id)throw new BrandNewsError('Necesitas tu marca activa para guardar una novedad.');
   const status=values.status;
   if(!['draft','published'].includes(status)||previous?.status==='published'&&status==='draft')throw new BrandNewsError('Para ocultar una publicación, archívala desde Novedades de mi marca.');
   const content=validateNews(values,{products:catalog.products.filter(p=>p.ownerId===owner),brandId:brand.id,status});
   if(!validId(intentId||previous?.intentId))throw new BrandNewsError('Vuelve a abrir el formulario para guardar la novedad.');
   const repeated=!id&&data.news.find(n=>n.ownerId===owner&&n.intentId===intentId);
   if(repeated){if(repeated.brandId===brand.id&&JSON.stringify(fieldsOf(repeated))===JSON.stringify(content))return repeated;throw new BrandNewsError('Este formulario ya se guardó. Abre la novedad desde el listado para editarla.');}
   if(previous&&JSON.stringify(fieldsOf(previous))===JSON.stringify(content))return previous;
   if(!previous&&(data.news.length>=500||data.news.filter(n=>n.brandId===brand.id).length>=100))throw new BrandNewsError('Alcanzaste el límite local de novedades. No se borró ninguna publicación.');
   const at=time(previous),record={...(previous||{id:'news-'+uuid(),ownerId:owner,brandId:brand.id,intentId,createdAt:at}),...content,updatedAt:at,revision:(previous?.revision||0)+1,...(status==='published'?{publishedAt:previous?.publishedAt||at}:{})};
   write({...data,news:previous?data.news.map(n=>n.id===record.id?record:n):[...data.news,record]});return record;
  },
  changeStatus(id,next,expectedRevision){const owner=merchant(),data=read(),previous=owns(data,id,owner),catalog=getCatalog();revision(previous,expectedRevision);
   if(next===previous.status)return previous;
   if(next!=='archived'&&!(next==='draft'&&previous.status==='archived'))throw new BrandNewsError('Elige Archivar o Restaurar borrador.');
   if(next==='draft'&&!catalog.brands.some(b=>b.id===previous.brandId&&b.ownerId===owner&&!b.deletedAt))throw new BrandNewsError('Restaura primero tu marca desde Mi marca.');
   const record={...previous,status:next,updatedAt:time(previous),revision:previous.revision+1};write({...data,news:data.news.map(n=>n.id===id?record:n)});return record;
  },
 };
}
export function filterNews(records,filters={},followed=[]){
 const query=String(filters.query||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').trim();
 const rows=records.filter(n=>(!filters.type||filters.type==='all'||n.type===filters.type)&&(!filters.status||filters.status==='all'||n.status===filters.status)&&(!filters.brand||filters.brand==='all'||(n.brandId||n.brand?.id)===filters.brand)&&(filters.scope!=='following'||followed.includes(n.brandId))&&(!query||[n.title,n.body,n.brand?.name,newsTypes[n.type]].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').includes(query)));
 const pages=Math.max(1,Math.ceil(rows.length/12)),page=Math.min(pages,Math.max(1,Number.parseInt(filters.page,10)||1));return {rows,page,pages,visible:rows.slice((page-1)*12,page*12)};
}
