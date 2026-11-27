import { allowedStyles,selectedStyleIds } from './estilos-ocasion.js';
export { selectedStyleIds } from './estilos-ocasion.js';
import { sourceStyles, stockFor } from '../catalogo/fichas.js';
export const outfitOccasions = { entrevista: 'Entrevista', trabajo: 'Trabajo', universidad: 'Universidad', cita: 'Cita', graduacion: 'Graduación', noche: 'Salida', casual: 'Día a día', playa: 'Playa' };
export const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const shoeSizes = Array.from({length:12},(_,i)=>String(35+i));
export const pantsSizes = ['26','28','30','32','34','36','38','40','42','44','46'];
export class OutfitError extends Error {
  constructor(message, fields = {}) { super(message); this.fields = fields; }
}
export const styleMatches = (product, answers) => product.styles?.some(id=>selectedStyleIds(answers).includes(id));
export const styleLabel = values => selectedStyleIds(values).filter(id=>Object.hasOwn(sourceStyles,id)).map(id=>sourceStyles[id]).join(' + ');
export function validateAnswers(values, step = 3, {allowEmptyStyles=false} = {}) {
  const fields = {};
  if (!Object.hasOwn(outfitOccasions,values.occasion)) fields.occasion = 'Elige una ocasión para tu outfit.';
  const chosenStyles=selectedStyleIds(values);
  if (step >= 1 && ((!chosenStyles.length&&!allowEmptyStyles) || (values.styles!==undefined&&!Array.isArray(values.styles)) || chosenStyles.some(id=>!Object.hasOwn(sourceStyles,id)))) fields.styles = 'Elige al menos un estilo del catálogo.';
  if(step>=1&&!fields.styles&&!fields.occasion&&chosenStyles.some(id=>!allowedStyles(values.occasion).includes(id))) fields.styles='Elige únicamente estilos compatibles con la ocasión seleccionada.';
  if (step >= 2) {
    if (!clothingSizes.includes(values.clothingSize)) fields.clothingSize = 'Selecciona una talla de ropa válida.';
    if (!shoeSizes.includes(values.shoeSize)) fields.shoeSize = 'Selecciona una talla de calzado válida.';
    if (values.pantsSize && !pantsSizes.includes(values.pantsSize)) fields.pantsSize = 'Selecciona una talla numérica de pantalón válida.';
  }
  let budget = values.budget === '' || values.budget == null ? null : Number(values.budget);
  if (step >= 3 && budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 99999.99 || Math.abs(budget*100-Math.round(budget*100))>1e-7)) fields.budget = 'Indica un máximo entre S/ 0.00 y S/ 99,999.99, con hasta dos decimales, u omítelo.';
  if(Object.keys(fields).length) throw new OutfitError('Revisa tus respuestas para continuar.',fields);
  return { occasion: values.occasion, style: chosenStyles[0] || '', ...(values.styles!==undefined?{styles:chosenStyles}:{}), clothingSize: values.clothingSize || '', shoeSize: values.shoeSize || '', pantsSize: values.pantsSize || '', budget: budget === null ? null : Math.round(budget*100)/100 };
}
const coreOccasion = { entrevista:'trabajo', trabajo:'trabajo', universidad:'universidad', cita:'noche', graduacion:'noche', noche:'noche', casual:'casual', playa:'casual' };
export function occasionMatches(product, occasion) {
  const matched = product.occasions?.some(o => o === occasion || o === coreOccasion[occasion]);
  return !!matched && (occasion !== 'playa' || product.styles?.some(s=>s === 'verano' || s === 'boho'));
}
export function sizeFor(product, answers) {
  if(product.owned) return '';
  if(['bag','accessory'].includes(product.type)) return product.sizes?.find(size=>stockFor(product,size)>0) || null;
  const size = product.type === 'shoes' ? answers.shoeSize : product.type === 'bottom' && product.sizes?.every(s=>/^\d+$/.test(s)) ? answers.pantsSize || answers.clothingSize : answers.clothingSize;
  return product.sizes?.includes(size) && stockFor(product,size)>0 ? size : null;
}
export function generateOutfit(pool, values) {
  let answers;
  const owned=pool.every(p=>p.owned);
  try { answers=validateAnswers(owned?{...values,budget:null}:values,owned?1:3); } catch(error) { return { valid:false, items:[], missing:['base'], total:0, exactStyle:false, error:error.message, fields:error.fields }; }
  const budget = answers.budget === null ? Infinity : Math.round(answers.budget*100);
  const candidates = pool.filter(p => p && Number.isFinite(p.price) && p.price >= 0 && styleMatches(p,answers) && occasionMatches(p,answers.occasion) && sizeFor(p,answers)!==null);
  const ofType = type => candidates.filter(p=>p.type===type).sort((a,b)=>a.price-b.price || a.id.localeCompare(b.id));
  const bases = ofType('dress').map(p=>[p]).concat(ofType('set').map(p=>[p]));
  for(const top of ofType('top')) for(const bottom of ofType('bottom')) if(top.id!==bottom.id) bases.push([top,bottom]);
  const results = bases.map(base=>{
    const items=[...base]; let cents=items.reduce((sum,p)=>sum+Math.round(p.price*100),0);
    if(cents>budget) return null;
    for(const type of ['shoes','bag','accessory']) {
      const option=ofType(type).find(p=>!items.some(item=>item.id===p.id) && cents+Math.round(p.price*100)<=budget);
      if(option) { items.push(option);cents+=Math.round(option.price*100); }
    }
    const coveredStyles=selectedStyleIds(answers).filter(id=>items.some(p=>p.styles.includes(id)));
    return { valid:true, items, total:cents/100, selectedSizes:Object.fromEntries(items.map(p=>[p.id,sizeFor(p,answers)])), answers, coveredStyles, exactStyle:true, missing:[], format:base.length===2?'separates':base[0].type, missingFootwear:!items.some(p=>p.type==='shoes') };
  }).filter(Boolean).sort((a,b)=>b.coveredStyles.length-a.coveredStyles.length || Number(a.missingFootwear)-Number(b.missingFootwear) || a.total-b.total || a.items.map(p=>p.id).join().localeCompare(b.items.map(p=>p.id).join()));
  if(!results.length) return { valid:false, items:[], missing:['base'], total:0, exactStyle:false, error:'No encontramos una combinación con esa ocasión, estilo, tallas y presupuesto. Prueba ajustar tus respuestas.' };
  const variant = Number.isSafeInteger(values.variant) ? Math.abs(values.variant) : 0;
  return results[variant%results.length];
}
export function validateCombination(pool, answers, ids) {
  const normalized=validateAnswers(answers);
  if(!Array.isArray(ids) || !ids.length || ids.length>5 || new Set(ids).size!==ids.length) throw new OutfitError('La combinación guardada no es válida. Ajusta tus respuestas y genera otra.');
  const items=ids.map(id=>pool.find(p=>p.id===id));
  if(items.some(p=>!p || !styleMatches(p,normalized) || !occasionMatches(p,normalized.occasion) || sizeFor(p,normalized)===null || !Number.isFinite(p.price) || p.price<0)) throw new OutfitError('Una prenda ya no cumple tus respuestas o sus existencias. Genera otra combinación.');
  const base=items.filter(p=>['top','bottom','dress','set'].includes(p.type));
  const separates=base.length===2 && base.some(p=>p.type==='top') && base.some(p=>p.type==='bottom');
  if(!separates && !(base.length===1 && ['dress','set'].includes(base[0].type))) throw new OutfitError('Falta una base completa para el outfit. Genera otra combinación.');
  if(['shoes','bag','accessory'].some(type=>items.filter(p=>p.type===type).length>1) || items.some(p=>!['top','bottom','dress','set','shoes','bag','accessory'].includes(p.type))) throw new OutfitError('La combinación contiene prendas incompatibles.');
  const cents=items.reduce((sum,p)=>sum+Math.round(p.price*100),0);
  if(normalized.budget!==null && cents>Math.round(normalized.budget*100)) throw new OutfitError('La combinación supera tu presupuesto actual. Genera otra.');
  return { valid:true, items, total:cents/100, selectedSizes:Object.fromEntries(items.map(p=>[p.id,sizeFor(p,normalized)])), answers:normalized, coveredStyles:selectedStyleIds(normalized).filter(id=>items.some(p=>p.styles.includes(id))), exactStyle:true, missing:[], format:separates?'separates':base[0].type, missingFootwear:!items.some(p=>p.type==='shoes') };
}
