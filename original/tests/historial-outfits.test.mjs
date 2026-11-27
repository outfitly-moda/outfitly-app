import test from 'node:test';
import assert from 'node:assert/strict';
import {answerKey,lookSnapshot,readLookHistory,appendLookHistory,previousLook,restoreLookSnapshot,createLookHistoryStore,LOOK_HISTORY_LIMIT,LOOK_HISTORY_PREFIX} from '../dist/outfits/historial.js';
import {recommendForFlow} from '../dist/outfits/alternativas.js';
import {createDraftStore,applyPendingOutfit,DRAFT_KEY} from '../dist/outfits/recorrido.js';
import {resultContent} from '../dist/outfits/pasos.js';
import {creatorPage} from '../dist/usuario/creador.js';
const answers={occasion:'entrevista',style:'elegante',styles:['elegante'],clothingSize:'M',shoeSize:'38',pantsSize:'30',budget:200};
const p=(id,price=50)=>({id,name:id,styles:['elegante'],occasions:['trabajo'],type:'dress',sizes:['M'],stockBySize:{M:2},price,photo:'assets/test.png'});
const pool=[p('dress-a'),p('dress-b',60),p('dress-c',70)];
const result=(id=0,extra={})=>recommendForFlow(pool,{...answers,...extra,variant:id});
const stack=()=>[0,1,2].reduce((history,i)=>appendLookHistory(history,result(i),i),[]);
const memory=()=>{const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
test('A → B → C → previous recovers exact proposals without changing answers or the source history',()=>{
 const history=stack(),before=JSON.stringify(history),first=previousLook(history,pool),second=previousLook(first.history,pool);
 assert.deepEqual(first.result.items.map(p=>p.id),['dress-b']);assert.equal(first.variant,1);assert.deepEqual(second.result.items.map(p=>p.id),['dress-a']);assert.equal(answerKey(second.result.answers),answerKey(answers));
 assert.throws(()=>previousLook(second.history,pool),/anterior/);assert.equal(JSON.stringify(history),before);
});
test('No duplicate when the proposal repeats; a new set of preferences starts another search',()=>{
 const a=appendLookHistory([],result(0),0);assert.equal(appendLookHistory(a,result(0),3).length,1);
 const different=appendLookHistory(stack(),result(1,{budget:180}),1);assert.equal(different.length,1);assert.equal(different[0].answers.budget,180);
 assert.throws(()=>readLookHistory([a[0],different[0]]),/misma búsqueda/);
});
test('Temporary search retains at most ten proposals and cannot restore an evicted entry',()=>{
 const products=Array.from({length:15},(_,i)=>p('dress-'+i,50+i));let history=[];
 for(let i=0;i<15;i++)history=appendLookHistory(history,recommendForFlow(products,{...answers,variant:i}),i);
 assert.equal(history.length,LOOK_HISTORY_LIMIT);assert.equal(history[0].variant,5);
});
test('Restore uses current prices and reports changes; an over-budget or unavailable proposal is rejected without popping',()=>{
 const history=stack(),before=JSON.stringify(history),changed=pool.map(p=>p.id==='dress-b'?{...p,price:80}:p);
 const recovered=previousLook(history,changed);assert.equal(recovered.result.total,80);assert.match(recovered.notice,/precios actuales/);
 for(const products of [pool.map(p=>p.id==='dress-b'?{...p,price:201}:p),pool.filter(p=>p.id!=='dress-b'),pool.map(p=>p.id==='dress-b'?{...p,stockBySize:{M:0}}:p)])assert.throws(()=>previousLook(history,products));
 assert.equal(JSON.stringify(history),before);
});
test('A restored proposal never silently switches its color/size identity',()=>{
 const colored={...p('colors'),variants:[{size:'M',color:'Borgoña',stock:1},{size:'M',color:'Negro',stock:2}]};
 const r=recommendForFlow([colored],answers),snapshot=lookSnapshot(r);
 assert.equal(restoreLookSnapshot(snapshot,[colored]).result.valid,true);
 const exhausted={...colored,variants:[{size:'M',color:'Borgoña',stock:0},{size:'M',color:'Negro',stock:2}]};
 assert.throws(()=>restoreLookSnapshot(snapshot,[exhausted]),/color/);
});
test('Public pending history survives reload, preserves intent and clears when previous styles become incompatible',()=>{
 const storage=memory(),store=createDraftStore({storage}),history=stack();
 const draft={id:'intent-history',phase:'result',step:3,answers,productIds:['dress-c'],history};store.write(draft);
 const read=createDraftStore({storage}).read();assert.deepEqual(read.history,history);assert.equal(read.id,draft.id);
 const old={...draft,answers:{...answers,styles:['fiesta']}};store.write(old);const recovered=store.read();assert.equal(recovered.id,old.id);assert.equal(recovered.step,1);assert.deepEqual(recovered.history,[]);assert.deepEqual(JSON.parse(storage.getItem(DRAFT_KEY)),old);
});
test('Private session history is scoped to the active account and role, and never writes business data',()=>{
 let session={account:{id:'a',preferencesRevision:2},role:'usuario'};const storage=memory();storage.setItem('marketplace','keep');
 const store=createLookHistoryStore({getSession:()=>session,storage});store.write(stack());assert.equal(store.read().preferencesRevision,2);
 session={account:{id:'b'},role:'usuario'};assert.equal(store.read(),null);store.write([lookSnapshot(result())]);assert.equal(store.read().history.length,1);
 session={account:{id:'a'},role:'emprendedor'};assert.equal(store.read(),null);assert.throws(()=>store.write(stack()),/usuaria/);
 session={account:{id:'a'},role:'usuario'};assert.equal(store.read().history.length,3);store.clear();assert.equal(store.read(),null);assert.ok(storage.getItem(LOOK_HISTORY_PREFIX+'b'));assert.equal(storage.getItem('marketplace'),'keep');
});
test('Corrupt and cross-account records report an error without overwriting other saved content',()=>{
 const session={account:{id:'a'},role:'usuario'},storage=memory(),store=createLookHistoryStore({getSession:()=>session,storage});
 store.write(stack());const original=JSON.parse(storage.getItem(LOOK_HISTORY_PREFIX+'a'));storage.setItem(LOOK_HISTORY_PREFIX+'a',JSON.stringify({...original,accountId:'b'}));const before=storage.getItem(LOOK_HISTORY_PREFIX+'a');assert.throws(()=>store.read(),/recuperar/);assert.equal(storage.getItem(LOOK_HISTORY_PREFIX+'a'),before);
 const broken=createLookHistoryStore({getSession:()=>session,storage:{getItem:()=>null,setItem:()=>{throw Error('quota');}}});assert.throws(()=>broken.write(stack()),/recargar/);assert.equal(previousLook(stack(),pool).result.valid,true);
});
test('Saving restored A preserves older outfits and applies its pending intention only once, without touching stock',()=>{
 const previous=previousLook(previousLook(stack(),pool).history,pool),state={looks:[{id:'look-old'}],orders:[],cart:[],appliedIntents:[]},snapshot=JSON.stringify(pool);
 const draft={id:'intent-restore',phase:'result',answers,productIds:previous.result.items.map(p=>p.id),history:previous.history};const saved=applyPendingOutfit(state,draft,pool);
 assert.equal(saved.state.looks.length,2);assert.equal(saved.state.looks[0].items[0].id,'dress-a');assert.equal(saved.state.looks[1].id,'look-old');assert.equal(applyPendingOutfit(saved.state,draft,pool).alreadySaved,true);assert.equal(JSON.stringify(pool),snapshot);assert.deepEqual(state.looks,[{id:'look-old'}]);
});
test('The history cannot bypass occasion, styles, the chosen budget, or explicit alternative acceptance',()=>{
 const altered={...lookSnapshot(result()),answers:{...answers,styles:['fiesta']}};assert.throws(()=>restoreLookSnapshot(altered,pool));
 const history=stack(),draft={id:'intent-budget',phase:'result',answers:{...answers,budget:1},productIds:['dress-c'],history};assert.throws(()=>applyPendingOutfit({looks:[]},draft,pool),/presupuesto/);
 const minimalist={...p('minimal'),styles:['minimalista']},r=recommendForFlow([minimalist],answers),s=lookSnapshot(r),pending={id:'intent-consent',phase:'result',answers,productIds:['minimal'],history:[s],alternative:true};assert.throws(()=>applyPendingOutfit({looks:[]},pending,[minimalist]),/acepta/);
});
test('Controls appear only with a previous proposal and work in both public and private result rendering',()=>{
 const esc=String,money=String,visual=()=>'',draft={answers,history:stack()},publicHTML=resultContent({draft,result:result(2),session:null,esc,money,visual});
 assert.match(publicHTML,/data-action="journey-previous"/);assert.match(publicHTML,/2 combinaciones anteriores/);
 const privateHTML=creatorPage({preferences:answers,result:result(2),history:stack(),esc,money,visual,styles:{elegante:'Elegante'},occasions:{entrevista:'Entrevista'}});assert.match(privateHTML,/data-action="look-previous"/);assert.doesNotMatch(privateHTML,/data-action="journey-previous"/);
 const first=resultContent({draft:{answers,history:[lookSnapshot(result())]},result:result(),session:null,esc,money,visual});assert.doesNotMatch(first,/journey-previous/);
 const unavailable=resultContent({draft,result:{valid:false,error:'Sin stock'},session:null,esc,money,visual});assert.match(unavailable,/journey-previous/);assert.doesNotMatch(unavailable,/journey-save/);
});
test('Malformed histories, oversized histories, duplicate IDs and incoherent amounts are rejected',()=>{
 const s=lookSnapshot(result());for(const history of [[{...s,ids:['dress-a','dress-a']}],[{...s,total:123}],Array(11).fill(s),[{...s,variants:{}}]])assert.throws(()=>readLookHistory(history));
 const storage=memory(),draft={id:'intent-corrupt',phase:'questions',step:3,answers,productIds:[],history:[{broken:true}]};storage.setItem(DRAFT_KEY,JSON.stringify(draft));const recovered=createDraftStore({storage}).read();assert.deepEqual(recovered.answers,answers);assert.deepEqual(recovered.history,[]);assert.match(recovered.historyNotice,/recuperar/);
});
