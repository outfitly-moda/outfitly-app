import { newsTypes } from './novedades-datos.js';
const controllers=new WeakMap(),snapshot=form=>JSON.stringify([...new FormData(form)]);
export const newsHasChanges=form=>!!form&&controllers.has(form)&&controllers.get(form).saved!==snapshot(form);
export function finishNewsEdit(form){const c=controllers.get(form);if(c){c.saved=snapshot(form);c.dialog?.close();}}
export function newsExternalChange(form,message){const notice=form?.querySelector('[data-news-conflict]');if(notice){notice.hidden=false;if(message)notice.querySelector('p').textContent=message;}}
export function requestNewsLeave(form,proceed){
 if(!newsHasChanges(form))return false;const c=controllers.get(form);if(c.dialog?.open)return true;
 const previous=document.activeElement,dialog=document.createElement('dialog');c.dialog=dialog;dialog.className='news-leave-dialog';dialog.setAttribute('aria-labelledby','news-leave-title');dialog.innerHTML='<h2 id="news-leave-title">Tu novedad tiene cambios sin guardar</h2><p>Sigue editando para guardarlos, o descártalos antes de continuar.</p><div><button class="btn secondary" type="button" data-news-stay>Seguir editando</button><button class="btn" type="button" data-news-leave>Descartar y continuar</button></div>';
 document.body.append(dialog);dialog.querySelector('[data-news-stay]').onclick=()=>dialog.close();dialog.querySelector('[data-news-leave]').onclick=()=>{finishNewsEdit(form);proceed();};dialog.addEventListener('close',()=>{dialog.remove();c.dialog=null;if(previous?.isConnected)previous.focus({preventScroll:true});},{once:true});dialog.showModal();dialog.querySelector('[data-news-stay]').focus();return true;
}
export function initializeNewsEditor(form,{reload}={}){
 if(!form||controllers.has(form))return;const c={saved:snapshot(form),dialog:null};controllers.set(form,c);
 function update(){
  const selected=[...form.querySelectorAll('[name="productIds"]:checked')],select=form.elements.coverProductId,old=select.value;
  select.replaceChildren(new Option('Sin imagen',''));selected.forEach(input=>select.add(new Option(input.dataset.name,input.value)));if(selected.some(input=>input.value===old))select.value=old;
  form.querySelectorAll('[name="productIds"]').forEach(input=>input.disabled=selected.length>=4&&!input.checked);
  form.querySelector('[data-news-selected-count]').textContent=selected.length+'/4';form.querySelector('[data-news-preview-products]').textContent=`${selected.length} ${selected.length===1?'producto vinculado':'productos vinculados'}`;
  for(const name of ['title','body']){const value=form.elements[name].value;form.querySelector(`[data-news-count="${name}"]`).textContent=`${value.length}/${name==='title'?90:1200}`;form.querySelector(`[data-news-preview-${name}]`).textContent=value.trim()||(name==='title'?'El título de tu novedad':'Tu mensaje aparecerá aquí.');}
  form.querySelector('[data-news-preview-type]').textContent=newsTypes[form.elements.type.value];form.querySelector('[data-news-promotion]').hidden=form.elements.type.value!=='promocion';
  const cover=selected.find(input=>input.value===select.value);form.querySelector('[data-news-preview-art]').hidden=!cover;const img=form.querySelector('[data-news-preview-image]');if(cover){img.src=cover.dataset.photo;img.alt=cover.dataset.name;}else img.removeAttribute('src');
  const dirty=newsHasChanges(form);form.dataset.dirty=String(dirty);form.querySelector('#news-editor-status').textContent=dirty?'Cambios sin guardar':form.dataset.id?'Versión guardada':'Todavía sin guardar';
 }
 update();c.saved=snapshot(form);update();form.addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');const error=form.querySelector('#news-'+event.target.name+'-error');if(error)error.hidden=true;form.querySelector('#news-editor-error').hidden=true;update();});form.addEventListener('change',update);
 form.querySelector('[data-news-reload]').onclick=()=>{if(!requestNewsLeave(form,reload))reload();};
 const beforeUnload=event=>{if(newsHasChanges(form)){event.preventDefault();event.returnValue='';}};
 const navigate=event=>{const target=event.target.closest('a[href],[data-route],[data-action="logout"],[data-action="switch-profile"]');if(!target||!newsHasChanges(form)||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;if(target.matches('a')&&!target.getAttribute('href').startsWith('#'))return;
  event.preventDefault();event.stopImmediatePropagation();const action=target.dataset.action,id=target.dataset.id,dest=target.getAttribute('href')||target.dataset.route;requestNewsLeave(form,()=>{if(action)document.querySelector(`[data-action="${action}"]${id?`[data-id="${id}"]`:''}`)?.click();else location.hash=dest.startsWith('#')?dest:'#'+dest;});};
 document.addEventListener('click',navigate,true);window.addEventListener('beforeunload',beforeUnload);const observer=new MutationObserver(()=>{if(form.isConnected)return;document.removeEventListener('click',navigate,true);window.removeEventListener('beforeunload',beforeUnload);c.dialog?.close();observer.disconnect();});observer.observe(document.getElementById('main'),{childList:true});
}
