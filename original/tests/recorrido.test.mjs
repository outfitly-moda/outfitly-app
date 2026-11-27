import { allowedStyles } from '../dist/outfits/estilos-ocasion.js';
import { occasionMatches } from '../dist/outfits/recomendador.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { products, recommend } from '../dist/data.js';
import { validateAnswers, validateCombination, sizeFor } from '../dist/outfits/recomendador.js';
import { createDraftStore, applyPendingOutfit, DRAFT_KEY } from '../dist/outfits/recorrido.js';
import { recommendForFlow, resolveFlowCombination, replacementOptions, replaceFlowPiece } from '../dist/outfits/alternativas.js';
import { stockFor, cartAdditionError, sourceStyles } from '../dist/catalogo/fichas.js';
import { outfitOccasions } from '../dist/outfits/recomendador.js';
import { questionPage, previewPage, occasionCards, styleDescriptions } from '../dist/outfits/preguntas.js';
import { sizeQuestion, budgetQuestion } from '../dist/outfits/pasos.js';
import { existsSync } from 'node:fs';
const answers={occasion:'playa',style:'verano',clothingSize:'M',shoeSize:'38',pantsSize:'',budget:200};
const state=()=>({looks:[],appliedIntents:[],favorites:['p1'],cart:[],closet:[],orders:[]});
const item=(id,type,price,extra={})=>({id,name:id,type,price,sizes:type==='shoes'?['38']:['M'],stockBySize:type==='shoes'?{'38':2}:{M:2},styles:['minimalista'],occasions:['casual'],...extra});
const minimal={...answers,occasion:'casual',style:'minimalista',budget:null};

test('Visual sizes distinguish optional numeric pants and budget presets retain the exact requested maximum',()=>{
  const sizeHTML=sizeQuestion({...minimal,pantsSize:''},String);
  assert.ok(sizeHTML.includes('Pantalón numérico <small>Opcional'));
  assert.ok(sizeHTML.includes('name="clothingSize" value="M" checked'));
  assert.ok(sizeHTML.includes('name="shoeSize" value="38" checked'));
  assert.ok(sizeHTML.includes('name="pantsSize" value="" checked'));
  assert.ok(sizeHTML.includes('data-action="journey-size-guide"'));
  const budgetHTML=budgetQuestion({...minimal,budget:200},String,v=>`S/ ${v.toFixed(2)}`);
  assert.ok(budgetHTML.includes('data-value="200" aria-pressed="true"'));
  assert.ok(budgetHTML.includes('name="budget"'));
  assert.ok(budgetHTML.includes('El envío se calcula por separado'));
  const noLimit=budgetQuestion({...minimal,budget:''},String,v=>`S/ ${v.toFixed(2)}`);
  assert.ok(noLimit.includes('data-value="" aria-pressed="true"'));
});
test('Preview offers no save or signup for an invalid combination and labels its editorial inspiration',()=>{
  const params={draft:{answers:{...minimal,budget:0}},result:{valid:false,error:'Sin stock'},session:null,visual:()=>'',money:v=>`S/ ${v}`,esc:String};
  const html=previewPage(params);
  assert.ok(html.includes('no-combination'));assert.ok(!html.includes('href="#registro-outfit"'));assert.ok(!html.includes('data-action="journey-save"'));
  const pool=[item('dress','dress',10)];const result=recommendForFlow(pool,minimal);
  const valid=previewPage({...params,draft:{answers:minimal},result});
  assert.ok(valid.includes('Inspiración editorial'));assert.ok(valid.includes('No representa las prendas exactas'));
  assert.ok(valid.includes('data-action="journey-change"'));
});

test('Occasion cards cover all plans with distinct photographs, descriptions and an explicit Continue action',()=>{
  assert.deepEqual(Object.keys(occasionCards),Object.keys(outfitOccasions));
  assert.equal(new Set(Object.values(occasionCards).map(item=>item.photo)).size,8);
  for(const [id,item] of Object.entries(occasionCards)) {
    assert.ok(item.description.length>20,id);
    assert.ok(existsSync(new URL('../dist/'+item.photo,import.meta.url)),id);
  }
  const draft={step:0,answers:{}};
  const html=questionPage({draft,products,styles:sourceStyles,esc:String});
  assert.equal((html.match(/type="radio" name="occasion"/g)||[]).length,8);
  assert.equal((html.match(/class="occasion-image"/g)||[]).length,8);
  assert.ok(html.includes('aria-describedby="occasion-selection" disabled'));
  assert.ok(html.includes('>Continuar</button>'));
  const selected=questionPage({draft:{...draft,answers:{occasion:'universidad'}},products,styles:sourceStyles,esc:String});
  assert.ok(selected.includes('Tu ocasión: Universidad'));
  assert.ok(selected.includes('value="universidad" aria-labelledby="occasion-title-universidad" aria-describedby="occasion-description-universidad" checked'));
  assert.ok(!selected.includes('aria-describedby="occasion-selection" disabled'));
});
test('Style selection has descriptive accessible cards and a single summary with singular and plural counts',()=>{
  const available=Object.keys(sourceStyles).filter(id=>allowedStyles('universidad').includes(id)&&products.some(p=>p.styles.includes(id)&&occasionMatches(p,'universidad')));
  for(const id of available) assert.ok(styleDescriptions[id]?.length>20,id);
  for(const chosen of [[],['minimalista'],['minimalista','casual','urbano-chic']]) {
    const html=questionPage({draft:{step:1,answers:{occasion:'universidad',styles:chosen,style:chosen[0]||''}},products,styles:sourceStyles,esc:String});
    assert.ok(html.includes('journey-v2 style-step'));
    assert.equal((html.match(/type="checkbox" name="styles"/g)||[]).length,available.length);
    assert.equal((html.match(/aria-labelledby="style-title-/g)||[]).length,available.length);
    assert.equal((html.match(/aria-describedby="style-description-/g)||[]).length,available.length);
    assert.equal((html.match(/ checked/g)||[]).length,chosen.length);
    assert.equal((html.match(/id="selected-style-count"/g)||[]).length,1);
    assert.ok(html.indexOf('id="selected-style-count"')>html.indexOf('class="journey-actions style-step-actions"'));
    assert.ok(html.includes(`${chosen.length} ${chosen.length===1?'estilo seleccionado':'estilos seleccionados'}`));
    assert.ok(html.includes('data-action="journey-back">Atrás</button>'));
    assert.ok(html.includes('>Continuar</button>'));
    assert.ok(!html.includes('Imagen referencial'));
  }
});
test('Multiple selected styles are validated and mixed, with full coverage preferred when it fits',()=>{
  const values={...minimal,styles:['minimalista','elegante'],budget:40};
  assert.deepEqual(validateAnswers({...values,styles:['minimalista','elegante','minimalista']}).styles,['minimalista','elegante']);
  for(const styles of [[],['desconocido'],'minimalista']) assert.throws(()=>validateAnswers({...values,styles}));
  const pool=[item('top-min','top',10),item('top-elegant','top',15,{styles:['elegante']}),item('bottom-min','bottom',10),item('bottom-elegant','bottom',20,{styles:['elegante']}),item('wrong-shoes','shoes',1,{styles:['urbano']})];
  const result=recommend(pool,values);
  assert.equal(result.valid,true);assert.equal(result.total,25);
  assert.deepEqual(result.coveredStyles,['minimalista','elegante']);
  assert.ok(result.items.every(p=>p.styles.some(id=>values.styles.includes(id))));
  assert.ok(!result.items.some(p=>p.id==='wrong-shoes'));
  assert.ok(validateCombination(pool,values,result.items.map(p=>p.id)).valid);
  const limited=recommend(pool,{...values,budget:20});
  assert.equal(limited.total,20);assert.equal(limited.coveredStyles.length,1);
  assert.equal(recommend(pool,{...values,budget:19}).valid,false);
});
test('Multi-style drafts and saved answers survive reload and guard against a style outside the selection',()=>{
  const records=new Map(),storage={getItem:key=>records.get(key)??null,setItem:(key,val)=>records.set(key,val),removeItem:key=>records.delete(key)};
  const store=createDraftStore({storage,uuid:()=> 'multi'}),draft=store.start();
  draft.answers={...minimal,styles:['minimalista','elegante'],budget:150};draft.step=1;store.write(draft);
  assert.deepEqual(store.read().answers.styles,['minimalista','elegante']);
  const result=recommend(products,draft.answers);draft.phase='result';draft.productIds=result.items.map(p=>p.id);store.write(draft);
  const applied=applyPendingOutfit(state(),store.read(),products);
  assert.deepEqual(applied.state.looks[0].answers.styles,['minimalista','elegante']);
  assert.equal(applyPendingOutfit(applied.state,store.read(),products).alreadySaved,true);
  const changed=products.map(p=>result.items.some(item=>item.id===p.id)?{...p,styles:['urbano']}:p);
  assert.throws(()=>applyPendingOutfit(state(),store.read(),changed),/cumple/);
});
test('Tallas and budget validation rejects missing, unknown, negative, non-finite and excessive-precision answers',()=>{
  assert.equal(validateAnswers({...answers,budget:''}).budget,null);
  assert.equal(validateAnswers({...answers,budget:'0'}).budget,0);
  for(const patch of [{occasion:'desconocida'},{style:'desconocido'},{clothingSize:''},{shoeSize:''},{pantsSize:'29'},{budget:'-1'},{budget:'NaN'},{budget:'Infinity'},{budget:'1.005'}]) assert.throws(()=>validateAnswers({...answers,...patch}));
  assert.doesNotThrow(()=>validateAnswers({occasion:'entrevista'},0));
  assert.throws(()=>validateAnswers({occasion:'trabajo'},1));
});
test('Clothing bases may be separates, dresses, jumpsuits or coordinated sets; footwear is optional and stock enforced',()=>{
  for(const type of ['dress','set']) {
    const p=item('base',type,50), result=recommend([p],minimal);
    assert.equal(result.valid,true);assert.equal(result.format,type);assert.equal(result.missingFootwear,true);
  }
  const jumpsuit=item('enterizo','dress',50,{catalogCategory:'enterizos'});
  assert.equal(recommend([jumpsuit],minimal).valid,true);
  const top=item('top','top',30),bottom=item('bottom','bottom',40),shoe=item('shoe','shoes',20);
  assert.equal(recommend([top],minimal).valid,false);
  assert.equal(recommend([top,bottom,shoe],minimal).items.length,3);
  assert.equal(recommend([top,bottom,{...shoe,stockBySize:{'38':0}}],minimal).items.length,2);
  assert.equal(recommend([{...top,stockBySize:{M:0}},bottom],minimal).valid,false);
  assert.equal(recommend([top,bottom],{...minimal,clothingSize:'XL'}).valid,false);
});
test('Budget applies to the whole combination, uses cents and never forces optional extras beyond the cap',()=>{
  const top=item('top','top',30.10),bottom=item('bottom','bottom',40.20),shoe=item('shoe','shoes',20);
  assert.equal(recommend([top,bottom,shoe],{...minimal,budget:70.30}).total,70.30);
  assert.equal(recommend([top,bottom,shoe],{...minimal,budget:70.29}).valid,false);
  assert.equal(recommend([top,bottom,shoe],{...minimal,budget:90.30}).items.length,3);
  assert.equal(recommend([item('free','dress',0)],{...minimal,budget:0}).valid,true);
  assert.equal(recommend([top,bottom],{...minimal,style:'urbano'}).valid,false);
});
test('Numeric jeans require the explicitly selected numeric size, with no automatic mapping',()=>{
  const top=item('top','top',20),jean=item('jean','bottom',40,{sizes:['30'],stockBySize:{'30':2}});
  assert.equal(recommend([top,jean],minimal).valid,false);
  assert.equal(recommend([top,jean],{...minimal,pantsSize:'30'}).valid,true);
});
test('Draft survives reload and backwards navigation while preserving all answers and the selected combination',()=>{
  const records=new Map(),storage={getItem:key=>records.get(key)??null,setItem:(key,val)=>records.set(key,val),removeItem:key=>records.delete(key)};
  const store=createDraftStore({storage,uuid:()=> 'test'});
  const draft=store.start();draft.answers=answers;draft.step=3;store.write(draft);
  const loaded=createDraftStore({storage}).read();assert.deepEqual(loaded.answers,answers);
  loaded.step=1;store.write(loaded);assert.deepEqual(store.read().answers,answers);
  const result=recommend(products,answers);loaded.phase='result';loaded.productIds=result.items.map(p=>p.id);store.write(loaded);
  assert.deepEqual(store.read().productIds,loaded.productIds);
  const applied=applyPendingOutfit(state(),store.read(),products);
  assert.equal(applied.state.looks.length,1);assert.deepEqual(applied.state.favorites,['p1']);
  assert.deepEqual(applied.state.looks[0].answers,answers);
  assert.equal(applyPendingOutfit(applied.state,loaded,products).alreadySaved,true);
  // A failed draft cleanup, or deleting the saved outfit later, cannot reapply the intent.
  assert.equal(applyPendingOutfit({...applied.state,looks:[]},loaded,products).state.looks.length,0);
  store.clear();assert.equal(records.has(DRAFT_KEY),false);
});
test('Pending combination is revalidated for current availability, budget and complete base at access time',()=>{
  const result=recommend(products,answers),draft={id:'intent-test',phase:'result',answers,productIds:result.items.map(p=>p.id)};
  const modified=products.map(p=>p.id===result.items[0].id?{...p,stockBySize:Object.fromEntries(p.sizes.map(size=>[size,0]))}:p);
  assert.throws(()=>applyPendingOutfit(state(),draft,modified),/existencias/);
  assert.throws(()=>applyPendingOutfit(state(),{...draft,answers:{...answers,budget:0}},products),/presupuesto/);
  assert.throws(()=>applyPendingOutfit({...state(),looks:Array(30).fill({id:'other'})},draft,products),/30 outfits/);
  assert.throws(()=>validateCombination(products,answers,[result.items[0].id,result.items[0].id]),/no es válida/);
});
test('Storage errors and malformed drafts report errors rather than losing answers silently',()=>{
  const broken=createDraftStore({storage:{getItem:()=>'{broken',setItem:()=>{throw Error('quota');},removeItem:()=>{throw Error();}}});
  assert.throws(()=>broken.read(),/recuperar/);assert.throws(()=>broken.write({}),/conservar/);assert.throws(()=>broken.clear(),/sin duplicarlo/);
});

test('Unavailable exact sizes never become a different size or a fabricated reserve product',()=>{
  const values={occasion:'playa',styles:['elegante'],clothingSize:'XS',pantsSize:'26',shoeSize:'35',budget:null};
  const snapshot=JSON.parse(JSON.stringify(values)),result=recommendForFlow(products,values);
  assert.equal(result.valid,false);assert.deepEqual(result.items,[]);assert.deepEqual(values,snapshot);
  assert.equal(recommendForFlow([],minimal).valid,false);
  const pool=[item('shirt','top',10),item('skirt','bottom',10)];
  assert.equal(recommendForFlow(pool,{...minimal,clothingSize:'XS'}).valid,false);
});
test('A compatible style alternative preserves occasion, exact sizes and budget and needs explicit acceptance before saving',()=>{
  const pool=[item('shirt','top',20,{occasions:['trabajo']}),item('skirt','bottom',15,{occasions:['trabajo']}),item('shoe','shoes',10,{occasions:['trabajo']})];
  const values={...minimal,occasion:'entrevista',styles:['elegante'],budget:50};
  const result=recommendForFlow(pool,values);
  assert.equal(result.valid,true);assert.equal(result.alternative,true);assert.equal(result.total,45);
  assert.deepEqual(result.adjustments,['styles']);
  assert.deepEqual(result.answers,validateAnswers(values));
  for(const p of result.items) assert.equal(result.selectedSizes[p.id],sizeFor(p,result.answers));
  const draft={id:'intent-alternative',phase:'result',answers:values,productIds:result.items.map(p=>p.id),alternative:true};
  assert.throws(()=>applyPendingOutfit(state(),draft,pool),/acepta/);
  draft.alternativeAccepted=true;
  const saved=applyPendingOutfit(state(),draft,pool);
  assert.equal(saved.state.looks[0].alternative,true);
  assert.equal(applyPendingOutfit(saved.state,draft,pool).alreadySaved,true);
  assert.throws(()=>resolveFlowCombination(pool,{...values,budget:44.99},draft.productIds,true),/presupuesto/);
  const exhausted=pool.map(p=>p.id==='shirt'?{...p,stockBySize:{M:0}}:p);
  assert.throws(()=>resolveFlowCombination(exhausted,values,draft.productIds,true),/existencias/);
});
test('Every returned combination respects exact sizes and budget, including fallback and outlying values',()=>{
  for(const occasion of Object.keys(outfitOccasions)) for(const style of Object.keys(sourceStyles)) {
    for(const [clothingSize,shoeSize,budget] of [['XS','35',null],['XXL','46',0],['M','38',1],['M','38',150]]) {
      const result=recommendForFlow(products,{occasion,style,clothingSize,shoeSize,pantsSize:'26',budget});
      if(!result.valid){assert.deepEqual(result.items,[]);continue;}
      assert.equal(result.total,result.items.reduce((sum,p)=>sum+Math.round(p.price*100),0)/100);
      assert.ok(budget===null||Math.round(result.total*100)<=Math.round(budget*100));
      assert.ok(!result.adjustments?.some(key=>['sizes','budget'].includes(key)));
      for(const p of result.items){assert.equal(result.selectedSizes[p.id],sizeFor(p,result.answers));assert.ok(stockFor(p,result.selectedSizes[p.id])>0);}
    }
  }
});
test('Changing a piece preserves the base, other pieces, exact size and remaining budget',()=>{
  const pool=[item('top-a','top',10),item('top-b','top',15),item('expensive','top',50),item('wrong-size','top',1,{sizes:['S'],stockBySize:{S:5}}),item('bottom','bottom',20)];
  const values={...minimal,budget:40},ids=['top-a','bottom'];
  const choices=replacementOptions(pool,values,ids,'top-a');
  assert.deepEqual(choices.map(c=>c.product.id),['top-b']);
  const next=replaceFlowPiece(pool,values,ids,'top-a','top-b');
  assert.deepEqual(next.items.map(p=>p.id),['top-b','bottom']);assert.equal(next.total,35);
  assert.deepEqual(ids,['top-a','bottom']);
  assert.throws(()=>replaceFlowPiece(pool,values,ids,'top-a','expensive'),/disponible/);
  assert.throws(()=>replacementOptions(pool,values,ids,'missing'),/pertenece/);
});

test('Flow preserves exact matches and still validates answers before suggesting alternatives',()=>{
  assert.deepEqual(recommendForFlow(products,answers),recommend(products,answers));
  for(const patch of [{occasion:'unknown'},{styles:[]},{clothingSize:'bad'},{shoeSize:'bad'},{budget:-1}]) {
    assert.equal(recommendForFlow(products,{...minimal,...patch}).valid,false);
  }
});
