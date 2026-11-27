import { brandCollectionProducts } from './colecciones.js';
// Referencias ficticias añadidas para ampliar el catálogo de la demo.
// Se mantienen separadas de las 50 filas originales del Excel.
export const additionalCatalog = [
  { id: 'demo-100001', origin: 'editorial-demo', source: { Tienda: 'Dayana', Categoría: 'Mocasines', Estilo: 'Minimalista', Producto: 'Mocasines clásicos', Precio: 79.90 } },
  { id: 'demo-100002', origin: 'editorial-demo', source: { Tienda: 'Steef Tolentino', Categoría: 'Botines', Estilo: 'Urbano', Producto: 'Botines de tacón', Precio: 99.90 } },
  { id: 'demo-100003', origin: 'editorial-demo', source: { Tienda: 'Dayana', Categoría: 'Sandalias', Estilo: 'Elegante', Producto: 'Sandalias de tacón', Precio: 89.90 } },
  { id: 'demo-100004', origin: 'editorial-demo', source: { Tienda: 'Steef Tolentino', Categoría: 'Zapatillas', Estilo: 'Casual', Producto: 'Zapatillas urbanas', Precio: 89.90 } },
  ...brandCollectionProducts,
];
