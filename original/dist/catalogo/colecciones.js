// Colecciones editoriales ficticias, 19/10/2026. IDs explícitos y estables.
// Una foto referencial puede ilustrar diseños equivalentes de distintas marcas.
// No se atribuyen fotografías ni inventarios oficiales a ninguna marca.
import { sourceCatalog } from './fuente.js';
import { photoColors } from './colores.js';
import { catalogBrands } from './marcas.js';

const originalShoes = [
  ['demo-100001', 'Mocasines', 'Minimalista', 'Mocasines clásicos'],
  ['demo-100002', 'Botines', 'Urbano', 'Botines de tacón'],
  ['demo-100003', 'Sandalias', 'Elegante', 'Sandalias de tacón'],
  ['demo-100004', 'Zapatillas', 'Casual', 'Zapatillas urbanas'],
].map(([id, Categoría, Estilo, Producto]) => ({ id, source: { Categoría, Estilo, Producto } }));
const newShoePhotos = [
  ['balerinas-negras', 'Balerinas', 'Minimalista', 'Balerinas con lazo', 'Negro', '#242428'],
  ['mocasines-caramelo', 'Mocasines', 'Casual', 'Mocasines caramelo', 'Caramelo', '#a57243'],
  ['zapatillas-blancas', 'Zapatillas', 'Minimalista', 'Zapatillas blancas', 'Blanco y borgoña', '#f5f5f5'],
  ['tacones-ciruela', 'Tacones', 'Elegante', 'Tacones con pulsera', 'Ciruela', '#6f3c64'],
].map(([id, Categoría, Estilo, Producto, colorName, color]) => ({ id, source: { Categoría, Estilo, Producto }, photoColor: [colorName, color] }));
const templates = new Map([...sourceCatalog, ...originalShoes, ...newShoePhotos].map(p => [p.id, p]));

// Cada fila: ID, marca, referencia fotográfica, nombre, precio PEN.
const entries = [
  ['demo-200001', 'steef-tolentino', 'cat-7d37f6bfdc184e45a3ef', 'Sandalias Aura rosas', 59.90],
  ['demo-200002', 'steef-tolentino', 'demo-100001', 'Mocasines Siena negros', 89.90],
  ['demo-200003', 'steef-tolentino', 'demo-100003', 'Sandalias Gala borgoña', 109.90],
  ['demo-200004', 'steef-tolentino', 'balerinas-negras', 'Balerinas Mila negras', 69.90],
  ['demo-200005', 'steef-tolentino', 'mocasines-caramelo', 'Mocasines Roma caramelo', 94.90],
  ['demo-200006', 'steef-tolentino', 'zapatillas-blancas', 'Zapatillas Alba blancas', 99.90],
  ['demo-200007', 'steef-tolentino', 'tacones-ciruela', 'Tacones Luna ciruela', 119.90],
  ['demo-200008', 'dayana', 'cat-e7619b416b5cd21b9fea', 'Zapatillas Nube marfil', 89.90],
  ['demo-200009', 'dayana', 'demo-100002', 'Botines Eva negros', 114.90],
  ['demo-20000a', 'dayana', 'demo-100004', 'Zapatillas Dalia rosas', 94.90],
  ['demo-20000b', 'dayana', 'balerinas-negras', 'Balerinas Alma con lazo', 74.90],
  ['demo-20000c', 'dayana', 'mocasines-caramelo', 'Mocasines Terra caramelo', 89.90],
  ['demo-20000d', 'dayana', 'zapatillas-blancas', 'Zapatillas Clara blancas', 104.90],
  ['demo-20000e', 'dayana', 'tacones-ciruela', 'Tacones Violeta con pulsera', 124.90],

  ['demo-20000f', 'artemisa', 'cat-9eb62d9f9f634e4fe441', 'Blusa Aurora borgoña', 89.90],
  ['demo-200010', 'artemisa', 'cat-a87dcf66bbb705442bf7', 'Blusa Amalia lila', 79.90],
  ['demo-200011', 'artemisa', 'cat-757c0f8535e7f5fcfc5c', 'Vestido Olivia cruzado', 129.90],
  ['demo-200012', 'artemisa', 'cat-cff64c9ed64c3a6d5426', 'Vestido Esmeralda satinado', 159.90],
  ['demo-200013', 'artemisa', 'cat-fb6a870a171fea889d8c', 'Pantalón Vera negro', 99.90],
  ['demo-200014', 'artemisa', 'cat-132bb6ff7bb23a4344fc', 'Falda Sofía plisada', 94.90],
  ['demo-200015', 'artemisa', 'cat-7abd98fa42c64041baac', 'Blazer Celia azul cielo', 149.90],
  ['demo-200016', 'artemisa', 'cat-ce8c64c19d989a4de199', 'Falda Rosa con vuelo', 69.90],
  ['demo-200017', 'artemisa', 'cat-a0b1e0aa958c69409d2d', 'Conjunto Alba sastre', 179.90],
  ['demo-200018', 'artemisa', 'cat-51956c8677cabd3772e3', 'Vestido Elena negro', 139.90],

  ['demo-200019', 'lila-studio', 'cat-a87dcf66bbb705442bf7', 'Blusa Violeta abullonada', 74.90],
  ['demo-20001a', 'lila-studio', 'cat-0bedd923738e78ee1dda', 'Cardigan Magnolia rosa', 89.90],
  ['demo-20001b', 'lila-studio', 'cat-ce8c64c19d989a4de199', 'Falda Malva con vuelo', 64.90],
  ['demo-20001c', 'lila-studio', 'cat-737b56a2e703bb640630', 'Polo Lavanda de algodón', 39.90],
  ['demo-20001d', 'lila-studio', 'cat-9baddddf58917be63990', 'Vestido Flora terracota', 109.90],
  ['demo-20001e', 'lila-studio', 'cat-40df5a9a369eff31320e', 'Top Bosque halter', 49.90],
  ['demo-20001f', 'lila-studio', 'cat-f52cb51c489a6eca5fd2', 'Short Marina de lino', 69.90],
  ['demo-200020', 'lila-studio', 'cat-a17ba4a9bb861cd9cce0', 'Jean Azura wide leg', 94.90],

  ['demo-200021', 'marea', 'cat-d35b05706497fda83990', 'Camisa Brisa celeste', 84.90],
  ['demo-200022', 'marea', 'cat-ecf9a5bde819cd9228c5', 'Enterizo Coral de verano', 104.90],
  ['demo-200023', 'marea', 'cat-60c0261bd0048f0fc49a', 'Falda Océano estampada', 89.90],
  ['demo-200024', 'marea', 'cat-f52cb51c489a6eca5fd2', 'Short Costa azul marino', 64.90],
  ['demo-200025', 'marea', 'cat-86ef69f5004996cc2d5f', 'Vestido Isla floral', 99.90],
  ['demo-200026', 'marea', 'cat-4fd9772124277c9f6804', 'Polo Arena marfil', 44.90],
  ['demo-200027', 'marea', 'cat-40df5a9a369eff31320e', 'Top Selva verde', 54.90],
  ['demo-200028', 'marea', 'cat-70a34aa3551a1de12686', 'Falda Tierra chocolate', 79.90],
  ['demo-200029', 'marea', 'cat-9e52ba0d30b5b46608a1', 'Blusa Duna asimétrica', 74.90],

  ['demo-20002a', 'by-vale', 'cat-9eb62d9f9f634e4fe441', 'Blusa Valentina satinada', 94.90],
  ['demo-20002b', 'by-vale', 'cat-3e1556fa4d861bad0ecd', 'Conjunto Noa negro', 119.90],
  ['demo-20002c', 'by-vale', 'cat-3f0eccbef488c4e8c79d', 'Bomber Bianca rosa', 124.90],
  ['demo-20002d', 'by-vale', 'cat-a17ba4a9bb861cd9cce0', 'Jean Valeria amplio', 99.90],
  ['demo-20002e', 'by-vale', 'cat-0dde6906f7813d803c6f', 'Top Nina acanalado', 44.90],
  ['demo-20002f', 'by-vale', 'cat-c05749456db83e79a0e0', 'Conjunto Jade deportivo', 129.90],
  ['demo-200030', 'by-vale', 'cat-7abd98fa42c64041baac', 'Blazer Cielo oversize', 144.90],
  ['demo-200031', 'by-vale', 'cat-132bb6ff7bb23a4344fc', 'Falda Emma grafito', 89.90],
  ['demo-200032', 'by-vale', 'cat-cff64c9ed64c3a6d5426', 'Vestido Gala esmeralda', 154.90],
  ['demo-200033', 'by-vale', 'cat-cd84a52d9d954fa3e30d', 'Casaca Zoe denim', 119.90],

  ['demo-200034', 'ciclo', 'cat-78f46f1f0e82da11ac5f', 'Polo Órbita gráfico', 49.90],
  ['demo-200035', 'ciclo', 'cat-ef149e0721325c979563', 'Jean Índigo baggy', 104.90],
  ['demo-200036', 'ciclo', 'cat-0496d02432b79b932c30', 'Pantalón Oliva cargo', 109.90],
  ['demo-200037', 'ciclo', 'cat-3f0eccbef488c4e8c79d', 'Casaca Rubor bomber', 119.90],
  ['demo-200038', 'ciclo', 'cat-c05749456db83e79a0e0', 'Conjunto Impulso petróleo', 124.90],
  ['demo-200039', 'ciclo', 'cat-737b56a2e703bb640630', 'Polo Lila esencial', 39.90],
  ['demo-20003a', 'ciclo', 'demo-100004', 'Zapatillas Paso rosas', 89.90],
  ['demo-20003b', 'ciclo', 'zapatillas-blancas', 'Zapatillas Ritmo blancas', 99.90],
  ['demo-20003c', 'ciclo', 'cat-bf3962886a767c26c8bb', 'Bolso Noche de hombro', 59.90],
  ['demo-20003d', 'ciclo', 'cat-7c51f6e00518ba93b3ac', 'Bolso Verano tejido', 69.90],
];

export const brandCollectionProducts = entries.map(([id, catalogBrandId, photoReferenceId, Producto, Precio]) => {
  const reference = templates.get(photoReferenceId);
  const brand = catalogBrands.find(b => b.id === catalogBrandId);
  if (!reference || !brand) throw new Error(`Referencia editorial ausente: ${id}`);
  return {
    id, catalogBrandId, origin: 'editorial-demo', photoReferenceId, referenceDesignName: reference.source.Producto,
    source: { ...reference.source, Tienda: brand.name, Producto, Precio },
    photo: `assets/catalogo/${photoReferenceId}.png`,
    photoColor: reference.photoColor || photoColors[photoReferenceId],
  };
});
