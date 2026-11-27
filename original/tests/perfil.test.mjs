import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto, randomUUID } from 'node:crypto';
import { createAuth, ACCOUNTS_KEY } from '../dist/auth/cuentas.js';
import { validateUserProfile, outfitDefaults } from '../dist/usuario/preferencias.js';
const cryptography = { subtle: webcrypto.subtle, getRandomValues: bytes => webcrypto.getRandomValues(bytes), randomUUID };
const credentials = { name: 'Ana Demo', email: 'ana@example.test', password: 'Outfitly123!' };
const details = { ...credentials, city: 'Trujillo', phone: '000000000', styles: ['urbano'], occasions: ['universidad'], sizes: { top: 'M', bottom: '30', shoes: '38' }, weightKg: '', heightCm: '' };
function fixture() {
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) };
  return { records, storage, auth: createAuth({ storage, cryptography }) };
}
test('Measurements and all preferences are optional; sizes support text and numeric formats', () => {
  const { profile } = validateUserProfile(details);
  assert.equal(profile.weightKg, null);
  assert.equal(profile.heightCm, null);
  assert.deepEqual(profile.sizes, { top: 'M', bottom: '30', shoes: '38' });
  const cleared = validateUserProfile({ ...details, styles: [], occasions: [], sizes: {} }).profile;
  assert.deepEqual(cleared.styles, []);
  assert.deepEqual(cleared.occasions, []);
  assert.deepEqual(cleared.sizes, { top: '', bottom: '', shoes: '' });
});
test('Invalid measurements and unknown preferences give field errors', () => {
  assert.throws(() => validateUserProfile({ ...details, weightKg: '-1', heightCm: 'abc', styles: ['desconocido'] }), error => Object.keys(error.fields).sort().join() === 'heightCm,styles,weightKg');
  assert.throws(() => validateUserProfile({ ...details, sizes: { top: 'x'.repeat(21) } }), error => Boolean(error.fields.topSize));
});
test('Weight and height can be cleared and never change outfit defaults', () => {
  const withMeasurements = validateUserProfile({ ...details, weightKg: '65,5', heightCm: 170 }).profile;
  const withoutMeasurements = validateUserProfile(details).profile;
  assert.equal(withMeasurements.weightKg, 65.5);
  assert.deepEqual(outfitDefaults(withMeasurements), outfitDefaults(withoutMeasurements));
  assert.deepEqual(outfitDefaults(withMeasurements), { occasion: 'universidad', style: 'urbano', source: 'marketplace', variant: 0 });
});
test('Editing identity and preferences keeps the account, password and saved app data across profiles and reloads', async () => {
  const { auth, records, storage } = fixture();
  const initial = await auth.register(credentials, 'usuario');
  const stateKey = `outfitly-demo-v1:${initial.account.id}`;
  storage.setItem(stateKey, '{"looks":["guardado"]}');
  const updated = auth.updateUserProfile({ ...details, name: 'Ana Prueba', email: ' ANA.NUEVA@example.test ' });
  assert.equal(updated.account.id, initial.account.id);
  assert.equal(updated.account.name, 'Ana Prueba');
  assert.equal(updated.account.email, 'ana.nueva@example.test');
  assert.equal(updated.account.profile.sizes.shoes, '38');
  assert.equal(auth.switchRole('emprendedor').account.name, 'Ana Prueba');
  const fresh = createAuth({ storage, cryptography });
  assert.deepEqual(fresh.getSession().account, updated.account);
  fresh.logout();
  const loggedIn = await fresh.login({ email: 'ana.nueva@example.test', password: credentials.password }, 'usuario');
  assert.deepEqual(loggedIn.account, updated.account);
  assert.equal(records.get(stateKey), '{"looks":["guardado"]}');
});
test('Updates affect only the active account and reject emails belonging to another account', async () => {
  const { auth, records } = fixture();
  const first = await auth.register(credentials, 'usuario');
  await auth.register({ ...credentials, name: 'Bruno Demo', email: 'bruno@example.test' }, 'usuario');
  const originalAccounts = records.get(ACCOUNTS_KEY);
  assert.throws(() => auth.updateUserProfile({ ...details, email: ' ANA@example.test ' }), error => Boolean(error.fields.email));
  assert.equal(records.get(ACCOUNTS_KEY), originalAccounts);
  auth.updateUserProfile({ ...details, name: 'Bruno Prueba', email: 'bruno@example.test' });
  const account = JSON.parse(records.get(ACCOUNTS_KEY)).find(a => a.id === first.account.id);
  assert.equal(account.name, credentials.name);
  assert.deepEqual(account.profile.styles, []);
});
test('An entrepreneur or signed-out visitor cannot edit the user profile', async () => {
  const { auth } = fixture();
  assert.throws(() => auth.updateUserProfile(details), /perfil de usuario/);
  await auth.register(credentials, 'emprendedor');
  assert.throws(() => auth.updateUserProfile(details), /perfil de usuario/);
});
test('Storage failures preserve the existing profile and report the save failure', async () => {
  const { auth, records, storage } = fixture();
  await auth.register(credentials, 'usuario');
  const previous = records.get(ACCOUNTS_KEY);
  const blocked = createAuth({ storage: { ...storage, setItem: () => { throw new Error('blocked'); } }, cryptography });
  assert.throws(() => blocked.updateUserProfile(details), /guardar los datos/);
  assert.equal(records.get(ACCOUNTS_KEY), previous);
  assert.deepEqual(auth.getSession().account.profile.styles, []);
});
