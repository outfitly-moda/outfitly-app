import { allowedStyles } from './estilos-ocasion.js';
import { occasionMatches } from './recomendador.js';
import { outfitOccasions, selectedStyleIds, styleLabel } from './recomendador.js';
import { sizeQuestion, budgetQuestion, answerSummary, resultContent } from './pasos.js';
export const occasionCards = {
  entrevista: { description: 'Proyecta tu mejor versión profesional.', photo: 'assets/ocasiones/entrevista.png' },
  trabajo: { description: 'Comodidad y presencia para tu día laboral.', photo: 'assets/ocasiones/trabajo.png' },
  universidad: { description: 'Un look práctico para clases y planes después.', photo: 'assets/ocasiones/universidad.png' },
  cita: { description: 'Siéntete tú misma en un encuentro especial.', photo: 'assets/ocasiones/cita.png' },
  graduacion: { description: 'Celebra este gran momento con estilo.', photo: 'assets/ocasiones/graduacion.png' },
  noche: { description: 'Disfruta con amigas y crea nuevos recuerdos.', photo: 'assets/ocasiones/noche.png' },
  casual: { description: 'Prendas versátiles para tus planes de siempre.', photo: 'assets/ocasiones/casual.png' },
  playa: { description: 'Frescura y comodidad para tus días de sol.', photo: 'assets/ocasiones/playa.png' },
};
export const styleDescriptions = {
  minimalista: 'Básicos atemporales, líneas limpias y combinaciones sencillas.',
  urbano: 'Prendas relajadas con actitud y un toque de ciudad.',
  elegante: 'Siluetas pulidas y detalles sofisticados para destacar.',
  casual: 'Comodidad y estilo para acompañarte en tu día a día.',
  'urbano-chic': 'La comodidad urbana con un toque más cuidado y moderno.',
  verano: 'Prendas frescas y ligeras para disfrutar los días de sol.',
  romantico: 'Tonos suaves y detalles delicados que dan un aire femenino.',
  coquette: 'Lazos y detalles dulces para un look lleno de encanto.',
  fiesta: 'Brillo y prendas llamativas para tus momentos especiales.',
  boho: 'Texturas naturales y estampados para un estilo libre y creativo.',
};
export function questionPage({draft,products,styles,esc,error='',money=value=>`S/ ${Number(value).toFixed(2)}`}) {
  const {answers:a,step}=draft;
  const titles=['¿Para qué ocasión buscas un outfit?','¿Qué estilos se sienten como tú?','Vamos con tus tallas.','¿Cuánto quieres destinar a tu outfit?'];
  const steps=['Ocasión','Estilo','Tallas','Presupuesto'];
  let question;
  if(step===0) question=`<fieldset class="choice-field"><legend>Elige tu ocasión</legend><div class="occasion-choices">${Object.entries(outfitOccasions).map(([id,label],i)=>{const option=occasionCards[id];return `<label class="occasion-choice"><input type="radio" name="occasion" value="${id}" aria-labelledby="occasion-title-${id}" aria-describedby="occasion-description-${id}" ${a.occasion===id?'checked':''}><span class="occasion-card-content"><span class="occasion-caption"><small aria-hidden="true">0${i+1}</small><strong id="occasion-title-${id}">${esc(label)}</strong><span class="occasion-description" id="occasion-description-${id}">${esc(option.description)}</span></span><img class="occasion-image" src="${esc(option.photo)}" alt="" aria-hidden="true" width="240" height="240" decoding="async"><span class="occasion-selected-label" aria-hidden="true">✓ Elegida</span></span></label>`;}).join('')}</div></fieldset>`;
  if(step===1) {
    const available=Object.entries(styles).filter(([id])=>allowedStyles(a.occasion).includes(id)&&products.some(p=>p.styles.includes(id)&&occasionMatches(p,a.occasion)));
    question=`<fieldset class="choice-field" aria-describedby="style-selection-instructions"><legend>Selecciona uno o varios estilos</legend><p class="rule-note" id="style-selection-instructions">Mostramos estilos para ${esc(outfitOccasions[a.occasion]||'tu ocasión')}. Puedes elegir más de uno.</p><div class="style-choices ${available.length<=2?'style-choices-few':''}">${available.map(([id,label])=>{const p=products.find(p=>p.styles.includes(id)&&occasionMatches(p,a.occasion));return `<label class="style-choice"><input type="checkbox" name="styles" value="${id}" aria-labelledby="style-title-${esc(id)}" aria-describedby="style-description-${esc(id)}" ${selectedStyleIds(a).includes(id)?'checked':''}><span class="style-card-content"><img src="${esc(p.photo)}" alt="" aria-hidden="true" loading="lazy" width="240" height="180"><span class="style-card-caption"><strong id="style-title-${esc(id)}">${esc(label)}</strong><span class="style-description" id="style-description-${esc(id)}">${esc(styleDescriptions[id]||'Explora prendas de este estilo y combínalas a tu manera.')}</span></span><span class="style-selected-label" aria-hidden="true">Seleccionado</span></span></label>`;}).join('')}</div>${available.length?'':'<p class="notice">No hay prendas de estilos compatibles con esta ocasión en el catálogo actual. Vuelve para elegir otra ocasión o explora el catálogo.</p>'}</fieldset>`;
  }
  if(step===2) question=sizeQuestion(a,esc);
  if(step===3) question=budgetQuestion(a,esc,money);
  return `<section class="section inner onboarding journey-v2 ${step===0?'occasion-step':step===1?'style-step':step===2?'sizes-step':'budget-step'}" aria-labelledby="question-title"><a class="text-link" href="#inicio">← Volver al inicio</a><div class="journey-heading"><p class="eyebrow">ENCUENTRA TU OUTFIT · PASO ${step+1} DE 4</p><h1 id="question-title">${titles[step]}</h1><p>${step===0?'Selecciona el plan que tienes en mente y pulsa Continuar.':step===1?'Combina los estilos que más van contigo.':'Una pregunta a la vez. Tus respuestas se conservan en esta pestaña.'}</p></div><ol class="journey-steps" aria-label="Progreso">${steps.map((label,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'complete':''}"><span>${i<step?'✓':i+1}</span>${label}</li>`).join('')}</ol><progress max="4" value="${step+1}" aria-label="Paso ${step+1} de 4"></progress>${a.occasion&&step>0?`<p class="journey-summary">Ocasión: <strong>${esc(outfitOccasions[a.occasion])}</strong>${a.style&&step>1?` · Estilo: <strong>${esc(styleLabel(a))}</strong>`:''}</p>`:''}<form id="journey-form" novalidate>${draft.styleNotice?`<p class="occasion-style-notice" role="status">${esc(draft.styleNotice)}</p>`:''}${question}<p id="journey-error" class="form-error" role="alert" tabindex="-1" ${error?'':'hidden'}>${esc(error)}</p><div class="journey-actions ${step===1?'style-step-actions':''}">${step===1?`<div class="style-selection-summary"><p id="selected-style-count" role="status" aria-live="polite" aria-atomic="true">${selectedStyleIds(a).length} ${selectedStyleIds(a).length===1?'estilo seleccionado':'estilos seleccionados'}</p><p>Puedes cambiar tu selección antes de continuar.</p></div>`:''}${step===0?`<p id="occasion-selection" role="status" aria-live="polite">${a.occasion?`Tu ocasión: ${esc(outfitOccasions[a.occasion])}`:'Selecciona una ocasión para continuar.'}</p>`:''}${step>0?`<button class="btn secondary" type="button" data-action="journey-back">Atrás</button>`:''}<button class="btn" type="submit" ${step===0?`aria-describedby="occasion-selection" ${!a.occasion?'disabled':''}`:step===1?`aria-describedby="selected-style-count" ${!selectedStyleIds(a).length?'disabled':''}`:''}>${step===3?'Ver mi outfit':'Continuar'}</button>${step===3?'<button class="text-link" type="button" data-action="journey-skip-budget">Omitir presupuesto</button>':''}</div></form></section>`;
}
export function previewPage({draft,result,session,visual,styles,money,esc,error=''}) {
  return `<section class="section inner onboarding journey-v2 journey-preview result-step" aria-labelledby="preview-title"><a class="text-link" href="#inicio">← Volver al inicio</a><div class="journey-heading"><p class="eyebrow">ENCUENTRA TU OUTFIT · 4 DE 4 COMPLETADOS</p><h1 id="preview-title">${result?.valid?'Encontramos un outfit para ti.':'Tu outfit necesita otro camino.'}</h1><p>${result?.valid?'Una combinación para tu plan, con tus tallas y dentro de tu presupuesto.':'Tus respuestas están guardadas. Ajustemos lo necesario para encontrar una combinación.'}</p></div><ol class="journey-steps" aria-label="Progreso">${['Ocasión','Estilo','Tallas','Presupuesto'].map(label=>`<li class="complete"><span>✓</span>${label}</li>`).join('')}</ol>${answerSummary(draft.answers,esc,money)}${resultContent({draft,result,session,visual,money,esc})}<p id="journey-error" class="form-error" role="alert" tabindex="-1" ${error?'':'hidden'}>${esc(error)}</p></section>`;
}
