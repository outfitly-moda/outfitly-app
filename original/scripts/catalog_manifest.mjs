// Regenera únicamente el manifiesto de imágenes; no toca fuentes, fotos ni existencias.
import { readFileSync, writeFileSync } from 'node:fs';
import { products } from '../dist/data.js';
const path = new URL('../dist/catalogo/imagenes.json', import.meta.url);
const previous = JSON.parse(readFileSync(path));
const generated = JSON.parse(readFileSync(new URL('../../artifacts/marcas-actualizadas/generacion.json', import.meta.url)));
const images = products.map(p => {
  const own = previous.find(item => item.id === p.id);
  if (own) return own;
  const reference = previous.find(item => item.id === p.photoReferenceId);
  const fresh = generated.find(item => item.name === p.photoReferenceId);
  if (!reference && !fresh) throw new Error(`Foto sin procedencia: ${p.id}`);
  return { id: p.id, product: p.name, path: p.photo, colorName: p.colorName, color: p.color,
    method: reference ? 'Reutilización de imagen generada referencial' : 'image_gen integrado',
    referencePhotoId: p.photoReferenceId, prompt: reference?.prompt || fresh.prompt,
    generationSource: reference?.generationSource || reference?.source || fresh?.source || null,
    label: p.imageLabel, audience: 'women', revision: 'Marcas actualizadas, 19/10/2026' };
});
writeFileSync(path, JSON.stringify(images, null, 2) + '\n');
console.log(JSON.stringify({products: products.length, images: images.length}));
