import { products } from '../dist/data.js';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const requests = products.map(p => ({
  id: p.id, product: p.name, path: p.photo,
  prompt: `Use case: product-mockup. Asset: individual product card in a university fashion demo. Make ONE photorealistic square studio product photograph. Sole subject: ${p.name}, category ${p.source['Categoría']}. ${p.type === 'set' ? 'Show ONLY the two coordinated pieces sold together in this named set, neatly separated in a flat lay.' : p.type === 'shoes' ? 'Show ONLY one matching pair of shoes.' : 'Show ONLY ONE item: the named product alone, photographed from above in a neat flat lay.'} Reference color: ${p.colorName}. Invented reference material: ${p.material}. Show the entire item centered with margins. Soft warm ivory background, realistic textile texture, soft studio light, subtle shadow. Floral products may have a small floral pattern; graphic tees may have abstract geometric shapes WITHOUT lettering. STRICT: no other garments, no outfit styling, no extra trousers or skirts, no extra tops, no shoes unless the named subject is footwear, no accessories unless the named subject is that accessory, no people, no body, no mannequin, no props, no hangers, no labels, no logos, no text, no watermark, no price. This is a fictional reference design, never an official brand photograph.`,
  method: 'image_gen integrado', label: p.imageLabel,
}));
const directory = fileURLToPath(new URL('../dist/catalogo/', import.meta.url));
await mkdir(directory, { recursive: true });
await writeFile(directory + 'imagenes.json', JSON.stringify(requests, null, 2) + '\n');
console.log(`${requests.length} solicitudes de fotografías generadas preparadas.`);
