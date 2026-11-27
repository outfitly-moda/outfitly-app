import {locationLabel} from '../ubicacion/peru.js';
import { validReviews } from './valoraciones-datos.js';
import { validMessages } from './mensajes-datos.js';
import { validRequests,requestLabel,requestTypes } from './solicitudes-datos.js';
export { requestEligibility } from './solicitudes-datos.js';
import { validPayments } from './pagos.js';
import { validDeliveryProofs } from './comprobantes.js';
import { validateCheckout, paymentMethods } from '../usuario/compra.js';
import { shipmentsForOrder, orderCode, stageLabel } from './seguimiento.js';
const cents=n=>Math.round(n*100);
const sameValue=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(key=>Object.hasOwn(b,key)&&sameValue(a[key],b[key]));
export function deliveryDetails(values,options) {
  const {paymentMethod,...delivery}=validateCheckout(values,options);
  return delivery;
}
export function initialPayments(items,date) {
  return [...new Set(items.map(line=>line.brandId))].map(brandId=>({brandId,status:'pendiente',amount:items.filter(line=>line.brandId===brandId).reduce((sum,line)=>sum+cents(line.amount),0)/100,at:date}));
}
export function brandPayments(order) {
  return [...new Set((order.items||[]).map(line=>line.brandId))].map(brandId=>({brandId,brandName:order.items.find(line=>line.brandId===brandId)?.brandName||'No registrado',amount:order.items.filter(line=>line.brandId===brandId).reduce((sum,line)=>sum+cents(line.amount),0)/100,...order.payments?.find(payment=>payment.brandId===brandId),status:order.payments?.find(payment=>payment.brandId===brandId)?.status||'no_registrado'}));
}
export const paymentLabel=status=>({pendiente:'Pago pendiente',recibido:'Pago recibido',no_registrado:'No registrado'}[status]||'No registrado');
export function paymentState(order) {
  const payments=brandPayments(order);
  return !payments.length||payments.some(p=>p.status==='no_registrado')?'no_registrado':payments.every(p=>p.status==='recibido')?'recibido':'pendiente';
}
export function validOrderExtras(order) {
  try {
    if(order.items.some(line=>line.photo!==undefined&&(typeof line.photo!=='string'||!/^assets\/[\w./-]+$/.test(line.photo))||line.color!==undefined&&(typeof line.color!=='string'||line.color.length>100)||line.variantId!==undefined&&(typeof line.variantId!=='string'||line.variantId.length>1000)))return false;
    if(order.delivery!==undefined){
      const normalized=deliveryDetails({...order.delivery,paymentMethod:order.paymentMethod},{allowLegacy:true});
      if(!sameValue(normalized,order.delivery))return false;
    }
    if(!validPayments(order)||!validDeliveryProofs(order))return false;
    if(!validRequests(order)||!validMessages(order))return false;
    if(!validReviews(order))return false;
    return true;
  }catch{return false;}
}
export function orderSummaryText(order) {
  const currency=n=>Number.isFinite(n)?`S/ ${n.toFixed(2)}`:'No registrado',d=order.delivery;
  return [`OUTFITLY · RESUMEN DEL PEDIDO ${orderCode(order.id)}`,`Fecha: ${order.date}`,`Entrega: ${d?`${d.name} · ${locationLabel(d.location,d.city)} · ${d.address}`:'No registrado'}`,`Teléfono: ${d?.phone||'No registrado'}`,`Referencia: ${d?.reference||'No registrado'}`,'',...(order.items||[]).map(l=>`${l.qty} × ${l.name} · ${l.brandName||'No registrado'} · Talla ${l.size} · Color ${l.color||'No registrado'} · Unitario ${currency(l.unitPrice)} · Importe ${currency(l.amount)}`),`Subtotal: ${currency(order.subtotal)}`,`Envío: ${currency(order.shipping)}`,`Total: ${currency(order.total)}`,'',`Medio elegido: ${paymentMethods[order.paymentMethod]||'No registrado'}`,...brandPayments(order).map(p=>`${p.brandName}: ${paymentLabel(p.status)} · Productos ${currency(p.amount)}${p.status==='recibido'?' · Registrado '+p.at+' · Medio recibido: '+(paymentMethods[p.receivedMethod]||'No registrado'):''}`),'',...shipmentsForOrder(order).flatMap(s=>[`${order.items?.find(l=>l.brandId===s.brandId)?.brandName||'Marca'} · ${stageLabel(s.status)}`,...s.history.map(e=>`  ${stageLabel(e.status)} · ${e.at}`)]),'',...(order.requests||[]).flatMap(r=>[`${requestTypes[r.type]} · ${order.items.find(l=>l.brandId===r.brandId)?.brandName||'Marca'} · ${requestLabel(r)}`,r.message,...(r.history||[]).map(e=>`${requestLabel({...r,status:e.status})} · ${e.at}${e.message?' · '+e.message:''}`),...(r.refund?[`Reembolso registrado: ${currency(r.refund.amount)} · ${paymentMethods[r.refund.method]} · ${r.refund.at} · Referencia ${r.refund.reference}`]:[])]),'','Este resumen conserva los importes del pedido. No es un comprobante tributario.'].join('\n');
}
