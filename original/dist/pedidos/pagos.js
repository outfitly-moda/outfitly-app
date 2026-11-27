import { paymentMethods } from '../usuario/compra.js';
const cents=n=>Math.round(n*100);
export function validPayments(order) {
 if(order.payments===undefined)return true;
 const ps=order.payments,ids=new Set(order.items.map(l=>l.brandId));
 if(!Array.isArray(ps)||ps.length>ids.size||new Set(ps.map(p=>p?.brandId)).size!==ps.length)return false;
 return ps.every(p=>{
  if(!p||!ids.has(p.brandId)||!['pendiente','recibido'].includes(p.status)||!Number.isFinite(p.amount)||cents(p.amount)!==order.items.filter(l=>l.brandId===p.brandId).reduce((s,l)=>s+cents(l.amount),0)||!Number.isFinite(Date.parse(p.at)))return false;
  if(p.receivedMethod!==undefined&&(!Object.hasOwn(paymentMethods,p.receivedMethod)||p.status!=='recibido'))return false;
  if(p.reference!==undefined&&(typeof p.reference!=='string'||p.reference.length>80||p.status!=='recibido'))return false;
  if(p.history===undefined)return p.actorId===undefined;
  const owner=order.items.find(l=>l.brandId===p.brandId)?.ownerId,h=p.history;
  if(!Array.isArray(h)||h.length!==2||!['pendiente','no_registrado'].includes(h[0]?.status)||h[1]?.status!=='recibido'||p.status!=='recibido'||h[1].actorId!==owner||p.actorId!==owner||!owner||h[1].at!==p.at||h[1].method!==p.receivedMethod)return false;
  return h.every(e=>typeof e.at==='string'&&Number.isFinite(Date.parse(e.at)))&&Date.parse(h[0].at)>=Date.parse(order.date)&&Date.parse(h[1].at)>=Date.parse(h[0].at);
 });
}
export function confirmBrandPayment(order,{brandId,actorId,method,reference='',confirmed,expectedStatus,at=new Date().toISOString()}) {
 const lines=order.items.filter(l=>l.brandId===brandId);
 if(!actorId||!lines.length||lines.some(l=>l.ownerId!==actorId))throw Error('Solo puedes confirmar pagos de tu marca.');
 if(confirmed!==true)throw Error('Confirma que recibiste el importe de los productos.');
 const previous=order.payments?.find(p=>p.brandId===brandId),status=previous?.status||'no_registrado';
 if(status==='recibido')return order;
 if(status!==expectedStatus)throw Error('El pago cambió. Actualiza Ventas antes de continuar.');
 if(!Object.hasOwn(paymentMethods,method))throw Error('Selecciona el medio por el que recibiste el pago.');
 reference=String(reference).trim();if(reference.length>80)throw Error('La referencia admite hasta 80 caracteres.');
 if(!Number.isFinite(Date.parse(at))||Date.parse(at)<Date.parse(previous?.at||order.date))throw Error('Revisa la fecha del equipo antes de registrar el pago.');
 const payment={brandId,status:'recibido',amount:lines.reduce((s,l)=>s+cents(l.amount),0)/100,at,actorId,receivedMethod:method,reference,history:[{status,at:previous?.at||order.date},{status:'recibido',at,actorId,method}]};
 const updated={...order,payments:[...(order.payments||[]).filter(p=>p.brandId!==brandId),payment]};
 if(!validPayments(updated))throw Error('Revisa los datos y las fechas del pago antes de continuar.');return updated;
}
