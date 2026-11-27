// Logos del collage Marcas actualizadas.jpeg. Sin afiliación comercial verificada.
const logo = 'assets/marcas/actualizadas.jpeg';
const entry = (id, name, categoryLabel, tagline, initials, allowedTypes, logoCrop) => ({ id, name, categoryLabel, tagline, initials, allowedTypes, logo, logoCrop, color: 'var(--surface)' });
const clothing = ['top', 'bottom', 'dress', 'set'];
export const catalogBrands = [
  entry('steef-tolentino', 'Steef Tolentino', 'Calzado de mujer', 'Calzado para completar tus outfits.', 'ST', ['shoes'], [627, 674, 627, 277]),
  entry('dayana', 'Dayana', 'Calzado de mujer', 'Calzado para combinar a tu manera.', 'D', ['shoes'], [0, 951, 414, 303]),
  entry('r-velo', 'R. Veló', 'Ropa de mujer', 'Prendas para tus outfits de cada día.', 'RV', clothing, [414, 951, 429, 303]),
  entry('yosa-boutique', 'Yosana', 'Ropa de mujer', 'Moda femenina para tus próximos planes.', 'YS', clothing, [843, 951, 411, 303]),
  entry('artemisa', 'Artemisa', 'Ropa de mujer', 'Siluetas femeninas con personalidad.', 'A', clothing, [0, 0, 627, 370]),
  entry('lila-studio', 'Lila Studio', 'Ropa y accesorios', 'Detalles que hacen tu estilo.', 'LS', [...clothing, 'bag', 'accessory'], [627, 0, 627, 370]),
  entry('marea', 'Marea', 'Ropa y accesorios', 'Prendas y complementos para tu día a día.', 'M', [...clothing, 'bag', 'accessory'], [0, 370, 627, 304]),
  entry('by-vale', 'By Vale', 'Ropa de mujer', 'Moda que te define.', 'BV', clothing, [627, 370, 627, 304]),
  entry('ciclo', 'Ciclo', 'Ropa, calzado y accesorios', 'Nuevas posibilidades para combinar.', 'C', [...clothing, 'shoes', 'bag', 'accessory'], [0, 674, 627, 277]),
];

// Distribución editorial del catálogo de ejemplo; no es inventario oficial de estas marcas.
// Confirmado por el usuario: las dos primeras marcas son de calzado y las dos últimas de ropa.
// Yosana conserva el ID interno anterior para mantener las referencias guardadas.
export function catalogBrandFor(product) {
  if (product.catalogBrandId) {
    const brand = catalogBrands.find(b => b.id === product.catalogBrandId);
    if (!brand || !brand.allowedTypes.includes(product.type)) throw new Error(`Rubro incompatible: ${product.id}`);
    return brand;
  }
  const category = product.source?.['Categoría'];
  if (product.type === 'shoes') return catalogBrands.find(b => b.id === (['Sandalias', 'Mocasines'].includes(category) || product.shape === 'loafers' ? 'dayana' : 'steef-tolentino'));
  // Los complementos pasan a marcas cuyo logo incluye ese rubro; los IDs se conservan.
  if (product.type === 'bag') return catalogBrands.find(b => b.id === (/tejido|playa/i.test(product.source?.Producto || product.name) ? 'marea' : 'lila-studio'));
  if (product.type === 'accessory') return catalogBrands.find(b => b.id === 'lila-studio');
  const boutique = ['dress', 'bag', 'accessory'].includes(product.type) || product.styles?.some(style => ['elegante', 'romantico', 'coquette', 'fiesta', 'verano', 'boho'].includes(style));
  return catalogBrands.find(b => b.id === (boutique ? 'yosa-boutique' : 'r-velo'));
}
