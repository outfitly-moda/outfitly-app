import { compatibleProduct } from './estilos-ocasion.js';
import { generateOutfit, validateAnswers, validateCombination, sizeFor, styleMatches, occasionMatches, selectedStyleIds, OutfitError } from './recomendador.js';

const cents = value => Math.round(value * 100);
const penalty = (p,a) => Number(!styleMatches(p,a));
function describe(items, answers) {
  if(items.some(p=>!p || sizeFor(p,answers)===null || !Number.isFinite(p.price) || p.price<0)) throw new OutfitError('Una prenda ya no tiene existencias en la talla solicitada. Ajusta tu combinación.');
  const base=items.filter(p=>['top','bottom','dress','set'].includes(p.type));
  const separates=base.length===2 && base.some(p=>p.type==='top') && base.some(p=>p.type==='bottom');
  if(!separates && !(base.length===1 && ['dress','set'].includes(base[0].type))) throw new OutfitError('La combinación necesita una base completa de ropa.');
  if(items.some(p=>!['top','bottom','dress','set','shoes','bag','accessory'].includes(p.type)) || ['shoes','bag','accessory'].some(type=>items.filter(p=>p.type===type).length>1)) throw new OutfitError('La combinación contiene prendas incompatibles.');
  const totalCents=items.reduce((sum,p)=>sum+cents(p.price),0);
  if(answers.budget!==null && totalCents>cents(answers.budget)) throw new OutfitError('La combinación supera tu presupuesto. Ajusta las prendas antes de continuar.');
  if(items.some(p=>!occasionMatches(p,answers.occasion)||!compatibleProduct(p,answers.occasion))) throw new OutfitError('Una prenda no corresponde a la ocasión seleccionada. Revisa los estilos y crea otra combinación.');
  const adjustments=[];
  if(items.some(p=>!styleMatches(p,answers))) adjustments.push('styles');
  return {valid:true,items,answers,total:totalCents/100,selectedSizes:Object.fromEntries(items.map(p=>[p.id,sizeFor(p,answers)])),coveredStyles:selectedStyleIds(answers).filter(id=>items.some(p=>p.styles?.includes(id))),exactStyle:!adjustments.includes('styles'),format:separates?'separates':base[0].type,missing:[],missingFootwear:!items.some(p=>p.type==='shoes'),alternative:adjustments.length>0,adjustments};
}

export function recommendForFlow(pool, values) {
  const exact=generateOutfit(pool,values);
  if(exact.valid) return exact;
  let answers;
  try {answers=validateAnswers(values);} catch {return exact;}
  // Alternatives may widen style only inside the selected occasion policy. Sizes, stock and budget stay strict.
  const candidates=pool.filter(p=>p && !p.owned && Number.isFinite(p.price) && p.price>=0 && occasionMatches(p,answers.occasion) && compatibleProduct(p,answers.occasion) && sizeFor(p,answers)!==null);
  const byType=type=>candidates.filter(p=>p.type===type).sort((a,b)=>penalty(a,answers)-penalty(b,answers)||a.price-b.price||a.id.localeCompare(b.id));
  const bases=[...byType('dress'),...byType('set')].map(p=>[p]);
  for(const top of byType('top')) for(const bottom of byType('bottom')) if(top.id!==bottom.id) bases.push([top,bottom]);
  const limit=answers.budget===null?Infinity:cents(answers.budget);
  const extras=['shoes','bag','accessory'].map(byType);
  const results=[];
  for(const base of bases) {
    const items=[...base];let amount=items.reduce((sum,p)=>sum+cents(p.price),0);
    if(amount>limit)continue;
    for(const choices of extras) {
      const p=choices.find(p=>!items.some(item=>item.id===p.id) && amount+cents(p.price)<=limit);
      if(p){items.push(p);amount+=cents(p.price);}
    }
    results.push(describe(items,answers));
  }
  results.sort((a,b)=>a.adjustments.length-b.adjustments.length || Number(a.missingFootwear)-Number(b.missingFootwear) || b.coveredStyles.length-a.coveredStyles.length || a.total-b.total || a.items.map(p=>p.id).join().localeCompare(b.items.map(p=>p.id).join()));
  if(!results.length) return {...exact,error:'No encontramos una base de ropa disponible para esta ocasión, en tu talla y dentro de ese presupuesto. Puedes ajustar tus respuestas o explorar las prendas disponibles.'};
  const variant=Number.isSafeInteger(values.variant)?Math.abs(values.variant):0;
  return results[variant%results.length];
}

export function resolveFlowCombination(pool, answers, ids, alternative=false) {
  if(!alternative) return validateCombination(pool,answers,ids);
  const normalized=validateAnswers(answers);
  if(!Array.isArray(ids)||!ids.length||ids.length>5||new Set(ids).size!==ids.length) throw new OutfitError('La combinación guardada no es válida.');
  return describe(ids.map(id=>pool.find(p=>p.id===id)),normalized);
}

export function replacementOptions(pool, answers, ids, targetId, alternative=false) {
  const current=resolveFlowCombination(pool,answers,ids,alternative);
  const target=current.items.find(p=>p.id===targetId);
  if(!target) throw new OutfitError('La prenda que quieres cambiar ya no pertenece al outfit.');
  const types=['dress','set'].includes(target.type)?['dress','set']:[target.type];
  return pool.filter(p=>types.includes(p.type) && !ids.includes(p.id)).flatMap(p=>{
    try{return [{product:p,result:describe(current.items.map(item=>item.id===targetId?p:item),current.answers)}];}catch{return [];}
  }).sort((a,b)=>a.result.adjustments.length-b.result.adjustments.length || a.result.total-b.result.total || a.product.id.localeCompare(b.product.id));
}

export function replaceFlowPiece(pool, answers, ids, targetId, replacementId, alternative=false) {
  const option=replacementOptions(pool,answers,ids,targetId,alternative).find(option=>option.product.id===replacementId);
  if(!option) throw new OutfitError('Esta alternativa ya no está disponible en tu talla o presupuesto. Vuelve a elegir.');
  return option.result;
}
