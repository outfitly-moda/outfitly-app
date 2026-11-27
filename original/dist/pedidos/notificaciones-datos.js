import { reviewEligible } from './valoraciones-datos.js';
import { orderCode,stageLabel } from './seguimiento.js';
import { requestTypes,requestLabel } from './solicitudes-datos.js';
export const NOTIFICATIONS_PREFIX='outfitly-notifications-v1:';
export const notificationLimit=300;
export const notificationTypes={pedidos:'Pedidos',envios:'Envíos',pagos:'Pagos',solicitudes:'Solicitudes',mensajes:'Mensajes',valoraciones:'Valoraciones',cuenta:'Tu emprendimiento',marca:'Tu marca'};
const validDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
function actor(session){
 if(typeof session?.account?.id!=='string'||!/^[a-z0-9-]+$/.test(session.account.id)||!['usuario','emprendedor'].includes(session?.role))throw Error('Inicia sesión para consultar tus notificaciones.');
 return session.account.id+':'+session.role;
}
const eventId=(...parts)=>'notice:'+parts.map(encodeURIComponent).join(':');
// Derive from recorded events only. Reading this projection never writes receipts.
export function notificationsFor(orders,session){
 actor(session);const buyer=session.role==='usuario',accountId=session.account.id,events=[];
 const add=(order,brandId,type,token,at,title,description,target)=>{
  if(!validDate(at))return;
  const lines=order.items.filter(l=>l.brandId===brandId);
  events.push({recipient:actor(session),id:eventId(order.id,brandId,type,token),type,at,title,description,orderId:order.id,reference:orderCode(order.id),brandId,brandName:lines[0]?.brandName||'Marca no registrada',target});
 };
 for(const order of orders){
  if(buyer&&order.buyerId!==accountId)continue;
  const lines=buyer?order.items:order.items.filter(l=>l.ownerId===accountId);
  for(const brandId of new Set(lines.map(l=>l.brandId))){
   const own=lines.filter(l=>l.brandId===brandId),ownerId=own[0].ownerId;
   if(!own.length||!buyer&&(!ownerId||order.items.filter(l=>l.brandId===brandId).some(l=>l.ownerId!==accountId)))continue;
   const brandName=own[0].brandName||'Marca no registrada',context=own.slice(0,2).map(l=>l.qty+' × '+l.name).join(' · ')+(own.length>2?' · +'+(own.length-2)+' productos':''),orderTarget={kind:'order',orderId:order.id,brandId};
   add(order,brandId,'pedidos','created',order.date,buyer?'Tu pedido está registrado':'Recibiste un pedido',context,orderTarget);
   // Absent shipment metadata is not evidence of a shipping update.
   if(buyer)for(const [index,event] of (order.shipments?.find(s=>s.brandId===brandId)?.history||[]).entries()){
    if(index===0)continue;
    add(order,brandId,'envios','stage-'+index,event.at,'Envío: '+stageLabel(event.status),brandName+' actualizó el envío de tus prendas.',orderTarget);
   }
   if(buyer)for(const p of order.payments||[])if(p.brandId===brandId&&p.status==='recibido')add(order,brandId,'pagos','received',p.at,'Pago registrado por la marca',brandName+' registró el pago recibido de tus prendas.',orderTarget);
   for(const r of order.requests||[])if(r.brandId===brandId){
    const target={kind:'request',orderId:order.id,brandId,requestId:r.id};
    if(!buyer)add(order,brandId,'solicitudes',r.id+'-created',r.at,'Nueva solicitud de '+(requestTypes[r.type]||'atención').toLowerCase(),context,target);
    if(buyer)for(const [index,h] of (r.history||[]).entries())if(index>0)add(order,brandId,'solicitudes',r.id+'-'+index,h.at,(requestTypes[r.type]||'Solicitud')+': '+requestLabel({...r,status:h.status}),brandName+' actualizó tu solicitud.',target);
    if(buyer&&r.refund)add(order,brandId,'pagos',r.id+'-refund',r.refund.at,'Reembolso registrado',brandName+' registró el reembolso de las prendas. Consulta el detalle de la solicitud.',target);
   }
   for(const m of order.messages||[])if(m.brandId===brandId&&m.senderRole!==(buyer?'usuario':'emprendedor')&&m.senderId===(buyer?ownerId:order.buyerId))add(order,brandId,'mensajes',m.id,m.at,buyer?'Tienes un mensaje de la marca':'Tienes un mensaje de una compradora',context,{kind:'messages',orderId:order.id,brandId});
   if(!buyer)for(const r of order.reviews||[])if(own.some(l=>l.productId===r.productId)&&reviewEligible(order,r.productId)){
    const name=own.find(l=>l.productId===r.productId).name;
    add(order,brandId,'valoraciones',r.productId+'-'+(r.revision||r.at),r.at,r.revision>1?'Valoración actualizada':r.revision===1?'Nueva valoración de una prenda':'Valoración de una prenda',name+' · '+r.rating+' de 5 estrellas',{kind:'product',orderId:order.id,brandId,productId:r.productId});
   }
  }
 }
 const unique=[...new Map(events.map(e=>[e.id,e])).values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
 return {events:unique.slice(0,notificationLimit),total:unique.length,limited:unique.length>notificationLimit};
}
export function createNotificationStore(storage){
 const key=session=>NOTIFICATIONS_PREFIX+actor(session);
 function read(session){
  let raw;try{raw=storage.getItem(key(session));}catch{throw Error('No pudimos consultar la lectura de tus notificaciones. Vuelve a intentarlo.');}
  if(raw===null)return {};
  try{
   const value=JSON.parse(raw);
   if(value?.version!==1||!value.read||typeof value.read!=='object'||Array.isArray(value.read)||Object.keys(value.read).length>10000||Object.entries(value.read).some(([id,date])=>!id.startsWith('notice:')||id.length>1000||!validDate(date)))throw Error();
   return value.read;
  }catch{throw Error('No pudimos recuperar la lectura guardada de esta cuenta. No se han modificado tus datos.');}
 }
 return {
  key,read,
  markRead(session,ids,events,at=new Date().toISOString()){
   actor(session);
   if(!Array.isArray(ids)||ids.length>notificationLimit||new Set(ids).size!==ids.length||!validDate(at)||ids.some(id=>!events.some(e=>e.id===id&&e.recipient===actor(session))))throw Error('Solo puedes marcar avisos de tu cuenta y perfil actuales. Actualiza el listado.');
   const records=read(session),next={...records};let changed=false;
   for(const id of ids)if(!Object.hasOwn(next,id)){next[id]=at;changed=true;}
   if(!changed)return records;
   if(Object.keys(next).length>10000)throw Error('La lectura alcanzó el límite de esta versión. Tus avisos e historial se conservan.');
   try{storage.setItem(key(session),JSON.stringify({version:1,read:next}));}catch{throw Error('No pudimos guardar la lectura. El aviso sigue sin leer; inténtalo de nuevo.');}
   return next;
  }
 };
}
export function filterNotifications(events,read,filters={}){
 const query=String(filters.query||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return events.filter(e=>(filters.status!=='unread'||!Object.hasOwn(read,e.id))&&(!filters.type||filters.type==='all'||e.type===filters.type)&&(!query||[e.title,e.description,e.reference,e.brandName].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query)));
}
