import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventQueue,eventoCuenta,eventoPedido,eventoMarca,fechaLima,idEvento,EVENT_QUEUE_PREFIX} from '../original/dist/integracion/eventos.js';
import {handleOutfitly} from '../lib/outfitly-integration.mjs';
const session={account:{id:'usuario-123',name:'Prueba Outfitly',email:'prueba@example.com',passwordHash:'NO_ENVIAR',salt:'NO_ENVIAR'},role:'usuario'};
const date='2026-11-24T15:00:00Z';
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}};
const wait=()=>new Promise(r=>setImmediate(r));
const success=payload=>new Response(JSON.stringify({ok:true,id_evento:idEvento(payload)}));
test('fechas en Lima y datos estrictamente necesarios para los tres procesos',()=>{
 assert.equal(fechaLima(date),'2026-11-24 10:00:00');
 const account=eventoCuenta(session,date),brand=eventoMarca({...session,role:'emprendedor'},{id:'marca-123',name:'Marca de prueba',logo:'BASE64'},date);
 const order=eventoPedido(session,{id:'OF-123',buyerId:session.account.id,date,total:45,isDemoData:true,items:[{qty:1,name:'Polo',size:'M',color:'azul',amount:30}],delivery:{address:'NO_ENVIAR'}});
 const json=JSON.stringify([account,brand,order]);
 assert.doesNotMatch(json,/NO_ENVIAR|BASE64|password|salt|delivery/);
 assert.equal(brand.usuario.perfil_inicial,'EMPRENDEDORA');
 assert.match(order.pedido.detalle_pedido,/no acredita un pago/);
 assert.throws(()=>eventoPedido({...session,account:{...session.account,id:'otra'}},{buyerId:session.account.id}));
});
test('un evento nuevo se envía una vez; recarga y repetición no lo vuelven a enviar',async()=>{
 const storage=memory(),calls=[];const send=async p=>{calls.push(p);return success(p)};
 const q=createEventQueue({getSession:()=>session,storage,send});const event=eventoCuenta(session,date);
 assert.equal(q.enqueue(event),true);await wait();assert.equal(q.pending(),0);assert.equal(q.enqueue(event),false);
 const reloaded=createEventQueue({getSession:()=>session,storage,send});await reloaded.flush();assert.equal(reloaded.enqueue(event),false);assert.equal(calls.length,1);
});
test('un fallo de red conserva el pedido y reintenta exactamente el mismo evento',async()=>{
 const storage=memory(),calls=[];let now=100,fail=true;
 const send=async p=>{calls.push(structuredClone(p));if(fail)throw Error('offline');return success(p)};
 const event=eventoPedido(session,{id:'OF-retry',buyerId:session.account.id,date,total:40,items:[{name:'Polo',qty:1,size:'M',amount:25}]});
 const q=createEventQueue({getSession:()=>session,storage,send,clock:()=>now});q.enqueue(event);await wait();assert.equal(q.pending(),1);
 fail=false;now+=10000;await q.flush();assert.equal(q.pending(),0);assert.deepEqual(calls[0],calls[1]);
});
test('un 200 con error de aplicación permanece pendiente',async()=>{
 const q=createEventQueue({getSession:()=>session,storage:memory(),send:async()=>new Response('{"ok":false}')});q.cuenta(date);await wait();assert.equal(q.pending(),1);
});
test('una cuenta no vacía la cola de otra cuenta al iniciar sesión',async()=>{
 let active=session;const storage=memory(),calls=[];storage.setItem(EVENT_QUEUE_PREFIX+session.account.id,JSON.stringify({pending:[{id:'CUENTA_CREADA:usuario-123',payload:eventoCuenta(session,date),nextAt:0,attempts:0}],sent:[]}));
 active={...session,account:{...session.account,id:'otra-cuenta'}};const q=createEventQueue({getSession:()=>active,storage,send:async p=>{calls.push(p);return success(p)}});
 await q.flush();assert.equal(calls.length,0);active=session;await q.flush();assert.equal(calls.length,1);
});
const env={OUTFITLY_APPS_SCRIPT_URL:'https://script.google.com/macros/s/TEST_SCRIPT/exec',OUTFITLY_APPS_SCRIPT_TOKEN:'x'.repeat(40)};
function request(payload,headers={}){return new Request('https://outfitly.test/api/outfitly/eventos',{method:'POST',headers:{'Content-Type':'application/json','oai-authenticated-user-id':'actor-test',...headers},body:JSON.stringify(payload)})}
test('el servidor rechaza visitantes sin identidad y orígenes externos',async()=>{
 let r=await handleOutfitly(request(eventoCuenta(session,date),{'oai-authenticated-user-id':''}),env);assert.equal(r.status,401);
 r=await handleOutfitly(request(eventoCuenta(session,date),{Origin:'https://ajeno.test'}),env);assert.equal(r.status,403);
});
test('el servidor rechaza credenciales y campos adicionales, importes e IDs inválidos',async()=>{
 for(const payload of [{...eventoCuenta(session,date),token:'NO_PERMITIDO'},{...eventoCuenta(session,date),usuario:{...eventoCuenta(session,date).usuario,password:'no'}},{...eventoCuenta(session,date),tipo_evento:'PAGO_ACREDITADO'},{...eventoCuenta(session,date),usuario:{...eventoCuenta(session,date).usuario,id_usuario:'=formula'}}]){
  const r=await handleOutfitly(request(payload),env);assert.equal(r.status,400);
 }
 const tooLarge={...eventoCuenta(session,date),extra:'x'.repeat(35000)};assert.equal((await handleOutfitly(request(tooLarge),env)).status,400);
});
test('la clave solo viaja desde el servidor al receptor autorizado',async()=>{
 const event=eventoCuenta(session,date);let received;
 const r=await handleOutfitly(request(event),env,async(url,options)=>{received={url,payload:JSON.parse(options.body)};return success(event)});
 assert.equal(r.status,200);assert.equal(received.url,env.OUTFITLY_APPS_SCRIPT_URL);assert.equal(received.payload.token,env.OUTFITLY_APPS_SCRIPT_TOKEN);
 assert.doesNotMatch(await r.text(),/xxxxxxxx|NO_ENVIAR/);
});
test('una dirección de receptor ajena a Apps Script y fallos externos no exponen datos',async()=>{
 let r=await handleOutfitly(request(eventoCuenta(session,date)),{...env,OUTFITLY_APPS_SCRIPT_URL:'https://ajeno.test/exec'});assert.equal(r.status,503);
 r=await handleOutfitly(request(eventoCuenta(session,date)),env,async()=>{throw Error('secret: '+env.OUTFITLY_APPS_SCRIPT_TOKEN)});assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/xxxxxxxx|secret/);
});

test('formularios públicos obtienen una capacidad firmada sin otra cuenta de ChatGPT',async()=>{
 const statusRequest=new Request('https://outfitly.test/api/outfitly/estado',{headers:{'Sec-Fetch-Site':'same-origin','cf-connecting-ip':'prueba-publica'}});
 const status=await handleOutfitly(statusRequest,env);assert.equal(status.status,200);
 const cookie=status.headers.get('Set-Cookie');assert.match(cookie,/HttpOnly; Secure; SameSite=Strict/);assert.doesNotMatch(cookie,/xxxxxxxx/);
 const event=eventoCuenta(session,date);const req=request(event,{'oai-authenticated-user-id':'',Origin:'https://outfitly.test',Cookie:cookie.split(';')[0],'cf-connecting-ip':'prueba-publica'});
 const result=await handleOutfitly(req,env,async()=>success(event));assert.equal(result.status,200);assert.equal((await result.json()).ok,true);
});
test('una capacidad alterada o emitida con otra clave no permite enviar eventos',async()=>{
 const status=await handleOutfitly(new Request('https://outfitly.test/api/outfitly/estado',{headers:{'cf-connecting-ip':'prueba-alterada'}}),env);
 const cookie=status.headers.get('Set-Cookie').split(';')[0];
 const event=eventoCuenta(session,date);
 const bad=request(event,{'oai-authenticated-user-id':'',Origin:'https://outfitly.test',Cookie:cookie.replace(/v1\./,'v2.')});assert.equal((await handleOutfitly(bad,env)).status,401);
 const changedKey=request(event,{'oai-authenticated-user-id':'',Origin:'https://outfitly.test',Cookie:cookie});assert.equal((await handleOutfitly(changedKey,{...env,OUTFITLY_APPS_SCRIPT_TOKEN:'y'.repeat(40)})).status,401);
});
test('una página externa no puede obtener capacidades ni enviar con una cookie válida',async()=>{
 const r=await handleOutfitly(new Request('https://outfitly.test/api/outfitly/estado',{headers:{'Sec-Fetch-Site':'cross-site'}}),env);assert.equal(r.status,403);
});
test('el límite por visitante evita envíos sin control aunque roten los datos del evento',async()=>{
 const ip='prueba-limite',status=await handleOutfitly(new Request('https://outfitly.test/api/outfitly/estado',{headers:{'cf-connecting-ip':ip}}),env);const cookie=status.headers.get('Set-Cookie').split(';')[0];
 for(let i=0;i<30;i++){const event=eventoCuenta({...session,account:{...session.account,id:'cuenta-'+i}},date);const r=await handleOutfitly(request(event,{'oai-authenticated-user-id':'',Origin:'https://outfitly.test',Cookie:cookie,'cf-connecting-ip':ip}),env,async()=>success(event));assert.equal(r.status,200);}
 const r=await handleOutfitly(request(eventoCuenta(session,date),{'oai-authenticated-user-id':'',Origin:'https://outfitly.test',Cookie:cookie,'cf-connecting-ip':ip}),env);assert.equal(r.status,429);
});
