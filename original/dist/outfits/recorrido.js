import {readLookHistory,answerKey,restoreLookSnapshot} from './historial.js';
import { reconcileStyles,styleChangeNotice } from './estilos-ocasion.js';
import { validateAnswers, OutfitError } from './recomendador.js';
import { resolveFlowCombination } from './alternativas.js';
export const DRAFT_KEY = 'outfitly-outfit-pending-v1';
export const emptyAnswers = () => ({ occasion:'', style:'', styles:[], clothingSize:'', shoeSize:'', pantsSize:'', budget:'' });
export function createDraftStore({ storage, uuid=()=>globalThis.crypto.randomUUID() } = {}) {
  const store=storage || {getItem:key=>globalThis.sessionStorage.getItem(key),setItem:(key,value)=>globalThis.sessionStorage.setItem(key,value),removeItem:key=>globalThis.sessionStorage.removeItem(key)};
  return {
    read() {
      try {
        const draft=JSON.parse(store.getItem(DRAFT_KEY)||'null');
        if(!draft) return null;
        if(typeof draft.id!=='string'||!/^intent-[a-z0-9-]+$/.test(draft.id)||!Number.isInteger(draft.step)||draft.step<0||draft.step>3||!['questions','result'].includes(draft.phase)||!draft.answers||typeof draft.answers!=='object'||Array.isArray(draft.answers)||!Array.isArray(draft.productIds)||draft.productIds.length>5||draft.productIds.some(id=>typeof id!=='string'||!/^[a-z0-9-]+$/.test(id))) throw Error();
        // Partial answers are allowed while filling the four questions.
        const answers=Object.fromEntries(Object.keys(emptyAnswers()).filter(key=>key!=='styles'||Object.hasOwn(draft.answers,'styles')).map(key=>[key,draft.answers[key]??'']));
        const scalarValues=Object.entries(answers).filter(([key])=>key!=='styles').map(([,value])=>value);
        if(scalarValues.some(value=>typeof value!=='string' && typeof value!=='number' && value!==null) || scalarValues.some(value=>String(value??'').length>80)) throw Error();
        if(answers.styles!==undefined && (!Array.isArray(answers.styles)||answers.styles.length>20||answers.styles.some(id=>typeof id!=='string'||id.length>80))) throw Error();
        const {answers:compatible,removed}=reconcileStyles(answers);
        if(!removed.length){let history;try{history=draft.history===undefined?undefined:readLookHistory(draft.history);if(history?.some(s=>answerKey(s.answers)!==answerKey(answers)))history=[];}catch{return {...draft,answers,history:[],historyNotice:'No pudimos recuperar las propuestas anteriores. Tus respuestas se conservaron.'};}return {...draft,answers,...(history===undefined?{}:{history})};}
        return {...draft,answers:compatible,styleNotice:styleChangeNotice(removed),step:Math.min(draft.step,answers.occasion?1:0),phase:'questions',productIds:[],history:[],alternative:false,alternativeAccepted:false};
      } catch { throw new OutfitError('No pudimos recuperar tus respuestas de esta pestaña. Inicia un nuevo recorrido.'); }
    },
    start() { return {id:'intent-'+uuid(),step:0,phase:'questions',answers:emptyAnswers(),productIds:[]}; },
    write(draft) { try {store.setItem(DRAFT_KEY,JSON.stringify(draft));}catch{throw new OutfitError('No pudimos conservar tus respuestas. Habilita el almacenamiento de esta pestaña para continuar.');} },
    clear() { try{store.removeItem(DRAFT_KEY);}catch{throw new OutfitError('El outfit se guardó, pero no pudimos limpiar el recorrido. Se reconocerá como guardado sin duplicarlo.');} },
  };
}
export function applyPendingOutfit(state, draft, pool) {
  if(!draft || draft.phase!=='result' || !/^intent-[a-z0-9-]+$/.test(draft.id)) throw new OutfitError('Completa el recorrido y genera una combinación antes de guardarla.');
  const id='look-'+draft.id;
  if(state.appliedIntents?.includes(draft.id)||state.looks.some(look=>look.id===id)) return {state,alreadySaved:true};
  const answers=validateAnswers(draft.answers),last=draft.history?.[draft.history.length-1];
  const result=last&&answerKey(last.answers)===answerKey(answers)&&JSON.stringify(last.ids)===JSON.stringify(draft.productIds)?restoreLookSnapshot(last,pool).result:resolveFlowCombination(pool,answers,draft.productIds,draft.alternative===true);
  if(result.alternative && draft.alternativeAccepted!==true) throw new OutfitError('Revisa y acepta los cambios de estilo antes de guardar la alternativa.');
  if(state.looks.length>=30) throw new OutfitError('Ya tienes 30 outfits guardados. Retira uno para guardar esta combinación; tus respuestas se conservan.');
  const look={id,occasion:answers.occasion,style:answers.style,source:'marketplace',items:result.items,answers,selectedSizes:result.selectedSizes,total:result.total,format:result.format,alternative:!!result.alternative};
  return {state:{...state,looks:[look,...state.looks],appliedIntents:[...new Set([...(state.appliedIntents||[]),draft.id])]},alreadySaved:false,result};
}
