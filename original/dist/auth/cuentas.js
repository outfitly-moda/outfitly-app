import { emptyProfile, validateUserProfile, recommendationPreferences } from '../usuario/preferencias.js';
export const ACCOUNTS_KEY = 'outfitly-accounts-v1';
export const SESSION_KEY = 'outfitly-session-v1';
const ITERATIONS = 120000;
const roles = ['usuario', 'emprendedor'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const normalizeEmail = value => String(value ?? '').trim().toLowerCase();

export class AuthError extends Error {
  constructor(message, fields = {}) { super(message); this.name = 'AuthError'; this.fields = fields; }
}

export function validateCredentials(values, register = false) {
  const fields = {};
  const name = String(values.name ?? '').trim().replace(/\s+/g, ' ');
  const email = normalizeEmail(values.email);
  const password = String(values.password ?? '');
  if (register && (!name || name.length > 80)) fields.name = 'Escribe tu nombre (máximo 80 caracteres).';
  if (!emailPattern.test(email) || email.length > 254) fields.email = 'Escribe un correo válido, por ejemplo: nombre@correo.com.';
  if (!password) fields.password = 'Escribe tu contraseña.';
  else if (register && (password.length < 8 || password.length > 128)) fields.password = 'Usa una contraseña de entre 8 y 128 caracteres.';
  if (register && Object.hasOwn(values, 'confirmPassword') && String(values.confirmPassword ?? '') !== password) fields.confirmPassword = 'Las contraseñas deben coincidir.';
  if (Object.keys(fields).length) throw new AuthError('Revisa los campos indicados.', fields);
  return { name, email, password };
}

// Demo local: no servidor ni verificación de correo. No almacenar contraseñas en texto.
export function createAuth({ storage, cryptography = globalThis.crypto } = {}) {
  const store = storage || {
    getItem: key => globalThis.localStorage.getItem(key),
    setItem: (key, value) => globalThis.localStorage.setItem(key, value),
    removeItem: key => globalThis.localStorage.removeItem(key),
  };
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  const safeAccount = ({ id, name, email, profile, profileRevision = 0, preferencesRevision = 0 }) => ({ id, name, email, profile: profile || emptyProfile(), profileRevision, preferencesRevision });
  const validRole = role => { if (!roles.includes(role)) throw new AuthError('Elige un perfil válido.'); };
  function readAccounts() {
    try {
      const accounts = JSON.parse(store.getItem(ACCOUNTS_KEY) || '[]');
      if (!Array.isArray(accounts) || !accounts.every(a => a && typeof a.id === 'string' && /^[a-z0-9-]+$/.test(a.id) && typeof a.name === 'string' && a.name.length <= 80 && typeof a.email === 'string' && emailPattern.test(a.email) && /^[a-f0-9]{32}$/.test(a.salt) && /^[a-f0-9]{64}$/.test(a.passwordHash) && a.iterations === ITERATIONS && [a.profileRevision,a.preferencesRevision].every(value => value === undefined || Number.isSafeInteger(value) && value >= 0))) throw new Error();
      return accounts.map(account => ({ ...account, profile: account.profile ? validateUserProfile({ ...account.profile, name: account.name, email: account.email }).profile : emptyProfile() }));
    } catch { throw new AuthError('No pudimos leer las cuentas locales. Comprueba que el navegador permita guardar datos.'); }
  }
  function write(key, value) {
    try { store.setItem(key, JSON.stringify(value)); }
    catch { throw new AuthError('No pudimos guardar los datos. Habilita el almacenamiento del navegador e inténtalo de nuevo.'); }
  }
  async function hash(password, salt) {
    try {
      const key = await cryptography.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await cryptography.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(salt.match(/../g), s => parseInt(s, 16)), iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
      return hex(new Uint8Array(bits));
    } catch { throw new AuthError('No pudimos procesar la contraseña. Abre Outfitly desde localhost en un navegador actualizado.'); }
  }
  function startSession(account, role) {
    validRole(role);
    write(SESSION_KEY, { accountId: account.id, role });
    return { account: safeAccount(account), role };
  }
  function getSession() {
    try {
      const saved = JSON.parse(store.getItem(SESSION_KEY) || 'null');
      if (!saved || !roles.includes(saved.role)) return null;
      const account = readAccounts().find(a => a.id === saved.accountId);
      return account ? { account: safeAccount(account), role: saved.role } : null;
    } catch { return null; }
  }
  return {
    getSession,
    async register(values, role) {
      validRole(role);
      const { name, email, password } = validateCredentials(values, true);
      const duplicate = () => { throw new AuthError('Ya existe una cuenta con este correo. Ingresa con ella.', { email: 'Este correo ya está registrado.' }); };
      if (readAccounts().some(a => a.email === email)) duplicate();
      const salt = hex(cryptography.getRandomValues(new Uint8Array(16)));
      const passwordHash = await hash(password, salt);
      const accounts = readAccounts();
      if (accounts.some(a => a.email === email)) duplicate();
      const account = { id: cryptography.randomUUID(), name, email, salt, passwordHash, iterations: ITERATIONS };
      write(ACCOUNTS_KEY, [...accounts, account]);
      return startSession(account, role);
    },
    async login(values, role) {
      validRole(role);
      const { email, password } = validateCredentials(values);
      const account = readAccounts().find(a => a.email === email);
      const candidate = await hash(password, account?.salt || '00000000000000000000000000000000');
      if (!account || candidate !== account.passwordHash) throw new AuthError('Correo o contraseña incorrectos. Revisa tus datos e inténtalo otra vez.');
      return startSession(account, role);
    },
    switchRole(role) {
      const session = getSession();
      if (!session) throw new AuthError('Ingresa para elegir tu perfil.');
      return startSession(session.account, role);
    },
    updateUserProfile(values, { accountId, expectedRevision } = {}) {
      const current = getSession();
      if (!current || current.role !== 'usuario') throw new AuthError('Entra con tu perfil de usuario para editarlo.');
      if (accountId && accountId !== current.account.id) throw new AuthError('La cuenta activa cambió. Abre Mi perfil de nuevo antes de guardar.');
      const { name, email, profile } = validateUserProfile(values);
      const accounts = readAccounts();
      if (accounts.some(account => account.id !== current.account.id && account.email === email)) throw new AuthError('Este correo pertenece a otra cuenta.', { email: 'Elige un correo que no esté registrado.' });
      const index = accounts.findIndex(account => account.id === current.account.id);
      if (index < 0) throw new AuthError('No encontramos tu cuenta. Inicia sesión otra vez.');
      const old = accounts[index];
      if (expectedRevision !== undefined && expectedRevision !== (old.profileRevision || 0)) throw new AuthError('Tu perfil cambió en otra pestaña. Tus cambios siguen aquí. Carga la versión guardada antes de volver a editar.');
      if (old.name === name && old.email === email && JSON.stringify(old.profile) === JSON.stringify(profile)) return { account: safeAccount(old), role: current.role };
      const preferenceChange = JSON.stringify(recommendationPreferences(old.profile)) !== JSON.stringify(recommendationPreferences(profile));
      accounts[index] = { ...old, name, email, profile, profileRevision: (old.profileRevision || 0) + 1, preferencesRevision: (old.preferencesRevision || 0) + (preferenceChange ? 1 : 0) };
      write(ACCOUNTS_KEY, accounts);
      return { account: safeAccount(accounts[index]), role: current.role };
    },
    logout() {
      try { store.removeItem(SESSION_KEY); }
      catch { throw new AuthError('No pudimos cerrar la sesión. Comprueba el almacenamiento del navegador.'); }
    },
  };
}
