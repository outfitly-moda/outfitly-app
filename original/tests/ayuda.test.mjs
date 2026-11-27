import {accessInformation} from '../dist/public/acceso.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {helpArticles,helpAudiences,findHelp,helpDestination} from '../dist/public/ayuda-contenido.js';
import {helpPage,helpResults,initializeHelp} from '../dist/public/ayuda.js';
import {routeAccess} from '../dist/auth/navegacion.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const render=(id,role)=>helpPage({id,role,filters:{query:'',audience:'todas'},esc,icon:()=>'<svg></svg>'});
test('Every guide has a stable unique route and resolvable related guides',()=>{
 const ids=helpArticles.map(a=>a.id);assert.equal(new Set(ids).size,ids.length);
 for(const a of helpArticles){assert.match(a.id,/^[a-z-]+$/);assert.ok(helpAudiences[a.audience]);assert.ok(a.steps.length>=3);assert.ok(a.related.every(id=>ids.includes(id)&&id!==a.id));assert.ok(Object.isFrozen(a));}
});
test('Search ignores accents and case, matches all terms and combines with audience',()=>{
 assert.ok(findHelp('  DEVOLUCIÓN  ').some(a=>a.id==='cancelaciones'));
 assert.deepEqual(findHelp('DEVOLUCION').map(a=>a.id),findHelp('devolución').map(a=>a.id));
 assert.ok(findHelp('stock variante').some(a=>a.id==='carrito'));
 const filtered=findHelp('pedido','marca');assert.ok(filtered.length);assert.ok(filtered.every(a=>a.audience==='marca'));
 assert.equal(findHelp('zxqv-nonexistent').length,0);assert.equal(findHelp('', 'cuenta').length,4);
});
test('Help is public for guests and both roles, including deep routes',()=>{
 for(const role of [null,'usuario','emprendedor'])for(const path of ['ayuda','ayuda/pedido','ayuda/datos'])assert.equal(routeAccess(path,role?{account:{id:'a'},role}:null).allowed,true);
});
test('Feature links honor role and require the appropriate sign in without switching profiles',()=>{
 for(const a of helpArticles)for(const role of [null,'usuario','emprendedor']){
  const action=helpDestination(a,role);
  if(!a.role||a.role===role)assert.equal(action.href,'#'+a.route);
  else if(!role)assert.equal(action.href,'#ingresar-'+a.role);
  else{assert.equal(action.href,role==='usuario'?'#usuario':'#emprendedor');assert.match(action.note,/Cambia de perfil/);}
  assert.doesNotMatch(render(a.id,role),/data-action="switch-profile"/);
 }
});
test('All guide calls to action target existing pages permitted for their intended role',()=>{
 const allowed=new Set(['outfits','explorar','pedidos','solicitudes','mensajes','mi-marca','productos','ventas','novedades','perfil','marcas','ayuda','ayuda/uso']);
 for(const a of helpArticles){assert.ok(allowed.has(a.route),a.route);assert.equal(routeAccess(a.route,a.role?{account:{id:'a'},role:a.role}:null).allowed,true);}
});
test('Direct article lookup has an explicit missing state and no fallback to another guide',()=>{
 assert.match(render('not-a-guide'),/No encontramos esta guía/);assert.doesNotMatch(render('not-a-guide'),/Cómo hacerlo/);
 assert.match(render('pedido','usuario'),/siete etapas/);assert.match(render('pago'),/no cobra dinero/);assert.match(render('datos'),/No se sincronizan/);
 assert.doesNotMatch(render(null),/Mi clóset|#closet|mailto:|tel:/i);
});
test('Search echo is escaped and an empty result provides recovery',()=>{
 assert.doesNotMatch(helpPage({filters:{query:'"><img src=x>',audience:'todas'},esc,icon:()=>''}),/<img src=x>/);
 assert.match(helpResults({query:'zxqv-nonexistent',esc}),/data-help-reset/);
});
test('Search, filter, submit and reset keep input focus and announce result counts',()=>{
 const filters={query:'',audience:'todas'},nodes={},handlers={};
 for(const selector of ['#help-query','#help-results','.help-result-count','[data-help-clear]','form'])nodes[selector]={value:'',innerHTML:'',textContent:'',hidden:true,addEventListener(k,fn){this[k]=fn;},focus(){this.focused=true;},setAttribute(k,v){this[k]=v;}};
 const buttons=Object.keys(helpAudiences).map(key=>({dataset:{helpAudience:key},setAttribute(k,v){this[k]=v;}}));
 const root={querySelector:s=>nodes[s],querySelectorAll:()=>buttons,addEventListener:(k,fn)=>handlers[k]=fn};
 initializeHelp(root,filters,esc);const input=nodes['#help-query'];
 input.value='zxqv-nonexistent';input.input();assert.equal(filters.query,input.value);assert.match(nodes['.help-result-count'].textContent,/0 guías/);assert.equal(nodes['[data-help-clear]'].hidden,false);
 handlers.click({target:{closest:s=>s==='[data-help-reset]'?{}:null}});assert.equal(input.value,'');assert.equal(filters.audience,'todas');assert.equal(input.focused,true);
 handlers.click({target:{closest:s=>s==='[data-help-audience]'?buttons.find(b=>b.dataset.helpAudience==='marca'):null}});assert.equal(filters.audience,'marca');assert.equal(buttons.find(b=>b.dataset.helpAudience==='marca')['aria-pressed'],'true');
 let prevented=false;nodes.form.submit({preventDefault(){prevented=true;}});assert.ok(prevented);assert.equal(nodes['#help-results'].focused,true);
});

test('Registration information opens the full guide in another tab to preserve the pending form',()=>{
 const usage=accessInformation('uso'),privacy=accessInformation('privacidad');
 assert.match(usage,/href="#ayuda\/uso"/);assert.match(privacy,/href="#ayuda\/datos"/);
 for(const html of [usage,privacy]){assert.match(html,/target="_blank" rel="noopener"/);assert.match(html,/abre otra pestaña/);assert.match(html,/data-action="close-modal"/);}
});
