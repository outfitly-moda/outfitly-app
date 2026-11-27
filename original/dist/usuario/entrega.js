import {locationFields} from '../ubicacion/peru.js';
import { paymentMethods } from './compra.js';
import { amountSummary } from './carrito.js';
const paymentDescriptions={yape:'Desde tu celular',plin:'Desde tu app',tarjeta:'Crédito o débito',efectivo:'Billetes y monedas'};
function paymentIcon(method) {
  const paths={
    yape:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 5h4M11 19h2"/><rect x="8" y="8" width="3" height="3" rx=".3"/><rect x="13" y="8" width="3" height="3" rx=".3"/><rect x="8" y="13" width="3" height="3" rx=".3"/><path d="M14 13h2v3h-3v-1"/>',
    plin:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 5h4M11 19h2M8 10h8l-2-2M16 14H8l2 2"/>',
    tarjeta:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4M14 15h3"/>',
    efectivo:'<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M5 3h14M2 10a4 4 0 0 0 4-4m12 0a4 4 0 0 0 4 4M2 15a4 4 0 0 1 4 4m12 0a4 4 0 0 1 4-4"/><circle cx="12" cy="12.5" r="2.5"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths[method]}</svg>`;
}
function paymentOption(id,label,draft,esc) {
  return `<label class="radio-card payment-method"><input type="radio" name="paymentMethod" value="${id}" aria-label="${esc(label)}" aria-describedby="payment-description-${id}" ${draft.paymentMethod===id?'checked':''} required><span class="payment-method-icon">${paymentIcon(id)}</span><span class="payment-method-copy"><strong>${esc(label)}</strong><small id="payment-description-${id}">${esc(paymentDescriptions[id])}</small></span></label>`;
}
export function checkoutPage({draft,summary,esc,money,brandName}) {
  const input=(name,label,max,required=false,autocomplete='')=>`<label>${label}<input name="${name}" value="${esc(draft[name]||'')}" maxlength="${max}" ${required?'required':''} ${autocomplete?`autocomplete="${autocomplete}"`:''} ${name==='phone'?'type="tel" inputmode="tel"':''}></label>`;
  return `<form id="checkout-form" data-total="${summary.total}" class="purchase-shell" novalidate><p class="eyebrow">ENTREGA Y PAGO · ÚLTIMO PASO</p><h2 id="modal-title">Dale destino a tu outfit.</h2><div class="purchase-layout"><div class="delivery-blocks"><fieldset><legend><span>01</span> ¿Quién recibe?</legend>${input('name','Nombre de quien recibe',80,true,'name')}${input('phone','Teléfono de contacto (opcional)',20,false,'tel')}</fieldset><fieldset><legend><span>02</span> ¿Dónde lo entregamos?</legend>${locationFields({value:draft.location,legacyCity:draft.city,required:true,prefix:'delivery',esc})}${input('address','Dirección de entrega',160,true,'street-address')}${input('reference','Referencia de la dirección (opcional)',160)}</fieldset><fieldset class="payment-options"><legend><span>03</span> Elige cómo pagar</legend><div class="method-grid">${Object.entries(paymentMethods).map(([id,label])=>paymentOption(id,label,draft,esc)).join('')}</div><p class="quiet small">Elegir un medio no confirma un pago recibido. Cada marca tendrá su pago pendiente; podrás consultarlo en el detalle del pedido.</p></fieldset></div><aside class="purchase-summary"><h3>Tu pedido</h3><ul class="checkout-piece-list">${summary.items.map(line=>`<li><span><strong>${esc(line.product.name)}</strong><small>${esc(brandName(line.product.brand))} · ${esc(line.size)} · ${esc(line.color)} · ${line.qty} ud.</small></span><strong>${money(line.amount)}</strong></li>`).join('')}</ul>${amountSummary(summary,money)}<p id="checkout-error" class="form-error" role="alert" tabindex="-1"></p><button class="btn full" type="submit">Confirmar pedido · ${money(summary.total)}</button><button class="text-link" type="button" data-action="cart">Editar carrito</button><p class="quiet small">Revisaremos las existencias antes de guardar tu compra.</p></aside></div></form>`;
}
