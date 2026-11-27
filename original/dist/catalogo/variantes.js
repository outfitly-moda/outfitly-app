// Explicit colour/size combinations for new publications, with a one-colour
// compatibility view for older products. No units or colours are inferred from photos.
export const colorLabel = p => p?.variants?.[0]?.color || (!p?.colorName || p.colorName === 'Referencial' ? 'Sin especificar' : p.colorName);
export const variantId = (p, size, color=colorLabel(p)) => `${p.id}:${encodeURIComponent(color)}:${encodeURIComponent(size)}`;
export const productColors = p => [...new Set(productVariants(p).map(v=>v.color))];
export function productVariants(p) {
  if (!p) return [];
  if(Array.isArray(p.variants))return p.variants.map(v=>({...v,id:variantId(p,v.size,v.color),stock:p.unavailable?0:v.stock,price:p.price,photo:p.photo}));
  return (p.sizes || []).map(size => ({ id: variantId(p,size), size, color:colorLabel(p), stock:p.unavailable?0:p.stockBySize?.[size]||0, price:p.price, photo:p.photo }));
}
export function selectedVariant(p,size,color) {
  const matches=productVariants(p).filter(v=>v.size===size && (color===undefined || v.color===color));
  const variant=color===undefined?(matches.find(v=>v.stock>0)||matches[0]):matches[0];
  if(!variant)throw new Error('Selecciona el color y una talla válida de esta publicación.');
  if(variant.stock<1)throw new Error('Esta variante está agotada. Elige otra talla disponible.');
  return variant;
}
export function productGallery(p) {
  return [...new Set([p?.photo,...(Array.isArray(p?.photos)?p.photos:[])].filter(src=>typeof src==='string' && /^(assets\/|data:image\/(png|jpeg|webp);base64,)/.test(src)))].slice(0,5);
}
