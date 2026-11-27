import {validateLocation,locationCity} from '../ubicacion/peru.js';
import { colorLabel } from '../catalogo/variantes.js';
export const paymentMethods={yape:'Yape',plin:'Plin',tarjeta:'Tarjeta',efectivo:'Efectivo'};
export class CheckoutError extends Error {
  constructor(message,fields={}) {super(message);this.fields=fields;}
}
export function validateCheckout(values,{allowLegacy=false}={}) {
  const text=value=>typeof value==='string'?value.trim():'',fields={};
  const name=text(values.name),address=text(values.address),paymentMethod=text(values.paymentMethod);
  if(!name||name.length>80)fields.name='Escribe el nombre para el pedido (máximo 80 caracteres).';
  if(!address||address.length>160)fields.address='Escribe la dirección (máximo 160 caracteres).';
  let location,city=text(values.city);
  if(allowLegacy&&values.location===undefined){if(!['Trujillo','Lima','Otra ciudad'].includes(city))fields.city='Selecciona una ciudad.';}
  else try{location=validateLocation(values.location);city=locationCity(location);}catch(error){fields[error.field]=error.message;}
  if(!Object.hasOwn(paymentMethods,paymentMethod))fields.paymentMethod='Elige un medio de pago.';
  const phone=text(values.phone),reference=text(values.reference);
  if(phone&&!/^[+\d ()-]{7,20}$/.test(phone))fields.phone='Escribe un teléfono válido de 7 a 20 caracteres.';
  if(reference.length>160)fields.reference='La referencia admite hasta 160 caracteres.';
  if(Object.keys(fields).length)throw new CheckoutError(Object.values(fields).join(' '),fields);
  return {name,address,city,...(location?{location}:{}),paymentMethod,...(phone?{phone}:{}),...(reference?{reference}:{})};
}
export function selectOutfitItems(items,ids) {
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!items.some(p=>p.id===id)))throw new CheckoutError('Selecciona al menos una prenda del outfit.');
  return items.filter(p=>ids.includes(p.id));
}
export function purchaseSummary(cart,pool) {
  if(!Array.isArray(cart)||!cart.length)throw new CheckoutError('Tu carrito está vacío.');
  const items=cart.map(line=>{
    const product=pool.find(p=>p.id===line.id);
    if(!product||!product.sizes.includes(line.size)||!Number.isInteger(line.qty)||line.qty<=0||line.qty>20)throw new CheckoutError('Revisa las prendas y cantidades del carrito.');
    return {product,size:line.size,color:line.color??colorLabel(product),qty:line.qty,amount:Math.round(product.price*100)*line.qty/100};
  });
  const subtotal=items.reduce((sum,line)=>sum+Math.round(line.amount*100),0)/100,shipping=subtotal?15:0;
  return {items,subtotal,shipping,total:(Math.round(subtotal*100)+Math.round(shipping*100))/100};
}
export function recoverPurchasedCart(state,receipts,accountId) {
  const confirmed=state.cartIntent&&receipts.some(order=>order.intentId===state.cartIntent&&order.buyerId===accountId);
  return confirmed?{cart:[],cartIntent:null}:{cart:state.cart,cartIntent:state.cartIntent};
}
