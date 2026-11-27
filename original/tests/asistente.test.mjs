import test from 'node:test';
import assert from 'node:assert/strict';
import {initialChat,respond,beginAssistantReply,completeAssistantReply,interpretMessage,updateChatContext,assistantRecommendation,createChatStore,CHAT_PREFIX,maxMessages,validateContext} from '../dist/asistente/conversacion.js';
import {assistantPage,assistantWidget} from '../dist/asistente/vista.js';
import {allowedStyles} from '../dist/outfits/estilos-ocasion.js';
import {products,styles} from '../dist/data.js';
import {routeAccess} from '../dist/auth/navegacion.js';
import {createDraftStore,applyPendingOutfit} from '../dist/outfits/recorrido.js';
const profile={styles:['casual','elegante'],sizes:{top:'M',bottom:'30',shoes:'38'},budget:250};
const valid={occasion:'entrevista',style:'elegante',clothingSize:'M',shoeSize:'38',pantsSize:'30',budget:200,climate:''};
const piece=(id,type='dress',patch={})=>({id,name:id,type,price:50,styles:['elegante'],occasions:['trabajo'],sizes:['M'],stockBySize:{M:2},...patch});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const args={esc,icon:()=>'',money:n=>`S/ ${n.toFixed(2)}`,visual:()=>'',styles,brandName:()=> 'Marca'};

test('Interview and university questions receive different guidance, with interview taking priority over the word trabajo',()=>{
 const start=initialChat(),before=JSON.stringify(start),interview=respond(start,'Tengo una entrevista de trabajo, ¿qué me recomiendas vestir?');
 assert.equal(interview.context.occasion,'entrevista');assert.equal(interview.context.style,'elegante');assert.match(interview.messages[1].text,/entrevista/);assert.ok(interview.messages[1].tips.some(t=>/mocasines/.test(t)));
 const university=respond(start,'Necesito ir a la universidad, ¿qué me recomiendas vestir?');assert.equal(university.context.occasion,'universidad');assert.equal(university.context.style,'casual');assert.ok(university.messages[1].tips.some(t=>/mochila/.test(t)));assert.equal(JSON.stringify(start),before);
});

test('A guest can supply sizes, price and weather in follow-up messages without losing occasion',()=>{
 let chat=respond(initialChat(),'Tengo una entrevista de trabajo');chat=respond(chat,'talla M');assert.equal(chat.context.clothingSize,'M');assert.match(chat.messages.at(-1).text,/calzado/);
 chat=respond(chat,'38');assert.equal(chat.context.shoeSize,'38');chat=respond(chat,'pantalón 30 y máximo S/ 150,50');chat=respond(chat,'Va a hacer frío');
 assert.equal(chat.context.occasion,'entrevista');assert.equal(chat.context.budget,150.5);assert.equal(chat.context.pantsSize,'30');assert.equal(chat.context.climate,'frio');assert.equal(chat.messages.at(-1).tips.length,1);
 chat=respond(chat,'Sin límite');assert.equal(chat.context.budget,null);
});

test('Profile sizes/budget preload privately, and selecting an occasion keeps compatible saved styles',()=>{
 const before=JSON.stringify(profile),chat=respond(initialChat(profile),'Voy a la universidad',profile);
 assert.equal(chat.context.clothingSize,'M');assert.equal(chat.context.shoeSize,'38');assert.equal(chat.context.budget,250);assert.equal(chat.context.style,'casual');assert.equal(JSON.stringify(profile),before);
 const next=respond(chat,'Ahora tengo una entrevista de trabajo',profile);assert.equal(next.context.style,'elegante');assert.equal(next.context.shoeSize,'38');
});

test('Ambiguous occasions ask for clarification, while a negated occasion is not selected',()=>{
 let chat=respond(initialChat(),'Tengo una entrevista o voy a la universidad');assert.equal(chat.context.occasion,'');assert.deepEqual(chat.messages.at(-1).suggestions,['Entrevista','Universidad']);
 chat=respond(chat,'Universidad');assert.equal(chat.context.occasion,'universidad');assert.equal(respond(initialChat(),'No tengo una entrevista, voy a la universidad').context.occasion,'universidad');
});

test('Interview never accepts party style, and negative/invalid prices or footwear sizes do not replace valid data',()=>{
 let chat=respond(initialChat(profile),'Tengo una entrevista de trabajo',profile);chat=respond(chat,'Estilo fiesta');assert.ok(allowedStyles('entrevista').includes(chat.context.style));assert.match(chat.messages.at(-1).text,/no está disponible/);
 for(const text of ['Máximo -10','S/ 1.234','Presupuesto 100000','Calzo 99']){const next=respond(chat,text);assert.equal(next.context.budget,chat.context.budget);assert.equal(next.context.shoeSize,chat.context.shoeSize);}
 assert.throws(()=>respond(chat,''));assert.throws(()=>respond(chat,'x'.repeat(601)));assert.throws(()=>validateContext({...valid,style:'fiesta'}));
});

test('Naming a romantic style cannot silently change the occasion to a date',()=>{
 const interview=respond(respond(initialChat(profile),'Tengo una entrevista de trabajo',profile),'Estilo romántico');
 assert.equal(interview.context.occasion,'entrevista');assert.match(interview.messages.at(-1).text,/no está disponible/);
 const date=respond(initialChat(),'Tengo una cita con estilo romántico');assert.equal(date.context.occasion,'cita');assert.equal(date.context.style,'romantico');
});

test('Unknown requests explain the scope and do not invent actions or claim weather access',()=>{
 let chat=respond(initialChat(),'¿Puedes revisar mi saldo bancario?');assert.equal(chat.context.occasion,'');
 chat=respond(chat,'¿Cómo está el clima hoy en Lima?');assert.match(chat.messages.at(-1).text,/ocasión|tallas/);assert.equal(chat.context.climate,'');
});

test('A plain numeric size is clarified when clothing size is not yet known',()=>{
 const chat=respond(initialChat(),'talla 38');assert.equal(chat.context.clothingSize,'');assert.equal(chat.context.shoeSize,'');assert.match(chat.messages.at(-1).text,/calzado o al pantalón/);
});

test('Editable preferences reject incomplete style, invalid sizes/budget and unsupported weather',()=>{
 for(const patch of [{style:''},{shoeSize:'99'},{budget:-1},{climate:'nieve'}])assert.throws(()=>updateChatContext(initialChat(),{...valid,...patch}));
 const chat=updateChatContext(initialChat(),valid);assert.equal(chat.context.occasion,'entrevista');assert.equal(chat.messages.length,2);
});

test('Catalog proposals use actual products, stock, exact styles and cents; no fallback violates price or sizes',()=>{
 const pool=[piece('dress'),piece('shoe','shoes',{price:20,sizes:['38'],stockBySize:{38:1}})],before=JSON.stringify(pool);
 let result=assistantRecommendation(pool,{...valid,budget:70});assert.equal(result.valid,true);assert.equal(result.total,70);assert.deepEqual(result.selectedSizes,{dress:'M',shoe:'38'});
 result=assistantRecommendation(pool,{...valid,budget:49.99});assert.equal(result.valid,false);
 assert.equal(assistantRecommendation([piece('sold','dress',{stockBySize:{M:0}})],valid).valid,false);
 assert.equal(assistantRecommendation([piece('wrong-style','dress',{styles:['fiesta']})],valid).valid,false);
 assert.equal(assistantRecommendation([piece('paused','dress',{unavailable:true})],valid).valid,false);
 assert.equal(assistantRecommendation(pool,{...valid,clothingSize:''}),null);assert.equal(JSON.stringify(pool),before);
});

test('Recomputing a proposal after stock changes never resurrects an old catalog snapshot',()=>{
 const pool=[piece('dress')];assert.equal(assistantRecommendation(pool,valid).valid,true);pool[0].stockBySize.M=0;assert.equal(assistantRecommendation(pool,valid).valid,false);
});

test('A chat proposal can continue through existing guest saving exactly once, without affecting previous outfits',()=>{
 const pool=[piece('dress')],result=assistantRecommendation(pool,valid),store=createDraftStore({storage:{getItem:()=>null,setItem:()=>{}},uuid:()=> 'assistant-test'});
 const draft={...store.start(),phase:'result',step:3,answers:result.answers,productIds:result.items.map(p=>p.id)},state={looks:[{id:'look-old',name:'Anterior'}],appliedIntents:[]},before=JSON.stringify(state);
 const saved=applyPendingOutfit(state,draft,pool);assert.equal(saved.state.looks.length,2);assert.equal(saved.state.looks[1].id,'look-old');assert.equal(applyPendingOutfit(saved.state,draft,pool).alreadySaved,true);assert.equal(JSON.stringify(state),before);
});

test('Session conversation survives reload, is isolated by account/guest, and clearing affects only the active chat',()=>{
 const records=new Map([['outfitly-marketplace-v1','orders untouched']]);let actor='public';const storage={getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)},store=createChatStore({storage,getActor:()=>actor});
 const guest=respond(initialChat(),'Voy a la universidad');store.write(guest);assert.deepEqual(store.read(),guest);
 actor='account-a:usuario';assert.equal(store.read(),null);const own=respond(initialChat(profile),'Tengo una entrevista',profile);store.write(own);
 actor='account-b:usuario';assert.equal(store.read(),null);actor='account-a:usuario';assert.deepEqual(createChatStore({storage,getActor:()=>actor}).read(),own);store.clear();assert.equal(store.read(),null);
 actor='public';assert.deepEqual(store.read(),guest);assert.equal(records.get('outfitly-marketplace-v1'),'orders untouched');assert.ok([...records.keys()].filter(k=>k!=='outfitly-marketplace-v1').every(k=>k.startsWith(CHAT_PREFIX)));
});

test('Malformed stored chats and failed storage writes are explicit; bounded history retains recent messages',()=>{
 let value='{"version":1,"actor":"public","context":{},"messages":[{"role":"system","text":"bad"}]}';
 const store=createChatStore({storage:{getItem:()=>value,setItem:()=>{throw Error('quota');},removeItem:()=>{throw Error('quota');}}});assert.throws(()=>store.read());
 let chat=initialChat();for(let i=0;i<30;i++)chat=respond(chat,'Hola '+i);assert.equal(chat.messages.length,maxMessages);assert.equal(chat.messages.at(-2).text,'Hola 29');assert.throws(()=>store.write(chat));assert.throws(()=>store.clear());assert.equal(chat.messages.length,maxMessages);
});

test('Message text is escaped, products remain actionable and missing data never exposes a purchase/save shortcut',()=>{
 const chat=respond(initialChat(),'<img src=x onerror=alert(1)>'),html=assistantPage({...args,chat,result:null});assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('data-action="assistant-outfit"'));assert.ok(!html.includes('data-action="save-look"'));
 const ready=updateChatContext(initialChat(),valid),result=assistantRecommendation([piece('dress')],valid),readyHtml=assistantPage({...args,chat:ready,result});assert.ok(readyHtml.includes('data-action="assistant-outfit"'));assert.ok(readyHtml.includes('data-action="product"'));assert.ok(readyHtml.includes('No es una IA generativa'));
});

test('Guest/user access is direct, while entrepreneur access requires explicitly switching profile',()=>{
 assert.equal(routeAccess('asistente',null).allowed,true);assert.equal(routeAccess('asistente',{role:'usuario'}).allowed,true);assert.equal(routeAccess('asistente',{role:'emprendedor'}).allowed,false);
});


test('Delayed replies show only the user turn, respect the deadline and finish exactly once',()=>{
 const chat=initialChat(profile),before=JSON.stringify(chat),pending=beginAssistantReply(chat,'Tengo una entrevista de trabajo',profile,{now:1000,id:'turn-1'});
 assert.equal(pending.messages.length,1);assert.equal(pending.messages[0].role,'user');assert.equal(pending.context.occasion,'');assert.equal(JSON.stringify(chat),before);
 assert.equal(completeAssistantReply(pending,'turn-1',profile,pending.pending.dueAt-1),pending);
 assert.equal(completeAssistantReply(pending,'different-turn',profile,9000),pending);
 assert.throws(()=>beginAssistantReply(pending,'Otro mensaje',profile,{now:1200,id:'turn-2'}));
 const ready=completeAssistantReply(pending,'turn-1',profile,pending.pending.dueAt);
 assert.equal(ready.pending,undefined);assert.equal(ready.messages.length,2);assert.equal(ready.context.occasion,'entrevista');assert.equal(completeAssistantReply(ready,'turn-1',profile,9000),ready);
});

test('Pending replies survive reload and remain isolated; deleting prevents stale completion',()=>{
 const records=new Map();let actor='account-a:usuario';const storage={getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)},store=createChatStore({storage,getActor:()=>actor});
 const pending=beginAssistantReply(initialChat(profile),'Voy a la universidad',profile,{now:1000,id:'pending-reload'});store.write(pending);
 const reloaded=store.read();assert.deepEqual(reloaded,pending);actor='account-b:usuario';assert.equal(store.read(),null);actor='account-a:usuario';
 const ready=completeAssistantReply(store.read(),'pending-reload',profile,9000);store.write(ready);assert.equal(store.read().messages.length,2);
 store.clear();assert.equal(store.read(),null);const fresh=initialChat(profile);assert.equal(completeAssistantReply(fresh,'pending-reload',profile,9000),fresh);
});

test('Stored pending replies validate their identity, deadline and matching final user message',()=>{
 let raw;const storage={getItem:()=>raw,setItem:(k,v)=>raw=v,removeItem:()=>raw=null},store=createChatStore({storage});
 const pending=beginAssistantReply(initialChat(),'Tengo una cita',{}, {now:1000,id:'turn-safe'});store.write(pending);const validRaw=raw;
 for(const patch of [{id:'<bad>'},{dueAt:999999},{text:'Otro mensaje'},{at:-1}]){const bad=JSON.parse(validRaw);bad.pending={...bad.pending,...patch};raw=JSON.stringify(bad);assert.throws(()=>store.read());}
 raw=validRaw;assert.equal(store.read().pending.id,'turn-safe');
});

test('Delayed history stays bounded and does not change profile or catalog',()=>{
 let chat=initialChat(profile);const before=JSON.stringify({profile,products});
 for(let i=0;i<28;i++){chat=beginAssistantReply(chat,'Hola '+i,profile,{now:10000*i,id:'turn-'+i});chat=completeAssistantReply(chat,'turn-'+i,profile,10000*i+3000);}
 assert.equal(chat.messages.length,40);assert.equal(chat.messages.at(-2).text,'Hola 27');assert.equal(JSON.stringify({profile,products}),before);
});

test('Small/full chat share escaped messages and expose typing without an early answer',()=>{
 const pending=beginAssistantReply(initialChat(),'<img src=x> entrevista',{}, {now:1000,id:'turn-markup'});
 const widget=assistantWidget({...args,chat:pending,result:null,menuOpen:true,signedIn:true}),full=assistantPage({...args,chat:pending,result:null});
 for(const html of [widget,full]){assert.ok(html.includes('Escribiendo…'));assert.ok(html.includes('&lt;img'));assert.ok(html.includes('aria-busy="true"'));assert.ok(html.includes('aria-label="Enviar mensaje" disabled'));assert.ok(!html.includes('Una combinación sobria'));}
 assert.ok(widget.includes('role="dialog" aria-modal="false"'));assert.ok(widget.includes('Opciones del chat'));assert.ok(widget.includes('Abrir chat completo'));assert.ok(widget.includes('Eliminar chat'));assert.ok(widget.includes('Cerrar chat pequeño'));
 assert.ok(!full.includes('assistant-widget-menu'));
});
