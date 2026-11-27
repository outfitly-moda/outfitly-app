import { reviewPage } from './valoracion.js';
import { brandPayments } from '../pedidos/recibo.js';
import { orderCode } from '../pedidos/seguimiento.js';
export function orderSupport({order,mode,esc,reviews=[],storeBrands=[],selectedId,saved=false,productIds=[]}) {
  if(mode==='order-review')return reviewPage({order,reviews,esc,selectedId,saved,productIds});
  const back=`<button class="text-link" data-action="view-order" data-id="${esc(order.id)}">Volver al detalle</button>`,brands=brandPayments(order);
  const title=mode==='order-contact'?'Contacto de las marcas':mode==='order-request'?'Solicitar atención':'Valora tus prendas';
  let body='';
  if(mode==='order-contact')body=`<p>Canales comerciales registrados por las marcas de tu compra.</p>${brands.map(b=>{const store=storeBrands.find(s=>s.id===b.brandId),contacts=[['Instagram',store?.instagram],['WhatsApp',store?.whatsapp]].filter(([,value])=>value);return `<div class="contact-row"><strong>${esc(b.brandName)}</strong><button class="text-link" data-action="open-order-messages" data-id="${esc(order.id)}" data-brand-id="${esc(b.brandId)}">Abrir conversación del pedido →</button>${contacts.length?contacts.map(([label,value])=>`<p>${label}: ${esc(value)}</p>`).join(''):'<p>Canal de contacto: No registrado</p>'}</div>`;}).join('')}<p class="quiet">También puedes dejar una solicitud vinculada a tu pedido.</p><button class="btn" data-action="order-request" data-id="${esc(order.id)}">Solicitar atención</button>`;
  if(mode==='order-request')body=`<form id="order-request-form" data-id="${esc(order.id)}" novalidate><label>Marca<select name="brandId" required>${brands.map(b=>`<option value="${esc(b.brandId)}">${esc(b.brandName)}</option>`).join('')}</select></label><label>Tipo de solicitud<select name="type" required><option value="consulta">Consulta sobre mi pedido</option><option value="cancelacion">Solicitar cancelación</option><option value="devolucion">Solicitar devolución</option></select></label><label>Cuéntanos qué necesitas<textarea name="message" maxlength="600" required rows="4"></textarea></label><p class="quiet small">La cancelación se solicita antes del despacho; la devolución, después de la entrega. Registrar la solicitud no cancela el pedido ni genera un reembolso.</p><p class="form-error" role="alert" tabindex="-1"></p><button class="btn" type="submit">Guardar solicitud</button></form>`;

  if(!brands.length)body='<p class="quiet">No registrado. Este pedido anterior no contiene marcas ni prendas para vincular atención o valoraciones.</p>';
  return `<section class="purchase-shell order-support"><p class="eyebrow">${esc(orderCode(order.id))}</p><h2 id="modal-title">${title}</h2>${body}<div class="support-back">${back}</div></section>`;
}
