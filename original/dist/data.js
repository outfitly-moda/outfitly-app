import { catalogProducts, sourceStyles } from './catalogo/fichas.js';
import { outfitOccasions } from './outfits/recomendador.js';
import { catalogBrands } from './catalogo/marcas.js';
export { generateOutfit as recommend } from './outfits/recomendador.js';
export const brands = catalogBrands;
export const occasions = outfitOccasions;
export const styles = { minimalista: 'Minimalista', urbano: 'Urbano', elegante: 'Elegante', ...sourceStyles };
export const categories = { top: 'Tops', bottom: 'Pantalones', shoes: 'Calzado', bag: 'Bolsos', accessory: 'Accesorios', dress: 'Vestidos y enterizos', set: 'Conjuntos' };
export { catalogCategories, findProduct, stockFor, cartLimit, cartAdditionError, allProducts } from './catalogo/fichas.js';
export const products = catalogProducts;
export const money = n => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(n);
export const brandFor = id => brands.find(b => b.id === id);
// Ilustraciones vectoriales propias: cada tarjeta representa la prenda de ejemplo.
export function garment(p, extra = '') {
  const color = /^#[a-f\d]{6}$/i.test(p.color) ? p.color : '#ddd1bc';
  const shape = p.shape || ({ top: 'tee', bottom: 'pants', shoes: 'sneakers', bag: 'bag', accessory: 'earrings' })[p.type];
  const shapes = {
    shirt: `<path d="M100 52 73 61 34 145 69 161 88 122 85 255 215 255 212 122 231 161 266 145 227 61 200 52 178 44 122 44Z" fill="${color}"/><path d="m122 44 28 28 28-28 22 8-25 43-25-23-25 23-25-43Z" fill="${color}" stroke="#000" stroke-opacity=".18"/><path d="M150 74v181M91 108l-3 128m124-128 3 128M98 224h38m29 0h38" stroke="#000" stroke-opacity=".12" fill="none"/><g fill="#faf8ef"><circle cx="156" cy="116" r="2"/><circle cx="156" cy="149" r="2"/><circle cx="156" cy="183" r="2"/><circle cx="156" cy="218" r="2"/></g>`,
    tee: `<path d="m107 58-29 11-49 51 40 38 28-26-5 109h116l-5-109 28 26 40-38-49-51-29-11q-43 37-86 0Z" fill="${color}"/><path d="M107 58q43 52 86 0M93 229h114m-109-99 4-27m96 27-4-27" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2"/>`,
    blazer: `<path d="M113 43 81 58 40 235 72 245 95 143 89 264h122l-6-121 23 102 32-10L219 58l-32-15Z" fill="${color}"/><path d="m113 43 37 107 37-107-22 89-15 30-15-30Z" fill="#f0e9da"/><path d="m113 43-13 48 29 16-16 18 37 37 37-37-16-18 29-16-13-48M150 162v102m-49-52h31m35 0h32" fill="none" stroke="#000" stroke-opacity=".27"/><circle cx="158" cy="191" r="3" fill="#4e513e"/>`,
    pants: `<path d="M94 41h112l11 57-17 176h-48l-2-139-2 139h-48L83 98Z" fill="${color}"/><path d="M94 58h112M150 58v77m-53-73-4 29 28-22m82-7 4 29-28-22M108 107l9 158m74-158-8 158" fill="none" stroke="#000" stroke-opacity=".18"/><path d="M139 42v17m23-17v17" stroke="#000" stroke-opacity=".22"/>`,
    bag: `<path d="M115 120V86a35 35 0 0 1 70 0v34" fill="none" stroke="${color}" stroke-width="13"/><path d="M82 110h136l18 139H64Z" fill="${color}"/><path d="M80 134h140M79 240h144m-10-123-4 125M87 117l4 125" fill="none" stroke="#000" stroke-opacity=".19"/><rect x="141" y="143" width="18" height="15" rx="2" fill="#c4a567"/>`,
    sneakers: `<g transform="translate(10 -15) rotate(-12 150 150)"><path d="m60 123 23-26 61 35 38 12 44 5q27 9 18 33H59q-20-29 1-59Z" fill="${color}"/><path d="M45 179h200v17H44Z" fill="#f5f0e5"/><path d="m105 114 36 34m-26-30 28 2m-13 8 28 2m-14 9 29 3M76 109l8 43" stroke="#75726b" stroke-width="4"/><path d="M46 188h196" stroke="#cbc5b8"/></g><g transform="translate(18 60) rotate(7 150 150)"><path d="m60 123 23-26 61 35 38 12 44 5q27 9 18 33H59q-20-29 1-59Z" fill="${color}"/><path d="M45 179h200v17H44Z" fill="#f5f0e5"/><path d="m105 114 36 34m-26-30 28 2m-13 8 28 2m-14 9 29 3" stroke="#75726b" stroke-width="4"/></g>`,
    loafers: `<g transform="rotate(-18 150 150)"><path d="M66 98q25-33 47 4l39 24 61 6q35 10 30 47H56q-7-62 10-81Z" fill="${color}"/><path d="M56 177h187v13H56Z" fill="#34312b"/><path d="M105 113q40 40 95 36m-74-18 4 22 59 4 5-18" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="3"/><rect x="155" y="142" width="18" height="6" rx="2" fill="#c4a567"/></g><g transform="translate(0 64) rotate(8 150 150)"><path d="M66 98q25-33 47 4l39 24 61 6q35 10 30 47H56q-7-62 10-81Z" fill="${color}"/><path d="M56 177h187v13H56Z" fill="#34312b"/><path d="M105 113q40 40 95 36" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="3"/><rect x="155" y="142" width="18" height="6" rx="2" fill="#c4a567"/></g>`,
    earrings: `<g fill="none" stroke="${color}" stroke-width="14"><ellipse cx="103" cy="151" rx="33" ry="60"/><ellipse cx="200" cy="165" rx="33" ry="60"/></g><g fill="none" stroke="#eedfb5" stroke-width="3"><path d="M92 97q-41 61 2 109m95-95q-41 61 2 109"/></g>`,
  };
  return `<svg class="garment ${extra}" viewBox="0 0 300 310" aria-hidden="true"><defs><filter id="shadow-${p.id}"><feDropShadow dx="2" dy="10" stdDeviation="7" flood-opacity=".14"/></filter></defs><g filter="url(#shadow-${p.id})">${shapes[shape] || shapes.tee}</g></svg>`;
}
