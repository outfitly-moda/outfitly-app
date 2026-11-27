import {categoryAllowed} from './rubros.js';
import { productEditValues,productEditChanges,removedProductVariants,editingRevision } from './edicion-datos.js';
import { catalogProducts,catalogCategories,sourceStyles } from '../catalogo/fichas.js';
import { productColors,productGallery,colorLabel } from '../catalogo/variantes.js';
import { splitOptions,stockField,validateGallery,RegistrationError } from './registro-datos.js';
import { publicationTypeFor } from './publicaciones.js';

const controllers=new WeakMap();
const occasions={casual:'Día a día',trabajo:'Trabajo',universidad:'Universidad',noche:'Una salida'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function registrationForm({product:p,icon,inline=false}) {
  const input=(name,label,value='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const options=(entries,selected)=>Object.entries(entries).map(([id,label])=>`<option value="${id}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('');
  return `<form id="${p?'edit-product-form':'publication-form'}" ${p?`data-id="${esc(p.id)}" data-owner="${esc(p.ownerId)}"`:''} data-inline="${inline}" class="merchant-form publication-editor registration-v2 ${p?'product-edit-editor':''}" novalidate>
  ${p&&!inline?'<h2 id="modal-title">Editar producto</h2>':''}${p?'<div class="product-edit-conflict" data-edit-conflict hidden role="alert"><strong>El producto tiene cambios recientes</strong><p>Tus cambios siguen en pantalla. Carga la versión actual antes de guardar para conservar las existencias y la información más reciente.</p><button type="button" class="btn secondary" data-reload-edit>Cargar versión actual</button></div>':''}
  <div class="registration-status"><span class="registration-mode">${p?'Edición del producto':'Nueva publicación'}</span><p data-draft-status role="status" tabindex="-1">${p?'Sin cambios pendientes':'Guarda un borrador para continuar después.'}</p></div>
  <nav class="registration-nav" aria-label="Bloques del producto"><a href="#product-info-title" data-editor-jump="product-info-title">01 Información</a><a href="#product-stock-title" data-editor-jump="product-stock-title">02 Variantes</a><a href="#product-occasion-title" data-editor-jump="product-occasion-title">03 Ocasiones</a><a href="#product-image-title" data-editor-jump="product-image-title">04 Fotos</a></nav>
  <div class="publication-layout"><div class="publication-fields">
  <section class="editor-section" aria-labelledby="product-info-title"><h2 id="product-info-title"><span>01</span> Información del producto</h2><p class="rule-note">Moda para mujeres. Describe la prenda tal como es.</p><div class="merchant-fields">
  ${input('name','Nombre del producto',p?.name,'required maxlength="80" placeholder="Ej.: Blusa de satín"')}${input('price','Precio (S/)',p?.price,'type="number" min="0" max="99999.99" step="0.01" required placeholder="0.00"')}
  <label>Categoría<select name="category">${options(catalogCategories,p?.catalogCategory)}</select></label><label>Estilo<select name="style">${options(sourceStyles,p?.styles?.[0])}</select></label>
  ${input('material','Material',p?.material,'required maxlength="100" placeholder="Ej.: Algodón"')}</div>
  <label>Descripción breve <small>Opcional · Hasta 300 caracteres</small><textarea name="description" maxlength="300" rows="2" placeholder="Cuenta qué hace especial esta prenda">${esc(p?.description||'')}</textarea></label>
  <label>Características<textarea name="features" required maxlength="850" rows="3" placeholder="Una característica por línea">${esc(p?.features?.join('\n')||'')}</textarea></label><p class="rule-note">Entre 1 y 6 características. Hasta 140 caracteres por línea.</p></section>
  <section class="editor-section" aria-labelledby="product-stock-title"><h2 id="product-stock-title"><span>02</span> Tallas, colores y existencias</h2><p class="rule-note">${p?'Conserva o ajusta las existencias de cada talla y color. Las combinaciones nuevas empiezan en 0.':'Cada combinación tiene su propio stock. Empiezan en 0; registra solo unidades disponibles.'}</p>
  <div class="merchant-fields">${input('sizes','Tallas (separadas por comas)',p?.sizes.join(', ')||'S, M, L','required maxlength="160" placeholder="Ej.: S, M, L o 36, 37, 38"')}${input('colors','Colores (separados por comas)',p?productColors(p).join(', '):'','required maxlength="255" placeholder="Ej.: Borgoña, Negro"')}</div>
  <p class="rule-note">Hasta 12 tallas y 8 colores. Al quitar una opción, se elimina esa combinación al guardar.</p><div class="registration-stock" data-variant-stock></div>${p?'<div data-variant-removal class="product-edit-removal" hidden></div>':''}<p class="registration-stock-total" data-stock-total role="status"></p></section>
  <section class="editor-section" aria-labelledby="product-occasion-title"><h2 id="product-occasion-title"><span>03</span> ¿Cuándo usarlo?</h2><p class="rule-note">Elige las ocasiones que mejor representan tu producto.</p><fieldset><legend class="sr-only">Ocasiones</legend><div class="checkbox-list occasion-chips">${Object.entries(occasions).map(([id,label])=>`<label><input type="checkbox" name="occasion" value="${id}" ${(p?p.occasions.includes(id):id==='casual')?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset></section>
  <section class="editor-section" aria-labelledby="product-image-title"><h2 id="product-image-title"><span>04</span> Fotos del producto</h2><p class="rule-note">Muestra la prenda sola. La primera foto será la portada; puedes cambiar el orden.</p><div data-photo-list class="registration-photos"></div>
  <input type="file" name="replacementPhoto" accept="image/png,image/jpeg,image/webp" hidden><label class="registration-upload">${icon('plus')} Añadir fotos propias<input type="file" name="photos" multiple accept="image/png,image/jpeg,image/webp" aria-describedby="product-photo-hint"></label><p id="product-photo-hint" class="rule-note" data-photo-hint>Hasta 5 fotos. JPG, PNG o WebP: 1 MB por archivo y 2 MB en total.</p>
  <details class="registration-references"><summary>O usar una imagen generada de referencia</summary><p class="rule-note">Estas imágenes son ejemplos, no fotografías oficiales. Elige una compatible con tu producto.</p><div><label>Imagen de referencia<select name="reference"></select></label><button type="button" class="btn secondary" data-add-reference>Añadir referencia</button></div></details></section></div>
  <aside class="publication-preview" aria-label="Vista previa del producto"><p class="eyebrow">VISTA PREVIA</p><div class="publication-preview-art"><img data-preview-image hidden alt="Vista previa de tu producto"><div data-preview-placeholder>${icon('hanger')}<span>Tu próxima publicación empieza aquí</span></div></div><div data-preview-gallery class="registration-preview-gallery"></div><div class="publication-preview-copy"><p class="eyebrow" data-preview-brand>TU MARCA</p><h3 data-preview-name>Nombre de tu producto</h3><p data-preview-category></p><strong data-preview-price>S/ —</strong><p>Tallas: <span data-preview-sizes></span></p><p>Colores: <span data-preview-colors></span></p><p data-preview-description></p><div class="registration-preview-occasions" data-preview-occasions></div></div><p class="rule-note">Vista de tu publicación. Las fotos no cambian al seleccionar un color.</p></aside></div>
  <div class="publication-footer registration-footer">${p?'<div data-edit-review class="product-edit-review" hidden></div>':''}<p id="merchant-error" class="form-error" role="alert" tabindex="-1"></p><div class="registration-save"><div><strong>${p?'Revisa y guarda tus cambios':'¿Lista para compartirlo?'}</strong><p class="rule-note">${p?'Los cambios solo se aplican al guardar.':'El borrador es privado. Publicar lo hace visible en el catálogo.'}</p></div><div class="publication-actions">${p?`<button type="button" class="btn secondary" data-edit-cancel>Cancelar</button>`:'<button type="button" class="btn secondary" data-save-draft>Guardar borrador</button>'}<button type="submit" class="btn" ${p?'disabled data-save-edit':''}>${p?'Guardar cambios':'Publicar producto'}</button></div></div>${p?'<button type="button" class="text-link registration-cancel" data-reset-product disabled>Restablecer datos guardados</button>':'<a class="text-link registration-cancel" href="#productos">Volver a Productos</a>'}</div></form>`;
}

export async function registrationValues(form) {
  const control=controllers.get(form);if(!control)throw Error('Vuelve a abrir el formulario.');
  await control.ready();return control.values();
}
export function initializeRegistration(form,brandName,{product,draftStore,brand}={}) {
  if(!form||controllers.has(form))return;
  let photos=product?productGallery(product):[],initialVariants=product?.variants||product?.sizes.map(size=>({size,color:colorLabel(product),stock:product.stockBySize[size]}))||[];
  let pending=null,photoError='',dirty=false,draftId=draftStore?.newId(),photoIndex=0,replacing=null,conflict=false,committed=false,leaveCallback=null;
  const stockCache=new Map(),baseRevision=product?editingRevision(product):null,baseValues=product?productEditValues(product):null;let removalKey='';
  const q=s=>form.querySelector(s),field=n=>form.elements.namedItem(n),error=q('#merchant-error'),status=q('[data-draft-status]');
  const categorySelect=field('category');
  for(const option of [...categorySelect.options])if(!categoryAllowed(brand,option.value)&&option.value!==product?.catalogCategory)option.remove();
  if(product&&!categoryAllowed(brand,product.catalogCategory)){const option=[...categorySelect.options].find(o=>o.value===product.catalogCategory);if(option)option.textContent+=' · Categoría anterior';}
  let initial;
  if(draftStore&&!product)try{
    const draft=draftStore.load();if(draft){initial=draft.values;draftId=draft.id;photos=validateGallery(initial.photos||[],{required:false});initialVariants=initial.variants||[];
      for(const name of ['name','price','category','style','material','description','features','sizes','colors'])if(typeof initial[name]==='string'||typeof initial[name]==='number')field(name).value=initial[name];
      form.querySelectorAll('[name=occasion]').forEach(input=>input.checked=(initial.occasions||[]).includes(input.value));
      status.textContent='Borrador recuperado · '+new Date(draft.savedAt).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'});
    }
  }catch(e){error.textContent=e.message;}
  q('[data-preview-brand]').textContent=brandName||'Tu marca';
  function options(){
    const select=field('reference');select.replaceChildren(new Option('Selecciona una imagen',''));
    catalogProducts.filter(p=>p.type===publicationTypeFor(field('category').value)).forEach(p=>select.add(new Option(p.name+' · '+p.source['Categoría'],p.id)));
  }
  function stocks(){
    for(const input of form.querySelectorAll('[data-stock-size]'))stockCache.set(JSON.stringify([input.dataset.stockSize,input.dataset.stockColor]),input.value);
    const previous=stockCache;
    const sizes=[...new Set(splitOptions(field('sizes').value))].slice(0,12),colors=[...new Set(splitOptions(field('colors').value))].slice(0,8);
    q('[data-variant-stock]').innerHTML=!sizes.length||!colors.length?'<p class="registration-stock-empty">Añade tus tallas y colores para registrar las existencias.</p>':colors.map(color=>`<fieldset class="registration-color-row"><legend>${esc(color)}</legend><div>${sizes.map(size=>{const value=previous.get(JSON.stringify([size,color]))??initialVariants.find(v=>v.size===size&&v.color===color)?.stock??0;return `<label>${esc(size)}<input type="number" min="0" max="999" step="1" required name="${stockField(size,color)}" value="${esc(value)}" data-stock-size="${esc(size)}" data-stock-color="${esc(color)}" aria-label="Existencias ${esc(color)}, talla ${esc(size)}"></label>`;}).join('')}</div></fieldset>`).join('');
    initialVariants=[];
  }
  function values(){const data=new FormData(form);return {...Object.fromEntries(data),stock:0,stockBySize:{},occasions:data.getAll('occasion'),variants:[...form.querySelectorAll('[data-stock-size]')].map(input=>({size:input.dataset.stockSize,color:input.dataset.stockColor,stock:input.value})),photos:[...photos],publicationIntent:draftId,...(product?{expectedRevision:baseRevision,confirmVariantRemoval:q('[name=confirmVariantRemoval]')?.checked===true}:{})};}
  function preview(){
    const v=values(),price=Number(v.price),sizes=splitOptions(v.sizes),colors=splitOptions(v.colors),validStocks=v.variants.every(v=>v.stock!==''&&Number.isInteger(Number(v.stock))&&Number(v.stock)>=0&&Number(v.stock)<=999),units=v.variants.reduce((sum,v)=>sum+(Number(v.stock)||0),0);
    q('[data-preview-name]').textContent=String(v.name).trim()||'Nombre de tu producto';q('[data-preview-price]').textContent=v.price!==''&&Number.isFinite(price)&&price>=0?'S/ '+price.toFixed(2):'S/ —';
    q('[data-preview-category]').textContent=[catalogCategories[v.category],sourceStyles[v.style]].filter(Boolean).join(' · ');
    q('[data-preview-sizes]').textContent=sizes.join(' · ')||'Por elegir';q('[data-preview-colors]').textContent=colors.join(' · ')||'Por elegir';q('[data-preview-description]').textContent=v.description;
    q('[data-preview-occasions]').innerHTML=v.occasions.map(id=>`<span>${esc(occasions[id])}</span>`).join('');
    q('[data-stock-total]').textContent=!validStocks?'Revisa las existencias de cada combinación.':v.variants.length?`${v.variants.length} combinaciones · ${units} ${units===1?'unidad':'unidades'} en total`:'';
    if(product)editState(v);
    const image=q('[data-preview-image]');image.hidden=!photos.length;q('[data-preview-placeholder]').hidden=!!photos.length;if(photos.length)image.src=photos[Math.min(photoIndex,photos.length-1)];else image.removeAttribute('src');
    q('[data-preview-gallery]').innerHTML=photos.length>1?photos.map((src,i)=>`<button type="button" data-preview-photo="${i}" aria-label="Vista previa: foto ${i+1}" aria-pressed="${i===photoIndex}"><img src="${esc(src)}" alt=""></button>`).join(''):'';
  }
  function editState(v){
    const changes=committed?[]:productEditChanges(product,v),removed=removedProductVariants(product,v),key=JSON.stringify(removed.map(v=>[v.size,v.color]));
    const removal=q('[data-variant-removal]');
    if(key!==removalKey){removalKey=key;removal.hidden=!removed.length;removal.innerHTML=removed.length?`<strong>Combinaciones que dejarás de ofrecer</strong><ul>${removed.map(v=>`<li>${esc(v.color)} · ${esc(v.size)} · ${v.stock} ud.</li>`).join('')}</ul><label><input type="checkbox" name="confirmVariantRemoval">Confirmo retirar estas combinaciones del catálogo.</label><p>Los pedidos anteriores mantienen la talla y el color comprados.</p>`:'';}
    dirty=changes.length>0;status.textContent=conflict?'Versión actualizada en otra pestaña':dirty?`${changes.length} ${changes.length===1?'cambio':'cambios'} sin guardar`:'Sin cambios pendientes';
    const review=q('[data-edit-review]');review.hidden=!changes.length;
    const expanded=review.querySelector('details')?.open;
    review.innerHTML=changes.length?`<details ${expanded?'open':''}><summary>Resumen de cambios <span>${changes.length}</span></summary><ul>${changes.map(c=>`<li><strong>${esc(c.label)}</strong>${c.key==='price'?`<span>${typeof c.before==='number'?'S/ '+c.before.toFixed(2):'—'} → ${typeof c.after==='number'?'S/ '+c.after.toFixed(2):'Revisar precio'}</span>`:c.key==='variants'?`<span>${v.variants.filter(n=>!baseValues.variants.some(o=>o.size===n.size&&o.color===n.color&&Number(o.stock)===Number(n.stock))).length} combinaciones nuevas o modificadas</span>`:c.key==='photos'?`<span>${c.before.length} → ${c.after.length} fotos; revisa la portada</span>`:''}</li>`).join('')}</ul></details>`:'';
    q('[data-save-edit]').disabled=!dirty||!!pending||conflict||form.dataset.busy==='true';q('[data-reset-product]').disabled=!dirty||!!pending||conflict;
    form.querySelectorAll('[data-remove-photo],[data-primary-photo],[data-replace-photo],[data-earlier-photo],[data-edit-cancel]').forEach(button=>button.disabled=!!pending||form.dataset.busy==='true');
  }
  function gallery(){q('[data-photo-list]').innerHTML=photos.map((src,i)=>`<div class="registration-photo"><img src="${esc(src)}" alt="Foto ${i+1} del producto"><span>${i===0?'Portada':'Foto '+(i+1)}</span><div>${i?`<button type="button" data-primary-photo="${i}" aria-label="Usar foto ${i+1} como portada">Portada</button>`:''}${i>1?`<button type="button" data-earlier-photo="${i}" aria-label="Mover foto ${i+1} antes">Mover antes</button>`:''}<button type="button" data-replace-photo="${i}" aria-label="Reemplazar foto ${i+1}">Reemplazar</button><button type="button" data-remove-photo="${i}" aria-label="Quitar foto ${i+1}">Quitar</button></div></div>`).join('');preview();}
  function changed(){dirty=true;status.textContent='Cambios sin guardar';error.textContent='';}
  form.addEventListener('input',e=>{if(e.target.type==='file'||e.target.name==='reference')return;changed();e.target.removeAttribute('aria-invalid');e.target.removeAttribute('aria-describedby');if(['sizes','colors'].includes(e.target.name))stocks();if(e.target.name==='category')options();preview();});
  form.addEventListener('change',e=>{
    if(['sizes','colors'].includes(e.target.name)){stocks();preview();}
    if(e.target.name==='category'){options();preview();}
    if(e.target.name==='occasion'){changed();preview();}
    if(['photos','replacementPhoto'].includes(e.target.name)){
      if(pending)return;const files=[...e.target.files];if(!files.length)return;
      photoError='';const actorInput=e.target,targetIndex=e.target.name==='replacementPhoto'?replacing:null;changed();actorInput.disabled=true;q('[data-photo-hint]').textContent='Comprobando fotos…';
      pending=(async()=>{
        if(targetIndex===null&&files.length+photos.length>5)throw new RegistrationError('Puedes guardar hasta 5 fotos. Quita alguna antes de añadir más.','photos');
        const added=[];
        for(const file of files){
          if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>1024*1024)throw new RegistrationError('Elige fotos JPG, PNG o WebP de hasta 1 MB cada una.','photos');
          const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new RegistrationError('No pudimos leer una foto.','photos'));r.readAsDataURL(file);});
          await new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=()=>reject(new RegistrationError('Uno de los archivos no contiene una imagen válida.','photos'));img.src=src;});added.push(src);
        }
        const nextPhotos=[...photos];if(targetIndex!==null)nextPhotos.splice(targetIndex,1,added[0]);else nextPhotos.push(...added);const next=validateGallery(nextPhotos);if(!form.isConnected)return;photos=next;photoIndex=0;gallery();
      })().catch(e=>{photoError=e.message;if(form.isConnected){error.textContent=e.message;actorInput.setAttribute('aria-invalid','true');}}).finally(()=>{pending=null;if(form.isConnected){actorInput.disabled=false;actorInput.value='';q('[data-photo-hint]').textContent=photoError||`${photos.length} de 5 fotos · Máximo 1 MB por archivo y 2 MB en total.`;preview();}});
      preview();
    }
  });
  form.addEventListener('click',async e=>{
    const jump=e.target.closest('[data-editor-jump]');if(jump){e.preventDefault();document.getElementById(jump.dataset.editorJump)?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(e.target.closest('[data-edit-cancel]')){if(!requestLeave(()=>location.hash='productos'))location.hash='productos';return;}
    if(e.target.closest('[data-reset-product]')){if(!pending&&dirty)requestLeave(resetOriginal,{discardLabel:'Descartar cambios',save:false});return;}
    if(e.target.closest('[data-reload-edit]')){if(!requestLeave(()=>form.dispatchEvent(new CustomEvent('reload-product',{bubbles:true})),{discardLabel:'Cargar versión actual',save:false}))form.dispatchEvent(new CustomEvent('reload-product',{bubbles:true}));return;}
    if(e.target.closest('label.registration-upload'))replacing=null;
    const replace=e.target.closest('[data-replace-photo]'),earlier=e.target.closest('[data-earlier-photo]');
    if(replace){if(pending)return;replacing=Number(replace.dataset.replacePhoto);field('replacementPhoto').click();return;}
    if(earlier){if(pending)return;const index=Number(earlier.dataset.earlierPhoto);[photos[index-1],photos[index]]=[photos[index],photos[index-1]];photoIndex=0;changed();gallery();return;}
    const primary=e.target.closest('[data-primary-photo]'),remove=e.target.closest('[data-remove-photo]'),thumb=e.target.closest('[data-preview-photo]');
    if(thumb){photoIndex=Number(thumb.dataset.previewPhoto);preview();return;}
    if(primary){if(pending)return;const [src]=photos.splice(Number(primary.dataset.primaryPhoto),1);photos.unshift(src);photoIndex=0;changed();gallery();}
    if(remove){if(pending)return;photos.splice(Number(remove.dataset.removePhoto),1);photoIndex=0;photoError='';field('photos').removeAttribute('aria-invalid');changed();gallery();}
    if(e.target.closest('[data-add-reference]')){try{if(pending)throw Error('Espera a que terminen de cargarse las fotos.');const ref=catalogProducts.find(p=>p.id===field('reference').value);if(!ref)throw new RegistrationError('Selecciona una imagen de referencia.','reference');photos=validateGallery([...photos,ref.photo]);changed();photoError='';gallery();}catch(e){error.textContent=e.message;error.focus();}}
    const save=e.target.closest('[data-save-draft]');
    if(save){save.disabled=true;try{await pending;if(!form.isConnected)return;if(photoError)throw new RegistrationError(photoError,'photos');const v=values();validateGallery(v.photos,{required:false});const saved=draftStore.save(draftId,v);dirty=false;status.textContent='Borrador guardado · '+new Date(saved.savedAt).toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'});error.textContent='';status.scrollIntoView({block:'nearest'});}catch(e){error.textContent=e.message;error.focus();}finally{save.disabled=false;}}
  });
  function requestLeave(proceed,{discardLabel='Salir sin guardar',save=true}={}){
    if(!dirty&&!pending)return false;
    leaveCallback=proceed;q('[data-leave-editor]')?.remove();
    const panel=document.createElement('section');panel.className='registration-leave';panel.dataset.leaveEditor='';panel.setAttribute('role','alert');
    panel.innerHTML=`<strong>Tienes cambios sin guardar</strong><p>${product?(conflict?'Puedes seguir revisando tus cambios o descartarlos para cargar la versión actual.':'Puedes guardar tus cambios o seguir editando. Salir sin guardar conserva el producto anterior.'):'Guárdalos como borrador para retomarlos después.'}</p><div>${save&&!conflict?'<button type="button" class="btn" data-save-leave>Guardar y salir</button>':''}<button type="button" class="btn secondary" data-stay-editor>Seguir editando</button><button type="button" class="text-link" data-leave-unsaved>${esc(discardLabel)}</button></div>`;
    form.prepend(panel);panel.querySelector('button').focus();panel.scrollIntoView({block:'center'});return true;
  }
  function resetOriginal(){
    if(pending)return;const v=baseValues;
    for(const name of ['name','price','category','style','material','description','features','sizes','colors'])field(name).value=v[name]??'';
    form.querySelectorAll('[name=occasion]').forEach(input=>input.checked=v.occasions.includes(input.value));
    q('[data-leave-editor]')?.remove();photos=[...v.photos];initialVariants=v.variants;stockCache.clear();q('[data-variant-stock]').replaceChildren();photoError='';photoIndex=0;error.textContent='';field('photos').value='';field('replacementPhoto').value='';
    form.querySelectorAll('[aria-invalid]').forEach(field=>{field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');});
    options();stocks();gallery();status.focus();
  }
  const navigate=e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!form.isConnected||(!dirty&&!pending)||(!product&&!draftStore)||!link||link.hasAttribute('data-editor-jump')||link.getAttribute('href')===location.hash)return;
    if(requestLeave(()=>location.hash=link.getAttribute('href'))){e.preventDefault();e.stopImmediatePropagation();}
  };
  document.addEventListener('click',navigate,true);
  form.addEventListener('click',async e=>{
    if(e.target.closest('[data-stay-editor]')){leaveCallback=null;q('[data-leave-editor]').remove();return;}
    if(e.target.closest('[data-leave-unsaved]')){if(pending){error.textContent='Espera a que terminen de cargarse las fotos.';error.focus();return;}const next=leaveCallback;leaveCallback=null;dirty=false;q('[data-leave-editor]').remove();next?.();return;}
    const button=e.target.closest('[data-save-leave]');if(!button)return;
    if(product){q('[data-leave-editor]').remove();form.requestSubmit();return;}
    button.disabled=true;try{await pending;if(!form.isConnected)return;if(photoError)throw Error(photoError);draftStore.save(draftId,values());dirty=false;const next=leaveCallback;leaveCallback=null;next?.();}catch(e){error.textContent=e.message;error.focus();}finally{button.disabled=false;}
  });
  // Warn before refresh/close when explicit edits have not been saved.
  const beforeUnload=e=>{if(form.isConnected&&(dirty||pending)){e.preventDefault();e.returnValue='';}};
  window.addEventListener('beforeunload',beforeUnload);
  new MutationObserver((_,observer)=>{if(!form.isConnected){window.removeEventListener('beforeunload',beforeUnload);document.removeEventListener('click',navigate,true);observer.disconnect();}}).observe(document.body,{childList:true,subtree:true});
  controllers.set(form,{ready:async()=>{await pending;if(photoError)throw new RegistrationError(photoError,'photos');},values,markSaved:()=>{dirty=false;committed=!!product;},dirty:()=>dirty||!!pending,requestLeave,refresh:()=>preview(),finishLeave:()=>{const next=leaveCallback;leaveCallback=null;if(next){next();return true;}return false;},externalChange:p=>{if(!product||p&&editingRevision(p)===baseRevision)return;conflict=true;q('[data-edit-conflict]').hidden=false;preview();}});
  options();stocks();gallery();
}
export function markRegistrationSaved(form){controllers.get(form)?.markSaved();}

export const registrationHasChanges=form=>controllers.get(form)?.dirty()===true;
export const requestRegistrationLeave=(form,proceed,options)=>controllers.get(form)?.requestLeave(proceed,options)||false;
export const refreshRegistrationState=form=>controllers.get(form)?.refresh();
export const finishRegistrationLeave=form=>controllers.get(form)?.finishLeave()||false;
export const registrationExternalChange=(form,p)=>controllers.get(form)?.externalChange(p);
