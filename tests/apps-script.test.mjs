import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {eventoCuenta,eventoPedido,fechaLima} from '../original/dist/integracion/eventos.js';
const code=readFileSync(new URL('../integracion/Outfitly.gs',import.meta.url),'utf8');
const headers=['id_evento','tipo_evento','fecha_evento','id_usuario','nombre_usuario','email_destino','perfil_inicial','id_pedido','detalle_pedido','total_soles','id_marca','nombre_marca','asunto_correo','mensaje_correo','estado_correo','fecha_envio','id_mensaje','ultimo_error'];
const session={account:{id:'cuenta-1',name:'Prueba',email:'prueba@example.com'},role:'usuario'};
function mock({enabled=false,status=200}={}){
 const rows=[headers.slice()],posts=[],properties=new Map([['OUTFITLY_TOKEN','x'.repeat(40)],['OUTFITLY_MAKE_WEBHOOK_URL','https://hook.us2.make.com/TEST_WEBHOOK'],['OUTFITLY_MAKE_ENABLED',String(enabled)]]);
 const props={getProperty:k=>properties.get(k)||null,setProperty:(k,v)=>properties.set(k,v)};
 function range(row,col,numRows=1,numCols=1){const r={getValues:()=>Array.from({length:numRows},(_,i)=>Array.from({length:numCols},(_,j)=>rows[row+i-1]?.[col+j-1]??'')),setNumberFormat:()=>r,setBackground:()=>r,setBorder:()=>r,setValues:values=>{values.forEach((values,i)=>{rows[row+i-1]??=[];values.forEach((v,j)=>{rows[row+i-1][col+j-1]=v})});return r},createTextFinder:value=>{const finder={matchEntireCell:()=>finder,matchCase:()=>finder,useRegularExpression:()=>finder,findAll:()=>rows.map((values,i)=>values[0]===value&&i>0?{getRow:()=>i+1}:null).filter(Boolean)};return finder}};return r}
 const tab={getRange:range,getLastRow:()=>rows.length,getMaxRows:()=>1000,insertRowsAfter:()=>{}};
 const lock={waitLock:()=>{},hasLock:()=>true,releaseLock:()=>{}};
 const context=vm.createContext({Date,PropertiesService:{getScriptProperties:()=>props},LockService:{getScriptLock:()=>lock},SpreadsheetApp:{openById:()=>({getSheetByName:()=>tab}),flush:()=>{},BorderStyle:{SOLID:'solid'}},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,value)=>[...createHash('sha256').update(value).digest()],parseDate:value=>new Date(value.replace(' ','T')+'-05:00'),formatDate:(date,_,format)=>format==='yyyy-MM-dd HH:mm:ss'?fechaLima(date):'24/11/2026 10:00 AM'},UrlFetchApp:{fetch:(url,options)=>{posts.push({url,payload:JSON.parse(options.payload)});return {getResponseCode:()=>status}}},ContentService:{MimeType:{JSON:'json'},createTextOutput:value=>({value,setMimeType(){return this}})}});
 vm.runInContext(code,context);
 const send=event=>JSON.parse(context.doPost({postData:{contents:JSON.stringify({...event,token:'x'.repeat(40)})}}).value);
 return {rows,posts,send,properties,context};
}
test('receptor guarda una fila, conserva columnas de Make y deduplica reintentos',()=>{
 const m=mock(),event=eventoCuenta(session,'2026-11-24T15:00:00Z');assert.equal(m.send(event).accion,'creado');
 m.rows[1][14]='ENVIADO';m.rows[1][16]='gmail-id';assert.equal(m.send(event).accion,'duplicado');assert.equal(m.rows.length,2);assert.equal(m.rows[1][16],'gmail-id');assert.equal(m.posts.length,0);
});
test('webhook recibe la fila existente y campos de correo sin clave privada',()=>{
 const m=mock({enabled:true}),event=eventoCuenta(session,'2026-11-24T15:00:00Z');assert.equal(m.send(event).ok,true);assert.equal(m.posts.length,1);
 const payload=m.posts[0].payload;assert.equal(payload.fila,2);assert.equal(payload.tipo_evento,'CUENTA_CREADA');assert.equal(payload.evento,'REGISTRO_CLIENTE');assert.equal(payload.email_destino,session.account.email);assert.equal(payload.token,undefined);
 m.send(event);assert.equal(m.posts.length,1);assert.equal(m.rows.length,2);
});
test('si Make falla, la fila permanece guardada y el reintento no agrega otra',()=>{
 const m=mock({enabled:true,status:503}),event=eventoCuenta(session,'2026-11-24T15:00:00Z');assert.equal(m.send(event).ok,false);assert.equal(m.rows.length,2);assert.equal(m.send(event).ok,false);assert.equal(m.rows.length,2);
});
test('los tres tipos se validan; correos inválidos y contraseñas se rechazan',()=>{
 const m=mock();assert.equal(m.send({...eventoCuenta(session,'2026-11-24T15:00:00Z'),password:'no'}).codigo,'CAMPO_NO_PERMITIDO');assert.equal(m.rows.length,1);
 assert.equal(m.send(eventoCuenta({...session,account:{...session.account,email:'incorrecto'}},'2026-11-24T15:00:00Z')).codigo,'EMAIL_INVALIDO');
 const order=eventoPedido(session,{id:'OF-test',buyerId:session.account.id,date:'2026-11-24T15:00:00Z',total:40,items:[{name:'Polo',size:'M',qty:1,amount:25}]});assert.equal(m.send(order).ok,true);assert.equal(m.rows[1][9],40);
});
