import { productVariants } from './variantes.js';
import { sourceCatalog } from './fuente.js';
import { previousProducts } from './anteriores.js';
import { selectedProductIds } from './seleccion.js';
import { catalogBrandFor } from './marcas.js';
import { additionalCatalog } from './ampliacion.js';
import { photoColors } from './colores.js';
export const slug = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
export const sourceStyles = Object.fromEntries([...new Set([...sourceCatalog, ...additionalCatalog].map(p => p.source.Estilo))].map(label => [slug(label), label]));
export const catalogCategories = Object.fromEntries([...new Set([...sourceCatalog, ...additionalCatalog].map(p => p.source['Categoría']))].map(label => [slug(label), label]));
const upper = ['Blusas', 'Polos', 'Casacas', 'Cardigans', 'Tops', 'Camisas', 'Poleras'];
const lower = ['Pantalones', 'Faldas', 'Shorts', 'Jeans'];
function typeFor(category) {
  if (upper.includes(category)) return 'top';
  if (lower.includes(category)) return 'bottom';
  if (['Sandalias', 'Zapatillas', 'Mocasines', 'Botines', 'Balerinas', 'Tacones'].includes(category)) return 'shoes';
  if (['Bolsos', 'Mochilas', 'Carteras'].includes(category)) return 'bag';
  if (['Vestidos', 'Enterizos'].includes(category)) return 'dress';
  if (['Conjuntos', 'Bikinis'].includes(category)) return 'set';
  return 'accessory';
}
function occasionsFor(p) {
  const { Producto: name, Estilo: style, Categoría: category } = p.source;
  if (category === 'Sandalias') return ['casual', 'noche'];
  if (category === 'Zapatillas') return ['casual', 'trabajo', 'universidad'];
  if (style === 'Fiesta') return ['noche'];
  if (style === 'Elegante') return ['trabajo', 'noche', 'casual'];
  if (style === 'Verano' || style === 'Boho') return ['casual'];
  if (style === 'Minimalista') return ['casual', 'trabajo', 'universidad', 'noche'];
  if (/sastre/i.test(name)) return ['trabajo', 'noche'];
  return ['casual', 'universidad', 'noche'];
}
function materialFor(name, category, type) {
  if (/satin/i.test(name)) return 'Satín de poliéster';
  if (/lino/i.test(name)) return 'Mezcla de lino y algodón';
  if (/denim|jean/i.test(name)) return 'Denim de algodón';
  if (/tejido|cardigan/i.test(name)) return 'Tejido de algodón y acrílico';
  if (/sastre|blazer/i.test(name)) return 'Mezcla de poliéster y viscosa';
  if (category === 'Bikinis') return 'Poliamida y elastano';
  if (type === 'shoes') return 'Exterior sintético y suela de caucho';
  if (category === 'Sombreros') return 'Fibra tejida sintética';
  if (category === 'Gorros') return 'Tejido acrílico';
  if (category === 'Mochilas') return 'Lona de poliéster';
  if (type === 'bag' || /cintur[oó]n/i.test(name)) return 'Material sintético';
  return 'Algodón y poliéster';
}
const palette = [
  ['Marfil', '#e8e3d4'], ['Verde oliva', '#758268'], ['Terracota', '#b47d69'],
  ['Rosa suave', '#c79a9d'], ['Arena', '#c0b095'], ['Negro', '#343735'],
];
function enrich(p) {
  const name = p.source.Producto, category = p.source['Categoría'], type = /bolso|mochila/i.test(name) ? 'bag' : typeFor(category);
  const seed = parseInt(p.id.slice(-6), 16);
  let [colorName, color] = palette[seed % palette.length];
  if (name === 'Blusa satinada') [colorName, color] = ['Champagne', '#ddd1bc'];
  if (/denim|jean/i.test(name)) [colorName, color] = ['Azul denim', '#6e889a'];
  if (photoColors[p.id]) [colorName, color] = photoColors[p.id];
  if (p.photoColor) [colorName, color] = p.photoColor;
  const sizes = type === 'shoes' ? ['36', '37', '38', '39', '40', '41'] : ['bag', 'accessory'].includes(type) ? ['Única'] : category === 'Jeans' || /jean/i.test(name) ? ['26', '28', '30', '32', '34'] : ['S', 'M', 'L', 'XL'];
  const stockBySize = Object.fromEntries(sizes.map((size, index) => [size, index === sizes.length - 1 && sizes.length > 1 ? 0 : 3 + (seed + index * 3) % 8]));
  const brand = catalogBrandFor({ ...p, type, styles: [slug(p.source.Estilo)] });
  return {
    ...p, originalSource: { ...p.source }, source: { ...p.source, Tienda: brand.name }, name, price: p.source.Precio, brand: brand.id, type, audience: 'women',
    catalogCategory: slug(category), styles: [slug(p.source.Estilo)], occasions: occasionsFor(p),
    shape: type === 'shoes' ? (['Sandalias', 'Mocasines'].includes(category) ? 'loafers' : 'sneakers') : type === 'bottom' ? 'pants' : type === 'top' ? (/blusa|camisa/i.test(name) ? 'shirt' : /blazer/i.test(name) ? 'blazer' : 'tee') : type,
    color, colorName, sizes, stockBySize, stock: Object.values(stockBySize).reduce((a,b) => a+b,0),
    material: materialFor(p.referenceDesignName || name, category, type),
    features: ['Categoría: ' + category, 'Color: ' + colorName],
    photo: p.photo || `assets/catalogo/${p.id}.png`,
    imageLabel: 'Imagen generada de referencia. No es una fotografía oficial.',
    isDemoData: true, detailsAreFictional: true,
  };
}
export const fullCatalogProducts = sourceCatalog.map(enrich);
export const additionalProducts = additionalCatalog.map(enrich);
const referenceProducts = [...fullCatalogProducts, ...additionalProducts];
export const catalogProducts = selectedProductIds.map(id => {
  const product = referenceProducts.find(p => p.id === id);
  if (!product) throw new Error(`Producto seleccionado ausente del catálogo: ${id}`);
  return product;
});
export const legacyProducts = previousProducts.map(p => ({ ...p, originalBrand: p.brand, brand: catalogBrandFor(p).id, audience: 'women', legacy: true, isDemoData: true, detailsAreFictional: true, stockBySize: Object.fromEntries(p.sizes.map(size => [size, 20])), stock: p.sizes.length * 20, material: 'Material no especificado', features: ['Prenda de la colección inicial'], colorName: 'Referencial', imageLabel: 'Ilustración de la prenda' }));
// El archivo completo se conserva; los productos sin foto usan una ilustración
// si ya estaban guardados, pero no se ofrecen en el catálogo visible.
export const allProducts = [...referenceProducts.map(p => selectedProductIds.includes(p.id) ? p : { ...p, photo: null, imageLabel: 'Ilustración de la prenda' }), ...legacyProducts];
export const findProduct = id => allProducts.find(p => p.id === id);
export const stockFor = (p, size) => p?.stockBySize?.[size] ?? 0;
export const cartLimit = (p, size) => Math.min(20, stockFor(p, size));
export function cartAdditionError(p, size, cart, qty = 1, color) {
  if (!p || !p.sizes.includes(size)) return 'Selecciona una talla válida.';
  if (!Number.isInteger(qty) || qty < 1) return 'La cantidad debe ser un número entero positivo.';
  const matches=productVariants(p).filter(v=>v.size===size&&(color===undefined||v.color===color)),variant=matches.find(v=>v.stock>0)||matches[0];
  if(!variant||p.unavailable)return 'Esta combinación no está disponible.';
  const current = cart.filter(item => item.id === p.id && item.size === size && (item.color===undefined||item.color===variant.color)).reduce((total, item) => total + item.qty, 0);
  if (current + qty > Math.min(20,variant.stock)) return `Existencias insuficientes para ${p.name}, talla ${size}.`;
  return null;
}
