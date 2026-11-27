import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotificationExperience,createCuteSound} from '../dist/pedidos/avisos.js';
import {notificationSoundControls,publicNotificationDialog,notificationResults} from '../dist/pedidos/notificaciones.js';
import {createNotificationStore} from '../dist/pedidos/notificaciones-datos.js';
const entrepreneur={account:{id:'merchant-one'},role:'emprendedor'};
function fixture(){const db=new Map();const storage={getItem:key=>db.get(key)??null,setItem:(key,value)=>db.set(key,value)};return {db,storage,experience:createNotificationExperience(storage)};}

test('Welcome and brand notices survive reload, deduplicate and support the existing read/unread center',()=>{
  const {experience,storage}=fixture(),brand={id:'marca-first',name:'Mi marca',ownerId:'merchant-one'};
  assert.equal(experience.record(entrepreneur,'cuenta'),true);
  assert.equal(experience.record(entrepreneur,'cuenta'),false);
  assert.equal(experience.record(entrepreneur,'marca',brand),true);
  const events=createNotificationExperience(storage).read(entrepreneur).activities;
  assert.equal(events.length,2);assert.equal(events[0].type,'marca');
  const reader=createNotificationStore(storage);reader.markRead(entrepreneur,events.map(e=>e.id),events);
  assert.equal(Object.keys(reader.read(entrepreneur)).length,2);
});

test('Activity and mute preferences belong only to the active account and profile',()=>{
  const {experience}=fixture();experience.record(entrepreneur,'cuenta');experience.setSound(entrepreneur,false);
  assert.equal(experience.read(entrepreneur).sound,false);
  for(const session of [{...entrepreneur,role:'usuario'},{...entrepreneur,account:{id:'merchant-two'}}]){
    assert.equal(experience.read(session).sound,true);assert.deepEqual(experience.read(session).activities,[]);
  }
  assert.equal(experience.record({...entrepreneur,role:'usuario'},'cuenta'),true);
  assert.throws(()=>experience.record(entrepreneur,'marca',{id:'marca-other',name:'Otra',ownerId:'merchant-two'}));
  assert.equal(experience.read(entrepreneur).activities.length,1);
});

test('Visitors can mute before signup and new user accounts inherit the choice without losing their welcome notice',()=>{
  const {experience,storage}=fixture();assert.equal(experience.sound(null),true);
  experience.setSound(null,false);const reloaded=createNotificationExperience(storage);assert.equal(reloaded.sound(null),false);
  const user={account:{id:'new-user'},role:'usuario'};assert.equal(reloaded.record(user,'cuenta'),true);
  assert.equal(reloaded.sound(user),false);const [event]=reloaded.read(user).activities;
  assert.equal(event.title,'¡Bienvenida a Outfitly!');assert.equal(event.target.route,'usuario');
  reloaded.setSound(user,true);assert.equal(reloaded.sound(user),true);assert.equal(reloaded.sound(null),false);
  const esc=value=>String(value??''),icon=()=>'';
  assert.match(notificationResults({events:[event],read:{},esc,icon}),/Ir a mi espacio/);
  assert.match(publicNotificationDialog({soundEnabled:false,icon}),/Activar sonido/);
  assert.match(notificationSoundControls({soundEnabled:true,icon}),/Silenciar sonido/);
});

test('Failed writes and corrupt preferences preserve existing activity instead of claiming success',()=>{
  const {experience,storage,db}=fixture();experience.record(entrepreneur,'cuenta');const before=db.get(experience.key(entrepreneur));
  const failing=createNotificationExperience({...storage,setItem:()=>{throw Error('quota');}});
  assert.throws(()=>failing.setSound(entrepreneur,false),/guardar/);assert.equal(db.get(experience.key(entrepreneur)),before);
  db.set(experience.key(entrepreneur),'{bad');assert.throws(()=>experience.read(entrepreneur),/leer/);assert.equal(db.get(experience.key(entrepreneur)),'{bad');
});

test('Chimes resume suspended audio, remain short and quiet, disconnect and suppress duplicate playback',async()=>{
  const tones=[],gains=[];let resumed=0;
  const parameter=()=>({values:[],setValueAtTime(value,time){this.values.push([value,time]);},linearRampToValueAtTime(value,time){this.values.push([value,time]);},exponentialRampToValueAtTime(value,time){this.values.push([value,time]);}});
  const context={state:'suspended',currentTime:1,destination:{},async resume(){this.state='running';resumed++;},createOscillator(){const tone={frequency:parameter(),connect(){},disconnect(){this.disconnected=true;},start(at){this.startAt=at;},stop(at){this.stopAt=at;}};tones.push(tone);return tone;},createGain(){const gain={gain:parameter(),connect(){},disconnect(){this.disconnected=true;}};gains.push(gain);return gain;}};
  const sound=createCuteSound({createContext:()=>context});assert.equal(await sound.play('purchase'),true);
  assert.equal(resumed,1);assert.equal(tones.length,4);
  assert.ok(tones.every(t=>t.stopAt-t.startAt<0.5));assert.ok(gains.every(g=>Math.max(...g.gain.values.map(v=>v[0]))<=0.055));
  tones.forEach(t=>t.onended());assert.ok(tones.every(t=>t.disconnected));assert.ok(gains.every(g=>g.disconnected));
  assert.equal(await sound.play('purchase'),false);context.currentTime=3;assert.equal(await sound.play('welcome'),true);
  assert.notEqual(tones[0].frequency.values[0][0],tones[4].frequency.values[0][0]);
  context.currentTime=5;assert.equal(await sound.play('favorite'),true);assert.equal(tones.length,10);
});

test('Unavailable or blocked browser audio does not interrupt successful account or purchase actions',async()=>{
  assert.equal(await createCuteSound({createContext:()=>null}).play(),false);
  assert.equal(await createCuteSound({createContext:()=>{throw Error('unsupported');}}).play(),false);
  assert.equal(await createCuteSound({createContext:()=>({state:'suspended',resume:async()=>{throw Error('blocked');}})}).play(),false);
});
