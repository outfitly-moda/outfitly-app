import {categoryAllowed,groupLabel} from './rubros.js';
import { notificationsFor } from '../pedidos/notificaciones-datos.js';
import { reviewEligible,reviewRevision,latestReview,productReviews,validReviews } from '../pedidos/valoraciones-datos.js';
import { appendMessage,readMessages,messageThreads } from '../pedidos/mensajes-datos.js';
import { newRequest,resolveRequest,recordRefund,restoreRequestStock,brandCancelled } from '../pedidos/solicitudes-datos.js';
import { confirmBrandPayment } from '../pedidos/pagos.js';
import { validProofMetadata } from '../pedidos/comprobantes.js';
import { editingRevision,productEditChanges,removedProductVariants,productEditValues } from './edicion-datos.js';
import { validateGallery,validateVariants,aggregateStock,validRegistrationDetails } from './registro-datos.js';
import { colorLabel,variantId,selectedVariant } from '../catalogo/variantes.js';
import { catalogProducts, allProducts, catalogCategories, sourceStyles, stockFor } from '../catalogo/fichas.js';
import { validateBrand, validBrandDetails, brandNameKey, BrandError, brandCategories } from './marcas.js';
import { paymentMethods } from '../usuario/compra.js';
import { deliveryDetails, initialPayments, validOrderExtras, requestEligibility } from '../pedidos/recibo.js';
import { merchantDashboard } from './resumen.js';
import { publicationState, publicProduct, publicationStates } from './estado-producto.js';
import { catalogBrands } from '../catalogo/marcas.js';
import { validOrderTracking, initializeTracking, shipmentsForOrder, orderTracking, advanceShipment } from '../pedidos/seguimiento.js';
export const MARKETPLACE_KEY = 'outfitly-marketplace-v1';
export class PublicationError extends Error {
  constructor(message, fields = {}) { super(message); this.fields = fields; }
}
const clean = value => String(value ?? '').trim().replace(/\s+/g, ' ');
const validId = value => typeof value === 'string' && /^[a-z0-9-]+$/.test(value);
const upper = ['blusas', 'polos', 'casacas', 'cardigans', 'tops', 'camisas', 'poleras'];
const lower = ['pantalones', 'faldas', 'shorts', 'jeans'];
function typeFor(category) {
  return upper.includes(category) ? 'top' : lower.includes(category) ? 'bottom' : ['sandalias', 'zapatillas', 'mocasines', 'botines', 'balerinas', 'tacones'].includes(category) ? 'shoes' : ['bolsos', 'mochilas'].includes(category) ? 'bag' : ['vestidos', 'enterizos'].includes(category) ? 'dress' : ['conjuntos', 'bikinis'].includes(category) ? 'set' : 'accessory';
}
export const publicationTypeFor = typeFor;
const invalid = (field, message) => { throw new PublicationError(message, { [field]: message }); };
const textField = (value, label, max, field) => {
  const text = clean(value);
  if (!text || text.length > max) invalid(field, `${label}: completa el campo (máximo ${max} caracteres).`);
  return text;
};
export function validatePublication(values) {
  if (values.audience !== undefined && values.audience !== 'women') throw new PublicationError('Publica únicamente prendas para mujeres.');
  const name = textField(values.name, 'Nombre del producto', 80, 'name');
  const material = textField(values.material, 'Material', 100, 'material');
  if (!catalogCategories[values.category]) invalid('category', 'Elige una categoría válida.');
  if (!sourceStyles[values.style]) invalid('style', 'Elige un estilo válido.');
  if (clean(values.price) === '' || !Number.isFinite(Number(values.price)) || Number(values.price) < 0 || Number(values.price) > 99999.99 || Math.abs(Number(values.price) * 100 - Math.round(Number(values.price) * 100)) > 1e-7) invalid('price', 'El precio debe estar entre S/ 0.00 y S/ 99,999.99 y tener hasta dos decimales.');
  const sizes = String(values.sizes ?? '').split(',').map(clean).filter(Boolean);
  if (!sizes.length || sizes.length > 12 || new Set(sizes).size !== sizes.length || sizes.some(size => !/^[\p{L}\p{N} ./-]{1,12}$/u.test(size))) invalid('sizes', 'Escribe entre 1 y 12 tallas diferentes, separadas por comas.');
  const stock = Number(values.stock);
  if (clean(values.stock) === '' || !Number.isInteger(stock) || stock < 0 || stock > 999) invalid('stock', 'Las existencias por talla deben ser un número entero entre 0 y 999.');
  let stockBySize=Object.fromEntries(sizes.map(size=>[size,values.stockBySize && Object.hasOwn(values.stockBySize,size)?Number(values.stockBySize[size]):stock]));
  const invalidSize=sizes.find(size=>!Number.isInteger(stockBySize[size])||stockBySize[size]<0||stockBySize[size]>999||values.stockBySize&&Object.hasOwn(values.stockBySize,size)&&clean(values.stockBySize[size])==='');
  if(invalidSize) invalid('stock-'+invalidSize, 'Las existencias de cada talla deben ser enteras, entre 0 y 999.');
  const variants=values.variants===undefined?undefined:validateVariants(sizes,values.colors,values.variants);
  if(variants)stockBySize=aggregateStock(sizes,variants);
  const description=clean(values.description);
  if(description.length>300)invalid('description','La descripción admite hasta 300 caracteres.');
  const features = String(values.features ?? '').split(/\r?\n/).map(clean).filter(Boolean);
  if (!features.length || features.length > 6 || features.some(text => text.length > 140)) invalid('features', 'Añade entre 1 y 6 características, una por línea (máximo 140 caracteres cada una).');
  const reference = catalogProducts.find(p => p.id === values.reference);
  const photo = values.photo;
  if (photo && (typeof photo !== 'string' || photo.length > 1400000 || !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(photo))) invalid('photo', 'La foto debe ser JPG, PNG o WebP de hasta 1 MB.');
  const photos=values.photos===undefined?undefined:validateGallery(values.photos);
  if (!photos && !photo && !reference) invalid('reference', 'Elige una imagen referencial o adjunta una foto.');
  if (!photos && !photo && reference.type !== typeFor(values.category)) invalid('reference', 'Elige una imagen referencial que corresponda al tipo de producto.');
  if(photos?.some(src=>{const ref=catalogProducts.find(p=>p.photo===src);return ref&&ref.type!==typeFor(values.category);}))invalid('reference','Las fotos de referencia deben corresponder al tipo de producto.');
  const occasions = [...new Set(values.occasions ?? [])];
  if (!occasions.length || occasions.some(id => !['casual', 'trabajo', 'universidad', 'noche'].includes(id))) invalid('occasion', 'Elige al menos una ocasión válida.');
  return { ...(photos?{photos}:{}),...(variants?{variants}:{}),description, name, material, price: Math.round(Number(values.price) * 100) / 100, category: values.category, style: values.style, sizes, stock, stockBySize, features, occasions, photo: photos?.[0] || photo || reference.photo, imageLabel: (photos?.[0]||photo||'').startsWith('data:') ? 'Imagen adjuntada por el emprendedor.' : reference?.imageLabel||'Imagen generada de referencia.', reference };
}
const cents=value=>Math.round(value*100);
function validOrder(order) {
  if(!order||typeof order.id!=='string'||!/^OF-[0-9]+-[a-z0-9-]+$/.test(order.id)||!validId(order.buyerId)||!Number.isFinite(Date.parse(order.date))||!Array.isArray(order.items)||!order.items.length||order.items.length>100) return false;
  if(order.paymentMethod!==undefined&&!Object.hasOwn(paymentMethods,order.paymentMethod)||order.intentId!==undefined&&!/^cart-[a-z0-9-]+$/.test(order.intentId))return false;
  if(!order.items.every(line=>validId(line.productId)&&validId(line.brandId)&&(line.ownerId===null||validId(line.ownerId))&&typeof line.name==='string'&&line.name.length>0&&line.name.length<=100&&typeof line.size==='string'&&line.size.length>0&&line.size.length<=12&&Number.isInteger(line.qty)&&line.qty>0&&line.qty<=20&&Number.isFinite(line.unitPrice)&&line.unitPrice>=0&&line.unitPrice<=99999.99&&Number.isFinite(line.amount)&&line.amount>=0&&cents(line.amount)===cents(line.unitPrice)*line.qty)) return false;
  return validOrderExtras(order)&&validOrderTracking(order)&&Number.isFinite(order.shipping)&&order.shipping>=0&&Number.isFinite(order.subtotal)&&Number.isFinite(order.total)&&cents(order.subtotal)===order.items.reduce((sum,line)=>sum+cents(line.amount),0)&&cents(order.total)===cents(order.subtotal)+cents(order.shipping);
}
function applyReferenceStock(product,overrides) {
  if(!overrides[product.id])return product;
  const stockBySize={...product.stockBySize,...overrides[product.id]};
  return {...product,stockBySize,stock:Object.values(stockBySize).reduce((sum,qty)=>sum+qty,0)};
}
function productRecord(p) {
  const type=typeFor(p.category);
  return {name:p.name,price:p.price,type,audience:'women',shape:type==='shoes'?'sneakers':type==='bottom'?'pants':type==='top'?'tee':type,catalogCategory:p.category,styles:[p.style],occasions:p.occasions,sizes:p.sizes,stockBySize:p.stockBySize,material:p.material,features:p.features,photo:p.photo,description:p.description,...(p.photos?{photos:p.photos}:{}),...(p.variants?{variants:p.variants}:{})};
}
export function createMarketplace({ storage, getSession, uuid = () => globalThis.crypto.randomUUID() } = {}) {
  const store = storage || { getItem: key => globalThis.localStorage.getItem(key), setItem: (key,value) => globalThis.localStorage.setItem(key,value) };
  function read(includeArchived = false) {
    try {
      const data = JSON.parse(store.getItem(MARKETPLACE_KEY) || '{"brands":[],"products":[]}');
      if(data.orders===undefined) data.orders=[];
      if(data.stockOverrides===undefined)data.stockOverrides={};
      if(!data.stockOverrides||typeof data.stockOverrides!=='object'||Array.isArray(data.stockOverrides)||Object.entries(data.stockOverrides).some(([id,stocks])=>{
        const p=allProducts.find(p=>p.id===id);
        return !p||!stocks||typeof stocks!=='object'||Array.isArray(stocks)||Object.entries(stocks).some(([size,qty])=>!p.sizes.includes(size)||!Number.isInteger(qty)||qty<0||qty>999);
      }))throw new Error();
      if (!Array.isArray(data.brands) || !Array.isArray(data.products) || data.brands.length > 100 || data.products.length > 100) throw new Error();
      if (data.products.some(p => p?.audience !== undefined && p.audience !== 'women')) throw new Error();
      if(!Array.isArray(data.orders)||data.orders.length>500||!data.orders.every(validOrder)||new Set(data.orders.map(order=>order.id)).size!==data.orders.length) throw new Error();
      const proofIds=data.orders.flatMap(o=>(o.deliveryProofs||[]).map(p=>p.id));if(new Set(proofIds).size!==proofIds.length)throw new Error();
      const validBrands = data.brands.every(b => validId(b.id) && validId(b.ownerId) && typeof b.name === 'string' && b.name.trim().length > 0 && b.name.length <= 60 && typeof b.city === 'string' && b.city.trim().length > 0 && b.city.length <= 60 && validBrandDetails(b));
      if(data.products.some(p=>(p.publicationStatus!==undefined&&!Object.hasOwn(publicationStates,p.publicationStatus))||(p.statusBeforeArchive!==undefined&&(!['active','paused'].includes(p.statusBeforeArchive)||p.publicationStatus!=='archived'))||(p.statusChangedAt!==undefined&&(typeof p.statusChangedAt!=='string'||!Number.isFinite(Date.parse(p.statusChangedAt))))))throw new Error();
      const validProducts = data.products.every(p => validId(p.id) && validId(p.ownerId) && data.brands.some(b => b.id === p.brand && b.ownerId === p.ownerId) && catalogCategories[p.catalogCategory] && sourceStyles[p.styles?.[0]] && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 80 && Number.isFinite(p.price) && p.price >= 0 && p.price <= 99999.99 && p.type === typeFor(p.catalogCategory) && Array.isArray(p.sizes) && p.sizes.length > 0 && p.sizes.length <= 12 && p.sizes.every(size => typeof size === 'string' && /^[\p{L}\p{N} ./-]{1,12}$/u.test(size) && Number.isInteger(p.stockBySize?.[size]) && p.stockBySize[size] >= 0 && p.stockBySize[size] <= (p.variants?7992:999)) && Array.isArray(p.features) && p.features.length > 0 && p.features.length <= 6 && p.features.every(f => typeof f === 'string' && f.length <= 140) && typeof p.material === 'string' && p.material.length <= 100 && typeof p.photo === 'string' && (catalogProducts.some(ref => ref.photo === p.photo) || (p.photo.length <= 1400000 && /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(p.photo))) && Array.isArray(p.occasions) && p.occasions.length > 0 && p.occasions.every(o => ['casual','trabajo','universidad','noche'].includes(o)));
      if(!data.products.every(validRegistrationDetails))throw new Error();
      const activeBrands=data.brands.filter(b=>!b.deletedAt);
      if (!validBrands || !validProducts || data.brands.some(b=>b.deletedAt!==undefined&&(typeof b.deletedAt!=='string'||!Number.isFinite(Date.parse(b.deletedAt)))) || new Set(data.brands.map(b => b.id)).size !== data.brands.length || new Set(activeBrands.map(b => b.ownerId)).size !== activeBrands.length || new Set(data.products.map(p => p.id)).size !== data.products.length) throw new Error();
      // Rebuild source-facing fields from validated records, never trust stored HTML or labels.
      const result = { stockOverrides:data.stockOverrides, orders:data.orders, brands: data.brands.map(b => ({ ...b, initials: b.name.slice(0,2), color: 'var(--accent-soft)', tagline: b.description || 'Moda de un emprendimiento local.', categoryLabel:groupLabel(b), published: true })), products: data.products.map(p => ({ ...p, audience: 'women', published: true, isDemoData: true, detailsAreFictional: true, stock: p.sizes.reduce((sum,size)=>sum+p.stockBySize[size],0), source: { Tienda: data.brands.find(b=>b.id===p.brand).name, Categoría: catalogCategories[p.catalogCategory], Estilo: sourceStyles[p.styles[0]], Producto: p.name, Precio: p.price }, imageLabel: p.photo.startsWith('data:') ? 'Imagen adjuntada por el emprendedor.' : 'Imagen generada de referencia. No es una fotografía oficial.', color: '#ddd1bc', colorName:p.variants?.[0]?.color || 'Referencial' })) };
      if(includeArchived)return result;
      const archivedBrands=result.brands.filter(b=>b.deletedAt), archivedIds=new Set(archivedBrands.map(b=>b.id));
      return {...result,brands:result.brands.filter(b=>!b.deletedAt),products:result.products.filter(p=>!archivedIds.has(p.brand)&&publicProduct(p)),archivedBrands,archivedProducts:result.products.filter(p=>archivedIds.has(p.brand)||publicationState(p)==='archived'),pausedProducts:result.products.filter(p=>!archivedIds.has(p.brand)&&publicationState(p)==='paused')};
    } catch { throw new PublicationError('No pudimos leer las publicaciones locales. Comprueba el almacenamiento del navegador.'); }
  }
  function merchant() {
    const session = getSession?.();
    if (session?.role !== 'emprendedor' || !validId(session.account?.id)) throw new PublicationError('Entra con tu perfil de emprendedor para publicar.');
    return session.account.id;
  }
  function write(data) {
    try { store.setItem(MARKETPLACE_KEY, JSON.stringify(data)); }
    catch { throw new PublicationError('No pudimos guardar los cambios. El almacenamiento del navegador puede estar lleno.'); }
  }
  function ownProduct(data, id, ownerId, includeRetired=false) {
    const product=data.products.find(p=>p.id===id&&p.ownerId===ownerId&&(includeRetired||publicationState(p)!=='archived')&&data.brands.some(b=>b.id===p.brand&&b.ownerId===ownerId&&!b.deletedAt));
    if(!product) throw new PublicationError('Solo puedes gestionar las prendas de tu marca.');
    return product;
  }
  function changePublicationStatus(id,next) {
      const ownerId=merchant(),data=read(true),previous=ownProduct(data,id,ownerId,true);
      if(!Object.hasOwn(publicationStates,next))throw new PublicationError('Selecciona un estado de publicación válido.');
      if(publicationState(previous)===next)return previous;
      if(next==='active'&&!categoryAllowed(data.brands.find(b=>b.id===previous.brand),previous.catalogCategory))throw new PublicationError('Añade el rubro correspondiente a tu marca antes de activar este producto.');
      const {statusBeforeArchive,...record}=previous;
      const product={...record,publicationStatus:next,statusChangedAt:new Date().toISOString(),...(next==='archived'?{statusBeforeArchive:publicationState(previous)}:{})};
      write({...data,products:data.products.map(p=>p.id===id?product:p)});return product;
  }
  return {
    read,
    dashboard(now=Date.now()) {const ownerId=merchant(),data=read(true);return merchantDashboard({ownerId,...data,now});},
    inventory() {
      const ownerId=merchant(),data=read(true),brand=data.brands.find(b=>b.ownerId===ownerId&&!b.deletedAt)||null;
      return {brand,products:brand?data.products.filter(p=>p.ownerId===ownerId&&p.brand===brand.id):[],archivedBrands:data.brands.filter(b=>b.ownerId===ownerId&&b.deletedAt)};
    },
    changePublicationStatus,
    restoreProduct(id) {
      const ownerId=merchant(),data=read(true),previous=ownProduct(data,id,ownerId,true);
      if(publicationState(previous)!=='archived')throw new PublicationError('Este producto no está retirado.');
      return changePublicationStatus(id,previous.statusBeforeArchive||'active');
    },
    archivedBrands() { const ownerId=merchant();return read(true).brands.filter(b=>b.ownerId===ownerId&&b.deletedAt); },
    updateBrand(id, values) {
      const ownerId=merchant(),data=read(true),previous=data.brands.find(b=>b.id===id&&b.ownerId===ownerId&&!b.deletedAt);
      if(!previous)throw new PublicationError('Solo puedes editar tu marca activa.');
      const details=validateBrand(values);
      if([...catalogBrands,...data.brands.filter(b=>b.id!==id)].some(b=>brandNameKey(b.name)===brandNameKey(details.name)))throw new BrandError('Ese nombre de marca ya está usado.',{name:'Elige otro nombre de marca.'});
      if(data.products.some(p=>p.brand===id&&publicationState(p)==='active'&&!categoryAllowed(details,p.catalogCategory)))throw new BrandError('No puedes quitar un rubro con productos activos. Pausa o retira esos productos primero.',{categories:'Conserva los rubros de tus productos activos.'});
      const brand={...previous,...details,updatedAt:new Date().toISOString()};
      write({...data,brands:data.brands.map(b=>b.id===id?brand:b)});return brand;
    },
    deleteBrand(id, confirmation) {
      const ownerId=merchant(),data=read(true),previous=data.brands.find(b=>b.id===id&&b.ownerId===ownerId&&!b.deletedAt);
      if(!previous)throw new PublicationError('Solo puedes eliminar tu marca activa.');
      if(brandNameKey(confirmation)!==brandNameKey(previous.name))throw new BrandError('Escribe el nombre de la marca para confirmar.',{confirmation:'El nombre no coincide.'});
      const brand={...previous,deletedAt:new Date().toISOString()};
      write({...data,brands:data.brands.map(b=>b.id===id?brand:b)});return brand;
    },
    restoreBrand(id) {
      const ownerId=merchant(),data=read(true),previous=data.brands.find(b=>b.id===id&&b.ownerId===ownerId&&b.deletedAt);
      if(!previous)throw new PublicationError('Solo puedes restaurar una marca tuya que hayas eliminado.');
      if(data.brands.some(b=>b.ownerId===ownerId&&!b.deletedAt))throw new PublicationError('Ya tienes una marca activa. Elimínala antes de restaurar otra.');
      const {deletedAt,...brand}=previous;brand.updatedAt=new Date().toISOString();
      write({...data,brands:data.brands.map(b=>b.id===id?brand:b)});return brand;
    },
    referenceProducts(stockOverrides=read().stockOverrides) {return allProducts.map(p=>applyReferenceStock(p,stockOverrides));},
    registerBrand(values, existingBrands = []) {
      const ownerId = merchant(), data = read(true);
      if (data.brands.some(b => b.ownerId === ownerId && !b.deletedAt)) throw new PublicationError('Tu cuenta ya tiene una marca registrada.');
      const details=validateBrand(values);
      const reservedNames=catalogBrands;
      if ([...reservedNames,...existingBrands,...data.brands].some(b => brandNameKey(b.name) === brandNameKey(details.name))) throw new BrandError('Ese nombre de marca ya está usado. Elige otro para tu emprendimiento.',{name:'Ese nombre de marca ya está usado.'});
      if (data.brands.length >= 100) throw new PublicationError('Puedes registrar hasta 100 marcas.');
      const brand = { id: 'marca-'+uuid(), ownerId, ...details };
      write({ ...data, brands: [...data.brands, brand] });
      return brand;
    },
    publish(values) {
      const ownerId = merchant(), data = read(true), brand = data.brands.find(b => b.ownerId === ownerId && !b.deletedAt);
      if (!brand) throw new PublicationError('Registra tu marca antes de publicar una prenda.');
      if(values.publicationIntent!==undefined&&!/^draft-[a-z0-9-]{1,80}$/.test(values.publicationIntent))throw new PublicationError('No pudimos identificar esta publicación.');
      const previous=values.publicationIntent&&data.products.find(p=>p.ownerId===ownerId&&p.brand===brand.id&&p.publicationIntent===values.publicationIntent);
      if(previous)return previous;
      if (data.products.length >= 100) throw new PublicationError('Puedes guardar hasta 100 publicaciones.');
      const p = validatePublication(values);
      if(!categoryAllowed(brand,values.category))throw new PublicationError('La categoría no pertenece a los rubros de tu marca.');
      const product = { id: 'pub-'+uuid(), ownerId, brand: brand.id, ...productRecord(p), ...(values.publicationIntent?{publicationIntent:values.publicationIntent}:{}), createdAt: new Date().toISOString() };
      write({ ...data, products: [...data.products, product] });
      return product;
    },
    update(id, values) {
      const ownerId=merchant(),data=read(true),previous=ownProduct(data,id,ownerId);
      if(values.expectedRevision!==undefined&&values.expectedRevision!==editingRevision(previous)){const error=new PublicationError('Este producto cambió desde que abriste la edición. Carga la versión actual antes de guardar para conservar las existencias y los cambios recientes.');error.code='product-conflict';throw error;}
      const reference=values.reference || catalogProducts.find(p=>p.photo===previous.photo)?.id;
      const photo=values.photo || (!values.reference && previous.photo.startsWith('data:')?previous.photo:undefined);
      let adapted=values;
      if(previous.variants&&values.variants===undefined){
        if(String(values.sizes).split(',').map(s=>s.trim()).join(',')!==previous.sizes.join(',')||previous.sizes.some(size=>Number(values.stockBySize?.[size]??values.stock)!==previous.stockBySize[size]))throw new PublicationError('Edita las existencias por talla y color.');
        adapted={...values,colors:[...new Set(previous.variants.map(v=>v.color))].join(', '),variants:previous.variants,photos:previous.photos,description:values.description??previous.description};
      }
      if(values.photos===undefined&&previous.photos){const replacement=values.photo||(values.reference?catalogProducts.find(p=>p.id===values.reference)?.photo:null);adapted={...adapted,photos:replacement?[replacement,...previous.photos.filter(src=>src!==replacement)].slice(0,5):previous.photos};}
      const p=validatePublication({...adapted,description:adapted.description??previous.description,reference,photo});
      if(values.category!==previous.catalogCategory&&!categoryAllowed(data.brands.find(b=>b.id===previous.brand),values.category))throw new PublicationError('La categoría no pertenece a los rubros de tu marca.');
      const record={...previous,...productRecord(p)};
      if(values.expectedRevision!==undefined&&removedProductVariants(previous,productEditValues(record)).length&&values.confirmVariantRemoval!==true)invalid('confirmVariantRemoval','Confirma las combinaciones que dejarás de ofrecer antes de guardar.');
      if(!productEditChanges(previous,productEditValues(record)).length)return previous;
      const product={...record,updatedAt:new Date().toISOString()};
      write({...data,products:data.products.map(item=>item.id===id?product:item)});
      return product;
    },
    restock(id, size, quantity, color) {
      const ownerId=merchant(),data=read(true),previous=ownProduct(data,id,ownerId),amount=Number(quantity);
      if(!previous.sizes.includes(size)) throw new PublicationError('Selecciona una talla de esta prenda.');
      if(clean(quantity)===''||!Number.isInteger(amount)||amount<=0||amount>999) throw new PublicationError('Añade una cantidad entera entre 1 y 999.');
      const current=previous.variants?previous.variants.find(v=>v.size===size&&v.color===color):null;
      if(previous.variants&&!current)throw new PublicationError('Selecciona la talla y el color a reponer.');
      const next=(current?.stock??stockFor(previous,size))+amount;
      if(next>999) throw new PublicationError('Una talla puede tener hasta 999 unidades.');
      const variants=current?previous.variants.map(v=>v===current?{...v,stock:next}:v):null;
      const product={...previous,...(variants?{variants}:{}),stockBySize:variants?aggregateStock(previous.sizes,variants):{...previous.stockBySize,[size]:next},updatedAt:new Date().toISOString()};
      write({...data,products:data.products.map(item=>item.id===id?product:item)});
      return product;
    },
    placeOrder(cart,options={}) {
      const session=getSession?.();
      if(session?.role!=='usuario'||!validId(session.account?.id)) throw new PublicationError('Entra como usuario para confirmar tu pedido.');
      const data=read(true);
      if(options.paymentMethod!==undefined&&(typeof options.paymentMethod!=='string'||!Object.hasOwn(paymentMethods,options.paymentMethod)))throw new PublicationError('Elige un medio de pago válido.');
      if(options.intentId!==undefined&&(typeof options.intentId!=='string'||!/^cart-[a-z0-9-]+$/.test(options.intentId)||options.intentId.length>80))throw new PublicationError('No pudimos identificar este carrito. Vuelve a abrirlo.');
      if(!Array.isArray(cart)||!cart.length||cart.length>100) throw new PublicationError('Tu carrito no contiene prendas válidas.');
      const grouped=[];
      for(const entry of cart) {
        if(!entry||!validId(entry.id)||typeof entry.size!=='string'||!Number.isInteger(entry.qty)||entry.qty<=0||entry.qty>20) throw new PublicationError('Revisa las cantidades de tu carrito.');
        const found=grouped.find(line=>line.id===entry.id&&line.size===entry.size&&(line.color??'')===(entry.color??''));
        if(found) {
          if(entry.color!==undefined&&found.color!==undefined&&entry.color!==found.color||entry.variantId!==undefined&&found.variantId!==undefined&&entry.variantId!==found.variantId)throw new PublicationError('La variante de una prenda no coincide. Revisa el carrito.');
          found.qty+=entry.qty;found.color??=entry.color;found.variantId??=entry.variantId;
        }else grouped.push({...entry});
      }
      const previous=options.intentId&&data.orders.find(order=>order.buyerId===session.account.id&&order.intentId===options.intentId);
      if(previous) {
        const includeColor=grouped.some(line=>line.color!==undefined);
        const signature=lines=>JSON.stringify(lines.map(line=>[line.id||line.productId,line.size,line.qty,...(includeColor?[line.color]:[])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
        if(signature(grouped)!==signature(previous.items))throw new PublicationError('Este carrito ya se confirmó con otras prendas. Inicia una compra nueva.');
        if(grouped.some(entry=>{const line=previous.items.find(line=>line.productId===entry.id&&line.size===entry.size&&(entry.color===undefined||line.color===entry.color));return entry.color!==undefined&&line.color!==undefined&&entry.color!==line.color||entry.variantId!==undefined&&line.variantId!==undefined&&entry.variantId!==line.variantId;}))throw new PublicationError('Este carrito ya se confirmó con otra variante. Inicia una compra nueva.');
        return previous;
      }
      if(data.orders.length>=500) throw new PublicationError('Se alcanzó el límite de 500 pedidos guardados.');
      const items=grouped.map(entry=>{
        const original=allProducts.find(p=>p.id===entry.id);
        const p=data.products.find(p=>p.id===entry.id&&publicProduct(p)&&data.brands.some(b=>b.id===p.brand&&!b.deletedAt))||(original&&applyReferenceStock(original,data.stockOverrides));
        let variant;try{variant=selectedVariant(p,entry.size,entry.color);}catch{}
        if(!p||!variant||entry.qty>20||variant.stock<entry.qty) throw new PublicationError(`Existencias insuficientes. Revisa la prenda y talla de tu carrito antes de confirmar.`);
        if(entry.variantId!==undefined&&entry.variantId!==variant.id)throw new PublicationError('La variante del carrito cambió. Vuelve a seleccionar la prenda.');
        return {color:variant.color,variantId:variant.id,...(p.photo?.startsWith('assets/')?{photo:p.photo}:{}),productId:p.id,brandId:p.brand,brandName:data.brands.find(b=>b.id===p.brand)?.name||catalogBrands.find(b=>b.id===p.brand)?.name||p.source?.Tienda||'',ownerId:p.ownerId||null,name:p.name,size:entry.size,qty:entry.qty,unitPrice:p.price,amount:cents(p.price)*entry.qty/100};
      });
      for(const item of items){
        const quantity=items.filter(line=>line.variantId===item.variantId).reduce((sum,line)=>sum+line.qty,0);
        const product=data.products.find(p=>p.id===item.productId)||applyReferenceStock(allProducts.find(p=>p.id===item.productId),data.stockOverrides);
        if(quantity>Math.min(20,selectedVariant(product,item.size,item.color).stock))throw new PublicationError('Existencias insuficientes para la combinación elegida.');
      }
      const subtotal=items.reduce((sum,line)=>sum+cents(line.amount),0)/100,shipping=subtotal?15:0;
      if(options.expectedTotal!==undefined&&(!Number.isFinite(options.expectedTotal)||cents(options.expectedTotal)!==cents(subtotal)+cents(shipping)))throw new PublicationError('Los precios cambiaron. Vuelve al carrito para revisar el total actualizado.');
      const order=initializeTracking({id:'OF-'+Date.now()+'-'+uuid(),buyerId:session.account.id,date:new Date().toISOString(),items,subtotal,shipping,total:(cents(subtotal)+cents(shipping))/100,status:'confirmado',isDemoData:true,...(options.paymentMethod?{paymentMethod:options.paymentMethod}:{}),...(options.intentId?{intentId:options.intentId}:{})});
      if(options.delivery!==undefined) {
        order.delivery=deliveryDetails({...options.delivery,paymentMethod:options.paymentMethod});
        order.payments=initialPayments(items,order.date);
      }
      const updated=data.products.map(p=>{
        const lines=items.filter(line=>line.productId===p.id);
        if(!lines.length)return p;
        const stockBySize={...p.stockBySize};for(const line of lines)stockBySize[line.size]-=line.qty;
        const variants=p.variants?.map(v=>({...v,stock:v.stock-lines.filter(line=>line.size===v.size&&line.color===v.color).reduce((sum,line)=>sum+line.qty,0)}));
        return {...p,stockBySize,...(variants?{variants}:{})};
      });
      // Stock and the order receipt are committed together in the same storage write.
      const stockOverrides={...data.stockOverrides};
      for(const line of items.filter(line=>!line.ownerId)) {
        const p=allProducts.find(p=>p.id===line.productId);
        const stocks={...p.stockBySize,...stockOverrides[p.id]};stocks[line.size]-=line.qty;
        stockOverrides[p.id]=stocks;
      }
      write({...data,stockOverrides,products:updated,orders:[order,...data.orders]});
      return order;
    },
    createRequest(orderId,values) {
      const session=getSession?.(),data=read(true),order=data.orders.find(o=>o.id===orderId&&o.buyerId===session?.account?.id);
      if(session?.role!=='usuario'||!order)throw new PublicationError('Solo puedes solicitar atención para tus pedidos.');
      const updated=newRequest(order,values,'request-'+uuid());
      if(updated!==order)write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return updated;
    },
    messageThreads() {
      const session=getSession?.();if(!validId(session?.account?.id)||!['usuario','emprendedor'].includes(session?.role))throw new PublicationError('Inicia sesión para consultar los mensajes de tus pedidos.');
      const data=read(true);return {role:session.role,threads:messageThreads(data.orders,session,data.brands)};
    },
    sendMessage(orderId,values) {
      const session=getSession?.(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order)throw new PublicationError('No encontramos esta conversación entre tus pedidos.');
      const updated=appendMessage(order,values,session,'message-'+uuid());
      if(updated!==order)write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return messageThreads([updated],session,data.brands).find(t=>t.brandId===values.brandId);
    },
    markMessagesRead(orderId,brandId,ids) {
      const session=getSession?.(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order)throw new PublicationError('No encontramos esta conversación entre tus pedidos.');
      const updated=readMessages(order,brandId,ids,session);
      if(updated!==order)write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return messageThreads([updated],session,data.brands).find(t=>t.brandId===brandId);
    },
    requests() {
      const session=getSession?.();if(!session?.account?.id||!['usuario','emprendedor'].includes(session.role))throw new PublicationError('Inicia sesión para consultar tus solicitudes.');
      const orders=session.role==='usuario'?this.buyerOrders():this.sales().orders;
      return {role:session.role,orders};
    },
    resolveRequest(orderId,requestId,values) {
      const actorId=merchant(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order)throw new PublicationError('No encontramos esa solicitud.');
      const updated=resolveRequest(order,requestId,{...values,actorId});
      if(updated===order)return order;
      const before=order.requests.find(r=>r.id===requestId),after=updated.requests.find(r=>r.id===requestId);
      const products=after.stockRestoredAt&&!before.stockRestoredAt?restoreRequestStock(data.products,order,after):data.products;
      write({...data,products,orders:data.orders.map(o=>o.id===orderId?updated:o)});return updated;
    },
    recordRefund(orderId,requestId,values) {
      const actorId=merchant(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order)throw new PublicationError('No encontramos esa solicitud.');
      const updated=recordRefund(order,requestId,{...values,actorId});
      if(updated!==order)write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return updated;
    },
    saveReview(orderId,values) {
      const session=getSession?.(),data=read(true),order=data.orders.find(o=>o.id===orderId&&o.buyerId===session?.account?.id);
      if(session?.role!=='usuario'||!order)throw new PublicationError('Solo puedes valorar tus compras.');
      if(!reviewEligible(order,values.productId))throw new PublicationError('Podrás valorar la prenda cuando su envío esté entregado.');
      const rating=typeof values.rating==='number'||typeof values.rating==='string'?Number(values.rating):NaN;
      if(!Number.isInteger(rating)||rating<1||rating>5||values.comment!==undefined&&typeof values.comment!=='string'||(values.comment||'').length>600)throw new PublicationError('Selecciona de 1 a 5 estrellas y un comentario de hasta 600 caracteres.');
      const comment=(values.comment||'').trim(),previous=latestReview(data.orders,order.buyerId,values.productId),target=previous?.order||order,old=previous?.review;
      // Identical retries do not write or change the review date.
      if(old?.rating===rating&&old.comment===comment)return target;
      if(values.expectedRevision!==undefined&&values.expectedRevision!==reviewRevision(old))throw new PublicationError('Esta valoración cambió en otra pestaña. Tu texto se conserva; vuelve a abrir la valoración para revisar la versión guardada antes de editarla.');
      const at=new Date().toISOString();
      const deliveredAt=shipmentsForOrder(order).find(s=>s.brandId===order.items.find(l=>l.productId===values.productId).brandId)?.history?.at(-1)?.at;
      if(Date.parse(at)<Date.parse(order.date)||deliveredAt&&Date.parse(at)<Date.parse(deliveredAt)||old&&Date.parse(at)<Date.parse(old.at))throw new PublicationError('Revisa la fecha del equipo antes de actualizar tu valoración.');
      const review={productId:values.productId,rating,comment,createdAt:old?.createdAt||old?.at||at,at,revision:(old?.revision||0)+1};
      const updated={...target,reviews:[...(target.reviews||[]).filter(r=>r.productId!==values.productId),review]};
      if(!validReviews(updated))throw new PublicationError('No pudimos validar tu valoración.');
      write({...data,orders:data.orders.map(o=>o.id===target.id?updated:o)});return updated;
    },
    productReviews(productId) {return productReviews(read(true).orders,productId);},

    updateOrderStatus(orderId,brandId,status,expectedStatus) {
      const ownerId=merchant(),data=read(true);
      const order=data.orders.find(order=>order.id===orderId&&order.items.some(line=>line.brandId===brandId&&line.ownerId===ownerId));
      if(!order||!data.brands.some(b=>b.id===brandId&&b.ownerId===ownerId))throw new PublicationError('Solo puedes actualizar los envíos de tu marca.');
      if(brandCancelled(order,brandId))throw new PublicationError('Este envío fue cancelado. Su historial se conserva y no puede avanzar.');
      const updated=advanceShipment(order,{brandId,status,expectedStatus,actorId:ownerId});
      if(updated!==order)write({...data,orders:data.orders.map(saved=>saved.id===orderId?updated:saved)});
      return updated;
    },
    confirmPayment(orderId,brandId,values) {
      const ownerId=merchant(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order||!data.brands.some(b=>b.id===brandId&&b.ownerId===ownerId)||!order.items.some(l=>l.brandId===brandId&&l.ownerId===ownerId))throw new PublicationError('Solo puedes confirmar pagos de tu marca.');
      const updated=confirmBrandPayment(order,{...values,brandId,actorId:ownerId});
      if(updated!==order)write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return updated;
    },
    deliveryProofContext(orderId,brandId) {
      const ownerId=merchant(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!order||!data.brands.some(b=>b.id===brandId&&b.ownerId===ownerId)||!order.items.some(l=>l.brandId===brandId&&l.ownerId===ownerId))throw new PublicationError('Solo puedes adjuntar entregas de tu marca.');
      if(!shipmentsForOrder(order).some(s=>s.brandId===brandId&&s.ownerId===ownerId&&s.status==='entregado'))throw new PublicationError('Marca el envío como Entregado antes de adjuntar el comprobante.');
      if(order.deliveryProofs?.some(p=>p.brandId===brandId))throw new PublicationError('Este envío ya tiene un comprobante guardado. Actualiza Ventas para consultarlo.');
      return {ownerId};
    },
    attachDeliveryProof(orderId,brandId,proof) {
      const {ownerId}=this.deliveryProofContext(orderId,brandId),data=read(true),order=data.orders.find(o=>o.id===orderId);
      if(!validProofMetadata(proof)||proof.brandId!==brandId||proof.ownerId!==ownerId||Date.parse(proof.at)<Date.parse(shipmentsForOrder(order).find(s=>s.brandId===brandId).history.at(-1).at))throw new PublicationError('Revisa los datos del comprobante de entrega.');
      if(data.orders.some(o=>o.deliveryProofs?.some(p=>p.id===proof.id)))throw new PublicationError('Este archivo ya está vinculado a otro envío.');
      const updated={...initializeTracking(order),deliveryProofs:[...(order.deliveryProofs||[]),proof]};
      write({...data,orders:data.orders.map(o=>o.id===orderId?updated:o)});return updated;
    },
    deliveryProof(orderId,brandId) {
      const session=getSession?.(),data=read(true),order=data.orders.find(o=>o.id===orderId);
      const allowed=order&&(session?.role==='usuario'&&order.buyerId===session.account?.id||session?.role==='emprendedor'&&data.brands.some(b=>b.id===brandId&&b.ownerId===session.account?.id)&&order.items.some(l=>l.brandId===brandId&&l.ownerId===session.account?.id));
      if(!allowed)throw new PublicationError('Solo puedes consultar comprobantes de tus pedidos.');
      const proof=order.deliveryProofs?.find(p=>p.brandId===brandId);if(!proof)throw new PublicationError('No hay comprobante registrado para este envío.');return proof;
    },
    sales() {
      const ownerId=merchant(),data=read(true),ownedBrands=data.brands.filter(b=>b.ownerId===ownerId),brand=ownedBrands.find(b=>!b.deletedAt)||null;
      const ownedIds=new Set(ownedBrands.map(b=>b.id));
      const orders=data.orders.map(order=>{
        const items=order.items.filter(line=>line.ownerId===ownerId&&ownedIds.has(line.brandId));
        const shipments=shipmentsForOrder(order).filter(shipment=>shipment.ownerId===ownerId&&ownedIds.has(shipment.brandId));
        return {id:order.id,date:order.date,shipping:order.shipping,items,shipments,requests:(order.requests||[]).filter(r=>items.some(l=>l.brandId===r.brandId)),payments:(order.payments||[]).filter(p=>items.some(l=>l.brandId===p.brandId)),deliveryProofs:(order.deliveryProofs||[]).filter(p=>p.ownerId===ownerId&&items.some(l=>l.brandId===p.brandId)),subtotal:items.reduce((sum,line)=>sum+cents(line.amount),0)/100,...(order.paymentMethod?{paymentMethod:order.paymentMethod}:{}),status:shipments.length?orderTracking({...order,shipments}).status:'confirmado'};
      }).filter(order=>order.items.length);
      return {brand,brands:ownedBrands,orders,amount:orders.reduce((sum,order)=>sum+cents(order.subtotal),0)/100,units:orders.reduce((sum,order)=>sum+order.items.reduce((count,line)=>count+line.qty,0),0)};
    },
    notifications() {return notificationsFor(read(true).orders,getSession?.());},
    buyerOrders() {
      const session=getSession?.();
      if(session?.role!=='usuario'||!validId(session.account?.id))throw new PublicationError('Entra como usuario para consultar tus pedidos.');
      return read().orders.filter(order=>order.buyerId===session.account.id).map(initializeTracking);
    },
  };
}

