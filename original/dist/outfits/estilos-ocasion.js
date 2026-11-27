import { sourceStyles } from '../catalogo/fichas.js';
// Editorial Outfitly policy, not a fashion standard or an inferred stock rule.
export const occasionStyles=Object.freeze(Object.fromEntries(Object.entries({
 entrevista:['elegante','minimalista'],
 trabajo:['elegante','minimalista','casual','urbano-chic'],
 universidad:['casual','urbano','urbano-chic','minimalista'],
 cita:['elegante','romantico','coquette','casual','minimalista'],
 graduacion:['elegante','fiesta','romantico'],
 noche:['elegante','fiesta','urbano-chic','urbano','casual','romantico','coquette'],
 casual:['minimalista','casual','urbano','urbano-chic','elegante','romantico','coquette','boho','verano'],
 playa:['verano','boho'],
}).map(([id,values])=>[id,Object.freeze(values)])));
export const selectedStyleIds=values=>Array.isArray(values.styles)?[...new Set(values.styles)]:values.styles===undefined&&values.style?[values.style]:[];
export const allowedStyles=occasion=>Object.hasOwn(occasionStyles,occasion)?occasionStyles[occasion]:[];
export const compatibleProduct=(product,occasion)=>product.styles?.some(id=>allowedStyles(occasion).includes(id))===true;
export function reconcileStyles(values,occasion=values.occasion){
 const previous=selectedStyleIds(values),styles=previous.filter(id=>allowedStyles(occasion).includes(id));
 return {answers:{...values,occasion,styles,style:styles[0]||''},removed:previous.filter(id=>!styles.includes(id))};
}
export function styleChangeNotice(removed){
 return removed.length?`Retiramos ${removed.map(id=>sourceStyles[id]||'un estilo anterior').join(', ')} porque no corresponde${removed.length===1?'':'n'} a esta ocasión. Conservamos las opciones compatibles; puedes revisar tu selección.`:'';
}
