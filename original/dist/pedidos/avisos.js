// Account activity and sound preferences stay separate for each account/profile.
export const EXPERIENCE_PREFIX = 'outfitly-notice-experience-v1:';
const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const actor = session => {
  if (!/^[a-z0-9-]+$/.test(session?.account?.id || '') || !['usuario', 'emprendedor'].includes(session?.role)) throw Error('Ingresa para consultar tus avisos.');
  return session.account.id + ':' + session.role;
};
export function createNotificationExperience(storage) {
  const key = session => EXPERIENCE_PREFIX + actor(session);
  function read(session) {
    try {
      const raw = storage.getItem(key(session));
      if (raw === null) return { version: 1, sound: true, activities: [] };
      const value = JSON.parse(raw);
      if (value?.version !== 1 || typeof value.sound !== 'boolean' || !Array.isArray(value.activities) || value.activities.length > 100 || value.activities.some(e =>
        !e || e.recipient !== actor(session) || !e.id?.startsWith('notice:') || !['cuenta', 'marca'].includes(e.type) || !validDate(e.at) || typeof e.title !== 'string' || typeof e.description !== 'string' || !['mi-marca', 'emprendedor'].includes(e.target?.route)
      )) throw Error();
      return value;
    } catch { throw Error('No pudimos leer tus preferencias y avisos de bienvenida. Tus datos se conservan.'); }
  }
  function write(session, value) {
    try { storage.setItem(key(session), JSON.stringify(value)); }
    catch { throw Error('No pudimos guardar la preferencia. Permite el almacenamiento del navegador e inténtalo otra vez.'); }
  }
  return {
    key, read,
    setSound(session, enabled) {
      const value = { ...read(session), sound: enabled === true };
      write(session, value);
      return value.sound;
    },
    record(session, kind, brand, at = new Date().toISOString()) {
      if (session?.role !== 'emprendedor' || !['cuenta', 'marca'].includes(kind) || !validDate(at)) throw Error('Este aviso corresponde al perfil de emprendedora.');
      if (kind === 'marca' && (!/^[a-z0-9-]+$/.test(brand?.id || '') || typeof brand.name !== 'string' || brand.ownerId !== session.account.id)) throw Error('La marca no pertenece a tu cuenta.');
      const value = read(session), id = 'notice:welcome:' + actor(session) + ':' + (kind === 'marca' ? brand.id : 'cuenta');
      if (value.activities.some(e => e.id === id)) return false;
      const activity = {
        id, recipient: actor(session), type: kind, at,
        title: kind === 'cuenta' ? '¡Bienvenida, emprendedora!' : '¡Tu marca ya es parte de Outfitly!',
        description: kind === 'cuenta' ? 'Tu espacio está listo. Dale vida a tu marca y comparte tu estilo con nuevas compradoras.' : brand.name + ' quedó registrada. Ya puedes publicar tus prendas y empezar tu historia.',
        brandName: kind === 'cuenta' ? 'Outfitly' : brand.name,
        reference: kind === 'cuenta' ? 'Tu emprendimiento' : 'Marca registrada',
        target: { kind: 'welcome', route: 'mi-marca' }
      };
      write(session, { ...value, activities: [activity, ...value.activities].slice(0, 100) });
      return true;
    }
  };
}

// A quiet, original music-box chime. No downloads, microphone or push permission.
export function createCuteSound({ createContext = () => {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  return Audio ? new Audio() : null;
} } = {}) {
  let context = null, lastPlayed = -Infinity;
  async function unlock() {
    try {
      context ||= createContext();
      if (!context) return false;
      if (context.state === 'suspended') await context.resume();
      return context.state === 'running';
    } catch { return false; }
  }
  return {
    unlock,
    async play(kind = 'welcome') {
      if (!await unlock()) return false;
      const now = context.currentTime;
      if (now - lastPlayed < 0.9) return false;
      lastPlayed = now;
      const notes = kind === 'purchase' ? [659.25, 783.99, 1046.5, 1318.51] : [783.99, 1046.5, 1174.66, 1567.98];
      try {
        notes.forEach((frequency, index) => {
          const start = now + 0.015 + index * 0.12, end = start + 0.38;
          const tone = context.createOscillator(), gain = context.createGain();
          tone.type = 'sine';
          tone.frequency.setValueAtTime(frequency, start);
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(0.055, start + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, end);
          tone.connect(gain); gain.connect(context.destination);
          tone.start(start); tone.stop(end + 0.02);
          tone.onended = () => { tone.disconnect(); gain.disconnect(); };
        });
        return true;
      } catch { return false; }
    }
  };
}
