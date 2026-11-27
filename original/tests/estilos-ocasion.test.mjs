import test from 'node:test';
import assert from 'node:assert/strict';
import {occasionStyles,allowedStyles,reconcileStyles,styleChangeNotice,compatibleProduct} from '../dist/outfits/estilos-ocasion.js';
import {validateAnswers,occasionMatches,selectedStyleIds,outfitOccasions} from '../dist/outfits/recomendador.js';
import {recommendForFlow,replacementOptions,replaceFlowPiece,resolveFlowCombination} from '../dist/outfits/alternativas.js';
import {questionPage} from '../dist/outfits/preguntas.js';
import {creatorPage} from '../dist/usuario/creador.js';
import {creatorDefaults} from '../dist/usuario/preferencias.js';
import {createDraftStore,applyPendingOutfit,DRAFT_KEY} from '../dist/outfits/recorrido.js';
import {products,styles} from '../dist/data.js';
const values={occasion:'entrevista',styles:['elegante'],style:'elegante',clothingSize:'M',shoeSize:'38',pantsSize:'30',budget:150};
const piece=(id,style='minimalista',occasions=['trabajo'])=>({id,name:id,type:'dress',price:50,styles:[style],occasions,sizes:['M'],stockBySize:{M:2}});
const htmlArgs={esc:String,money:String,visual:()=>'',styles,occasions:outfitOccasions};
test('Editorial policy covers every occasion and only current style IDs; interview and beach stay delimited',()=>{
 assert.deepEqual(Object.keys(occasionStyles),Object.keys(outfitOccasions));
 assert.deepEqual(allowedStyles('entrevista'),['elegante','minimalista']);assert.deepEqual(allowedStyles('playa'),['verano','boho']);
 for(const list of Object.values(occasionStyles)){assert.ok(Object.isFrozen(list));assert.equal(new Set(list).size,list.length);assert.ok(list.every(id=>styles[id]));}
 for(const occasion of ['unknown','__proto__','constructor'])assert.deepEqual(allowedStyles(occasion),[]);
});
test('Validation rejects forbidden styles for legacy scalar and multi selection before any recommendation',()=>{
 for(const answer of [{...values,styles:['fiesta']},{...values,styles:['minimalista','fiesta']},{...values,styles:undefined,style:'fiesta'}]){
  assert.throws(()=>validateAnswers(answer),e=>!!e.fields.styles);
  assert.equal(recommendForFlow(products,answer).valid,false);
 }
 assert.throws(()=>validateAnswers({...values,styles:[]}),e=>!!e.fields.styles);
 assert.equal(validateAnswers({...values,styles:[]},3,{allowEmptyStyles:true}).styles.length,0);
 assert.throws(()=>validateAnswers({...values,styles:[],budget:-1},3,{allowEmptyStyles:true}));
});
test('Changing occasion keeps only compatible styles and leaves sizes, price, profile and original answer untouched',()=>{
 const previous={...values,occasion:'graduacion',styles:['elegante','fiesta','romantico']},snapshot=JSON.stringify(previous);
 const next=reconcileStyles(previous,'entrevista');assert.deepEqual(next.answers.styles,['elegante']);assert.equal(next.answers.style,'elegante');assert.deepEqual(next.removed,['fiesta','romantico']);assert.match(styleChangeNotice(next.removed),/Fiesta/);
 assert.equal(next.answers.clothingSize,'M');assert.equal(next.answers.shoeSize,'38');assert.equal(next.answers.budget,150);assert.equal(JSON.stringify(previous),snapshot);
 assert.deepEqual(reconcileStyles({...values,styles:['elegante']},'playa').answers.styles,[]);
});
test('Public cards and signed in creator hide incompatible styles and keep empty selection blocked',()=>{
 const answers={...values,styles:[],style:''};
 const publicHTML=questionPage({draft:{step:1,answers},products,...htmlArgs});
 const privateHTML=creatorPage({preferences:answers,...htmlArgs});
 for(const html of [publicHTML,privateHTML]){assert.match(html,/value="elegante"/);assert.match(html,/value="minimalista"/);assert.doesNotMatch(html,/value="fiesta"|value="verano"/);assert.match(html,/type="submit"[^>]*disabled/);}
 const empty=questionPage({draft:{step:1,answers},products:[],...htmlArgs});assert.match(empty,/No hay prendas de estilos compatibles/);
});
test('Profile defaults filter the initial occasion without rewriting global preferences or old outfits',()=>{
 const account={profile:{styles:['fiesta','elegante'],occasions:['entrevista'],sizes:{top:'M',shoes:'38'},budget:200}},state={looks:[{id:'old',answers:{occasion:'entrevista',style:'fiesta'}}]},snapshot=JSON.stringify({account,state});
 const defaults=creatorDefaults(account,state,{useProfile:true});assert.deepEqual(defaults.styles,['elegante']);assert.match(defaults.styleNotice,/Fiesta/);assert.equal(JSON.stringify({account,state}),snapshot);
 const onlyParty=creatorDefaults({...account,profile:{...account.profile,styles:['fiesta']}},{},{useProfile:true});assert.deepEqual(onlyParty.styles,[]);assert.equal(onlyParty.style,'');
});
test('Old pending draft recovers to style review with the same intent and no destructive write; compatible reload is unchanged',()=>{
 const old={id:'intent-old',step:3,phase:'result',productIds:['party'],answers:{...values,styles:['fiesta','elegante']},alternative:true,alternativeAccepted:true};
 const db=new Map([[DRAFT_KEY,JSON.stringify(old)]]),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const store=createDraftStore({storage}),loaded=store.read();assert.equal(loaded.id,old.id);assert.equal(loaded.step,1);assert.equal(loaded.phase,'questions');assert.deepEqual(loaded.productIds,[]);assert.deepEqual(loaded.answers.styles,['elegante']);assert.match(loaded.styleNotice,/Fiesta/);assert.equal(db.get(DRAFT_KEY),JSON.stringify(old));
 store.write(loaded);assert.deepEqual(store.read(),loaded);
});
test('Alternatives and replacements cannot reintroduce a forbidden style or another occasion, including on restore',()=>{
 const exact=piece('exact','elegante'),compatible=piece('compatible'),wrongOccasion=piece('wrong-occasion','minimalista',['casual']),party=piece('party','fiesta'),pool=[compatible,wrongOccasion,party],before=JSON.stringify(pool);
 const alternative=recommendForFlow(pool,values);assert.equal(alternative.valid,true);assert.deepEqual(alternative.items,[compatible]);assert.deepEqual(alternative.adjustments,['styles']);
 assert.equal(recommendForFlow([wrongOccasion,party],values).valid,false);
 const choices=replacementOptions([exact,...pool],values,[exact.id],exact.id);assert.deepEqual(choices.map(c=>c.product.id),['compatible']);
 assert.throws(()=>replaceFlowPiece([exact,...pool],values,[exact.id],exact.id,party.id));
 assert.throws(()=>resolveFlowCombination(pool,values,[party.id],true),/ocasión/);assert.throws(()=>resolveFlowCombination(pool,values,[wrongOccasion.id],true),/ocasión/);assert.equal(JSON.stringify(pool),before);
});
test('Valid pending save stays idempotent and incompatible historical intentions cannot add a new outfit',()=>{
 const p=piece('elegant','elegante'),state={looks:[{id:'look-previous'}],appliedIntents:[],cart:[],orders:[]},before=JSON.stringify(state),draft={id:'intent-current',phase:'result',productIds:[p.id],answers:values};
 const saved=applyPendingOutfit(state,draft,[p]);assert.equal(saved.state.looks.length,2);assert.equal(saved.state.looks[1].id,'look-previous');assert.equal(applyPendingOutfit(saved.state,draft,[p]).alreadySaved,true);assert.equal(JSON.stringify(state),before);
 assert.throws(()=>applyPendingOutfit(state,{...draft,answers:{...values,styles:['fiesta']}},[p]));
});
test('All real catalog results respect their occasion and allowed styles, stock, sizes and budget',()=>{
 const snapshot=JSON.stringify(products);
 for(const occasion of Object.keys(occasionStyles))for(const style of allowedStyles(occasion)){
  const result=recommendForFlow(products,{...values,occasion,style,styles:[style],budget:200});
  if(!result.valid)continue;
  assert.ok(result.items.every(p=>occasionMatches(p,occasion)&&compatibleProduct(p,occasion)));assert.ok(result.total<=200);assert.ok(!result.adjustments?.includes('occasion'));
 }
 assert.equal(JSON.stringify(products),snapshot);
});
