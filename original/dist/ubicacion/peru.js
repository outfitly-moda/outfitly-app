import {departments,provinces,districts} from './peru-datos.js';
Object.freeze(departments);Object.freeze(provinces);Object.freeze(districts);
export {departments,provinces,districts};
export const placeName=name=>String(name||'').toLocaleLowerCase('es-PE').replace(/(^|[ \-])([a-záéíóúñü])/g,(_,space,c)=>space+c.toLocaleUpperCase('es-PE')).replace(/ De /g,' de ').replace(/ Del /g,' del ');
const locationError=(field,message)=>Object.assign(Error(message),{field});
export function validateLocation(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.country!=='PE')throw locationError('departmentCode','Selecciona una ubicación del Perú.');
 const {departmentCode:d,provinceCode:p,districtCode:t}=value;
 if(typeof d!=='string'||!Object.hasOwn(departments,d))throw locationError('departmentCode','Selecciona un departamento del Perú.');
 if(typeof p!=='string'||!Object.hasOwn(provinces,p)||p.slice(0,2)!==d)throw locationError('provinceCode','Selecciona una provincia del departamento elegido.');
 if(typeof t!=='string'||!Object.hasOwn(districts,t)||t.slice(0,4)!==p)throw locationError('districtCode','Selecciona un distrito de la provincia elegida.');
 return {country:'PE',departmentCode:d,provinceCode:p,districtCode:t};
}
export function locationInput(values){
 const get=name=>typeof values.get==='function'?values.get(name):values[name];
 const value={country:get('country')||'PE',departmentCode:get('departmentCode')||'',provinceCode:get('provinceCode')||'',districtCode:get('districtCode')||''};
 return [value.departmentCode,value.provinceCode,value.districtCode].some(Boolean)?value:null;
}
export function locationLabel(value,legacyCity='No registrada'){
 if(!value)return legacyCity||'No registrada';
 try{const l=validateLocation(value);return [districts[l.districtCode],provinces[l.provinceCode],departments[l.departmentCode]].map(placeName).join(' · ')+' · Perú';}catch{return 'Ubicación por completar';}
}
export const locationCity=value=>placeName(provinces[validateLocation(value).provinceCode]);
function options(list,value,placeholder,esc){return `<option value="">${placeholder}</option>`+Object.entries(list).sort((a,b)=>a[1].localeCompare(b[1],'es')).map(([id,name])=>`<option value="${id}" ${id===value?'selected':''}>${esc(placeName(name))}</option>`).join('');}
export function locationFields({value,legacyCity='',required=false,prefix='location',esc}){
 const d=value?.departmentCode||'',p=value?.provinceCode||'',t=value?.districtCode||'';
 const select=(name,label,list,current,disabled=false)=>`<label for="${prefix}-${name}">${label}${required?' *':''}<select name="${name}" id="${prefix}-${name}" ${disabled?'disabled':''} ${required?'required':''}><option value="">Selecciona</option>${options(list,current,'Selecciona',esc).replace('<option value="">Selecciona</option>','')}</select><small class="field-error" id="${prefix}-${name}-error" hidden></small></label>`;
 return `<fieldset class="peru-location" data-location-fields><legend>Ubicación en Perú${required?'':' · Opcional'}</legend><p class="peru-country">País: <strong>Perú</strong></p><input type="hidden" name="country" value="PE"><input type="hidden" name="city" value="${esc(legacyCity)}"><div class="peru-location-grid">${select('departmentCode','Departamento',departments,d)}${select('provinceCode','Provincia',Object.fromEntries(Object.entries(provinces).filter(([id])=>id.slice(0,2)===d)),p,!d)}${select('districtCode','Distrito',Object.fromEntries(Object.entries(districts).filter(([id])=>id.slice(0,4)===p)),t,!p)}</div>${!value&&legacyCity?`<p class="rule-note" data-legacy-location>Ubicación anterior: ${esc(legacyCity)}. Completa los selectores; no asignaremos un distrito automáticamente.</p>`:''}${!required?'<button type="button" class="text-link" data-location-clear>Dejar sin ubicación</button>':''}<p class="rule-note">Opciones del catálogo de referencia INEI. La ubicación no determina cobertura de envío.</p></fieldset>`;
}
export function updateLocationFields(target,esc){
 const root=target.closest('[data-location-fields]');if(!root)return false;
 const d=root.querySelector('[name=departmentCode]'),p=root.querySelector('[name=provinceCode]'),t=root.querySelector('[name=districtCode]');
 if(target===d){p.innerHTML=options(Object.fromEntries(Object.entries(provinces).filter(([id])=>id.slice(0,2)===d.value)),'','Selecciona una provincia',esc);p.disabled=!d.value;t.innerHTML=options({},'','Selecciona un distrito',esc);t.disabled=true;}
 if(target===p){t.innerHTML=options(Object.fromEntries(Object.entries(districts).filter(([id])=>id.slice(0,4)===p.value)),'','Selecciona un distrito',esc);t.disabled=!p.value;}
 return true;
}
export function clearLocationFields(root){
 root.querySelectorAll('select').forEach((s,i)=>{s.value='';if(i)s.disabled=true;});root.querySelector('[name=city]').value='';root.querySelector('[data-legacy-location]')?.remove();root.dispatchEvent(new Event('input',{bubbles:true}));
}
