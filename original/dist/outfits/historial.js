import {validateAnswers,selectedStyleIds,OutfitError} from './recomendador.js';
import {resolveFlowCombination} from './alternativas.js';
import {selectedVariant} from '../catalogo/variantes.js';
export const LOOK_HISTORY_LIMIT=10;
export const LOOK_HISTORY_PREFIX='outfitly-look-history-v1:';
export function answerKey(values={}){
 return JSON.stringify([values.occasion||'',selectedStyleIds(values),values.clothingSize||'',values.shoeSize||'',values.pantsSize||'',values.budget===''||values.budget==null?null:Number(values.budget)]);
}
export function lookSnapshot(result,variant=0){
 if(!result?.valid)throw new OutfitError('Solo se pueden conservar combinaciones válidas.');
 const answers=validateAnswers(result.answers),ids=result.items.map(p=>p.id);
 return {answers,ids,variant:Number.isSafeInteger(variant)&&variant>=0?variant:0,alternative:result.alternative===true,total:result.total,
  prices:Object.fromEntries(result.items.map(p=>[p.id,p.price])),
  variants:Object.fromEntries(result.items.map(p=>{const v=selectedVariant(p,result.selectedSizes[p.id]);return[p.id,{id:v.id,size:v.size,color:v.color}];}))};
}
export function readLookHistory(history){
 if(!Array.isArray(history)||history.length>LOOK_HISTORY_LIMIT)throw new OutfitError('No pudimos recuperar el historial de esta búsqueda. Puedes crear una combinación nueva.');
 const snapshots=history.map(s=>{
  if(!s||!Array.isArray(s.ids)||!s.ids.length||s.ids.length>5||new Set(s.ids).size!==s.ids.length||s.ids.some(id=>typeof id!=='string'||!/^[a-z0-9-]+$/.test(id))||!Number.isSafeInteger(s.variant)||s.variant<0||typeof s.alternative!=='boolean'||!Number.isFinite(s.total)||s.total<0||!s.prices||!s.variants)throw new OutfitError('El historial de esta búsqueda no es válido.');
  const answers=validateAnswers(s.answers);
  for(const id of s.ids){const v=s.variants[id];if(!Object.hasOwn(s.prices,id)||!Number.isFinite(s.prices[id])||s.prices[id]<0||!Object.hasOwn(s.variants,id)||!v||typeof v.id!=='string'||!v.id.startsWith(id+':')||v.id.length>600||typeof v.size!=='string'||v.size.length>12||typeof v.color!=='string'||v.color.length>100)throw new OutfitError('La variante del historial no es válida.');}
  if(Math.round(s.total*100)!==s.ids.reduce((n,id)=>n+Math.round(s.prices[id]*100),0))throw new OutfitError('Los importes del historial no coinciden.');
  return {...s,answers};
 });
 if(new Set(snapshots.map(s=>answerKey(s.answers))).size>1)throw new OutfitError('Las propuestas no pertenecen a la misma búsqueda.');
 return snapshots;
}
export function appendLookHistory(history,result,variant=0){
 const snapshot=lookSnapshot(result,variant),previous=readLookHistory(history||[]);
 const matching=previous.every(s=>answerKey(s.answers)===answerKey(snapshot.answers));
 const list=matching?previous:[],last=list[list.length-1];
 if(last&&JSON.stringify([last.ids,last.variants,last.prices])===JSON.stringify([snapshot.ids,snapshot.variants,snapshot.prices]))return [...list.slice(0,-1),snapshot];
 return [...list,snapshot].slice(-LOOK_HISTORY_LIMIT);
}
export function restoreLookSnapshot(snapshot,pool){
 const s=readLookHistory([snapshot])[0],result=resolveFlowCombination(pool,s.answers,s.ids,s.alternative);
 for(const p of result.items){const v=selectedVariant(p,result.selectedSizes[p.id]);if(v.id!==s.variants[p.id].id)throw new OutfitError('La talla o el color de una prenda anterior cambió. Conservamos tu combinación actual; revisa las prendas disponibles.');}
 const changed=result.items.some(p=>Math.round(p.price*100)!==Math.round(s.prices[p.id]*100));
 return {result,variant:s.variant,snapshot:lookSnapshot(result,s.variant),notice:changed?'Recuperamos la combinación anterior con los precios actuales. Revisa el total antes de continuar.':'Recuperamos tu combinación anterior. Sus prendas y existencias se comprobaron de nuevo.'};
}
export function previousLook(history,pool){
 const list=readLookHistory(history);
 if(list.length<2)throw new OutfitError('Todavía no hay una combinación anterior.');
 const restored=restoreLookSnapshot(list[list.length-2],pool);
 return {...restored,history:[...list.slice(0,-2),restored.snapshot]};
}
export function createLookHistoryStore({getSession,storage}={}){
 const db=storage||{getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v),removeItem:k=>sessionStorage.removeItem(k)};
 const owner=()=>{const s=getSession();return s?.role==='usuario'?s:null;};
 return {
  read(){const s=owner();if(!s)return null;try{const raw=db.getItem(LOOK_HISTORY_PREFIX+s.account.id);if(!raw)return null;const data=JSON.parse(raw);if(data.version!==1||data.accountId!==s.account.id||!Number.isSafeInteger(data.preferencesRevision)||data.preferencesRevision<0||(data.editingLookId!==null&&(typeof data.editingLookId!=='string'||!/^look-[a-z0-9-]+$/.test(data.editingLookId))))throw Error();return {...data,history:readLookHistory(data.history)};}catch{throw new OutfitError('No pudimos recuperar el historial temporal de esta cuenta. Tus outfits guardados siguen en Mis outfits.');}},
  write(history,editingLookId=null){const s=owner();if(!s)throw new OutfitError('Inicia sesión como usuaria para conservar este historial.');const data={version:1,accountId:s.account.id,preferencesRevision:s.account.preferencesRevision||0,editingLookId,history:readLookHistory(history)};try{db.setItem(LOOK_HISTORY_PREFIX+s.account.id,JSON.stringify(data));}catch{throw new OutfitError('No pudimos conservar el historial al recargar. Puedes seguir comparando mientras esta pantalla esté abierta.');}},
  clear(){const s=owner();if(!s)return;try{db.removeItem(LOOK_HISTORY_PREFIX+s.account.id);}catch{throw new OutfitError('No pudimos limpiar el historial temporal de esta pestaña.');}}
 };
}
export function historyControls(history,esc=String){
 const count=Array.isArray(history)?history.length:0;
 return count>1?`<div class="outfit-history-controls"><button class="btn secondary" type="button" data-action="journey-previous">Volver al outfit anterior</button><p>${esc(count-1)} ${count===2?'combinación anterior disponible':'combinaciones anteriores disponibles'} en esta búsqueda.</p></div>`:'';
}
