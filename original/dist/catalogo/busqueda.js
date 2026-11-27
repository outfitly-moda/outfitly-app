import { colorLabel, productColors, productVariants } from './variantes.js';
import { occasionMatches } from '../outfits/recomendador.js';
export const emptyFilters = () => ({ query: '', type: 'all', brand: 'all', style: 'all', minPrice: '', maxPrice: '', size:'all', color:'all', occasion:'all', availability:'all' });
// Discovery groups keep the detailed product categories used by publication and outfits.
const categoryGroups = [
  { id: 'grupo-superiores', label: 'Blusas y tops', categories: ['blusas', 'camisas', 'polos', 'tops'] },
  { id: 'grupo-pantalones', label: 'Pantalones y shorts', categories: ['pantalones', 'jeans', 'shorts'] },
  { id: 'grupo-faldas', label: 'Faldas', categories: ['faldas'] },
  { id: 'grupo-vestidos', label: 'Vestidos y enterizos', categories: ['vestidos', 'enterizos'] },
  { id: 'grupo-conjuntos', label: 'Conjuntos', categories: ['conjuntos'] },
  { id: 'grupo-abrigos', label: 'Abrigos y casacas', categories: ['casacas', 'cardigans', 'poleras'] },
  { id: 'grupo-calzado', label: 'Calzado', categories: ['sandalias', 'zapatillas', 'mocasines', 'botines', 'balerinas', 'tacones'] },
  { id: 'grupo-accesorios', label: 'Bolsos y accesorios', categories: ['bolsos', 'mochilas', 'carteras', 'accesorios', 'sombreros', 'gorros'] },
  { id: 'grupo-bano', label: 'Ropa de baño', categories: ['bikinis'] },
];
export function catalogCategoryOptions(products, brand = 'all') {
  if (brand && brand !== 'all') {
    const entries = new Map(products.filter(p => p.brand === brand).map(p => [p.catalogCategory, p.source?.['Categoría'] || p.catalogCategory]));
    return Object.fromEntries([...entries].sort((a, b) => a[1].localeCompare(b[1], 'es')));
  }
  const present = new Set(products.map(p => p.catalogCategory));
  return Object.fromEntries(categoryGroups.filter(group => group.categories.some(id => present.has(id))).map(group => [group.id, group.label]));
}
export function catalogCategoryState(products, filters = {}) {
  const options = catalogCategoryOptions(products, filters.brand);
  return { options, value: Object.hasOwn(options, filters.type) ? filters.type : 'all' };
}
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
export function filterCatalog(products, brands, filters = {}) {
  const amount = value => value === '' || value == null ? null : Number(value);
  const min = amount(filters.minPrice), max = amount(filters.maxPrice);
  if ([min, max].some(n => n !== null && (!Number.isFinite(n) || n < 0))) return { items: [], error: 'Los precios deben ser números mayores o iguales a cero.' };
  if (min !== null && max !== null && min > max) return { items: [], error: 'El precio mínimo no puede ser mayor que el máximo.' };
  const words = normalize(filters.query).split(' ').filter(Boolean);
  const categoryGroup = categoryGroups.find(group => group.id === filters.type);
  const items = products.filter(p => {
    const brand = brands.find(b => b.id === p.brand);
    const text = normalize(`${p.name} ${brand?.name ?? ''} ${p.source?.['Categoría'] ?? ''} ${p.source?.Estilo ?? ''}`);
    return words.every(word => text.includes(word)) &&
      (!filters.type || filters.type === 'all' || (categoryGroup ? categoryGroup.categories.includes(p.catalogCategory) : p.catalogCategory === filters.type)) &&
      (!filters.brand || filters.brand === 'all' || p.brand === filters.brand) &&
      (!filters.style || filters.style === 'all' || p.styles.includes(filters.style)) &&
      (!filters.color || filters.color === 'all' || productColors(p).includes(filters.color)) &&
      (!filters.occasion || filters.occasion === 'all' || occasionMatches(p,filters.occasion)) &&
      (!filters.size || filters.size === 'all' || p.sizes?.includes(filters.size)) &&
      (!filters.availability || filters.availability === 'all' || (filters.availability==='available' ? productVariants(p).some(v=>(!filters.size||filters.size==='all'||v.size===filters.size)&&(!filters.color||filters.color==='all'||v.color===filters.color)&&v.stock>0) : productVariants(p).filter(v=>(!filters.size||filters.size==='all'||v.size===filters.size)&&(!filters.color||filters.color==='all'||v.color===filters.color)).every(v=>v.stock===0))) &&
      (min === null || p.price >= min) && (max === null || p.price <= max);
  });
  return { items, error: null };
}
