const types=['image/jpeg','image/png','image/webp'];
const idValue=v=>typeof v==='string'&&/^[a-z0-9-]+$/.test(v);
export const deliveryProofLimit=3*1024*1024;
export function validProofMetadata(p) { return !!p&&typeof p.id==='string'&&/^proof-[a-z0-9-]+$/.test(p.id)&&idValue(p.brandId)&&idValue(p.ownerId)&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=100&&types.includes(p.type)&&Number.isInteger(p.size)&&p.size>0&&p.size<=deliveryProofLimit&&Number.isFinite(Date.parse(p.at)); }
export function validDeliveryProofs(order) {
 const ps=order.deliveryProofs;if(ps===undefined)return true;
 return Array.isArray(ps)&&new Set(ps.map(p=>p?.id)).size===ps.length&&ps.length<=new Set(order.items.map(l=>l.brandId)).size&&new Set(ps.map(p=>p?.brandId)).size===ps.length&&ps.every(p=>validProofMetadata(p)&&order.items.some(l=>l.brandId===p.brandId&&l.ownerId===p.ownerId)&&order.shipments?.some(s=>s.brandId===p.brandId&&s.ownerId===p.ownerId&&s.status==='entregado'&&Date.parse(p.at)>=Date.parse(s.history.at(-1).at)));
}
export function proofMetadata(file,{id,brandId,ownerId,at=new Date().toISOString()}) {
 if(!file||!types.includes(file.type)||!Number.isInteger(file.size)||file.size<=0||file.size>deliveryProofLimit)throw Error('Adjunta una imagen JPG, PNG o WebP de hasta 3 MB.');
 const name=String(file.name||'Comprobante de entrega').replace(/[\\/\x00-\x1f]/g,' ').trim().slice(0,100)||'Comprobante de entrega';
 const p={id,brandId,ownerId,name,type:file.type,size:file.size,at};if(!validProofMetadata(p))throw Error('No pudimos preparar el comprobante.');return p;
}
export async function validateDeliveryImage(file) {
 const bytes=new Uint8Array(await file.arrayBuffer()),type=file.type;
 const signature=type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:type==='image/png'?[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n):type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 if(!signature)throw Error('El archivo no corresponde al formato de imagen indicado.');
 const url=URL.createObjectURL(file);
 try {await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>img.naturalWidth&&img.naturalHeight?resolve():reject(Error('La imagen está vacía.'));img.onerror=()=>reject(Error('No pudimos abrir la imagen. Elige otra foto.'));img.src=url;});}finally{URL.revokeObjectURL(url);}
}
// Blob data stays in IndexedDB; orders contain only small validated metadata.
export function createProofStore({indexedDB=globalThis.indexedDB}={}) {
 let opening;
 const open=()=>opening||(opening=new Promise((resolve,reject)=>{
  if(!indexedDB){reject(Error('Este navegador no permite guardar archivos de entrega.'));return;}
  const r=indexedDB.open('outfitly-delivery-files-v1',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('files'))r.result.createObjectStore('files',{keyPath:'id'});};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null;};resolve(r.result);};
  r.onerror=()=>{opening=null;reject(Error('No pudimos abrir el almacenamiento de archivos.'));};r.onblocked=()=>{opening=null;reject(Error('Cierra otras pestañas de Outfitly y vuelve a intentar.'));};
 }));
 async function run(mode,action){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('files',mode),request=action(tx.objectStore('files'));let result;request.onsuccess=()=>result=request.result;tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(Error('No pudimos guardar o leer el archivo. Revisa el espacio disponible en este navegador.'));});}
 return {put:(id,blob,scope)=>run('readwrite',s=>s.add({id,blob,...scope})),get:async(id,scope)=>{const saved=await run('readonly',s=>s.get(id));if(!saved)return undefined;if(!scope||['ownerId','orderId','brandId'].some(k=>saved[k]!==scope[k]))throw Error('El archivo no corresponde a este envío.');return saved.blob;},remove:id=>run('readwrite',s=>s.delete(id))};
}
export async function saveDeliveryProof({marketplace,store,getActor,orderId,brandId,file,id,validate=validateDeliveryImage}) {
 const actor=getActor(),context=marketplace.deliveryProofContext(orderId,brandId),meta=proofMetadata(file,{id,brandId,ownerId:context.ownerId});
 await validate(file);await store.put(id,file,{ownerId:context.ownerId,orderId,brandId});
 try {if(getActor()!==actor)throw Error('La sesión cambió. Vuelve a entrar a tu pedido.');marketplace.attachDeliveryProof(orderId,brandId,meta);}
 catch(error){try{await store.remove(id);}catch{}throw error;}
 return meta;
}
