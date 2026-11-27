import { shipmentsForOrder,orderTracking } from './seguimiento.js';
export const requestTypes={consulta:'Consulta',cancelacion:'Cancelación',devolucion:'Devolución'};
export const requestStates={pendiente:'En revisión',aprobada:'Aprobada',rechazada:'Rechazada',recibida:'Devolución recibida',resuelta:'Resuelta'};
export const requestOpen=r=>r.status==='pendiente'||r.type==='devolucion'&&r.status==='aprobada';
export const brandCancelled=(order,brandId)=>(order.requests||[]).some(r=>r.brandId===brandId&&r.type==='cancelacion'&&r.status==='aprobada');
export function requestTracking(order) {
 const shipments=shipmentsForOrder(order),active=shipments.filter(s=>!brandCancelled(order,s.brandId));
 if(shipments.length&&!active.length)return {...orderTracking(order),status:'cancelado',label:'Cancelado'};
 return {...orderTracking({...order,shipments:active}),shipments};
}
export const requestLines=(order,r)=>(order.items||[]).filter(l=>l.brandId===r.brandId);
export const requestAmount=(order,r)=>requestLines(order,r).reduce((n,l)=>n+Math.round(l.amount*100),0)/100;
export const requestLabel=r=>r.type==='devolucion'&&r.status==='aprobada'?'Esperando recepción':requestStates[r.status]||'No registrado';
const id=v=>typeof v==='string'&&/^[a-z0-9-]+$/.test(v);
const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const owner=(order,brandId)=>order.items.find(l=>l.brandId===brandId)?.ownerId;
export function requestEligibility(order,brandId,type) {
 const s=shipmentsForOrder(order).find(s=>s.brandId===brandId);
 if(!s)return 'Selecciona una marca de este pedido.';
 if(!Object.hasOwn(requestTypes,type))return 'Selecciona un tipo de solicitud válido.';
 if(type==='consulta')return '';
 if(brandCancelled(order,brandId))return 'Las prendas de esta marca ya fueron canceladas.';
 if((order.requests||[]).some(r=>r.brandId===brandId&&r.type==='devolucion'&&r.status==='recibida'))return 'La devolución de estas prendas ya fue recibida.';
 if(type==='cancelacion'&&!['confirmado','preparando','listo_para_envio'].includes(s.status))return 'La cancelación solo puede solicitarse antes de que el envío salga.';
 if(type==='devolucion'&&s.status!=='entregado')return 'La devolución puede solicitarse cuando el envío esté entregado.';
 return '';
}
export function validRequests(order) {
 try {
  if(order.requests===undefined)return true;
  if(!Array.isArray(order.requests)||order.requests.length>50||new Set(order.requests.map(r=>r.id)).size!==order.requests.length)return false;
  const completed=new Set();
  for(const r of order.requests){
   if(!/^request-[a-z0-9-]+$/.test(r.id)||!Object.hasOwn(requestTypes,r.type)||!Object.hasOwn(requestStates,r.status)||!order.items.some(l=>l.brandId===r.brandId)||!text(r.message,600)||!date(r.at))return false;
   if(r.scope!==undefined&&r.scope!=='marca_completa')return false;
   // Legacy pending requests remain readable. New resolutions always have an auditable history.
   if(r.history===undefined){if(r.status!=='pendiente'||r.refund!==undefined||r.stockRestoredAt!==undefined)return false;continue;}
   const h=r.history,states=r.status==='pendiente'?['pendiente']:r.type==='consulta'?['pendiente','resuelta']:r.status==='rechazada'?['pendiente','rechazada']:r.type==='devolucion'&&r.status==='recibida'?['pendiente','aprobada','recibida']:r.status==='aprobada'?['pendiente','aprobada']:['pendiente'];
   if(!Array.isArray(h)||h.length!==states.length||r.status!==states.at(-1)||h[0].at!==r.at)return false;
   for(let i=0;i<h.length;i++)if(h[i].status!==states[i]||!date(h[i].at)||Date.parse(h[i].at)<Date.parse(i?h[i-1].at:order.date)||h[i].actorId!==(i?owner(order,r.brandId):order.buyerId)||i>0&&!text(h[i].message,600))return false;
   const restored=r.type==='cancelacion'&&r.status==='aprobada'||r.type==='devolucion'&&r.status==='recibida';
   if(restored?r.stockRestoredAt!==h.at(-1).at:r.stockRestoredAt!==undefined)return false;
   if(restored){if(completed.has(r.brandId))return false;completed.add(r.brandId);}
   if(r.refund!==undefined){
    const f=r.refund,p=order.payments?.find(p=>p.brandId===r.brandId),amount=requestAmount(order,r);
    if(!restored||p?.status!=='recibido'||!Number.isFinite(f.amount)||f.amount<=0||Math.round(f.amount*100)!==Math.round(amount*100)||f.amount>p.amount||!['yape','plin','tarjeta','efectivo'].includes(f.method)||!text(f.reference,80)||f.actorId!==owner(order,r.brandId)||!date(f.at)||Date.parse(f.at)<Math.max(Date.parse(r.stockRestoredAt),Date.parse(p.at)))return false;
   }
  }
  return true;
 }catch{return false;}
}
export function newRequest(order,{brandId,type,message},requestId,at=new Date().toISOString()) {
 message=String(message||'').trim();
 if(!text(message,600))throw Error('Describe el motivo de tu solicitud (máximo 600 caracteres).');
 const reason=requestEligibility(order,brandId,type);if(reason)throw Error(reason);
 const existing=(order.requests||[]).find(r=>r.brandId===brandId&&r.type===type&&requestOpen(r));
 if(existing){if(existing.message===message)return order;throw Error('Ya tienes una solicitud de este tipo abierta para esta marca.');}
 if((order.requests||[]).length>=50)throw Error('Este pedido alcanzó el máximo de solicitudes.');
 const r={id:requestId,type,brandId,message,status:'pendiente',scope:'marca_completa',at,history:[{status:'pendiente',at,actorId:order.buyerId}]};
 const updated={...order,requests:[...(order.requests||[]),r]};
 if(!validRequests(updated))throw Error('No pudimos validar la solicitud. Actualiza el pedido.');return updated;
}
export function resolveRequest(order,requestId,{actorId,status,expectedStatus,message,confirmed,at=new Date().toISOString()}) {
 const r=order.requests?.find(r=>r.id===requestId);
 if(!r||!id(actorId)||owner(order,r.brandId)!==actorId||requestLines(order,r).some(l=>l.ownerId!==actorId))throw Error('Solo puedes responder solicitudes de tu marca.');
 if(r.status===status)return order;
 if(r.status!==expectedStatus)throw Error('La solicitud cambió. Actualiza antes de responder.');
 const allowed=r.status==='pendiente'?(r.type==='consulta'?['resuelta']:['aprobada','rechazada']):r.type==='devolucion'&&r.status==='aprobada'?['recibida']:[];
 if(!allowed.includes(status))throw Error('Esta resolución no está disponible para la solicitud.');
 message=String(message||'').trim();if(!text(message,600)||confirmed!==true)throw Error('Escribe una respuesta y confirma la revisión de las prendas.');
 if(status==='aprobada'){const reason=requestEligibility(order,r.brandId,r.type);if(reason)throw Error(reason);}
 const history=[...(r.history||[{status:'pendiente',at:r.at,actorId:order.buyerId}]),{status,at,actorId,message}];
 const restored=r.type==='cancelacion'&&status==='aprobada'||r.type==='devolucion'&&status==='recibida';
 const updated={...order,requests:order.requests.map(q=>q.id===requestId?{...q,scope:'marca_completa',status,history,...(restored?{stockRestoredAt:at}:{})}:q)};
 if(!validRequests(updated))throw Error('No pudimos validar la resolución y su historial.');return updated;
}
export function recordRefund(order,requestId,{actorId,confirmed,method,reference,at=new Date().toISOString()}) {
 const r=order.requests?.find(r=>r.id===requestId);
 if(!r||owner(order,r.brandId)!==actorId)throw Error('Solo puedes registrar reembolsos de tu marca.');
 if(r.refund)return order;
 if(!r.stockRestoredAt)throw Error('Primero aprueba la cancelación o registra la recepción de la devolución.');
 if(confirmed!==true)throw Error('Confirma que ya realizaste el reembolso por fuera de Outfitly.');
 const refund={amount:requestAmount(order,r),method,reference:String(reference||'').trim(),at,actorId};
 const updated={...order,requests:order.requests.map(q=>q.id===requestId?{...q,refund}:q)};
 if(!validRequests(updated))throw Error('Revisa el pago recibido, el medio y la referencia del reembolso.');return updated;
}
// Restoration uses the exact purchased size/colour and never republishes an archived product.
export function restoreRequestStock(products,order,request) {
 let updated=products.map(p=>({...p,stockBySize:{...p.stockBySize},...(p.variants?{variants:p.variants.map(v=>({...v}))}:{})}));
 for(const l of requestLines(order,request)){
  const p=updated.find(p=>p.id===l.productId&&p.ownerId===l.ownerId&&p.brand===l.brandId);
  const error=()=>Error(`No se puede reponer «${l.name}», talla ${l.size}${l.color?' / '+l.color:''}. Restaura esa combinación en Productos y vuelve a revisar la solicitud.`);
  if(!p||!p.sizes.includes(l.size))throw error();
  if(p.variants){const v=p.variants.find(v=>v.size===l.size&&v.color===l.color);if(!v||v.stock+l.qty>999)throw error();v.stock+=l.qty;p.stockBySize[l.size]=p.variants.filter(v=>v.size===l.size).reduce((n,v)=>n+v.stock,0);}
  else{if(!Number.isInteger(p.stockBySize[l.size])||p.stockBySize[l.size]+l.qty>999)throw error();p.stockBySize[l.size]+=l.qty;}
  p.stock=Object.values(p.stockBySize).reduce((n,q)=>n+q,0);p.updatedAt=request.stockRestoredAt;
 }
 return updated;
}
