import {validateLocation,locationCity} from '../ubicacion/peru.js';
import { reconcileStyles,styleChangeNotice } from '../outfits/estilos-ocasion.js';
import { styles, occasions } from '../data.js';
import { clothingSizes, shoeSizes, pantsSizes } from '../outfits/recomendador.js';
export const emptyProfile = () => ({ city: '', phone: '', styles: [], occasions: [], sizes: { top: '', bottom: '', shoes: '' }, weightKg: null, heightCm: null, budget: null });
export class ProfileError extends Error {
  constructor(fields) { super('Revisa los campos indicados antes de guardar.'); this.fields = fields; }
}
export function validateUserProfile(values) {
  const errors = {};
  const text = (key, value, max) => {
    const result = String(value ?? '').trim();
    if (result.length > max) errors[key] = `Usa como máximo ${max} caracteres.`;
    return result;
  };
  const name = text('name', values.name, 80).replace(/\s+/g, ' ');
  const email = text('email', values.email, 254).toLowerCase();
  if (!name) errors.name = 'Escribe tu nombre.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Escribe un correo válido, por ejemplo: nombre@correo.com.';
  const choices = (key, options) => {
    const selected = values[key] ?? [];
    if (!Array.isArray(selected) || selected.some(item => !Object.hasOwn(options, item))) {
      errors[key] = 'Elige únicamente las opciones disponibles.';
      return [];
    }
    return [...new Set(selected)];
  };
  const measurement = (key, unit) => {
    const value = String(values[key] ?? '').trim();
    if (!value) return null;
    const parsed = Number(value.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) { errors[key] = `Escribe un número mayor que cero en ${unit} o deja el campo vacío.`; return null; }
    return parsed;
  };
  const profile = {
    city: text('city', values.city, 80), phone: text('phone', values.phone, 25),
    styles: choices('styles', styles), occasions: choices('occasions', occasions),
    sizes: Object.fromEntries(['top', 'bottom', 'shoes'].map(type => [type, text(`${type}Size`, values.sizes?.[type], 20)])),
    weightKg: measurement('weightKg', 'kg'), heightCm: measurement('heightCm', 'cm'),
  };
  if(values.location!==undefined&&values.location!==null)try{profile.location=validateLocation(values.location);profile.city=locationCity(profile.location);}catch(error){errors[error.field]=error.message;}
  const budget = String(values.budget ?? '').trim();
  profile.budget = budget === '' ? null : Number(budget.replace(',', '.'));
  if (profile.budget !== null && (!Number.isFinite(profile.budget) || profile.budget < 0 || profile.budget > 99999.99 || Math.abs(profile.budget * 100 - Math.round(profile.budget * 100)) > 1e-6)) errors.budget = 'Usa un importe entre 0 y 99999.99, con hasta dos decimales, o deja el campo vacío.';
  if (values.initialOccasion) {
    if (!profile.occasions.includes(values.initialOccasion)) errors.initialOccasion = 'Elige una de tus ocasiones seleccionadas.';
    else profile.occasions = [values.initialOccasion, ...profile.occasions.filter(id => id !== values.initialOccasion)];
  }
  if (Object.keys(errors).length) throw new ProfileError(errors);
  return { name, email, profile };
}
export function outfitDefaults(profile) {
  return { occasion: profile?.occasions?.[0] || 'casual', style: profile?.styles?.[0] || 'minimalista', source: 'marketplace', variant: 0 };
}

// Only recommendation preferences invalidate the last creator selection; identity edits do not.
export function recommendationPreferences(profile = {}) {
  return { styles: profile.styles || [], occasions: profile.occasions || [], sizes: profile.sizes || {}, budget: profile.budget ?? null };
}
export function creatorDefaults(account, state = {}, { useProfile = false } = {}) {
  const profile = account?.profile || emptyProfile(), revision = account?.preferencesRevision || 0;
  const previous = !revision && !useProfile ? state.looks?.find(look => look.answers)?.answers || {} : {};
  const base = { ...outfitDefaults(profile), ...previous,
    ...(profile.styles?.length ? { styles: profile.styles, style: profile.styles[0] } : { styles: previous.styles || [previous.style || 'minimalista'] }),
    ...(profile.occasions?.length ? { occasion: profile.occasions[0] } : {}),
    clothingSize: clothingSizes.includes(profile.sizes?.top) ? profile.sizes.top : previous.clothingSize || '',
    shoeSize: shoeSizes.includes(profile.sizes?.shoes) ? profile.sizes.shoes : previous.shoeSize || '',
    pantsSize: pantsSizes.includes(profile.sizes?.bottom) ? profile.sizes.bottom : previous.pantsSize || '',
    budget: profile.budget ?? previous.budget ?? null,
    source: 'marketplace', variant: 0,
  };
  const values=!useProfile && (state.outfitPreferencesRevision || 0) === revision ? { ...base, ...(state.outfitPreferences || {}) } : base;
  const {answers,removed}=reconcileStyles(values);
  return {...answers,styleNotice:styleChangeNotice(removed)||values.styleNotice||''};
}
