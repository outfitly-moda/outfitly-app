import test from 'node:test';
import assert from 'node:assert/strict';
import { userRoutes, entrepreneurRoutes, routeAccess } from '../dist/auth/navegacion.js';
import { userHome } from '../dist/usuario/inicio.js';
test('Each private route belongs to its active profile; entering the other profile redirects to its home', () => {
  for (const [routes, role, other] of [[userRoutes, 'usuario', 'emprendedor'], [entrepreneurRoutes, 'emprendedor', 'usuario']]) {
    for (const route of routes) {
      assert.equal(routeAccess(route, { role }).allowed, true);
      const rejected = routeAccess(route, { role: other });
      assert.equal(rejected.allowed, false);
      assert.equal(rejected.redirect, other);
      assert.ok(rejected.message.includes(role));
      assert.deepEqual(routeAccess(route, null), { allowed: false, redirect: `ingresar-${role}` });
    }
  }
});
test('The root and public home open the active profile home; without a session they remain public', () => {
  for (const route of ['', 'inicio']) {
    assert.deepEqual(routeAccess(route, null), { allowed: true });
    for (const role of ['usuario', 'emprendedor']) assert.deepEqual(routeAccess(route, { role }), { allowed: false, redirect: role });
  }
});

test('Discovery and access routes remain accessible without interrupting the pending outfit login flow', () => {
  for (const role of [null, 'usuario', 'emprendedor']) {
    for (const route of ['explorar', 'marcas', 'ingresar-usuario', 'ingresar-outfit', 'registro-outfit', 'encuentra-outfit']) assert.equal(routeAccess(route, role ? { role } : null).allowed, true);
  }
});

test('Retired closet bookmarks redirect to the appropriate home and are no longer a user route', () => {
  assert.equal(userRoutes.includes('closet'), false);
  assert.deepEqual(routeAccess('closet', null), { allowed: false, redirect: 'inicio' });
  for (const role of ['usuario', 'emprendedor']) {
    assert.deepEqual(routeAccess('closet', { role }), { allowed: false, redirect: role });
  }
});

test('User home offers four working sections without exposing the retired closet', () => {
  const html=userHome({ account:{name:'Ana'}, state:{looks:[],favorites:[],orders:[]},esc:String,icon:()=>'' });
  assert.deepEqual([...html.matchAll(/href="#([^"]+)"/g)].map(match=>match[1]),['mis-outfits','explorar','favoritos','pedidos']);
  assert.ok(!/clóset|closet/i.test(html));
});
