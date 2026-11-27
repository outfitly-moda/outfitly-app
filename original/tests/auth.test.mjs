import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto, randomUUID } from 'node:crypto';
import { createAuth, ACCOUNTS_KEY, SESSION_KEY, AuthError } from '../dist/auth/cuentas.js';
import { accessPage, accessInformation } from '../dist/public/acceso.js';

const crypto = { subtle: webcrypto.subtle, getRandomValues: bytes => webcrypto.getRandomValues(bytes), randomUUID };
function fixture() {
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) };
  return { records, storage, auth: createAuth({ storage, cryptography: crypto }) };
}
const credentials = { name: 'Ana Demo', email: 'ana@example.test', password: 'Outfitly123!' };

test('Access screens have role-specific benefits, real information actions and registration-only password confirmation',()=>{
  for(const role of ['usuario','emprendedor']) {
    const html=accessPage({mode:'registro',role,icon:()=>'',pendingId:null});
    assert.ok(html.includes('name="confirmPassword"'));assert.ok(html.includes('aria-controls="auth-confirm-password"'));
    assert.ok(html.includes('data-action="access-info" data-id="privacidad"'));
    assert.ok(html.includes(role==='emprendedor'?'Haz crecer tu marca':'Tu estilo empieza'));
  }
  const login=accessPage({mode:'ingresar',role:'usuario',icon:()=>'',pendingId:'intent-test'});
  assert.ok(!login.includes('name="confirmPassword"'));assert.ok(login.includes('data-intent="intent-test"'));
  assert.ok(accessInformation('privacidad').includes('en el navegador'));
});

test('New registration confirmation is checked before persisting and login does not require it',async()=>{
  const {auth,records}=fixture();
  await assert.rejects(auth.register({...credentials,confirmPassword:'Different123!'},'usuario'),error=>error.fields.confirmPassword==='Las contraseñas deben coincidir.');
  assert.equal(records.size,0);
  await auth.register({...credentials,confirmPassword:credentials.password},'usuario');
  auth.logout();
  assert.ok((await auth.login(credentials,'usuario')).account);
  assert.ok(!records.get(ACCOUNTS_KEY).includes('confirmPassword'));
});

test('Registration persists a single account and resumes the selected profile without storing a plaintext password', async () => {
  const { auth, storage, records } = fixture();
  const session = await auth.register(credentials, 'usuario');
  assert.equal(session.role, 'usuario');
  assert.equal(session.account.email, credentials.email);
  assert.equal(session.account.passwordHash, undefined);
  assert.ok(!records.get(ACCOUNTS_KEY).includes(credentials.password));
  const reloaded = createAuth({ storage, cryptography: crypto });
  assert.deepEqual(reloaded.getSession(), session);
  assert.equal(JSON.parse(records.get(ACCOUNTS_KEY)).length, 1);
});

test('A normalized email cannot be registered twice, including concurrent registration attempts', async () => {
  const { auth, records } = fixture();
  const outcomes = await Promise.allSettled([
    auth.register(credentials, 'usuario'),
    auth.register({ ...credentials, email: '  ANA@EXAMPLE.TEST  ' }, 'emprendedor'),
  ]);
  assert.equal(outcomes.filter(o => o.status === 'fulfilled').length, 1);
  assert.equal(outcomes.find(o => o.status === 'rejected').reason.fields.email, 'Este correo ya está registrado.');
  assert.equal(JSON.parse(records.get(ACCOUNTS_KEY)).length, 1);
});

test('The same credentials work for both profiles and logout removes the persisted session', async () => {
  const { auth, records } = fixture();
  const created = await auth.register(credentials, 'emprendedor');
  const switched = auth.switchRole('usuario');
  assert.equal(switched.account.id, created.account.id);
  assert.equal(switched.role, 'usuario');
  auth.logout();
  assert.equal(auth.getSession(), null);
  assert.equal(records.has(SESSION_KEY), false);
  const session = await auth.login({ email: ' ANA@example.test ', password: credentials.password }, 'emprendedor');
  assert.equal(session.account.id, created.account.id);
  assert.equal(session.role, 'emprendedor');
});

test('Wrong password and unknown email never create a session and use the same clear error', async () => {
  const { auth } = fixture();
  await auth.register(credentials, 'usuario');
  auth.logout();
  for (const values of [{ ...credentials, password: 'Incorrecta123' }, { ...credentials, email: 'nadie@example.test' }]) {
    await assert.rejects(auth.login(values, 'usuario'), error => error instanceof AuthError && /Correo o contraseña incorrectos/.test(error.message));
    assert.equal(auth.getSession(), null);
  }
});

test('Invalid fields and profiles are rejected before an account or session can be saved', async () => {
  const { auth, records } = fixture();
  await assert.rejects(auth.register({ name: '  ', email: 'correo-invalido', password: '123' }, 'usuario'), error => Object.keys(error.fields).sort().join() === 'email,name,password');
  await assert.rejects(auth.register(credentials, 'administrador'), /perfil válido/);
  assert.equal(records.size, 0);
});

test('Corrupted or unavailable storage reports a recoverable error instead of overwriting accounts', async () => {
  const { auth, records } = fixture();
  records.set(ACCOUNTS_KEY, '{roto');
  await assert.rejects(auth.register(credentials, 'usuario'), /leer las cuentas/);
  assert.equal(records.get(ACCOUNTS_KEY), '{roto');
  assert.equal(auth.getSession(), null);
  const unavailable = createAuth({ storage: { getItem: () => null, setItem: () => { throw new Error('quota'); } }, cryptography: crypto });
  await assert.rejects(unavailable.register(credentials, 'usuario'), /guardar los datos/);
});

test('A session referencing a missing account or invalid role grants no access', () => {
  const { auth, records } = fixture();
  records.set(SESSION_KEY, JSON.stringify({ accountId: 'missing', role: 'usuario' }));
  assert.equal(auth.getSession(), null);
  records.set(SESSION_KEY, JSON.stringify({ accountId: 'missing', role: 'administrador' }));
  assert.equal(auth.getSession(), null);
  assert.throws(() => auth.switchRole('usuario'), /Ingresa/);
});

test('Reload and logout preserve both profiles and all saved account data', async () => {
  for (const role of ['usuario', 'emprendedor']) {
    const { auth, storage, records } = fixture();
    const initial = await auth.register(credentials, role);
    const dataKey = `outfitly-demo-v1:${initial.account.id}`;
    const savedData = JSON.stringify({
      favorites: ['p1'], closet: [{ id: 'c-prueba', name: 'Mi prenda' }],
      looks: [{ id: 'look-prueba', items: ['p1'] }],
      cart: [{ id: 'p1', size: 'M', qty: 1 }],
      orders: [{ id: 'OF-1-prueba', total: 89.90 }],
    });
    storage.setItem(dataKey, savedData);
    const savedAccounts = records.get(ACCOUNTS_KEY);
    const reloaded = createAuth({ storage, cryptography: crypto });
    assert.deepEqual(reloaded.getSession(), initial);
    reloaded.logout();
    assert.equal(reloaded.getSession(), null);
    assert.equal(records.get(ACCOUNTS_KEY), savedAccounts);
    assert.equal(records.get(dataKey), savedData);
    const signedInAgain = await reloaded.login(credentials, role);
    assert.deepEqual(signedInAgain, initial);
    assert.equal(records.get(dataKey), savedData);
  }
});
