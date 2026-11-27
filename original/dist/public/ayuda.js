import {helpArticles,helpAudiences,findHelp,helpDestination} from './ayuda-contenido.js';
const countLabel=n=>`${n} ${n===1?'guía':'guías'}`;
const availableLabel=n=>countLabel(n)+(n===1?' disponible':' disponibles');
export function helpResults({query='',audience='todas',esc}){
 const results=findHelp(query,audience);
 return results.length?`<div class="help-results-heading"><h2>${query?'Resultados de búsqueda':helpAudiences[audience]||helpAudiences.todas}</h2><span>${countLabel(results.length)}</span></div><div class="help-guides">${results.map(a=>`<a class="help-guide" href="#ayuda/${a.id}"><span class="help-guide-category">${helpAudiences[a.audience]}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><span class="help-read">Leer guía <span aria-hidden="true">→</span></span></a>`).join('')}</div>`:`<div class="help-empty"><h2>No encontramos una guía con esos filtros</h2><p>Prueba con pedido, talla o pago, o vuelve a mostrar todos los temas.</p><button type="button" class="btn secondary" data-help-reset>Mostrar todos los temas</button></div>`;
}
export function helpPage({id,role,filters,esc,icon}){
 const a=id?helpArticles.find(a=>a.id===id):null;
 const header=`<header class="help-header"><p class="eyebrow">AYUDA E INFORMACIÓN DE USO</p><h1>Te acompañamos en cada paso.</h1><p>Guías claras para encontrar tu outfit, comprar y gestionar tu marca.</p></header>`;
 if(id&&!a)return `<section class="section inner help-page">${header}<div class="help-empty"><h2>No encontramos esta guía</h2><p>El enlace puede estar incompleto. Consulta los temas disponibles en el centro de ayuda.</p><a class="btn" href="#ayuda">Ver centro de ayuda</a></div></section>`;
 if(a){const destination=helpDestination(a,role);return `<section class="section inner help-page help-detail"><a class="text-link help-back" href="#ayuda">← Todas las guías</a><div class="help-article-layout"><article class="help-article"><p class="eyebrow">${helpAudiences[a.audience]}</p><h1>${esc(a.title)}</h1><p class="help-intro">${esc(a.summary)}</p><h2>${['uso','datos'].includes(a.id)?'Qué conviene saber':'Cómo hacerlo'}</h2><ol class="help-steps">${a.steps.map(s=>`<li><p>${esc(s)}</p></li>`).join('')}</ol><aside class="help-note" aria-label="Información importante">${icon('support')}<div><strong>Ten en cuenta</strong><p>${esc(a.note)}</p></div></aside><div class="help-article-action">${destination.note?`<p>${esc(destination.note)}</p>`:''}<a class="btn" href="${esc(destination.href)}">${esc(destination.label)}</a></div></article><aside class="help-related"><h2>También te puede servir</h2>${a.related.map(id=>helpArticles.find(r=>r.id===id)).filter(Boolean).map(r=>`<a href="#ayuda/${r.id}">${esc(r.title)} <span aria-hidden="true">→</span></a>`).join('')}<a href="#ayuda">Buscar otro tema <span aria-hidden="true">→</span></a><p>Las guías no cambian tu perfil ni los datos de tus compras.</p></aside></div></section>`;}
 return `<section class="section inner help-page" id="help-center">${header}<form class="help-search" role="search" aria-label="Buscar en la ayuda"><label for="help-query">¿En qué podemos ayudarte?</label><div>${icon('search')}<input type="search" id="help-query" maxlength="160" placeholder="Busca pedido, talla, pago…" value="${esc(filters.query||'')}" autocomplete="off" aria-controls="help-results"><button type="button" class="text-link" data-help-clear ${filters.query?'':'hidden'}>Limpiar búsqueda</button></div></form><div class="help-topics" aria-label="Filtrar guías por tema">${Object.entries(helpAudiences).map(([key,label])=>`<button type="button" data-help-audience="${key}" aria-pressed="${(filters.audience||'todas')===key}">${label}</button>`).join('')}</div><p class="help-result-count" role="status" aria-live="polite" aria-atomic="true">${availableLabel(findHelp(filters.query,filters.audience).length)}</p><div id="help-results">${helpResults({...filters,esc})}</div><aside class="help-order-assistance">${icon('message')}<div><h2>¿Necesitas ayuda con una compra?</h2><p>Abre el pedido para consultar su detalle y hablar con la marca. También encontrarás allí las solicitudes de atención.</p></div><a class="btn secondary" href="#${!role?'ingresar-usuario':role==='usuario'?'pedidos':'ventas'}">${!role?'Ingresar a mi cuenta':role==='usuario'?'Ver mis pedidos':'Ver mis ventas'}</a></aside><div class="help-information-links"><a href="#ayuda/uso">Información de uso →</a><a href="#ayuda/datos">Privacidad y datos →</a></div></section>`;
}
export function initializeHelp(root,filters,esc){
 if(!root)return;
 const input=root.querySelector('#help-query');
 const update=()=>{
  root.querySelector('#help-results').innerHTML=helpResults({...filters,esc});
  root.querySelector('.help-result-count').textContent=availableLabel(findHelp(filters.query,filters.audience).length);
  root.querySelector('[data-help-clear]').hidden=!filters.query;
  root.querySelectorAll('[data-help-audience]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.helpAudience===filters.audience)));
 };
 input.addEventListener('input',()=>{filters.query=input.value;update();});
 root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();update();root.querySelector('#help-results').setAttribute('tabindex','-1');root.querySelector('#help-results').focus();});
 root.addEventListener('click',e=>{
  const audience=e.target.closest('[data-help-audience]');
  if(audience){filters.audience=audience.dataset.helpAudience;update();}
  if(e.target.closest('[data-help-clear]')){filters.query='';input.value='';update();input.focus();}
  if(e.target.closest('[data-help-reset]')){filters.query='';filters.audience='todas';input.value='';update();input.focus();}
 });
}
