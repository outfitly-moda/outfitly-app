import {validateLocation,locationCity,locationLabel,locationFields} from '../ubicacion/peru.js';
import {brandGroups,groupsForBrand,groupLabel} from './rubros.js';
export const brandCategories = { ropa:'Ropa', calzado:'Calzado', accesorios:'Accesorios', 'moda-mixta':'Moda y complementos' };
export const brandNameKey = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
export class BrandError extends Error {
  constructor(message, fields={}) { super(message); this.fields=fields; }
}
export const validBrandImage = value => {
  if(value==='')return true;
  if(typeof value!=='string'||value.length>1400000||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(value))return false;
  const data=value.slice(value.indexOf(',')+1),padding=data.endsWith('==')?2:data.endsWith('=')?1:0;
  return data.length%4===0 && data.length*3/4-padding<=1024*1024;
};
function optionalDetails(values, fields) {
  const result={};
  for(const name of ['instagram','whatsapp','logo','cover']) {
    if(!Object.hasOwn(values,name))continue;
    const value=typeof values[name]==='string'?values[name].trim():null;
    if(name==='logo'||name==='cover') {
      if(!validBrandImage(value))fields[name+'File']='Elige un JPG, PNG o WebP de hasta 1 MB.';
      else result[name]=value;
    } else if(name==='instagram') {
      const match=value?.match(/^(?:@|https:\/\/(?:www\.)?instagram\.com\/)?([a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?)\/?$/);
      if(value==='')result[name]='';
      else if(!match||match[1].includes('..'))fields[name]='Escribe un usuario de Instagram válido, como @tu.marca.';
      else result[name]='@'+match[1];
    } else {
      const digits=value?.replace(/[\s()+-]/g,'');
      if(value==='')result[name]='';
      else if(!digits||!/^\d{9,15}$/.test(digits)||!/^\+?[\d\s()-]+$/.test(value))fields[name]='Escribe entre 9 y 15 dígitos e incluye el código de país para contacto internacional.';
      else result[name]=(value.startsWith('+')?'+':'')+digits;
    }
  }
  return result;
}
export function validateBrand(values) {
  const fields={}, text=value=>typeof value==='string'?value.trim().replace(/\s+/g,' '):'';
  const name=text(values.name);let location,city;
  try{location=validateLocation(values.location);city=locationCity(location);}catch(error){fields[error.field]=error.message;}
  const categories=Object.hasOwn(values,'categories')?(Array.isArray(values.categories)?[...new Set(values.categories)]:[]):groupsForBrand(values);
  if(!categories.length||categories.some(id=>!Object.hasOwn(brandGroups,id)))fields.categories='Selecciona al menos un rubro válido para tu marca.';
  const description=typeof values.description==='string'?values.description.trim():'';
  if(!name||name.length>60) fields.name='Escribe el nombre de tu marca (máximo 60 caracteres).';

  if(!description||description.length>600) fields.description='Describe tu marca (máximo 600 caracteres).';
  const optional=optionalDetails(values,fields);
  if(Object.keys(fields).length) throw new BrandError(Object.values(fields).join(' '),fields);
  return {name,city,location,categories,category:categories.length===1?categories[0]:'moda-mixta',description,...optional};
}

// Brands created by the earlier two-field form remain readable without invented metadata.
export function validBrandDetails(brand) {
  const fields={};optionalDetails(brand,fields);
  if(brand.location!==undefined)try{validateLocation(brand.location);}catch{return false;}
  if(brand.categories!==undefined&&(!Array.isArray(brand.categories)||!brand.categories.length||new Set(brand.categories).size!==brand.categories.length||brand.categories.some(id=>!Object.hasOwn(brandGroups,id))))return false;
  return !Object.keys(fields).length && (brand.category===undefined || (typeof brand.category==='string' && Object.hasOwn(brandCategories,brand.category))) &&
    (brand.description===undefined || (typeof brand.description==='string' && brand.description.trim().length>0 && brand.description.length<=600));
}

export function brandPreview(brand,esc) {
  return `<div class="brand-store-cover">${brand.cover?`<img src="${esc(brand.cover)}" alt="Portada de ${esc(brand.name||'tu marca')}">`:'<span>Tu estilo. Tu historia.</span>'}</div><div class="brand-store-copy"><div class="brand-store-logo">${brand.logo?`<img src="${esc(brand.logo)}" alt="Logo de ${esc(brand.name||'tu marca')}">`:`<span aria-hidden="true">${esc((brand.name||'Tu marca').slice(0,2).toUpperCase())}</span>`}</div><h3>${esc(brand.name||'Nombre de tu marca')}</h3><p class="brand-store-location">${esc(locationLabel(brand.location,brand.city||'Tu ubicación'))} · ${esc(groupLabel(brand))}</p><p class="brand-store-description">${esc(brand.description||'La historia de tu marca y lo que la hace especial aparecerán aquí.')}</p><div class="brand-store-contacts">${brand.instagram?`<span>Instagram <strong>${esc(brand.instagram)}</strong></span>`:''}${brand.whatsapp?`<span>WhatsApp <strong>${esc(brand.whatsapp)}</strong></span>`:''}${!brand.instagram&&!brand.whatsapp?'<span>Contactos: No registrados</span>':''}</div></div>`;
}
export function brandForm({brand,esc,products=[],inline=false}) {
  const p=brand;
  const field=(name,label,attrs='')=>`<label>${label}<input name="${name}" value="${esc(p?.[name]||'')}" ${attrs}></label>`;
  const media=(name,label,copy)=>`<div class="brand-media-field"><label>${label} <span class="brand-optional">(opcional)</span><input type="file" name="${name}File" accept="image/jpeg,image/png,image/webp" aria-describedby="${name}-help"></label><input type="hidden" name="${name}" value="${esc(p?.[name]||'')}"><p id="${name}-help" class="rule-note">${copy} JPG, PNG o WebP, hasta 1 MB.</p><label class="brand-remove"><input type="checkbox" name="remove-${name}"> Quitar ${name==='logo'?'logo':'portada'}</label><p class="form-error" data-media-error="${name}" role="alert"></p></div>`;
  return `<form id="${p?'edit-brand-form':'brand-form'}" ${p?`data-id="${esc(p.id)}"`:''} data-inline="${inline}" class="merchant-form brand-editor" novalidate><div class="brand-editor-layout"><div class="brand-editor-fields"><section class="brand-editor-block"><p class="brand-block-number">01 / IDENTIDAD</p><h2 ${p&&!inline?'id="modal-title"':''}>${p?'Edita la presentación de tu marca':'Presenta tu marca'}</h2><p class="rule-note">Dale una identidad a tu tienda. Los campos con * son obligatorios.</p><div class="merchant-fields">${field('name','Nombre de la marca *','required maxlength="60" autocomplete="organization" placeholder="Ej.: Aurora"')}</div>${locationFields({value:p?.location,legacyCity:p?.city,required:true,prefix:'brand',esc})}<fieldset class="brand-groups"><legend>Rubros de la marca *</legend><p class="rule-note">Puedes elegir varios. Cada producto conservará una categoría específica.</p><div>${Object.entries(brandGroups).map(([id,label])=>`<label><input type="checkbox" name="categories" value="${id}" ${groupsForBrand(p).includes(id)?'checked':''}> ${esc(label)}</label>`).join('')}</div><p class="rule-note">Para quitar un rubro, primero pausa o retira sus productos activos.</p></fieldset><label>Descripción *<textarea name="description" required maxlength="600" rows="4" placeholder="Cuenta qué ofreces, tu estilo y la historia de tu marca.">${esc(p?.description||'')}</textarea></label><p class="brand-description-count" data-description-count>${p?.description?.length||0}/600</p></section><section class="brand-editor-block"><p class="brand-block-number">02 / IMAGEN DE MARCA</p><h2>Hazla reconocible</h2><p class="rule-note">Usa imágenes que representen a tu emprendimiento. Puedes cambiarlas o quitarlas después.</p>${media('logo','Logo de la marca','Preferentemente cuadrado; se mostrará completo.')}${media('cover','Portada de la tienda','Preferentemente horizontal; se adapta al ancho de la tienda.')}</section><section class="brand-editor-block"><p class="brand-block-number">03 / CONTACTO</p><h2>Conecta con tus compradoras</h2><p class="rule-note">Opcionales y visibles en tu tienda. Añade únicamente canales comerciales que quieras compartir.</p><div class="merchant-fields">${field('instagram','Instagram (opcional)','maxlength="100" placeholder="@tu.marca" autocapitalize="none" spellcheck="false"')}${field('whatsapp','WhatsApp (opcional)','type="tel" maxlength="25" placeholder="Código de país y número" autocomplete="off"')}</div></section><div class="brand-save-bar"><p data-brand-draft role="status">${p?'Tu información guardada está lista para editar.':'Tu marca se publicará al registrarla.'}</p><p class="form-error" id="merchant-error" role="alert" tabindex="-1"></p><div class="publication-actions"><button class="btn" type="submit">${p?'Guardar cambios':'Registrar mi marca'}</button>${p?`<button class="text-link" type="button" data-action="${inline?'discard-brand':'close-modal'}">${inline?'Descartar cambios':'Cancelar'}</button>`:''}</div></div></div><aside class="brand-live-preview" aria-label="Vista previa de tu tienda"><div class="brand-preview-heading"><h2>Vista previa de tu tienda</h2><p>Así se presenta tu marca en Outfitly.</p></div><div class="brand-preview-store">${brandPreview(p||{},esc)}</div><div class="brand-preview-products"><h3>Tu colección</h3>${products.length?`<div>${products.slice(0,3).map(product=>`<img src="${esc(product.photo)}" alt="${esc(product.name)}">`).join('')}</div><p>${products.length} ${products.length===1?'producto publicado':'productos publicados'}</p>`:'<p>Cuando publiques productos, se mostrarán en tu colección.</p>'}</div><p class="brand-preview-note">Los cambios de esta vista previa se publican al guardar.</p>${p?`<button type="button" class="text-link" data-action="brand" data-id="${esc(p.id)}">Ver tienda guardada →</button>`:''}</aside></div></form>`;
}
export function brandManagement({brand,archivedBrands=[],products=[],esc,icon}) {
  const deleted=archivedBrands.length?`<details class="archived-brands"><summary>Marcas eliminadas (${archivedBrands.length})</summary><p class="rule-note">Puedes recuperar tu marca y sus productos. Los pedidos y las ventas se conservan.</p>${archivedBrands.map(b=>`<article class="archived-brand"><div><h3>${esc(b.name)}</h3><p>${esc(b.city)} · Eliminada el ${new Date(b.deletedAt).toLocaleDateString('es-PE',{timeZone:'America/Lima'})}</p></div><button class="btn secondary" data-action="restore-brand" data-id="${esc(b.id)}" ${brand?'disabled':''} aria-label="Restaurar marca: ${esc(b.name)}">Restaurar marca</button></article>`).join('')}${brand?'<p class="rule-note">Tienes una marca activa. Para restaurar otra, elimina primero la actual.</p>':''}</details>`:'';
  return `${brand?'<div class="brand-news-shortcut"><p>Tu marca también tiene historias que contar.</p><a class="text-link" href="#novedades">Novedades de mi marca →</a></div>':''}${!brand?deleted:''}${brandForm({brand,products,esc,inline:true})}${brand?`<details class="brand-archive-options"><summary>Administrar la marca</summary><p>Si eliminas tu marca, su tienda y productos dejarán de aparecer en el catálogo. Los pedidos y las ventas se conservan y puedes restaurarla.</p><button class="text-link brand-delete-link" data-action="delete-brand" data-id="${esc(brand.id)}">Eliminar marca ${icon('trash')}</button></details>${deleted}`:''}`;
}
