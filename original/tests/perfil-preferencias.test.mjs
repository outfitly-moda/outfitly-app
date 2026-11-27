import test from 'node:test';
import {lima} from './fixtures/peru.mjs';
import assert from 'node:assert/strict';
import { webcrypto, randomUUID } from 'node:crypto';
import { createAuth, ACCOUNTS_KEY } from '../dist/auth/cuentas.js';
import { creatorDefaults, validateUserProfile, emptyProfile } from '../dist/usuario/preferencias.js';
import { userProfilePage } from '../dist/usuario/perfil.js';
const cryptography = { subtle:webcrypto.subtle, getRandomValues:bytes=>webcrypto.getRandomValues(bytes), randomUUID };
const user = {name:'Lucía Ensayo',email:'lucia@example.test',password:'Outfitly123!'};
const values = {...user,city:'Trujillo',styles:['casual','elegante'],occasions:['trabajo','cita'],initialOccasion:'cita',sizes:{top:'M',bottom:'30',shoes:'38'},budget:'250.50'};
const cached = {occasion:'playa',style:'verano',styles:['verano'],clothingSize:'S',shoeSize:'36',pantsSize:'26',budget:80};
function fixture(){const records=new Map();let writes=0;const storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>{records.set(k,v);writes++;},removeItem:k=>records.delete(k)};return{records,storage,auth:createAuth({storage,cryptography}),writes:()=>writes};}
test('Budget supports optional values, PEN precision and zero; invalid values never save',()=>{
  for(const value of ['',null,undefined])assert.equal(validateUserProfile({...values,budget:value}).profile.budget,null);
  assert.equal(validateUserProfile({...values,budget:'250,50'}).profile.budget,250.5);
  assert.equal(validateUserProfile({...values,budget:0}).profile.budget,0);
  for(const value of [-1,100000,'1.123','abc',Infinity])assert.throws(()=>validateUserProfile({...values,budget:value}),e=>!!e.fields.budget);
});
test('Initial occasion must be selected and its order persists without losing the other occasions',()=>{
  assert.deepEqual(validateUserProfile(values).profile.occasions,['cita','trabajo']);
  assert.throws(()=>validateUserProfile({...values,initialOccasion:'playa'}),e=>!!e.fields.initialOccasion);
  assert.deepEqual(validateUserProfile({...values,occasions:[],initialOccasion:''}).profile.occasions,[]);
});
test('Saving profile preferences invalidates obsolete creator cache and uses all saved preferences after reload',async()=>{
  const f=fixture(),initial=await f.auth.register(user,'usuario');
  const changed=f.auth.updateUserProfile(values,{accountId:initial.account.id,expectedRevision:0});
  assert.equal(changed.account.profileRevision,1);assert.equal(changed.account.preferencesRevision,1);
  const defaults=creatorDefaults(createAuth({storage:f.storage,cryptography}).getSession().account,{outfitPreferences:cached,looks:[{answers:cached}]});
  assert.equal(defaults.occasion,'cita');assert.deepEqual(defaults.styles,['casual','elegante']);
  assert.equal(defaults.clothingSize,'M');assert.equal(defaults.shoeSize,'38');assert.equal(defaults.pantsSize,'30');assert.equal(defaults.budget,250.5);
});
test('New creator selection remains usable until a subsequent profile preference change; identity edits do not invalidate it',async()=>{
  const f=fixture();await f.auth.register(user,'usuario');let account=f.auth.updateUserProfile(values).account;
  account=f.auth.updateUserProfile({...values,city:'Lima',name:'Lucía Actualizada'}).account;
  assert.equal(account.profileRevision,2);assert.equal(account.preferencesRevision,1);
  assert.equal(creatorDefaults(account,{outfitPreferences:cached,outfitPreferencesRevision:1}).occasion,'playa');
  assert.equal(creatorDefaults(account,{outfitPreferences:cached,outfitPreferencesRevision:1},{useProfile:true}).occasion,'cita');
});

test('A structured location survives account reload and clearing without changing recommendation preferences',async()=>{
  const f=fixture();await f.auth.register(user,'usuario');const before=f.auth.updateUserProfile(values).account;
  const changed=f.auth.updateUserProfile({...values,location:lima}).account;
  assert.equal(changed.preferencesRevision,before.preferencesRevision);assert.equal(changed.profile.city,'Lima');
  const reloaded=createAuth({storage:f.storage,cryptography}).getSession().account;
  assert.deepEqual(reloaded.profile.location,lima);assert.equal(reloaded.profileRevision,before.profileRevision+1);
  const cleared=f.auth.updateUserProfile({...values,city:'',location:null}).account;
  assert.equal(cleared.profile.city,'');assert.equal(cleared.profile.location,undefined);assert.equal(cleared.preferencesRevision,before.preferencesRevision);
});
test('Clearing preferences, sizes and budget never resurrects old outfits or cached values',async()=>{
  const f=fixture();await f.auth.register(user,'usuario');f.auth.updateUserProfile(values);
  const account=f.auth.updateUserProfile({...user,...emptyProfile(),initialOccasion:''}).account;
  const next=creatorDefaults(account,{looks:[{answers:cached}],outfitPreferences:cached,outfitPreferencesRevision:1});
  assert.deepEqual(next.styles,['minimalista']);assert.equal(next.occasion,'casual');assert.equal(next.clothingSize,'');assert.equal(next.shoeSize,'');assert.equal(next.pantsSize,'');assert.equal(next.budget,null);
});
test('Legacy account and creator cache remain compatible, while legacy size values stay stored',()=>{
  assert.equal(creatorDefaults({profile:emptyProfile()},{outfitPreferences:cached}).occasion,'playa');
  const p=validateUserProfile({...values,sizes:{top:'M',bottom:'M',shoes:'38'}}).profile;
  assert.equal(p.sizes.bottom,'M');assert.equal(creatorDefaults({profile:p},{},{useProfile:true}).pantsSize,'');
});
test('Stale forms and forms belonging to another account cannot overwrite the latest profile',async()=>{
  const f=fixture(),a=await f.auth.register(user,'usuario');f.auth.updateUserProfile(values,{accountId:a.account.id,expectedRevision:0});
  const saved=f.records.get(ACCOUNTS_KEY);
  assert.throws(()=>f.auth.updateUserProfile({...values,name:'Old tab'},{accountId:a.account.id,expectedRevision:0}),/otra pestaña/);
  assert.equal(f.records.get(ACCOUNTS_KEY),saved);
  await f.auth.register({...user,email:'otra@example.test'},'usuario');const second=f.records.get(ACCOUNTS_KEY);
  assert.throws(()=>f.auth.updateUserProfile(values,{accountId:a.account.id,expectedRevision:1}),/cuenta activa/);
  assert.equal(f.records.get(ACCOUNTS_KEY),second);
});
test('Identical retries are no-ops and profile saves preserve every unrelated storage record and password',async()=>{
  const f=fixture();const initial=await f.auth.register(user,'usuario');
  const key=`outfitly-demo-v1:${initial.account.id}`,receipt='{"looks":[{"id":"kept"}],"orders":[{"total":104.90}],"cart":[{"qty":1}]}';
  f.storage.setItem(key,receipt);f.storage.setItem('outfitly-marketplace-v1','stock-and-receipts');f.storage.setItem('outfitly-notifications-v1:kept','read-state');
  const password=JSON.parse(f.records.get(ACCOUNTS_KEY))[0].passwordHash;
  f.auth.updateUserProfile(values);const count=f.writes(),saved=f.records.get(ACCOUNTS_KEY);
  f.auth.updateUserProfile(values,{expectedRevision:1});assert.equal(f.writes(),count);assert.equal(f.records.get(ACCOUNTS_KEY),saved);
  assert.equal(f.records.get(key),receipt);assert.equal(f.records.get('outfitly-marketplace-v1'),'stock-and-receipts');assert.equal(f.records.get('outfitly-notifications-v1:kept'),'read-state');assert.equal(JSON.parse(saved)[0].passwordHash,password);
});
test('Unavailable storage fails without advancing either revision or applying new defaults',async()=>{
  const f=fixture();await f.auth.register(user,'usuario');const before=f.records.get(ACCOUNTS_KEY);
  const blocked=createAuth({storage:{...f.storage,setItem:()=>{throw Error('full');}},cryptography});
  assert.throws(()=>blocked.updateUserProfile(values,{expectedRevision:0}),/guardar/);
  assert.equal(f.records.get(ACCOUNTS_KEY),before);assert.equal(f.auth.getSession().account.preferencesRevision,0);
});
test('Profile renders escaped identity, preserves legacy sizes and exposes linked error messages',()=>{
  const esc=v=>String(v??'').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const html=userProfilePage({account:{id:'test',name:'<test>',email:user.email,profile:{...emptyProfile(),sizes:{top:'XXL',bottom:'M',shoes:'38'}}},esc,icon:()=>''});
  assert.ok(!html.includes('<test>'));assert.ok(html.includes('value="M" selected'));assert.ok(html.includes('id="profile-budget-error"'));assert.ok(html.includes('aria-describedby="profile-initialOccasion-error"'));
});
