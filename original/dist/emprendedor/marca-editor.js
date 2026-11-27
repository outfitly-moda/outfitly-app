import {locationInput} from '../ubicacion/peru.js';
import { brandPreview, BrandError } from './marcas.js';

const reads=new WeakMap();
export function clearBrandMedia(form,name) {
  const input=form.elements.namedItem(name+'File');
  reads.delete(input);input.value='';input.removeAttribute('aria-invalid');
  form.querySelector(`[data-media-error="${name}"]`).textContent='';
}
export function syncBrandPreview(form,esc) {
  const data=new FormData(form),values={...Object.fromEntries(data),categories:data.getAll('categories'),location:locationInput(data)};
  for(const name of ['logo','cover'])if(form.elements.namedItem('remove-'+name).checked)values[name]='';
  form.querySelector('.brand-preview-store').innerHTML=brandPreview(values,esc);
  form.querySelector('[data-description-count]').textContent=`${values.description.length}/600`;
  form.querySelector('[data-brand-draft]').textContent='Cambios sin guardar · Revisa la vista previa antes de publicar.';
}
async function readImage(file,name) {
  const error=()=>new BrandError('Elige un JPG, PNG o WebP válido de hasta 1 MB.',{[name+'File']:'Imagen inválida.'});
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>1024*1024)throw error();
  const result=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(error());reader.readAsDataURL(file);});
  await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(error());image.src=result;});
  return result;
}
export async function changeBrandMedia(input,esc) {
  const form=input.closest('form'),name=input.name.replace('File',''),file=input.files[0];
  if(!file)return;
  const hint=form.querySelector(`[data-media-error="${name}"]`);
  const token={file,promise:readImage(file,name)};reads.set(input,token);
  form.elements.namedItem('remove-'+name).checked=false;
  hint.textContent='Leyendo imagen…';
  try {
    const value=await token.promise;
    if(!form.isConnected||reads.get(input)!==token)return;
    form.elements.namedItem(name).value=value;hint.textContent='';input.removeAttribute('aria-invalid');syncBrandPreview(form,esc);
  }catch(error){if(form.isConnected&&reads.get(input)===token){hint.textContent=error.message;input.setAttribute('aria-invalid','true');}}
}
export async function brandEditorValues(form) {
  const data=new FormData(form),values={...Object.fromEntries(data),categories:data.getAll('categories'),location:locationInput(data)};
  for(const name of ['logo','cover']){
    const input=form.elements.namedItem(name+'File'),file=data.get(name+'File');
    if(data.has('remove-'+name))values[name]='';
    else if(file?.size)values[name]=await (reads.get(input)?.file===file?reads.get(input).promise:readImage(file,name));
  }
  return values;
}
