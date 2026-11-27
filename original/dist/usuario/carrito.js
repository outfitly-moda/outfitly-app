import { productVariants, selectedVariant, colorLabel,productColors } from '../catalogo/variantes.js';
import { purchaseSummary } from './compra.js';

export function inspectCart(cart,pool) {
  const errors=[];
  for(const line of cart) {
    const p=pool.find(p=>p.id===line.id);
    try {
      const v=selectedVariant(p,line.size,line.color??colorLabel(p));
      const quantity=cart.filter(other=>other.id===line.id&&other.size===line.size&&(other.color??colorLabel(p))===v.color).reduce((sum,other)=>sum+other.qty,0);
      if(!Number.isInteger(line.qty)||line.qty<1||quantity>Math.min(20,v.stock))throw Error('La cantidad supera las existencias disponibles.');
      if(line.variantId!==undefined&&line.variantId!==v.id)throw Error('Vuelve a elegir la variante.');
    }catch(error){errors.push({index:cart.indexOf(line),message:`${p?.name||'Producto no disponible'}: ${p?error.message:'retira esta prenda para continuar.'}`});}
  }
  let summary;
  try{summary=purchaseSummary(cart,pool);}catch{summary=null;}
  return {errors,summary,valid:cart.length>0&&errors.length===0&&!!summary};
}
export function changeCartLine(cart,pool,index,patch) {
  const old=cart[index],p=pool.find(p=>p.id===old?.id);
  if(!old||!p)throw Error('Esta prenda ya no está disponible. Puedes retirarla del carrito.');
  const size=patch.size??old.size,color=patch.color??old.color??colorLabel(p),qty=patch.qty??old.qty;
  const v=selectedVariant(p,size,color);
  if(!Number.isInteger(qty)||qty<1||qty>20)throw Error('Elige una cantidad entera entre 1 y 20.');
  const next=cart.filter((_,i)=>i!==index).map(line=>({...line}));
  const duplicate=next.find(line=>line.id===old.id&&line.size===size&&(line.color??colorLabel(p))===v.color);
  const combined=qty+(duplicate?.qty||0);
  if(combined>Math.min(20,v.stock))throw Error(`Solo hay ${v.stock} unidades disponibles en talla ${size}.`);
  if(duplicate)Object.assign(duplicate,{qty:combined,color:v.color,variantId:v.id});
  else next.splice(index,0,{...old,size,qty,color:v.color,variantId:v.id});
  return next;
}
export function amountSummary(summary,money) {
  return `<div class="receipt-totals"><p><span>Subtotal</span><strong>${summary?money(summary.subtotal):'Por revisar'}</strong></p><p><span>Envío</span><strong>${summary?money(summary.shipping):'Por calcular'}</strong></p><p class="total"><span>Total</span><strong>${summary?money(summary.total):'Por revisar'}</strong></p></div>`;
}
export function cartPage({cart,pool,brandName,esc,money,visual,icon}) {
  const check=inspectCart(cart,pool),groups=new Map();
  cart.forEach((line,index)=>{const p=pool.find(p=>p.id===line.id),key=p?.brand||'unavailable';if(!groups.has(key))groups.set(key,[]);groups.get(key).push({line,index,p});});
  return `<section class="purchase-shell"><p class="eyebrow">TU SELECCIÓN</p><h2 id="modal-title">Tu carrito.</h2>${cart.length?`<div class="purchase-layout"><div class="cart-groups">${[...groups].map(([brand,entries])=>`<section class="cart-brand"><h3>${esc(brandName(brand)||'No disponible')}</h3>${entries.map(({line,index,p})=>`<article class="cart-line"><div class="line-photo">${p?visual(p):icon('bag')}</div><div class="line-description"><h4>${esc(p?.name||'Producto no disponible')}</h4><p class="quiet small">${p?money(p.price)+' por unidad':'Publicación retirada'}</p>${p?`<div class="line-variants"><label>Talla<select data-cart-index="${index}" data-cart-field="size" aria-label="Talla de ${esc(p.name)}">${!p.sizes.includes(line.size)?`<option selected>${esc(line.size)}</option>`:''}${productVariants(p).filter(v=>v.color===(line.color??colorLabel(p))).map(v=>`<option value="${esc(v.size)}" ${v.size===line.size?'selected':''} ${!v.stock?'disabled':''}>${esc(v.size)}${!v.stock?' · Agotada':''}</option>`).join('')}</select></label><label>Color<select data-cart-index="${index}" data-cart-field="color" aria-label="Color de ${esc(p.name)}">${productColors(p).map(color=>`<option value="${esc(color)}" ${color===(line.color??colorLabel(p))?'selected':''}>${esc(color)}</option>`).join('')}</select></label></div><p class="quiet small line-availability">Disponible: ${productVariants(p).find(v=>v.size===line.size&&v.color===(line.color??colorLabel(p)))?.stock||0} ud. en esta talla</p>`:''}${check.errors.filter(error=>error.index===index).map(error=>`<p class="form-error">${esc(error.message)}</p>`).join('')}</div><div class="line-actions"><strong>${p?money(p.price*line.qty):'—'}</strong><div class="quantity"><button data-action="qty" data-index="${index}" data-delta="-1" aria-label="Reducir cantidad de ${esc(p?.name)}" ${line.qty<=1?'disabled':''}>−</button><input type="number" inputmode="numeric" min="1" max="20" step="1" value="${line.qty}" data-cart-index="${index}" data-cart-field="qty" aria-label="Cantidad de ${esc(p?.name)}"><button data-action="qty" data-index="${index}" data-delta="1" aria-label="Aumentar cantidad de ${esc(p?.name)}" ${!p||line.qty>=Math.min(20,productVariants(p).find(v=>v.size===line.size&&v.color===(line.color??colorLabel(p)))?.stock||0)?'disabled':''}>+</button></div><button class="text-link" data-action="remove-cart" data-index="${index}" aria-label="Quitar ${esc(p?.name||'producto')} del carrito">Quitar</button></div></article>`).join('')}</section>`).join('')}<p id="cart-error" class="form-error" role="alert" tabindex="-1"></p></div><aside class="purchase-summary"><h3>Resumen</h3>${amountSummary(check.summary,money)}<p class="quiet small">Las existencias se comprueban al confirmar el pedido.</p><button class="btn full" data-action="checkout" ${check.valid?'':'disabled'}>Continuar con el pedido</button><button class="text-link" data-action="close-modal">Seguir explorando</button></aside></div>`:`<div class="empty-state">${icon('bag')}<h3>Tu próxima prenda te espera.</h3><p>Añade prendas del catálogo para comenzar.</p><button class="btn" data-action="close-modal">Seguir explorando</button></div>`}</section>`;
}
