import { createEventQueue } from './integracion/eventos.js?v=20261127-entregas3';
import {initialChat,beginAssistantReply,completeAssistantReply,updateChatContext,assistantRecommendation,createChatStore,missingContext} from './asistente/conversacion.js';
import {assistantPage,assistantWidget,assistantStyleOptions} from './asistente/vista.js';
import {locationInput,updateLocationFields,clearLocationFields} from './ubicacion/peru.js';
import {answerKey,appendLookHistory,lookSnapshot,restoreLookSnapshot,previousLook,createLookHistoryStore} from './outfits/historial.js';
import { reconcileStyles,styleChangeNotice } from './outfits/estilos-ocasion.js';
import { helpPage,initializeHelp } from './public/ayuda.js';
let helpFilters={query:'',audience:'todas'},helpId=null;
import { createBrandNewsStore,BRAND_NEWS_KEY } from './marcas/novedades-datos.js';
import { newsPage,newsDetail,newsEditorPage,brandNewsSection } from './marcas/novedades.js';
import { initializeNewsEditor,newsHasChanges,requestNewsLeave,finishNewsEdit,newsExternalChange } from './marcas/novedades-editor.js';
import { notificationsPage,notificationResults,notificationSoundControls,publicNotificationDialog } from './pedidos/notificaciones.js?v=20261127-avisos2';
import { createNotificationExperience,createCuteSound,EXPERIENCE_PREFIX,PUBLIC_SOUND_KEY } from './pedidos/avisos.js?v=20261127-avisos2';
import { createNotificationStore,NOTIFICATIONS_PREFIX,filterNotifications } from './pedidos/notificaciones-datos.js?v=20261127-avisos2';
import { productReviewsSection } from './usuario/valoracion.js';
import { reviewLabels } from './pedidos/valoraciones-datos.js';
import { messagesPage,messageRoute } from './pedidos/mensajes.js';
import { createMessageDraftStore } from './pedidos/mensajes-datos.js';
import { requestsPage,requestCreatePage,requestCreateScope } from './pedidos/solicitudes.js';
import { requestEligibility } from './pedidos/solicitudes-datos.js';
import { editProductPage } from './emprendedor/edicion.js';
import { createPublicationDraftStore } from './emprendedor/registro-datos.js';
import { registrationValues,markRegistrationSaved,registrationHasChanges,requestRegistrationLeave,refreshRegistrationState,finishRegistrationLeave,registrationExternalChange } from './emprendedor/registro.js';
import { products as baseProducts, brands as baseBrands, occasions, styles, categories, allProducts as baseAllProducts, stockFor, cartAdditionError, money, garment } from './data.js';
import { catalogCategories } from './catalogo/fichas.js';
import { filterCatalog, emptyFilters, catalogCategoryState } from './catalogo/busqueda.js';
import { createMarketplace, MARKETPLACE_KEY, PublicationError } from './emprendedor/publicaciones.js';
import { merchantCatalogPage } from './emprendedor/catalogo.js';
import { inventoryPage, inventoryResults, inventorySelection, inventoryFilterCount, emptyInventoryFilters } from './emprendedor/inventario.js';
import { publicationState } from './emprendedor/estado-producto.js';
import { merchantSalesPage,filterMerchantSales,salesReportCSV } from './emprendedor/ventas.js';
import { createProofStore,saveDeliveryProof } from './pedidos/comprobantes.js';
import { initializePublicationEditor, publicationValues } from './emprendedor/editor.js';
import { brandForm } from './emprendedor/marcas.js';
import { syncBrandPreview, changeBrandMedia, clearBrandMedia, brandEditorValues } from './emprendedor/marca-editor.js';
import { validateAnswers, validateCombination, clothingSizes, shoeSizes, pantsSizes, styleLabel, selectedStyleIds } from './outfits/recomendador.js';
import { createDraftStore, applyPendingOutfit } from './outfits/recorrido.js';
import { questionPage, previewPage } from './outfits/preguntas.js';
import { recommendForFlow, resolveFlowCombination, replacementOptions, replaceFlowPiece } from './outfits/alternativas.js';
import { productVariants,selectedVariant,colorLabel,productGallery,productColors } from './catalogo/variantes.js';
import { productDetail,extraFilters } from './usuario/descubrimiento.js';
import { creatorPage,creatorStyles } from './usuario/creador.js';
import { collectionHeader } from './usuario/coleccion.js';
import { savedPage,favoritesPage } from './usuario/guardados.js';
import { sizeGuide } from './outfits/pasos.js';
import { accessInformation } from './public/acceso.js';
import { renderPublicHome, publicNavigation, publicSections } from './public/inicio.js';
import { brandsPage } from './public/marcas.js';
import { accessControls, accessPage } from './public/acceso.js';
import { createAuth, ACCOUNTS_KEY, SESSION_KEY } from './auth/cuentas.js';
import { accountMenu } from './auth/menu-cuenta.js';
import { userRoutes, entrepreneurRoutes, routeAccess, profileHome } from './auth/navegacion.js';
import { userHome } from './usuario/inicio.js';
import { userProfilePage } from './usuario/perfil.js';
import { creatorDefaults } from './usuario/preferencias.js';
import { initializeProfile, profileHasChanges, requestProfileLeave, finishProfileEdit, profileExternalChange } from './usuario/perfil-editor.js';
import { validateCheckout, selectOutfitItems, recoverPurchasedCart } from './usuario/compra.js';
import { userOrdersPage, userOrderDetail, orderDate } from './usuario/pedidos.js';
import { cartPage,inspectCart,changeCartLine } from './usuario/carrito.js';
import { checkoutPage } from './usuario/entrega.js';
import { confirmationPage } from './usuario/confirmacion.js';
import { orderSupport } from './usuario/atencion.js';
import { orderSummaryText } from './pedidos/recibo.js';
import { orderCode } from './pedidos/seguimiento.js';
import { photoForPiece, ownOutfitPreview } from './usuario/outfits-anteriores.js';
import { entrepreneurHome,dashboardDetail } from './emprendedor/inicio.js';
const $ = s => document.querySelector(s);
const unitLabel = count => `${count} ${count === 1 ? 'unidad' : 'unidades'}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const icon = (name, cls = '') => {
  const paths = { bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',delivery:'<path d="M3 5h11v12H3zM14 9h4l3 5v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',payment:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h3"/>',support:'<path d="M12 3 3 7v6c0 4 9 8 9 8s9-4 9-8V7l-9-4ZM12 8v5m0 3h.01"/>',message:'<path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9ZM7 8h10M7 12h7"/>',star:'<path d="m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>', heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>', bag:'<path d="M5 7h14l2 14H3L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>', search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>', arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>', spark:'<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/>', home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z"/>', hanger:'<path d="M10 7a2 2 0 1 1 3 2l-1 1v3l9 6H3l9-6"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>', check:'<path d="m5 12 4 4L19 6"/>', plus:'<path d="M12 5v14M5 12h14"/>', trash:'<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>', store:'<path d="M3 10h18l-2-7H5l-2 7Z"/><path d="M4 10v11h16V10M9 21v-7h6v7"/>', refresh:'<path d="M20 7a9 9 0 1 0 1 9M20 2v6h-6"/>', leaf:'<path d="M20 3c1 12-3 18-10 17S2 7 20 3Z"/><path d="m5 20 10-10"/>', briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12h18M10 12v3h4v-3"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>', moon:'<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/>', cap:'<path d="m2 9 10-6 10 6-10 6-10-6Zm4 3v6q6 5 12 0v-6M22 9v9"/>' };
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.spark}</svg>`;
};
const KEY = 'outfitly-demo-v1';
const auth = createAuth();
const eventQueue = createEventQueue({ getSession: () => auth.getSession() });
window.addEventListener('online', () => void eventQueue.flush());
document.addEventListener('visibilitychange', () => { if (!document.hidden) void eventQueue.flush(); });
setInterval(() => void eventQueue.flush(), 15000);
void eventQueue.flush();
const lookHistoryStore=createLookHistoryStore({getSession:()=>auth.getSession()});
let lookHistory=[],lookHistoryLoaded=false,lookHistoryNotice='';
let session = auth.getSession();
const assistantActor=()=>session?session.account.id+':'+session.role:'public';
const assistantStore=createChatStore({getActor:assistantActor});
let assistantChat=null,assistantOwner=null,assistantNotice='',assistantInput='',assistantResetPending=false;
let assistantWidgetOpen=false,assistantMenuOpen=false,assistantReplyTimer=null,assistantScheduledId=null;
const marketplace = createMarketplace({ getSession: () => auth.getSession() });
const notificationStore=createNotificationStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
const notificationExperience=createNotificationExperience({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
const notificationSound=createCuteSound();
function soundEnabled(){try{return notificationExperience.sound(session);}catch{return false;}}
function primeNotificationSound(){if(soundEnabled())void notificationSound.unlock();}
document.addEventListener('pointerdown',primeNotificationSound,{capture:true,passive:true});
document.addEventListener('keydown',primeNotificationSound,{capture:true});
function playNotificationSound(kind){if(soundEnabled())return notificationSound.play(kind);return Promise.resolve(false);}
function recordWelcome(kind,brand){try{return notificationExperience.record(session,kind,brand);}catch{return false;}}
const brandNews=createBrandNewsStore({getSession:()=>auth.getSession(),getCatalog:()=>marketplace.read(true)});
let newsFilters={},newsActor=null,newsEditId=null,selectedNewsId=null,newsNotice='';
let products = [...baseProducts], brands = [...baseBrands], allProducts = [...baseAllProducts], catalogIssue = '';
let archivedBrands=[];
const findProduct = id => allProducts.find(p => p.id === id);
const brandFor = id => brands.find(b => b.id === id)||archivedBrands.find(b=>b.id===id);
const ownBrand = () => brands.find(b => b.ownerId === session?.account.id);
const publicationDrafts=createPublicationDraftStore({getSession:()=>auth.getSession(),getBrandId:()=>ownBrand()?.id});
function refreshCatalog() {
  try {
    const published = marketplace.read();
    const references=marketplace.referenceProducts(published.stockOverrides),byId=new Map(references.map(p=>[p.id,p]));
    products = [...baseProducts.map(p=>byId.get(p.id)||p), ...published.products];
    brands = [...baseBrands, ...published.brands];
    archivedBrands=published.archivedBrands||[];
    const unavailable=[...(published.archivedProducts||[]),...(published.pausedProducts||[])].map(p=>({...p,unavailable:true,stock:0,stockBySize:Object.fromEntries(p.sizes.map(size=>[size,0]))}));
    allProducts = [...references, ...published.products,...unavailable];
    catalogIssue = '';
  } catch(error) { catalogIssue = error.message; }
}
refreshCatalog();
const stateKey = () => session ? `${KEY}:${session.account.id}` : KEY;
const defaults = () => ({ favorites: [], cart: [], cartIntent:null, closet: [], looks: [], orders: [], appliedIntents: [],followedBrands:[],favoriteLooks:[],favoriteSnapshots:{},deletedLooks:[],outfitPreferences:null });
let state = defaults();
let storageIssue = false;
function loadState() {
state = defaults();
storageIssue = false;
try {
  const saved = JSON.parse(localStorage.getItem(stateKey()));
  if (saved && typeof saved === 'object') {
    const validIds = new Set(allProducts.map(p => p.id));
    state.favorites = [...new Set((Array.isArray(saved.favorites) ? saved.favorites : []).filter(id => typeof id==='string'&&/^[a-z0-9-]+$/.test(id)))];
    state.cart = (Array.isArray(saved.cart) ? saved.cart : []).filter(x => x && typeof x.id==='string' && /^[a-z0-9-]+$/.test(x.id) && typeof x.size==='string' && x.size.length<=12 && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 20).slice(0,100);
    state.cartIntent=typeof saved.cartIntent==='string'&&/^cart-[a-z0-9-]+$/.test(saved.cartIntent)?saved.cartIntent:null;
    const validPiece = p => p && /^[a-z0-9-]+$/.test(p.id) && p.owned === true && typeof p.name === 'string' && p.name.length <= 100 && categories[p.type] && /^#[a-f\d]{6}$/i.test(p.color) && Array.isArray(p.styles) && p.styles.every(s => styles[s]) && Array.isArray(p.occasions) && p.occasions.every(s => occasions[s]) && (!p.photo || /^data:image\/(png|jpeg|webp);base64,/.test(p.photo));
    if (Array.isArray(saved.closet)) state.closet = saved.closet.filter(validPiece).slice(0,60);
    if (Array.isArray(saved.looks)) state.looks = saved.looks.filter(x => x && /^[a-z0-9-]+$/.test(x.id) && occasions[x.occasion] && styles[x.style] && Array.isArray(x.items) && x.items.every(p => p&&typeof p.id==='string'&&(validIds.has(p.id)||validPiece(p)||typeof p.name==='string'))).slice(0,30).map(x => ({...x, items: x.items.map(p => validIds.has(p.id) ? findProduct(p.id) : p)}));
    if (Array.isArray(saved.orders)) state.orders = saved.orders.filter(x => x && /^OF-\d+-[a-z0-9-]+$/.test(x.id) && Number.isFinite(x.total) && x.total >= 0 && typeof x.date === 'string' && typeof x.name === 'string');
    state.followedBrands=[...new Set((Array.isArray(saved.followedBrands)?saved.followedBrands:[]).filter(id=>typeof id==='string'&&/^[a-z0-9-]+$/.test(id)))];
    state.favoriteLooks=[...new Set((Array.isArray(saved.favoriteLooks)?saved.favoriteLooks:state.looks.map(l=>l.id)).filter(id=>state.looks.some(l=>l.id===id)))];
    state.favoriteSnapshots=saved.favoriteSnapshots&&typeof saved.favoriteSnapshots==='object'?saved.favoriteSnapshots:{};
    state.deletedLooks=Array.isArray(saved.deletedLooks)?saved.deletedLooks.filter(l=>l&&typeof l.id==='string'&&Array.isArray(l.items)).slice(0,5):[];
    state.outfitPreferencesRevision=Number.isSafeInteger(saved.outfitPreferencesRevision)&&saved.outfitPreferencesRevision>=0?saved.outfitPreferencesRevision:0;
    try{if(saved.outfitPreferences){const normalized=reconcileStyles(saved.outfitPreferences);state.outfitPreferences={...validateAnswers(normalized.answers,3,{allowEmptyStyles:true}),styleNotice:styleChangeNotice(normalized.removed)};}}catch{}
    if (Array.isArray(saved.appliedIntents)) state.appliedIntents = [...new Set(saved.appliedIntents.filter(id=>typeof id==='string'&&/^intent-[a-z0-9-]+$/.test(id)))];
  }
} catch { storageIssue = true; }
syncBuyerOrders();
}
function syncBuyerOrders() {
  if(session?.role!=='usuario')return;
  try {
    const receipts=marketplace.buyerOrders(),ids=new Set(receipts.map(order=>order.id));
    Object.assign(state,recoverPurchasedCart(state,receipts,session.account.id));
    state.orders=[...receipts.map(order=>({...order,name:state.orders.find(old=>old.id===order.id)?.name||session.account.name})),...state.orders.filter(order=>!ids.has(order.id))].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  }catch(error){catalogIssue=error.message;}
}
loadState();
let view = 'inicio',editProductId=null;
let filters = emptyFilters();
let pendingCreatorOccasion=null;
let preferences = creatorDefaults(session?.account,state);
let currentLook = null;
const proofStore=createProofStore();
let proofObjectURL=null;
const proofActor=()=>session?.account?.id+'|'+session?.role;
let salesFilters={query:'',period:'all'}, salesFilterOwner=null;
let inventoryFilters=emptyInventoryFilters(),inventoryOwner=null;
let dashboardSaleId=null;
let checkoutDraft={};
let editingLookId=null,lookAccepted=false,collectionBrandId=null,favoritesTab='products',detailProductId=null,detailSize='',detailColor='';
const draftStore = createDraftStore();
let draft = null, journeyError = '';
try { draft=draftStore.read(); } catch(error) { journeyError=error.message; }
let toastTimer;
function notify(message) { $('#toast').textContent = message + (storageIssue ? ' Los cambios solo se conservarán durante esta sesión.' : ''); $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4200); }
function persist() { try { localStorage.setItem(stateKey(), JSON.stringify(state)); storageIssue = false; } catch { storageIssue = true; } renderNav(); return !storageIssue; }
function commitAccount(update) {
  const previous=state;state=update;
  if(!persist()){state=previous;notify('No pudimos guardar el cambio. Tus datos anteriores se conservan.');return false;}
  return true;
}
function markCartChange() {state.cartIntent=state.cart.length?'cart-'+crypto.randomUUID():null;}
const visual = p => {
  const photo = photoForPiece(p);
  return photo ? `<img class="garment-photo" src="${esc(photo)}" alt="${p.owned ? '' : p.published && photo.startsWith('data:') ? 'Imagen adjuntada: ' : 'Imagen generada referencial: '}${esc(p.name)}" loading="lazy" decoding="async">` : garment(p);
};
function card(p) {
  const favorite=state.favorites.includes(p.id),available=!p.unavailable&&p.sizes?.some(size=>stockFor(p,size)>0);
  return `<article class="product-card buyer-product-card"><div class="product-art"><button class="product-open" data-action="product" data-id="${esc(p.id)}" aria-label="Ver ${esc(p.name)}">${visual(p)}</button>${!available?`<span class="product-tag">${p.unavailable?'Retirada':'Agotada'}</span>`:''}<button class="favorite-toggle ${favorite?'selected':''}" data-action="favorite" data-id="${esc(p.id)}" aria-label="${favorite?'Quitar de':'Añadir a'} favoritos: ${esc(p.name)}" aria-pressed="${favorite}">${icon('heart')}</button></div><div class="product-meta"><span>${esc(brandFor(p.brand)?.name||'Marca local')}</span><h3><button data-action="product" data-id="${esc(p.id)}">${esc(p.name)}</button></h3><p class="card-source">${esc(p.source?.['Categoría']||'Moda femenina')} · ${esc(productColors(p).join(' · '))}</p><p class="card-sizes">${p.sizes?.filter(size=>stockFor(p,size)>0).map(esc).join(' · ')||'Sin tallas disponibles'}</p><div class="product-bottom"><strong>${money(p.price)}</strong><button class="text-link" data-action="product" data-id="${esc(p.id)}" aria-label="Ver detalle de ${esc(p.name)}">Ver detalle →</button></div></div></article>`;
}

function heading(eyebrow, title, description, action = '') { return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${description}</p></div>${action}</div>`; }
function empty(title, text, action, route = 'explorar', glyph = 'heart') { return `<div class="empty-state">${icon(glyph)}<h2>${title}</h2><p>${text}</p>${action ? `<button class="btn" data-route="${route}">${action} ${icon('arrow')}</button>` : ''}</div>`; }
const navigation = [['inicio','Inicio','home'],['explorar','Explorar','search'],['outfits','Crea tu outfit','spark'],['marcas','Marcas locales','store']];
const userNavigation = [['usuario','Mi inicio','home'], ...navigation.slice(1,3), ['mis-outfits','Mis outfits','heart'], ...navigation.slice(3)];
const entrepreneurNavigation = [['emprendedor','Mi inicio','home'], ['mi-marca','Mi marca','store'], ['productos','Productos','hanger'], ['ventas','Ventas','bag']];
const protectedViews = [...userRoutes, ...entrepreneurRoutes,'solicitudes','mensajes','notificaciones'];
let notificationFilters={},notificationSnapshot=[];
function notificationData(){const data=marketplace.notifications(),experience=notificationExperience.read(session),events=[...experience.activities,...data.events].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));return {...data,events:events.slice(0,300),total:data.total+experience.activities.length,limited:data.limited||events.length>300,read:notificationStore.read(session),soundEnabled:experience.sound};}
function notificationsView(){
 try{const data=notificationData();if(notificationFilters.type&&notificationFilters.type!=='all'&&!data.events.some(e=>e.type===notificationFilters.type))notificationFilters={...notificationFilters,type:'all',page:1};notificationSnapshot=data.events;return notificationsPage({...data,filters:notificationFilters,role:session.role,esc,icon});}
 catch(error){notificationSnapshot=[];return notificationsPage({error:error.message,role:session?.role,esc,icon});}
}
function refreshNotifications(message=''){
 const active=document.activeElement,activeAction=active?.dataset?.action,activeId=active?.dataset?.id,activeField=active?.closest('#notification-filters')?active.name:null;
 const form=$('#notification-filters'),input=form?.elements.query,focused=document.activeElement===input,selection=input?{start:input.selectionStart,end:input.selectionEnd}:null,scroll=window.scrollY;
 render();window.scrollTo(0,scroll);
 if(focused){const field=$('#notification-filters [name=query]');field?.focus({preventScroll:true});if(field&&selection)field.setSelectionRange(selection.start,selection.end);}
 if(!focused&&activeField)$('#notification-filters [name='+activeField+']')?.focus({preventScroll:true});
 else if(!focused&&activeAction){const replacement=[...document.querySelectorAll('[data-action]')].find(e=>e.dataset.action===activeAction&&e.dataset.id===activeId&&!e.disabled);if(replacement)replacement.focus({preventScroll:true});else{const status=$('.notifications-result-count');status?.setAttribute('tabindex','-1');status?.focus({preventScroll:true});}}
 const hint=$('#notification-feedback');if(hint)hint.textContent=message;
}
function updateNotificationFilters(){
 const form=$('#notification-filters');if(!form)return;
 notificationFilters={...notificationFilters,...Object.fromEntries(new FormData(form)),page:1};
 try{const data=notificationData();notificationSnapshot=data.events;$('#notification-results').innerHTML=notificationResults({...data,filters:notificationFilters,esc,icon});}
 catch(error){refreshNotifications();}
}
let messageFilters={},messageFilterActor=null,selectedMessage=null,messageNotice='';
const messageDrafts=createMessageDraftStore({getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v),removeItem:k=>sessionStorage.removeItem(k)});
const messageActor=()=>session?.account?.id+':'+session?.role;
function rememberMessageDraft(form=$('#message-form')) {
 if(!form||form.dataset.actor!==messageActor())return;
 const text=form.elements.text.value,intentId=form.dataset.intentId;
 return messageDrafts.set(messageActor(),form.dataset.orderId,form.dataset.brandId,{text,intentId});
}
function messagesView(){
 const actor=messageActor();if(messageFilterActor!==actor){messageFilters={};messageNotice='';messageFilterActor=actor;}
 try{return messagesPage({...marketplace.messageThreads(),selected:selectedMessage,filters:messageFilters,draft:selectedMessage?messageDrafts.get(actor,selectedMessage.orderId,selectedMessage.brandId):{},esc,money,error:messageNotice});}
 catch(error){return `<section class="section inner"><h1>Mensajes del pedido</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="refresh-messages">Volver a intentar</button></section>`;}
}
function initializeMessageForm(){
 const form=$('#message-form');if(!form)return;
 form.dataset.actor=messageActor();if(!form.dataset.intentId)form.dataset.intentId='send-'+crypto.randomUUID();
}
function refreshMessages({bottom=false,focus=false}={}) {
 const input=$('#message-text'),focused=document.activeElement===input,selection=input?{start:input.selectionStart,end:input.selectionEnd}:null,stream=$('#message-stream');
 const position=stream?.scrollTop||0,atBottom=stream?stream.scrollHeight-stream.scrollTop-stream.clientHeight<50:true;
 rememberMessageDraft();render();const next=$('#message-stream');if(next)next.scrollTop=bottom||atBottom?next.scrollHeight:position;
 if(focus||focused){const field=$('#message-text');field?.focus({preventScroll:true});if(field&&selection&&!bottom)field.setSelectionRange(selection.start,selection.end);}
}
function readSelectedMessages(){
 if(!selectedMessage||!session)return;
 try{const thread=marketplace.messageThreads().threads.find(t=>t.orderId===selectedMessage.orderId&&t.brandId===selectedMessage.brandId),ids=thread?.messages.filter(m=>m.senderRole!==session.role&&!m.readAt).map(m=>m.id)||[];
 if(ids.length)marketplace.markMessagesRead(selectedMessage.orderId,selectedMessage.brandId,ids);
 }catch(error){messageNotice=error.message;}
}
let requestFilters={},requestFilterActor=null,selectedRequestId=null;
function requestsView(){
 const actor=session?.account.id+':'+session?.role;if(requestFilterActor!==actor){requestFilters={};selectedRequestId=null;requestFilterActor=actor;}
 try{return requestsPage({...marketplace.requests(),filters:requestFilters,selectedId:selectedRequestId,esc,money});}
 catch(error){return `<section class="section inner"><h1>Solicitudes</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="refresh-requests">Volver a intentar</button></section>`;}
}
function openRequestCreation(id,brandId){const order=buyerOrder(id);if(!order)return notify('No encontramos este pedido en tu cuenta.');modal(requestCreatePage({order,brandId,esc,money}),'support-dialog request-dialog');$('#modal').dataset.orderId=id;}
const authRoutes = ['ingresar-usuario', 'ingresar-emprendedor', 'registro-usuario', 'registro-emprendedor','ingresar-outfit','registro-outfit'];
const sessionHome = () => profileHome(session?.role);
function renderNav() {
  document.querySelectorAll('a.wordmark').forEach(link=>link.setAttribute('href',session ? `#${sessionHome()}` : '#inicio'));
  const isPublic = view === 'inicio' || view === 'encuentra-outfit' || authRoutes.includes(view);
  const isUser = session?.role === 'usuario';
  document.body.classList.toggle('is-public', isPublic);
  $('#public-access').hidden = !!session;
  $('#public-access').innerHTML = `<button class="icon-button notification-bell public-notification-bell" data-action="public-notifications" title="Notificaciones y sonido" aria-label="Abrir notificaciones y sonido" aria-haspopup="dialog">${icon('bell')}<span>Notificaciones</span></button>`+accessControls();
  $('#account-controls').hidden = !session;
  let noticeCount=null;
  if(session)try{const data=notificationData();noticeCount=data.events.filter(e=>!Object.hasOwn(data.read,e.id)).length;}catch{}
  $('#account-controls').innerHTML = session ? `<button class="icon-button notification-bell ${noticeCount?'has-unread':''}" id="notifications-button" data-route="notificaciones" title="Notificaciones" aria-label="${noticeCount===null?'Abrir notificaciones, lectura no disponible':'Abrir notificaciones, '+noticeCount+' sin leer'}" ${view==='notificaciones'?'aria-current="page"':''}>${icon('bell')}${noticeCount===null?'<span class="notification-count" aria-hidden="true">!</span>':noticeCount?`<span class="notification-count" aria-hidden="true">${noticeCount>99?'99+':noticeCount}</span>`:''}</button>`+accountMenu({ session, esc }) : '';
  $('#demo-actions').hidden = !isUser || isPublic;
  $('#mobile-nav').hidden = !session || isPublic;
  renderAssistantWidget();
  const links = isPublic ? null : session ? (isUser ? userNavigation : entrepreneurNavigation) : navigation;
  const activeView=session?.role==='emprendedor'&&['novedades','crear-novedad','editar-novedad'].includes(view)?'mi-marca':['registrar-producto','editar-producto'].includes(view)?'productos':view==='coleccion'?'marcas':view;
  $('#desktop-nav').innerHTML = isPublic ? publicNavigation() : links.map(([id,label]) => `<a class="${activeView === id ? 'active' : ''}" href="#${id}" ${activeView === id ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  const mobileLinks = isUser ? userNavigation : entrepreneurNavigation;
  $('#mobile-nav').innerHTML = mobileLinks.map(([id,label,glyph]) => `<a href="#${id}" class="${activeView === id ? 'active' : ''}" ${activeView === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></a>`).join('');
  $('#favorites-button').innerHTML = icon('heart');
  const count = state.cart.reduce((s,x) => s+x.qty,0);
  $('#cart-button').innerHTML = icon('bag') + (count ? `<span class="badge">${count}</span>` : '');
  $('#cart-button').setAttribute('aria-label', `Abrir carrito, ${count} ${count === 1 ? 'prenda' : 'prendas'}`);
}
function home() {
  return renderPublicHome({ icon, card, products, brands, occasions, esc });
}
function saveDraft(next) {
  try { draftStore.write(next);draft=next;journeyError='';return true; }
  catch(error) {journeyError=error.message;notify(error.message);return false;}
}
function startJourney(occasion) {
  if(session) {resetCreatorHistory();pendingCreatorOccasion=occasion||null;if(occasion){const normalized=reconcileStyles(preferences,occasion);preferences={...normalized.answers,styleNotice:styleChangeNotice(normalized.removed)};}currentLook=null;editingLookId=null;return route('outfits');}
  const next=draft || draftStore.start();
  if(occasion) {const normalized=reconcileStyles(next.answers,occasion);next.answers=normalized.answers;next.styleNotice=styleChangeNotice(normalized.removed);next.step=1;next.phase='questions';next.productIds=[];next.history=[];next.historyNotice='';}
  if(saveDraft(next)) route('encuentra-outfit');
}
function journeyResult() {
  if(draft.productIds.length) {
    try {const last=draft.history?.[draft.history.length-1];return last&&JSON.stringify(last.ids)===JSON.stringify(draft.productIds)?restoreLookSnapshot(last,products).result:resolveFlowCombination(products,draft.answers,draft.productIds,draft.alternative===true);}catch(error){return {valid:false,items:[],answers:draft.answers,error:'Esta propuesta ya no está disponible. '+error.message};}
  }
  const result=recommendForFlow(products,draft.answers);
  if(result.valid) saveDraft({...draft,productIds:result.items.map(p=>p.id),alternative:!!result.alternative,alternativeAccepted:false,noMatch:false,history:appendLookHistory([],result,draft.variant||0)});
  return result;
}
function journeyView() {
  if(!draft) {
    const next=draftStore.start();
    if(!saveDraft(next)) return `<section class="section inner"><h1>No pudimos iniciar el recorrido.</h1><p role="alert">${esc(journeyError)}</p><button class="btn" data-action="start-outfit">Volver a intentar</button></section>`;
  }
  return draft.phase==='result' ? previewPage({draft,result:journeyResult(),session,visual,styles,money,esc,error:journeyError}) : questionPage({draft,products,styles,esc,money,error:journeyError});
}
function updateJourneyAnswers(form) {
  const data=new FormData(form), answers={...draft.answers};
  for(const [key,value] of data) if(key!=='styles' && Object.hasOwn(answers,key)) answers[key]=String(value);
  if(form.querySelector('[name="styles"]')) {answers.styles=data.getAll('styles').map(String);answers.style=answers.styles[0]||'';}
  if(answers.occasion!==draft.answers.occasion){const normalized=reconcileStyles(answers);return {...draft,answers:normalized.answers,styleNotice:styleChangeNotice(normalized.removed),productIds:[],history:[],historyNotice:'',alternative:false,alternativeAccepted:false};}
  return {...draft,answers,styleNotice:form.querySelector('[name="styles"]:checked')?'':draft.styleNotice||''};
}
function syncJourneyBudget(form) {
  const value=form.elements.budget.value, valid=value!=='' && Number.isFinite(Number(value)) && Number(value)>=0;
  form.querySelectorAll('[data-action="journey-budget"]').forEach(button=>button.setAttribute('aria-pressed',String(value===''?button.dataset.value==='':button.dataset.value!==''&&Number(value)===Number(button.dataset.value))));
  const text=value===''?'Buscaremos sin un presupuesto máximo.':valid?`Máximo para tus prendas: ${money(Number(value))}`:'Escribe un presupuesto válido o elige Sin límite.';
  $('#budget-selection-summary').textContent=text;
  const recap=form.querySelector('.budget-recap .answers-band > div:last-child dd');if(recap)recap.textContent=value===''?'Sin límite':valid?money(Number(value)):'Revisar monto';
}
function advanceJourney(form,skipBudget=false) {
  const next=updateJourneyAnswers(form);
  if(skipBudget) next.answers.budget='';
  try {
    if(!skipBudget && form.elements.budget?.validity.badInput) throw new Error('Escribe un presupuesto válido o elige Sin límite.');
    validateAnswers(next.answers,next.step);
    if(next.step<3) {next.step++;next.phase='questions';next.productIds=[];next.history=[];next.historyNotice='';}
    else {
      refreshCatalog();const result=recommendForFlow(products,next.answers);
      next.phase='result';next.productIds=result.items.map(p=>p.id);
      next.alternative=!!result.alternative;next.alternativeAccepted=false;
      next.answers=validateAnswers(next.answers);
      // Empty IDs are a legitimate no-match result, with answers available for adjustment.
      next.noMatch=!result.valid;next.history=result.valid?appendLookHistory([],result,0):[];next.historyNotice='';next.variant=0;
    }
    if(saveDraft(next)) {render();window.scrollTo(0,0);$('#main').focus();}
  } catch(error) {
    journeyError=[error.message,...Object.values(error.fields||{})].join(' ');
    const hint=$('#journey-error');hint.textContent=journeyError;hint.hidden=false;hint.focus();
    Object.keys(error.fields||{}).forEach(name=>form.querySelector(`[name="${name}"]`)?.setAttribute('aria-invalid','true'));
  }
}
function completeJourney() {
  if(!requireUser()) return;
  try {
    refreshCatalog();loadState();
    const applied=applyPendingOutfit(state,draft,products);
    // Commit outfit and its receipt together. Do not clear the draft on a failed write.
    if(!applied.alreadySaved) {try{localStorage.setItem(stateKey(),JSON.stringify(applied.state));}catch{throw new Error('No pudimos guardar tu outfit. Comprueba el almacenamiento del navegador; tus respuestas se conservan.');}}
    state=applied.state;storageIssue=false;
    try {draftStore.clear();draft=null;}catch(error){notify(error.message);}
    journeyError='';route('mis-outfits');notify(applied.alreadySaved?'Este outfit ya está en Mis outfits.':'Tu outfit se guardó en Mis outfits.');
  } catch(error) {
    journeyError=error.name==='QuotaExceededError'?'No pudimos guardar tu outfit. El almacenamiento está lleno; tus respuestas se conservan.':error.message;
    if(view==='encuentra-outfit') render(); else route('encuentra-outfit');
    notify(journeyError);
  }
}
const savedHelpers=()=>({esc,visual,money,occasionLabels:occasions,pool:products,heading,empty});
function savedOutfitsView(){return savedPage({state,...savedHelpers()});}

function categoryFilterOptions() {
  const { options, value } = catalogCategoryState(products, filters);
  filters.type = value;
  return `<option value="all">Todas las categorías</option>${Object.entries(options).map(([id,label]) => `<option value="${esc(id)}" ${value === id ? 'selected' : ''}>${esc(label)}</option>`).join('')}`;
}
function catalog() {
  const collection=view==='coleccion',brand=brandFor(collectionBrandId);if(collection&&!brand)return collectionHeader({});if(collection)filters.brand=collectionBrandId;
  const options = (list, selected) => Object.entries(list).map(([id,label]) => `<option value="${esc(id)}" ${selected === id ? 'selected' : ''}>${esc(label)}</option>`).join('');
  const visibleStyles = Object.fromEntries(Object.entries(styles).filter(([id]) => products.some(p => p.styles.includes(id))));
  return `<section class="section inner catalog-page buyer-page ${collection?'collection-page':''}">${collection?collectionHeader({brand,products,followed:state.followedBrands.includes(brand.id),esc,visual,icon}):heading('ELIGE LO QUE VA CONTIGO','Encuentra tu próximo favorito.','Moda femenina de marcas peruanas, para combinar a tu manera.')}
    ${catalogIssue ? `<p class="form-error" role="alert">${esc(catalogIssue)}</p>` : ''}
    <div class="catalog-toolbar"><label class="search-field">${icon('search')}<input id="search" type="search" placeholder="Busca prendas, estilos o marcas" aria-label="Buscar prendas o marcas" value="${esc(filters.query)}"></label>
      <label class="select-field" ${collection?'hidden':''}>Marca<select id="brand-filter">${options({all:'Todas las marcas',...Object.fromEntries(brands.map(b => [b.id,b.name]))},filters.brand)}</select></label>
      <label class="select-field">Categoría<select id="category-filter">${categoryFilterOptions()}</select></label>
      <label class="select-field">Estilo<select id="style-filter">${options({all:'Todos los estilos',...visibleStyles},filters.style)}</select></label>
      <fieldset class="price-filter"><legend>Precio (S/)</legend><label><span class="price-input-label">Precio mínimo</span><input id="min-price" type="number" min="0" step="0.01" placeholder="Mínimo" value="${esc(filters.minPrice)}" aria-describedby="price-error"></label><label><span class="price-input-label">Precio máximo</span><input id="max-price" type="number" min="0" step="0.01" placeholder="Máximo" value="${esc(filters.maxPrice)}" aria-describedby="price-error"></label></fieldset>
    </div>${extraFilters({products:collection?products.filter(p=>p.brand===collectionBrandId):products,filters,occasions,esc})}<p id="price-error" class="form-error" role="alert" hidden></p><div class="catalog-results"><p class="result-count" id="result-count" role="status" aria-live="polite"></p><button class="text-link" data-action="clear-filters">Limpiar filtros</button></div><div class="product-grid" id="catalog-grid"></div>${collection?collectionNews(brand.id):''}</section>`;
}
function updateCatalog() {
  const { items: list, error } = filterCatalog(products, brands, filters);
  const activeExtras=['size','color','occasion','availability'].filter(key=>filters[key]&&filters[key]!=='all').length;
  const extraSummary=$('.catalog-extra summary');if(extraSummary)extraSummary.textContent='Más filtros'+(activeExtras?' · '+activeExtras+' activos':'');
  $('#price-error').textContent = error || ''; $('#price-error').hidden = !error;
  for(const id of ['min-price','max-price']) $('#'+id).setAttribute('aria-invalid',String(!!error));
  $('#result-count').textContent = error ? 'Revisa el rango de precio.' : `${list.length} ${list.length === 1 ? 'prenda' : 'prendas'}`;
  $('#catalog-grid').innerHTML = list.length ? list.map(card).join('') : `<div class="wide">${empty(error ? 'Revisa los precios indicados.' : 'No encontramos prendas con esos filtros.',error || 'Prueba otra búsqueda, amplía el rango de precio o limpia los filtros.','','explorar','search')}<button class="text-link" data-action="clear-filters">Ver todas las prendas</button></div>`;
}
function outfitView() {
  recoverCreatorHistory();
  return creatorPage({history:lookHistory,historyNotice:lookHistoryNotice,preferences,result:currentLook,accepted:lookAccepted,editingName:editingLookId?(state.looks.find(l=>l.id===editingLookId)?.name||'Mi outfit guardado'):'',esc,money,visual,styles,occasions});
}
function syncCreatorOccasion(form) {
  resetCreatorHistory();
  const values={...preferences,...Object.fromEntries(new FormData(form)),styles:new FormData(form).getAll('styles')};
  const normalized=reconcileStyles(values);
  preferences={...normalized.answers,styleNotice:styleChangeNotice(normalized.removed),variant:0};
  currentLook=null;lookAccepted=false;
  const summary=form.closest('.creator-preferences').querySelector('summary>span:nth-child(2)');
  summary.textContent=`${occasions[preferences.occasion]||'Elegir ocasión'} · Ropa ${preferences.clothingSize||'—'} · Calzado ${preferences.shoeSize||'—'}`;
  form.querySelector('.creator-styles').innerHTML=creatorStyles({...preferences,occasionLabel:occasions[preferences.occasion]},styles,esc);
  const notice=form.querySelector('#creator-style-notice');notice.textContent=preferences.styleNotice;notice.hidden=!preferences.styleNotice;
  form.querySelector('[type="submit"]').disabled=!selectedStyleIds(preferences).length;
  form.querySelector('#creator-error').textContent='';
  $('.creator-output').innerHTML='<p class="notice" role="status">Revisa los estilos para esta ocasión y pulsa Crear mi outfit. Conservamos tus tallas y presupuesto.</p>';
}
function resetCreatorHistory() {
  lookHistory=[];lookHistoryLoaded=true;lookHistoryNotice='';
  if(session?.role==='usuario')try{lookHistoryStore.clear();}catch(error){notify(error.message);}
}
function persistCreatorHistory() {try{lookHistoryStore.write(lookHistory,editingLookId);}catch(error){lookHistoryNotice=error.message;notify(error.message);}}
function recoverCreatorHistory() {
  if(!lookHistoryLoaded){lookHistoryLoaded=true;try{
    const saved=lookHistoryStore.read(),last=saved?.history?.[saved.history.length-1];
    if(last&&saved.preferencesRevision===(session?.account.preferencesRevision||0)&&(!saved.editingLookId||state.looks.some(l=>l.id===saved.editingLookId))&&(saved.editingLookId||answerKey(last.answers)===answerKey(preferences))){lookHistory=saved.history;editingLookId=saved.editingLookId;preferences={...preferences,...last.answers,variant:last.variant};}
  }catch(error){lookHistoryNotice=error.message;}}
  if(!currentLook&&lookHistory.length){try{const restored=restoreLookSnapshot(lookHistory[lookHistory.length-1],products);currentLook=restored.result;lookAccepted=false;if(restored.notice.includes('precios'))lookHistoryNotice=restored.notice;}catch(error){currentLook={valid:false,error:'Esta propuesta ya no está disponible. '+error.message};}}
}
function rememberLook(result,variant=0){if(result?.valid){lookHistory=appendLookHistory(lookHistory,result,variant);lookHistoryLoaded=true;lookHistoryNotice='';persistCreatorHistory();}}
function favoritesView(){return favoritesPage({state,tab:favoritesTab,card,...savedHelpers()});}

function brandsView() {
  return brandsPage({ brands, esc, icon, heading });
}
function ordersView() {
  syncBuyerOrders();return userOrdersPage({orders:state.orders,esc,money,icon,brandName:id=>brandFor(id)?.name});
}
function orderDetailModal(id) {
  syncBuyerOrders();
  const order=state.orders.find(order=>order.id===id);
  if(!order)return notify('No encontramos ese pedido en tu cuenta.');
  modal(userOrderDetail({order,esc,money,icon,brandName:id=>brandFor(id)?.name}),'tracking-modal');
  $('#modal').dataset.orderId=id;
}
function cancelAssistantReplyTimer(){clearTimeout(assistantReplyTimer);assistantReplyTimer=null;assistantScheduledId=null;}
function ensureAssistant(){
 const actor=assistantActor();
 if(assistantOwner!==actor||!assistantChat){cancelAssistantReplyTimer();assistantOwner=actor;assistantInput='';assistantResetPending=false;assistantMenuOpen=false;assistantNotice='';try{assistantChat=assistantStore.read()||initialChat(session?.account.profile);}catch(error){assistantChat=initialChat(session?.account.profile);assistantNotice=error.message;}}
 scheduleAssistantReply();return assistantChat;
}
function assistantViewArgs(){
 const chat=ensureAssistant();let result=null;
 try{if(catalogIssue)throw Error(catalogIssue);result=assistantRecommendation(products,chat.context);}catch(error){assistantNotice=error.message;}
 return {chat,result,notice:assistantNotice,resetPending:assistantResetPending,input:assistantInput,esc,icon,money,visual,styles,brandName:id=>brandFor(id)?.name};
}
function assistantView(){return assistantPage(assistantViewArgs());}
function assistantWidgetAvailable(){return session?.role!=='emprendedor'&&view!=='asistente'&&view!=='encuentra-outfit'&&!authRoutes.includes(view);}
function updateAssistantViewport(){
 const vv=window.visualViewport,height=vv?.height||window.innerHeight,bottom=Math.max(0,window.innerHeight-height-(vv?.offsetTop||0));
 const host=$('#assistant-widget-host');host.style.setProperty('--assistant-viewport-height',height+'px');host.style.setProperty('--assistant-keyboard-bottom',bottom+'px');host.classList.toggle('assistant-keyboard-open',height<window.innerHeight*.78);
}
function renderAssistantWidget(){
 const launcher=$('#style-assistant-launcher'),host=$('#assistant-widget-host'),available=assistantWidgetAvailable();
 if(!available){assistantWidgetOpen=false;assistantMenuOpen=false;}
 launcher.hidden=!available;launcher.dataset.signedIn=String(!!session);launcher.setAttribute('aria-expanded',String(assistantWidgetOpen));launcher.setAttribute('aria-label',assistantWidgetOpen?'Minimizar asistente de estilo':'Abrir asistente de estilo');launcher.innerHTML=icon(assistantWidgetOpen?'close':'message')+'<span>Asistente de estilo</span>';
 host.innerHTML=assistantWidgetOpen?assistantWidget({...assistantViewArgs(),signedIn:!!session,menuOpen:assistantMenuOpen}):'';
 updateAssistantViewport();if(assistantWidgetOpen)focusAssistant();
}
function paintAssistant(reply=false){
 if(view==='asistente')$('#main').innerHTML=assistantView();else renderAssistantWidget();
 focusAssistant(reply);
}
function saveAssistant(next){assistantChat=next;assistantNotice='';try{assistantStore.write(next);}catch(error){assistantNotice=error.message;}}
function focusAssistant(reply=false){
 const stream=$('#assistant-stream');if(stream)stream.scrollTop=stream.scrollHeight;
 if(reply){$('#assistant-message')?.focus({preventScroll:true});const last=assistantChat?.messages.filter(m=>m.role==='assistant').slice(-1)[0];const status=$('#assistant-reply-status');if(status&&!assistantChat.pending&&last)status.textContent=last.text;}
}
function scheduleAssistantReply(){
 const pending=assistantChat?.pending;if(!pending){cancelAssistantReplyTimer();return;}
 if(assistantScheduledId===pending.id)return;
 cancelAssistantReplyTimer();assistantScheduledId=pending.id;const actor=assistantOwner;
 assistantReplyTimer=setTimeout(()=>{
  assistantReplyTimer=null;assistantScheduledId=null;
  if(actor!==assistantActor()||actor!==assistantOwner||assistantChat?.pending?.id!==pending.id)return;
  const focused=!!document.activeElement?.closest('.assistant-conversation');
  try{const next=completeAssistantReply(assistantChat,pending.id,session?.account.profile);if(next===assistantChat){scheduleAssistantReply();return;}saveAssistant(next);}catch(error){assistantNotice=error.message;delete assistantChat.pending;try{assistantStore.write(assistantChat);}catch{}}
  paintAssistant(focused);
 },Math.max(0,pending.dueAt-Date.now()));
}
function sendAssistantMessage(text){
 try{const next=beginAssistantReply(ensureAssistant(),text,session?.account.profile);saveAssistant(next);assistantInput='';assistantResetPending=false;assistantMenuOpen=false;scheduleAssistantReply();paintAssistant(true);}
 catch(error){const hint=$('#assistant-message-error');if(hint){hint.textContent=error.message;hint.focus();}}
}
function closeAssistantWidget(returnFocus=true){assistantWidgetOpen=false;assistantMenuOpen=false;assistantResetPending=false;renderAssistantWidget();if(returnFocus)$('#style-assistant-launcher')?.focus({preventScroll:true});}
function openFullAssistant(){assistantMenuOpen=false;assistantWidgetOpen=false;renderAssistantWidget();route('asistente');}
function openAssistantOutfit(){
 try{
  if(ensureAssistant().pending)throw Error('Espera la respuesta para revisar tu outfit.');
  refreshCatalog();if(catalogIssue)throw Error(catalogIssue);
  const result=assistantRecommendation(products,ensureAssistant().context);
  if(!result?.valid)throw Error('Completa tus tallas o ajusta tus preferencias para encontrar una combinación disponible.');
  if(session?.role==='usuario'){
   resetCreatorHistory();preferences={...result.answers,variant:0,source:'marketplace'};editingLookId=null;lookAccepted=false;currentLook=result;rememberLook(result,0);route('outfits');
  }else if(!session){
   const next={...draftStore.start(),step:3,phase:'result',answers:result.answers,productIds:result.items.map(p=>p.id),alternative:false,alternativeAccepted:false,history:appendLookHistory([],result,0)};
   if(saveDraft(next))route('encuentra-outfit');
  }
 }catch(error){assistantNotice=error.message;render();$('.assistant-notice')?.scrollIntoView({block:'center'});}
}
function render() {
  const pages = { inicio:home, explorar:catalog, outfits:outfitView, 'mis-outfits':savedOutfitsView, 'encuentra-outfit':journeyView, favoritos:favoritesView, marcas:brandsView,coleccion:catalog, pedidos:ordersView,solicitudes:requestsView,mensajes:messagesView,notificaciones:notificationsView,novedades:newsView,ayuda:()=>helpPage({id:helpId,role:session?.role,filters:helpFilters,esc,icon}),
    usuario: () => userHome({ account: session.account, state, esc, icon,products,card,visual,money }),
    emprendedor: merchantHomeView,
    asistente: assistantView,
    perfil: () => userProfilePage({ account: session.account, esc, icon }),
    ...Object.fromEntries(entrepreneurRoutes.filter(id => id !== 'emprendedor').map(section => [section, () => ['crear-novedad','editar-novedad'].includes(section)?newsEditView():section==='editar-producto'?editProductView():section === 'ventas' ? salesView() : section==='productos'?inventoryView():merchantCatalogPage({ section, brand: ownBrand(), products, esc, icon, card,archivedBrands:archivedBrands.filter(b=>b.ownerId===session?.account.id) })])),
    ...Object.fromEntries(authRoutes.map(id => [id, () => { const [mode, profile] = id.split('-'); return accessPage({ mode, role:profile==='outfit'?'usuario':profile, icon, pendingId:profile==='outfit'?draft?.id:null }); }])),
  };
  $('#main').innerHTML = (pages[view] || home)();
  if(view==='asistente')focusAssistant();
  if(view==='ayuda')initializeHelp($('#help-center'),helpFilters,esc);
  if(view==='mensajes')initializeMessageForm();
  initializeNewsEditor($('#news-editor-form'),{reload:()=>render()});
  if(newsNotice&&$('#news-editor-status')){$('#news-editor-status').textContent=newsNotice;newsNotice='';}
  if(view==='perfil')initializeProfile($('#profile-form'),{reload:()=>{session=auth.getSession();if(session?.role==='usuario')render();else route(session?sessionHome():'inicio');}});
  const saveButton=$('#main [data-action="save-look"]');
  if(saveButton&&editingLookId)saveButton.innerHTML=`${icon('heart')} Guardar cambios`;
  $('#main').classList.toggle('public-home', view === 'inicio');
  renderNav();
  document.title = `${({asistente:'Asistente de estilo',ayuda:'Ayuda e información de uso',inicio:'Tu estilo, tu historia','mis-outfits':'Mis outfits','encuentra-outfit':'Encuentra tu outfit',explorar:'Explorar',coleccion:'Colección de marca',outfits:'Crea tu outfit',favoritos:'Favoritos',marcas:'Marcas locales',pedidos:'Pedidos',usuario:'Mi espacio',emprendedor:'Mi negocio',perfil:'Mi perfil',novedades:'Novedades','crear-novedad':'Crear novedad','editar-novedad':'Editar novedad','mi-marca':'Mi marca',productos:'Productos','registrar-producto':'Registrar producto','editar-producto':'Editar producto',ventas:'Ventas',solicitudes:'Solicitudes',mensajes:'Mensajes del pedido',notificaciones:'Notificaciones'})[view] || (view.startsWith('registro') ? 'Crea tu cuenta' : 'Inicia sesión')} · Outfitly`;
  if (view === 'explorar'||view==='coleccion') updateCatalog();
  initializePublicationEditor($('#main #publication-form'),ownBrand()?.name,{draftStore:publicationDrafts,brand:ownBrand()});
  const editForm=$('#main #edit-product-form');
  if(editForm)initializePublicationEditor(editForm,ownBrand()?.name,{product:marketplace.inventory().products.find(p=>p.id===editForm.dataset.id),brand:ownBrand()});
}
function newsError(error){return `<section class="section inner news-page"><h1>No pudimos abrir las novedades</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="news-refresh">Volver a intentar</button><a class="text-link" href="#marcas">Ver marcas →</a></section>`;}
function collectionNews(brandId){try{return brandNewsSection({records:brandNews.publicNews(),brandId,esc});}catch(error){return `<p class="form-error" role="alert">${esc(error.message)}</p>`;}}
function newsView(){
 const actor=session?.account.id+':'+session?.role;if(newsActor!==actor){newsFilters={};newsActor=actor;}
 try{
  if(selectedNewsId)return newsDetail({record:brandNews.publicNews().find(n=>n.id===selectedNewsId),esc,money});
  return session?.role==='emprendedor'&&newsFilters.public?'<section class="section inner"><button class="text-link" data-action="news-manage">Gestionar novedades de mi marca →</button></section>'+newsPage({records:brandNews.publicNews(),filters:newsFilters,esc}):session?.role==='emprendedor'?newsPage({merchant:true,...brandNews.manager(),esc,filters:newsFilters}):newsPage({records:brandNews.publicNews(),filters:newsFilters,followed:state.followedBrands,signedIn:session?.role==='usuario',esc});
 }catch(error){return newsError(error);}
}
function newsEditView(){try{return newsEditorPage({...brandNews.editor(newsEditId),intentId:'news-form-'+crypto.randomUUID(),esc});}catch(error){return newsError(error);}}
function submitNews(form,data,status){
 form.querySelectorAll('.field-error,#news-editor-error').forEach(el=>el.hidden=true);form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
 try{
  const result=brandNews.save({brandId:form.dataset.brand,title:data.get('title'),body:data.get('body'),type:data.get('type'),productIds:data.getAll('productIds'),coverProductId:data.get('coverProductId'),status:status==='published'?'published':'draft'},{id:form.dataset.id||null,expectedRevision:Number(form.dataset.revision),ownerId:form.dataset.owner,intentId:form.dataset.intent});
  finishNewsEdit(form);newsEditId=result.id;newsNotice=result.status==='published'?'Tu novedad está publicada.':'Borrador guardado. Solo tú puedes verlo.';
  history.replaceState(null,'','#editar-novedad/'+result.id);view='editar-novedad';render();$('#news-editor-status').setAttribute('tabindex','-1');$('#news-editor-status').focus({preventScroll:true});notify(result.status==='published'?'Novedad publicada.':'Borrador guardado.');
 }catch(error){const summary=$('#news-editor-error');summary.textContent=error.message;summary.hidden=false;for(const [field,message] of Object.entries(error.fields||{})){const input=form.querySelector(`[name="${field}"]`),hint=document.getElementById('news-'+field+'-error');if(input)input.setAttribute('aria-invalid','true');if(hint){hint.textContent=message;hint.hidden=false;}}const target=form.querySelector('[aria-invalid="true"]')||summary;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
}
function editProductView() {
  try{const inventory=marketplace.inventory();return editProductPage({product:inventory.products.find(p=>p.id===editProductId),brand:inventory.brand,esc,icon});}
  catch(error){return `<section class="section inner product-edit-page"><a class="text-link" href="#productos">Volver a Productos</a><h1>No pudimos abrir el producto</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="reload-edit-product">Volver a intentar</button></section>`;}
}
function merchantHomeView() {
  try{return entrepreneurHome({account:session.account,dashboard:marketplace.dashboard(),esc,icon,money,visual});}
  catch(error){return `<section class="section inner"><h1>Mi negocio</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="dashboard-refresh">Volver a intentar</button></section>`;}
}
function salesView() {
  if(salesFilterOwner!==session?.account.id){salesFilters={query:'',period:'all'};salesFilterOwner=session?.account.id;}
  try{return merchantSalesPage({sales:marketplace.sales(),esc,icon,money,filters:salesFilters});}
  catch(error){return `<section class="section inner"><h1>Ventas</h1><p class="form-error" role="alert">${esc(error.message)}</p></section>`;}
}
function inventoryView() {
  try{
    const inventory=marketplace.inventory(),context=session.account.id+':'+(inventory.brand?.id||'none');
    if(inventoryOwner!==context){inventoryFilters=emptyInventoryFilters();inventoryOwner=context;}
    const facets=inventorySelection({...inventory,filters:inventoryFilters});
    if(inventoryFilters.category!=='all'&&!facets.categories.includes(inventoryFilters.category))inventoryFilters.category='all';
    if(inventoryFilters.size!=='all'&&!facets.sizes.includes(inventoryFilters.size))inventoryFilters.size='all';
    return inventoryPage({inventory,filters:inventoryFilters,esc,icon,money});
  }
  catch(error){return `<section class="section inner merchant-inventory"><h1>Productos</h1><p class="form-error" role="alert">${esc(error.message)}</p><button class="btn secondary" data-action="inventory-refresh">Volver a intentar</button></section>`;}
}
function updateInventoryFilters(readForm=true) {
  if(view!=='productos'||session?.role!=='emprendedor')return;
  try {
    const form=$('#merchant-inventory-filters'),inventory=marketplace.inventory();
    if(readForm&&form){
      const data=new FormData(form);
      inventoryFilters={...inventoryFilters,...Object.fromEntries(data),query:String(data.get('query')||'').slice(0,100),page:1};
      for(const name of ['minPrice','maxPrice'])if(form.elements.namedItem(name).validity.badInput)inventoryFilters[name]='invalid';
    }
    let selection=inventorySelection({...inventory,filters:inventoryFilters});
    for(const [field,values] of [['category',selection.categories],['size',selection.sizes]]){
      if(inventoryFilters[field]!=='all'&&!values.includes(inventoryFilters[field]))inventoryFilters[field]='all';
      const control=form.elements.namedItem(field),labels=field==='category'?catalogCategories:null;
      control.innerHTML=`<option value="all">Todas</option>`+values.map(value=>`<option value="${esc(value)}">${esc(labels?.[value]||value)}</option>`).join('');
      control.value=inventoryFilters[field];
    }
    selection=inventorySelection({...inventory,filters:inventoryFilters});
    $('#inventory-results').innerHTML=inventoryResults({inventory,filters:inventoryFilters,esc,icon,money});
    const filterToggle=$('[data-action="inventory-toggle-filters"]');
    if(filterToggle)filterToggle.textContent=(inventoryFilters.expanded?'Ocultar filtros':'Filtros')+(inventoryFilterCount(inventoryFilters)?' ('+inventoryFilterCount(inventoryFilters)+')':'');
    $('#inventory-result-count').textContent=`${selection.matches.length} de ${selection.own.length} productos`;
    const hint=$('#inventory-filter-error');hint.textContent=Object.values(selection.errors).join(' ');
    for(const name of ['minPrice','maxPrice']){const input=form.elements.namedItem(name);if(selection.errors[name]){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','inventory-filter-error');}else{input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');}}
    document.querySelectorAll('[data-action="inventory-layout"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.id===inventoryFilters.layout)));
  }catch(error){notify(error.message);}
}
function route(id) { if (location.hash === '#' + id) onRoute(); else location.hash = id; }
function scrollToSection(id, smooth = false) {
  const section = document.getElementById(id);
  if (!section) return;
  section.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto', block: 'start' });
}
function onRoute() {
  rememberMessageDraft();
  const wanted = location.hash.slice(1);
  const newsForm=$('#news-editor-form');
  if(newsForm&&session?.role==='emprendedor'&&session?.account.id===newsForm.dataset.owner&&wanted!==(newsForm.dataset.id?'editar-novedad/'+newsForm.dataset.id:'crear-novedad')&&newsHasChanges(newsForm)){history.replaceState(null,'','#'+(newsForm.dataset.id?'editar-novedad/'+newsForm.dataset.id:'crear-novedad'));requestNewsLeave(newsForm,()=>route(wanted));return;}
  const profileForm=$('#profile-form');
  if(profileForm&&session?.role==='usuario'&&session?.account.id===profileForm.dataset.owner&&wanted!=='perfil'&&profileHasChanges(profileForm)){
    history.replaceState(null,'','#perfil');requestProfileLeave(profileForm,()=>route(wanted));return;
  }
  const messageParts=wanted.split('/');selectedMessage=messageParts[0]==='mensajes'&&messageParts.length===3?{orderId:messageParts[1],brandId:messageParts[2]}:null;
  const editForm=$('#main #edit-product-form');
  if(editForm&&session?.role==='emprendedor'&&session?.account.id===editForm.dataset.owner&&wanted!=='editar-producto/'+editForm.dataset.id&&registrationHasChanges(editForm)){
    history.replaceState(null,'','#editar-producto/'+editForm.dataset.id);
    requestRegistrationLeave(editForm,()=>route(wanted));return;
  }
  refreshCatalog();
  newsEditId=wanted.startsWith('editar-novedad/')?wanted.slice('editar-novedad/'.length):null;
  helpId=wanted.startsWith('ayuda/')?wanted.slice(6):null;
  selectedNewsId=wanted.startsWith('novedades/')?wanted.slice('novedades/'.length):null;
  editProductId=wanted.startsWith('editar-producto/')?wanted.slice(16):null;
  collectionBrandId=wanted.startsWith('marca/')?wanted.slice(6):null;
  view = wanted.startsWith('ayuda/')?'ayuda':wanted.startsWith('novedades/')?'novedades':wanted.startsWith('editar-novedad/')?'editar-novedad':wanted.startsWith('mensajes/')?'mensajes':wanted.startsWith('editar-producto/')?'editar-producto':collectionBrandId?'coleccion':[...navigation.map(n => n[0]), ...protectedViews, ...authRoutes,'encuentra-outfit','novedades','ayuda','asistente'].includes(wanted) ? wanted : 'inicio';
  if(['ingresar-outfit','registro-outfit'].includes(view)) {
    if(!draft || draft.phase!=='result' || !journeyResult().valid) { location.replace('#encuentra-outfit');return; }
    if(journeyResult().alternative && draft.alternativeAccepted!==true) {journeyError='Revisa y acepta los cambios de estilo antes de continuar.';location.replace('#encuentra-outfit');return;}
    if(session?.role==='usuario') { completeJourney();return; }
  }
  const access = routeAccess(wanted==='closet' ? wanted : view, session);
  if (!access.allowed) {
    location.replace('#' + access.redirect);
    if (access.message) notify(access.message);
    return;
  }
  if(view==='outfits'&&!currentLook&&!editingLookId){preferences=creatorDefaults(session?.account,state);if(pendingCreatorOccasion){const normalized=reconcileStyles(preferences,pendingCreatorOccasion);preferences={...normalized.answers,styleNotice:styleChangeNotice(normalized.removed)};pendingCreatorOccasion=null;}}
  if(view==='mensajes'){if(messageFilterActor!==messageActor()){messageFilters={};messageFilterActor=messageActor();}messageNotice='';readSelectedMessages();}
  // Retain the editing identity while navigating so saving again updates the same outfit.
  if ($('#modal').open) $('#modal').close();
  render();
  if (publicSections.includes(wanted) || wanted === 'main') scrollToSection(wanted);
  else { window.scrollTo(0,0); $('#main').focus({ preventScroll: true }); }
  if(view==='mensajes'&&selectedMessage){const stream=$('#message-stream');if(stream)stream.scrollTop=stream.scrollHeight;$('#conversation-title')?.focus({preventScroll:true});}
  if(view==='ventas'&&dashboardSaleId){const id=dashboardSaleId;dashboardSaleId=null;setSaleDetailOpen(id,true);const button=document.getElementById('sale-toggle-'+id);button?.scrollIntoView({block:'center'});button?.focus({preventScroll:true});}
}
function closeAccessMenus(returnFocus = false) {
  document.querySelectorAll('.access-disclosure').forEach(group => {
    const button = group.querySelector('button');
    if (returnFocus && button.getAttribute('aria-expanded') === 'true') button.focus();
    button.setAttribute('aria-expanded', 'false');
    group.querySelector('.access-options').hidden = true;
  });
}
function closeAccountMenu(returnFocus = false) {
  const button = $('#account-menu-button');
  if (!button) return;
  if (returnFocus && button.getAttribute('aria-expanded') === 'true') button.focus();
  button.setAttribute('aria-expanded', 'false');
  $('#account-menu').hidden = true;
}
function resetAccountContext() {
  cancelAssistantReplyTimer();assistantWidgetOpen=false;assistantMenuOpen=false;$('#assistant-widget-host').innerHTML='';
  assistantChat=null;assistantOwner=null;assistantInput='';assistantNotice='';assistantResetPending=false;
  lookHistory=[];lookHistoryLoaded=false;lookHistoryNotice='';
  pendingCreatorOccasion=null;
  helpFilters={query:'',audience:'todas'};
  checkoutDraft={};
  newsFilters={};newsActor=null;newsEditId=null;selectedNewsId=null;newsNotice='';
  notificationFilters={};notificationSnapshot=[];
  requestFilters={};requestFilterActor=null;selectedRequestId=null;
  messageFilters={};messageFilterActor=null;selectedMessage=null;messageNotice='';messageDrafts.reset();
  inventoryFilters=emptyInventoryFilters();inventoryOwner=null;
  dashboardSaleId=null;
  refreshCatalog();
  loadState();
  currentLook = null;
  editingLookId=null;
  filters = emptyFilters();
  preferences = creatorDefaults(session?.account,state);lookAccepted=false;favoritesTab='products';
}
function requireUser() {
  if (session?.role === 'usuario') return true;
  if ($('#modal').open) $('#modal').close();
  route(session ? sessionHome() : 'ingresar-usuario');
  notify(session ? 'Cambia a tu perfil de usuario para usar esta función.' : 'Ingresa como usuario para guardar tus prendas y outfits.');
  return false;
}
function showAuthError(form, error) {
  const summary = form.querySelector('#auth-error');
  summary.textContent = error.message || 'No pudimos completar el acceso. Inténtalo otra vez.';
  summary.hidden = false;
  for (const [field, message] of Object.entries(error.fields || {})) {
    const input = form.elements.namedItem(field);
    const hint = form.querySelector(`#${field}-error`);
    if (input && hint) { input.setAttribute('aria-invalid', 'true'); hint.textContent = message; hint.hidden = false; }
  }
  const invalid = form.querySelector('[aria-invalid="true"]');
  (invalid || summary).focus({ preventScroll: true });
  summary.scrollIntoView({ block: 'nearest' });
}
async function submitAuth(form, data) {
  if (form.dataset.busy === 'true') return;
  primeNotificationSound();
  form.dataset.busy = 'true';
  form.setAttribute('aria-busy', 'true');
  form.querySelectorAll('.field-error, #auth-error').forEach(el => { el.hidden = true; el.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  const button = form.querySelector('[type="submit"]');
  const progress = form.querySelector('#auth-progress');
  button.disabled = true;
  progress.textContent = form.dataset.mode === 'registro' ? 'Creando tu cuenta…' : 'Comprobando tus datos…';
  try {
    const values = { name: data.get('name'), email: data.get('email'), password: data.get('password'), ...(form.dataset.mode==='registro'?{confirmPassword:data.get('confirmPassword')}:{}) };
    session = await auth[form.dataset.mode === 'registro' ? 'register' : 'login'](values, form.dataset.role);
    if (form.dataset.mode === 'registro') {eventQueue.cuenta();recordWelcome('cuenta');}
    resetAccountContext();
    form.reset();
    if(form.dataset.intent && form.dataset.intent===draft?.id && session.role==='usuario') completeJourney();
    else route(sessionHome());
    notify(form.dataset.mode === 'registro' ? 'Tu cuenta está lista. ¡Te damos la bienvenida a Outfitly!' : 'Sesión iniciada. ¡Qué bueno verte de nuevo!');
    if(form.dataset.mode==='registro')void playNotificationSound('welcome');
  } catch (error) {
    if (form.isConnected) showAuthError(form, error);
  } finally {
    form.dataset.busy = 'false';
    form.removeAttribute('aria-busy');
    button.disabled = false;
    progress.textContent = '';
  }
}
function formProfileErrorClear(input){input.closest('fieldset')?.removeAttribute('aria-invalid');}
function submitProfile(form, data) {
  if (!requireUser()) return;
  form.querySelectorAll('.field-error, #profile-error').forEach(el => { el.hidden = true; el.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  try {
    session = auth.updateUserProfile({ name: data.get('name'), email: data.get('email'), city: data.get('city'), location:locationInput(data), phone: data.get('phone'), styles: data.getAll('styles'), occasions: data.getAll('occasions'), sizes: { top: data.get('topSize'), bottom: data.get('bottomSize'), shoes: data.get('shoesSize') }, weightKg: form.elements.weightKg.validity.badInput?'invalid':data.get('weightKg'), heightCm: form.elements.heightCm.validity.badInput?'invalid':data.get('heightCm'), budget:form.elements.budget.validity.badInput?'invalid':data.get('budget'), initialOccasion:data.get('initialOccasion') }, {accountId:form.dataset.owner,expectedRevision:Number(form.dataset.revision)});
    finishProfileEdit(form);
    preferences=creatorDefaults(session.account,state);
    currentLook=null;editingLookId=null;resetCreatorHistory();
    render();
    $('#profile-status').textContent = 'Tus cambios se guardaron correctamente.';
    $('#profile-status').setAttribute('tabindex','-1');
    $('#profile-status').focus({preventScroll:true});
    notify('Perfil actualizado.');
  } catch (error) {
    const summary = $('#profile-error');
    summary.textContent = error.message || 'No pudimos guardar tu perfil. Inténtalo otra vez.';
    summary.hidden = false;
    for (const [field, message] of Object.entries(error.fields || {})) {
      const input = form.querySelector(`[name="${field}"]`) || $(`#profile-${field}`);
      const hint = $(`#profile-${field}-error`);
      if (input) input.setAttribute('aria-invalid', 'true');
      if (hint) { hint.textContent = message; hint.hidden = false; }
    }
    const invalid=form.querySelector('[aria-invalid="true"]');
    const details=invalid?.closest('details');if(details)details.open=true;
    (invalid || summary).focus({ preventScroll: true });
    (invalid || summary).scrollIntoView({ block: 'center' });
  }
}
function modal(content, mode = '') { const d = $('#modal'); if (d.open) d.close(); delete d.dataset.orderId; d.className = mode; d.innerHTML = `<button class="modal-close icon-button" data-action="close-modal" aria-label="Cerrar">${icon('close')}</button>${content}`; d.showModal(); d.scrollTop=0; }
function productModal(id) {
  refreshCatalog();const p=findProduct(id)||state.favoriteSnapshots[id];if(!p)return notify('Esta publicación ya no está disponible.');
  detailProductId=id;detailSize='';detailColor=colorLabel(p);
  modal(productDetail({p:{...p,unavailable:!products.some(item=>item.id===id)},brand:brandFor(p.brand),visual,esc,money,favorite:state.favorites.includes(id),reviews:marketplace.productReviews(id)}),'product-dialog');
}
function updateProductSelection() {
  const form=$('#product-form');if(!form)return;
  const p=findProduct(form.dataset.id),data=new FormData(form);detailSize=String(data.get('size')||'');
  const color=String(data.get('color')||colorLabel(p));detailColor=color;
  form.querySelectorAll('[name=size]').forEach(input=>{const v=productVariants(p).find(v=>v.size===input.value&&v.color===color);input.disabled=!v?.stock;input.closest('label').classList.toggle('sold-out',!v?.stock);input.nextElementSibling.textContent=input.value+(v?.stock?'':' · agotada');if(input.disabled)input.checked=false;});
  detailSize=String(new FormData(form).get('size')||'');
  const hint=$('#product-availability');$('#product-error').textContent='';form.querySelector('[data-selected-color]').textContent=color;
  try {const v=selectedVariant(p,detailSize,data.get('color'));hint.textContent=unitLabel(v.stock)+' en talla '+v.size+' · '+v.color;form.querySelector('[type="submit"]').disabled=false;}
  catch(error){hint.textContent=!productVariants(p).some(v=>v.color===color&&v.stock>0)?'Este color está agotado. Elige otro color.':detailSize?error.message:'Elige tu talla para consultar las existencias.';form.querySelector('[type="submit"]').disabled=true;}
}

function addToCart(id, size, qty = 1, color) {
  const p = findProduct(id); let v;try{v=selectedVariant(p,size,color);}catch(error){notify(error.message);return false;} const error = cartAdditionError(p,size,state.cart,qty,v.color);
  if (error) { notify(error); return false; }
  const found = state.cart.find(x => x.id === id && x.size === size && (x.color??colorLabel(p))===v.color);
  if (found) found.qty += qty; else {state.cart.push({id,size,qty,variantId:v.id,color:v.color});}
  markCartChange();
  return true;
}
function rememberCheckout() {
  const form=$('#checkout-form');if(form){const data=new FormData(form);checkoutDraft={...Object.fromEntries(data),location:locationInput(data)};}
}
function cartModal() {
  rememberCheckout();refreshCatalog();
  modal(cartPage({cart:state.cart,pool:allProducts,brandName:id=>brandFor(id)?.name,esc,money,visual,icon}),'purchase-dialog');
}
function updateCart(index,patch) {
  refreshCatalog();
  try {
    const cart=changeCartLine(state.cart,allProducts,index,patch);
    if(commitAccount({...state,cart,cartIntent:'cart-'+crypto.randomUUID()})){
      const focus=document.activeElement?.dataset.cartField;cartModal();
      if(focus)$('#modal [data-cart-index="'+Math.min(index,cart.length-1)+'"][data-cart-field="'+focus+'"]')?.focus();
    }
  }catch(error){cartModal();const hint=$('#cart-error');if(hint){hint.textContent=error.message;hint.focus();}}
}
function checkout() {
  if(!state.cart.length)return cartModal();
  rememberCheckout();refreshCatalog();
  const checked=inspectCart(state.cart,allProducts);
  if(!checked.valid){cartModal();return notify('Revisa las tallas y existencias del carrito antes de continuar.');}
  if(!state.cartIntent)markCartChange();
  if(!persist())return notify('No pudimos preparar tu pedido. Comprueba el almacenamiento e inténtalo de nuevo.');
  modal(checkoutPage({draft:{name:session?.account.name||'',city:session?.account.profile?.city,location:session?.account.profile?.location,...checkoutDraft},summary:checked.summary,esc,money,brandName:id=>brandFor(id)?.name||'Marca local'}),'purchase-dialog');
}
function buyerOrder(id) {syncBuyerOrders();return state.orders.find(order=>order.id===id);}
function supportModal(id,mode,selectedId,saved=false) {
  const order=buyerOrder(id);if(!order)return notify('No encontramos este pedido en tu cuenta.');
  modal(orderSupport({order,mode,esc,storeBrands:[...brands,...archivedBrands],reviews:state.orders.flatMap(o=>o.reviews||[]),selectedId,saved,productIds:products.map(p=>p.id)}),mode==='order-review'?'review-dialog':'support-dialog');
  $('#modal').dataset.orderId=id;
}
function downloadOrder(id) {
  const order=buyerOrder(id);if(!order)return notify('No encontramos este pedido en tu cuenta.');
  const url=URL.createObjectURL(new Blob([orderSummaryText(order)],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');
  link.href=url;link.download='Pedido-'+orderCode(order.id)+'.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function manageProductModal(id, restock=false) {
  refreshCatalog();
  let p;
  try{p=session?.role==='emprendedor'?marketplace.inventory().products.find(p=>p.id===id&&publicationState(p)!=='archived'):null;}catch(error){notify(error.message);return;}
  if(session?.role!=='emprendedor'||!p)return notify('Solo puedes gestionar las prendas de tu marca.');
  if(!restock){route('editar-producto/'+p.id);return;}
  modal(`<form id="restock-form" data-id="${p.id}" class="merchant-form"><p class="eyebrow">PRODUCTOS / EXISTENCIAS</p><h2 id="modal-title">Reponer stock.</h2><p>${esc(p.name)}</p><label>Talla<select name="size">${p.sizes.map(size=>`<option value="${esc(size)}">${esc(size)}${p.variants?'':' · '+unitLabel(stockFor(p,size))+' disponibles'}</option>`).join('')}</select></label>${p.variants?`<label>Color<select name="color">${productColors(p).map(color=>`<option>${esc(color)}</option>`).join('')}</select></label>`:''}<p id="restock-availability" class="rule-note" role="status"></p><label>Unidades a añadir<input name="quantity" type="number" min="1" max="999" step="1" required value="1"></label><p class="rule-note">Se suman a las existencias de la talla y el color elegidos.</p><p id="merchant-error" class="form-error" role="alert" tabindex="-1"></p><button class="btn" type="submit">Añadir existencias</button><button class="text-link" type="button" data-action="close-modal">Cancelar</button></form>`);
  syncRestockAvailability();
}
function syncRestockAvailability() {
  const form=$('#restock-form');if(!form)return;
  try{const p=marketplace.inventory().products.find(p=>p.id===form.dataset.id),size=form.elements.size.value,color=form.elements.color?.value,stock=p?.variants?p.variants.find(v=>v.size===size&&v.color===color)?.stock:stockFor(p,size);
    $('#restock-availability').textContent='Existencias actuales: '+unitLabel(stock??0)+' · Talla '+size+(color?' · '+color:'');
  }catch(error){$('#restock-availability').textContent=error.message;}
}
function manageBrandModal(id, deleting=false) {
  refreshCatalog();const brand=ownBrand();
  if(session?.role!=='emprendedor'||!brand||brand.id!==id)return notify('Solo puedes gestionar tu marca activa.');
  if(!deleting)return modal(brandForm({brand,esc,products:products.filter(p=>p.brand===brand.id)}));
  const count=products.filter(p=>p.brand===id&&p.ownerId===session.account.id).length;
  modal(`<form id="delete-brand-form" data-id="${esc(id)}" class="merchant-form" novalidate><p class="eyebrow">MI MARCA</p><h2 id="modal-title">Eliminar ${esc(brand.name)}</h2><p class="rule-note">La marca y sus ${count} productos dejarán de aparecer en el catálogo. Los pedidos y las ventas se conservarán. Podrás restaurar la marca y sus productos desde Mi marca.</p><label>Escribe el nombre de tu marca para confirmar<input name="confirmation" maxlength="60" required autocomplete="off" placeholder="${esc(brand.name)}"></label><p id="merchant-error" class="form-error" role="alert" tabindex="-1"></p><div class="publication-actions"><button class="btn" type="submit">Eliminar marca</button><button class="text-link" type="button" data-action="close-modal">Cancelar</button></div></form>`);
}
function buildLook() {
 refreshCatalog();preferences.source='marketplace';lookAccepted=false;currentLook=recommendForFlow(products,preferences);rememberLook(currentLook,preferences.variant||0);render();
}
function revalidateLook() {
 refreshCatalog();
 if(!currentLook?.valid)throw new Error('Crea una combinación disponible antes de continuar.');
 const last=lookHistory[lookHistory.length-1];
 currentLook=last&&answerKey(last.answers)===answerKey(currentLook.answers||preferences)&&JSON.stringify(last.ids)===JSON.stringify(currentLook.items.map(p=>p.id))?restoreLookSnapshot(last,products).result:resolveFlowCombination(products,currentLook.answers||preferences,currentLook.items.map(p=>p.id),currentLook.alternative===true);
 if(currentLook.alternative&&!lookAccepted)throw new Error('Revisa y acepta los cambios de estilo antes de guardar o comprar.');
 return currentLook;
}
function syncOutfitVariantFields(form) {
  if(!form)return;
  for(const select of form.querySelectorAll('select[name^="size-"]')){
    const id=select.name.slice(5),p=findProduct(id),color=form.elements.namedItem('color-'+id)?.value;
    if(!p)continue;
    for(const option of select.options){if(!option.value)continue;const stock=productVariants(p).find(v=>v.size===option.value&&(color===undefined||v.color===color))?.stock||0;option.disabled=stock===0;option.textContent=option.value+(stock?'':' · Agotada');}
    if(select.selectedOptions[0]?.disabled)select.value='';
  }
}
function buyLookModal() {
  try{revalidateLook();}catch(error){return notify(error.message);}
  modal(`<form id="buy-look-form" class="piece-panel"><p class="eyebrow">CADA PIEZA, A TU MEDIDA</p><h2 id="modal-title">Elige las prendas de tu outfit.</h2><p>Puedes comprar todas o elegir las que prefieras.</p>${currentLook.items.map(p=>`<div class="outfit-buy-piece"><label class="outfit-buy-check"><input type="checkbox" name="product" value="${p.id}" checked>${esc(p.name)} · ${money(p.price)}</label><label>Color de ${esc(p.name)}<select name="color-${p.id}">${productColors(p).map(c=>`<option ${c===(productVariants(p).find(v=>v.stock>0&&(!currentLook.selectedSizes?.[p.id]||v.size===currentLook.selectedSizes[p.id]))?.color||colorLabel(p))?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Talla de ${esc(p.name)}<select name="size-${p.id}" required><option value="">Selecciona tu talla</option>${p.sizes.map(size=>`<option value="${esc(size)}" ${currentLook.selectedSizes?.[p.id]===size?'selected':''} ${stockFor(p,size) === 0 ? 'disabled' : ''}>${esc(size)}</option>`).join('')}</select></label></div>`).join('')}<p id="outfit-stock-error" class="form-error" role="alert"></p><button class="btn full" type="submit">Agregar prendas · ${money(currentLook.total)} ${icon('bag')}</button></form>`);
  syncOutfitVariantFields($('#buy-look-form'));
}
function refreshSale(orderId,message) {
 const scroll=window.scrollY;render();setSaleDetailOpen(orderId,true);window.scrollTo(0,scroll);document.getElementById('sale-toggle-'+orderId)?.focus({preventScroll:true});if(message)notify(message);
}
async function viewDeliveryProof(orderId,brandId) {
 const actor=proofActor();
 try {
  const proof=marketplace.deliveryProof(orderId,brandId),blob=await proofStore.get(proof.id,{orderId,brandId,ownerId:proof.ownerId});
  if(actor!==proofActor())return;marketplace.deliveryProof(orderId,brandId);
  if(!blob)throw Error('El archivo no está disponible en este navegador. Los datos de la entrega siguen guardados.');
  if(proofObjectURL)URL.revokeObjectURL(proofObjectURL);proofObjectURL=URL.createObjectURL(blob);
  modal(`<section class="delivery-proof-dialog"><p class="eyebrow">${esc(orderCode(orderId))}</p><h2 id="modal-title">Comprobante de entrega</h2><p>${esc(proof.name)} · ${esc(orderDate(proof.at))}</p><img src="${proofObjectURL}" alt="Comprobante de la entrega de este pedido"><a class="btn secondary" href="${proofObjectURL}" download="${esc(proof.name)}">Descargar imagen</a></section>`,'proof-dialog');
 }catch(error){notify(error.message);}
}
function setSaleDetailOpen(id,open) {
  const button=document.getElementById('sale-toggle-'+id),panel=document.getElementById('sale-detail-'+id);
  if(!button||!panel)return;
  if(open) for(const other of document.querySelectorAll('.sale-detail-toggle[aria-expanded="true"]')) {
    if(other!==button)setSaleDetailOpen(other.dataset.id,false);
  }
  panel.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  button.textContent=open?'Ocultar detalle':'Ver detalle';
  button.setAttribute('aria-label',`${open?'Ocultar':'Ver'} detalle del pedido ${button.dataset.code}`);
}
document.addEventListener('click', e => {
  if(assistantMenuOpen&&!e.target.closest('.assistant-widget-menu,[data-action=assistant-menu]')){assistantMenuOpen=false;$('#assistant-widget-menu')?.setAttribute('hidden','');$('[data-action=assistant-menu]')?.setAttribute('aria-expanded','false');}
  const clearLocation=e.target.closest('[data-location-clear]');if(clearLocation){clearLocationFields(clearLocation.closest('[data-location-fields]'));return;}
  document.querySelectorAll('.inventory-more[open]').forEach(details=>{if(!details.contains(e.target))details.open=false;});
  const pendingAccess=e.target.closest('a[href="#registro-outfit"],a[href="#ingresar-outfit"]');
  if(pendingAccess && draft?.alternative && draft.alternativeAccepted!==true) {
    e.preventDefault();journeyError='Revisa y acepta los cambios de estilo antes de continuar.';
    const hint=$('#journey-error');if(hint){hint.textContent=journeyError;hint.hidden=false;hint.focus();}return;
  }
  if (!e.target.closest('.access-disclosure')) closeAccessMenus();
  if (!e.target.closest('#account-controls') || e.target.closest('#account-menu a')) closeAccountMenu();
  const profileSection=e.target.closest('[data-profile-section]');
  if(profileSection){const target=document.getElementById(profileSection.dataset.profileSection);target?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});target?.focus({preventScroll:true});return;}
  const sectionLink = e.target.closest('[data-section]');
  if (sectionLink && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    if (sectionLink.dataset.section === 'main' || view === 'inicio') scrollToSection(sectionLink.dataset.section, true);
    else location.hash = sectionLink.dataset.section;
    return;
  }
  const el=e.target.closest('[data-action],[data-route]'); if(!el) return;
  if(el.dataset.action==='show-product-reviews'){const section=$('#product-reviews-title');section?.scrollIntoView({block:'start',behavior:'smooth'});section?.setAttribute('tabindex','-1');section?.focus({preventScroll:true});return;}
  if(el.dataset.route){ if($('#modal').open) $('#modal').close(); route(el.dataset.route); return; }
  const {action,id}=el.dataset;
  if(action?.startsWith('assistant-')){
   if(action==='assistant-toggle'){if(!assistantWidgetAvailable())return;if(assistantWidgetOpen)closeAssistantWidget();else {assistantWidgetOpen=true;assistantResetPending=false;renderAssistantWidget();focusAssistant(true);}return;}
   if(view!=='asistente'&&!assistantWidgetOpen)return;
   if(action==='assistant-close')return closeAssistantWidget();
   if(action==='assistant-menu'){assistantMenuOpen=!assistantMenuOpen;renderAssistantWidget();if(assistantMenuOpen)$('#assistant-widget-menu button')?.focus();else $('[data-action=assistant-menu]')?.focus();return;}
   if(action==='assistant-full')return openFullAssistant();
   if(action==='assistant-suggestion')return sendAssistantMessage(el.dataset.message);
   if(action==='assistant-outfit')return openAssistantOutfit();
   if(action==='assistant-show-plan'){const plan=$('#assistant-plan');plan?.focus({preventScroll:true});plan?.scrollIntoView({block:'start'});return;}
   if(action==='assistant-preferences'){const details=$('#assistant-preferences');details.open=true;const field=missingContext(ensureAssistant().context)||'occasion';$('#assistant-'+field)?.focus();return;}
   if(action==='assistant-reset'){assistantResetPending=true;assistantMenuOpen=false;paintAssistant();$('[data-action=assistant-keep]')?.focus();return;}
   if(action==='assistant-keep'){assistantResetPending=false;paintAssistant();focusAssistant(true);return;}
   if(action==='assistant-confirm-reset'){try{assistantStore.clear();cancelAssistantReplyTimer();assistantChat=initialChat(session?.account.profile);assistantInput='';assistantNotice='';assistantResetPending=false;paintAssistant();$('#assistant-message')?.focus({preventScroll:true});}catch(error){assistantNotice=error.message;paintAssistant();}return;}
  }
  if(action?.startsWith('news-')){
   if(action==='news-for-brand'){newsActor=session?.account.id+':'+session?.role;newsFilters={brand:id,public:true};route('novedades');return;}
   if(action==='news-archive'){
    try{const n=brandNews.manager().records.find(n=>n.id===id);if(!n)throw Error('No encontramos esta novedad en tu marca.');modal(`<form id="archive-news-form" data-id="${esc(id)}" data-revision="${esc(el.dataset.revision)}"><p class="eyebrow">ADMINISTRAR NOVEDAD</p><h2 id="modal-title">Archivar novedad</h2><p><strong>${esc(n.title||'Sin título')}</strong> dejará de aparecer para las compradoras. Podrás restaurarla como borrador.</p><p class="form-error" role="alert" id="news-archive-error"></p><div class="publication-actions"><button type="submit" class="btn">Archivar novedad</button><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button></div></form>`,'news-archive-dialog');}catch(error){notify(error.message);}return;
   }
   if(action==='news-restore'){try{brandNews.changeStatus(id,'draft',Number(el.dataset.revision));render();notify('Novedad restaurada como borrador.');}catch(error){const hint=$('#news-feedback');if(hint)hint.textContent=error.message;else notify(error.message);}return;}
   if(action==='news-toggle')newsFilters={...newsFilters,expanded:!newsFilters.expanded};
   if(action==='news-status')newsFilters={...newsFilters,status:id,page:1};
   if(action==='news-scope')newsFilters={...newsFilters,scope:id,page:1};
   if(action==='news-page')newsFilters={...newsFilters,page:id};
   if(action==='news-clear')newsFilters=newsFilters.public?{public:true}:{};
   if(action==='news-manage')newsFilters={};
   if(action==='news-refresh'&&$('#news-editor-form')){const form=$('#news-editor-form');if(!requestNewsLeave(form,()=>render()))render();return;}
   render();if(action==='news-page'){$('#news-result-count')?.scrollIntoView({block:'start'});$('#news-result-count')?.focus({preventScroll:true});}return;
  }
  if(action==='apply-profile-preferences'){resetCreatorHistory();preferences=creatorDefaults(session?.account,state,{useProfile:true});currentLook=null;editingLookId=null;lookAccepted=false;render();$('#outfit-form select')?.focus({preventScroll:true});notify('Preferencias de Mi perfil aplicadas. Puedes ajustarlas antes de crear.');return;}
  if(action==='public-notifications'){modal(publicNotificationDialog({soundEnabled:soundEnabled(),icon}),'notification-settings-dialog');return;}
  if(['toggle-notification-sound','test-notification-sound'].includes(action)){
    try{
      if(action==='toggle-notification-sound'){
        const enabled=notificationExperience.setSound(session,!soundEnabled());
        document.querySelectorAll('.notification-sound-card').forEach(card=>{card.outerHTML=notificationSoundControls({soundEnabled:enabled,icon});});
        const hint=$('#notification-sound-feedback');
        if(hint)hint.textContent=enabled?'Sonido activado para registros, favoritos y compras.':'Sonido silenciado. Tus avisos seguirán apareciendo.';
        $('[data-action="toggle-notification-sound"]')?.focus({preventScroll:true});
      }else{
        void playNotificationSound('welcome').then(played=>{
          const hint=$('#notification-sound-feedback');
          if(hint)hint.textContent=played?'Así suena Outfitly: un pequeño tintineo para tus buenas noticias.':'No se pudo reproducir. Comprueba el volumen y vuelve a tocar Probar sonido.';
        });
      }
    }catch(error){notify(error.message);}return;
  }
  if(['refresh-notifications','clear-notification-filters','notification-status','notification-page','read-notification','read-all-notifications','open-notification'].includes(action)){
    if(!session)return;
    try{
      if(action==='clear-notification-filters')notificationFilters={};
      if(action==='notification-status')notificationFilters={...notificationFilters,status:id==='unread'?'unread':'all',page:1};
      if(action==='notification-page')notificationFilters={...notificationFilters,page:Number(id)};
      if(['read-notification','read-all-notifications','open-notification'].includes(action)){
        const data=notificationData(),event=data.events.find(e=>e.id===id);
        if(action!=='read-all-notifications'&&!event)throw Error('Este aviso cambió o ya no está disponible. Actualiza el listado.');
        if(action==='open-notification'&&event){
          const target=event.target;
          if(target.kind==='messages'&&!marketplace.messageThreads().threads.some(t=>t.orderId===target.orderId&&t.brandId===target.brandId))throw Error('Esta conversación no pertenece a tu perfil actual.');
          if(target.kind==='request'&&!marketplace.requests().orders.some(o=>o.id===target.orderId&&o.requests?.some(r=>r.id===target.requestId)))throw Error('No encontramos esta solicitud en tu perfil.');
          if(target.kind==='order'&&!(session.role==='usuario'?marketplace.buyerOrders():marketplace.sales().orders).some(o=>o.id===target.orderId))throw Error('No encontramos este pedido en tu perfil.');
          notificationStore.markRead(session,[event.id],data.events);renderNav();
          if(target.kind==='welcome')return route(target.route);
          if(target.kind==='messages')return route(messageRoute(target.orderId,target.brandId));
          if(target.kind==='request'){requestFilterActor=messageActor();requestFilters={query:event.reference};selectedRequestId=target.requestId;return route('solicitudes');}
          if(target.kind==='order'){
            if(session.role==='usuario'){refreshNotifications();return orderDetailModal(target.orderId);}
            dashboardSaleId=target.orderId;salesFilters={query:event.reference,period:'all'};salesFilterOwner=session.account.id;return route('ventas');
          }
          if(target.kind==='product'){
            refreshNotifications();modal(`<section class="notification-review-detail"><p class="eyebrow">${esc(event.brandName)} · ${esc(event.reference)}</p><h2 id="modal-title">Valoraciones de tu prenda</h2><p>${esc(event.description)}</p>${productReviewsSection(marketplace.productReviews(target.productId),esc)}<button class="text-link" data-action="close-modal">Volver a notificaciones</button></section>`,'support-dialog');return;
          }
        }
        const ids=action==='read-all-notifications'?notificationSnapshot.filter(e=>e.recipient===messageActor()&&data.events.some(current=>current.id===e.id)).map(e=>e.id):[event.id];
        notificationStore.markRead(session,ids,data.events);refreshNotifications(action==='read-all-notifications'?'Los avisos del centro se marcaron como leídos.':'Notificación marcada como leída.');return;
      }
      refreshNotifications();
      if(action==='notification-page'){const count=$('.notifications-result-count');count?.setAttribute('tabindex','-1');count?.scrollIntoView({block:'start'});count?.focus({preventScroll:true});}
      return;
    }catch(error){const hint=$('#notification-feedback');if(hint){hint.textContent=error.message;hint.setAttribute('tabindex','-1');hint.focus();}else notify(error.message);}return;
  }

  if(['logout','switch-profile'].includes(action)&&requestRegistrationLeave($('#main #edit-product-form'),()=>el.click()))return;
  if(action==='reload-edit-product'){const f=$('#main #edit-product-form');if(!requestRegistrationLeave(f,()=>render(),{discardLabel:'Cargar versión actual',save:false}))render();return;}
  if(action?.startsWith('dashboard-')) {
    if(session?.role!=='emprendedor')return;
    if(action==='dashboard-refresh'){refreshCatalog();render();return;}
    try {
      const dashboard=marketplace.dashboard();
      if(action==='dashboard-sale'){
        if(!dashboard.orders.some(order=>order.id===id))throw new Error('No encontramos ese pedido en tu negocio.');
        dashboardSaleId=id;salesFilters={query:orderCode(id),period:'all'};salesFilterOwner=session.account.id;
        if($('#modal').open)$('#modal').close();route('ventas');return;
      }
      if(action==='dashboard-requests'){requestFilterActor=session.account.id+':'+session.role;requestFilters={};selectedRequestId=id||null;if($('#modal').open)$('#modal').close();route('solicitudes');return;}
      if(['dashboard-payments','dashboard-stock'].includes(action))modal(dashboardDetail({dashboard,mode:action,id,esc,money}),'dashboard-dialog');
    }catch(error){notify(error.message);}
    return;
  }
  if(action==='open-order-messages'){
    if(!session)return;rememberMessageDraft();
    try{
      const threads=marketplace.messageThreads().threads.filter(t=>t.orderId===id),target=el.dataset.brandId?threads.find(t=>t.brandId===el.dataset.brandId):threads.length===1?threads[0]:null;
      if(!threads.length||el.dataset.brandId&&!target)throw Error('No encontramos esta conversación entre tus pedidos.');
      if($('#modal').open)$('#modal').close();
      if(target)route(messageRoute(id,target.brandId));else{messageFilterActor=messageActor();messageFilters={query:orderCode(id)};route('mensajes');}
    }catch(error){notify(error.message);}return;
  }
  if(action==='message-order'){
    if(session?.role==='usuario')return orderDetailModal(id);
    if(session?.role==='emprendedor')try{if(!marketplace.sales().orders.some(o=>o.id===id))throw Error('No encontramos este pedido.');dashboardSaleId=id;salesFilters={query:orderCode(id),period:'all'};salesFilterOwner=session.account.id;route('ventas');}catch(error){notify(error.message);}return;
  }
  if(action==='read-order-messages'){
    if(view!=='mensajes'||!session)return;
    try{marketplace.markMessagesRead(id,el.dataset.brandId,el.dataset.ids?el.dataset.ids.split(','):[]);messageNotice='';refreshMessages();notify('Mensajes marcados como leídos.');}catch(error){notify(error.message);}return;
  }
  if(['refresh-messages','clear-message-filters'].includes(action)){
    if(!session)return;if(action==='clear-message-filters')messageFilters={};messageNotice='';refreshMessages();return;
  }
  if(action==='toggle-requests-filters'){
    if(view!=='solicitudes'||!session)return;requestFilters.expanded=!requestFilters.expanded;
    el.setAttribute('aria-expanded',String(requestFilters.expanded));$('#requests-filters').dataset.expanded=String(requestFilters.expanded);el.textContent=requestFilters.expanded?'Ocultar filtros ⌄':'Buscar y filtrar ⌄';return;
  }
  if(action==='open-requests'){
    if(!session)return;requestFilterActor=session.account.id+':'+session.role;requestFilters=id?{query:orderCode(id)}:{};selectedRequestId=el.dataset.requestId||null;
    if($('#modal').open)$('#modal').close();route('solicitudes');return;
  }
  if(['refresh-requests','clear-requests-filters'].includes(action)){
    if(!session)return;if(action==='clear-requests-filters')requestFilters={};
    const opened=$('.request-row[open]')?.dataset.requestId;if(opened)selectedRequestId=opened;
    refreshCatalog();render();notify('Solicitudes actualizadas.');return;
  }
  if(action==='view-delivery-proof')return viewDeliveryProof(id,el.dataset.brandId);
  if(['export-sales','refresh-sales','sales-more-filters','sales-page'].includes(action)) {
    if(view!=='ventas'||session?.role!=='emprendedor')return;
    if(action==='sales-more-filters'){salesFilters.expanded=el.getAttribute('aria-expanded')!=='true';el.setAttribute('aria-expanded',String(salesFilters.expanded));$('#sales-secondary').dataset.expanded=String(salesFilters.expanded);return;}
    if(action==='refresh-sales'){refreshCatalog();render();notify('Ventas actualizadas.');return;}
    if(action==='sales-page'){salesFilters.page=Number(el.dataset.page)||1;render();$('.sales-list-heading')?.scrollIntoView({block:'start'});return;}
    try{const result=filterMerchantSales(marketplace.sales(),salesFilters),url=URL.createObjectURL(new Blob([salesReportCSV(result.orders)],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='outfitly-ventas.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Reporte de tus ventas descargado.');}catch(error){notify(error.message);}return;
  }
  if(action==='toggle-sale-detail') {
    if(view==='ventas'&&session?.role==='emprendedor')setSaleDetailOpen(id,el.getAttribute('aria-expanded')!=='true');
    return;
  }
  if(action==='discard-brand'&&session?.role==='emprendedor'){render();notify('Se conservaron los datos guardados de tu marca.');return;}
  if(action==='edit-brand'||action==='delete-brand')return manageBrandModal(id,action==='delete-brand');
  if(action==='restore-brand') {
    try{marketplace.restoreBrand(id);refreshCatalog();render();notify('Marca restaurada. Sus productos vuelven a estar disponibles.');}
    catch(error){notify(error.message);}return;
  }
  if(action==='clear-sales-filters'){salesFilters={query:'',period:'all'};render();return;}
  if(action==='inventory-refresh'&&session?.role==='emprendedor'){refreshCatalog();render();return;}
  if(action==='inventory-toggle-filters'&&view==='productos'&&session?.role==='emprendedor'){inventoryFilters.expanded=el.getAttribute('aria-expanded')!=='true';el.setAttribute('aria-expanded',String(inventoryFilters.expanded));$('#inventory-secondary').dataset.expanded=String(inventoryFilters.expanded);el.textContent=(inventoryFilters.expanded?'Ocultar filtros':'Filtros')+(inventoryFilterCount(inventoryFilters)?' ('+inventoryFilterCount(inventoryFilters)+')':'');return;}
  if(['clear-inventory-filters','inventory-attention','inventory-metric','inventory-layout','inventory-page'].includes(action)) {
    if(view!=='productos'||session?.role!=='emprendedor')return;
    if(action==='inventory-layout')inventoryFilters.layout=id==='list'?'list':'grid';
    else if(action==='inventory-page')inventoryFilters.page=Number(el.dataset.page);
    else {
      inventoryFilters={...emptyInventoryFilters(),layout:inventoryFilters.layout};
      if(action==='inventory-attention')inventoryFilters.stock='attention';
      if(action==='inventory-metric'){inventoryFilters.status='active';if(id==='available')inventoryFilters.stock='available';}
      render();return;
    }
    updateInventoryFilters(false);return;
  }
  if(['pause-product','resume-product','archive-product','restore-product'].includes(action)) {
    if(session?.role!=='emprendedor')return;
    try {
      const p=marketplace.inventory().products.find(p=>p.id===id);if(!p)throw new Error('Solo puedes gestionar las prendas de tu marca.');
      if(action==='archive-product')return modal(`<form id="archive-product-form" data-id="${esc(id)}" class="merchant-form" novalidate><p class="eyebrow">MI COLECCIÓN</p><h2 id="modal-title">Retirar ${esc(p.name)}</h2><p>Dejará de aparecer en el catálogo. Conservaremos el producto, sus existencias y los pedidos anteriores. Puedes restaurarlo desde el filtro Retirados.</p><p id="merchant-error" class="form-error" role="alert" tabindex="-1"></p><div class="publication-actions"><button class="btn" type="submit">Retirar producto</button><button type="button" class="text-link" data-action="close-modal">Cancelar</button></div></form>`);
      if(action==='restore-product')marketplace.restoreProduct(id);else marketplace.changePublicationStatus(id,action==='pause-product'?'paused':'active');
      refreshCatalog();currentLook=null;render();notify(action==='restore-product'?'Producto restaurado. Conserva sus existencias.':action==='pause-product'?'Publicación pausada. Ya no se ofrece en el catálogo.':'El producto vuelve a estar publicado.');
    }catch(error){notify(error.message);}return;
  }
  if(action==='edit-product'||action==='restock-product'){
    manageProductModal(id,action==='restock-product');
    const size=$('#restock-form select[name="size"]');
    if(size&&el.dataset.size&&[...size.options].some(option=>option.value===el.dataset.size))size.value=el.dataset.size;
    const color=$('#restock-form select[name=color]');if(color&&el.dataset.color&&[...color.options].some(option=>option.value===el.dataset.color))color.value=el.dataset.color;
    syncRestockAvailability();
    return;
  }
  if(action==='start-outfit') return startJourney();
  if(action==='access-info')return modal(accessInformation(id),'access-info-dialog');
  if(action==='journey-size-guide')return modal(sizeGuide(),'size-guide-dialog');
  if(action==='journey-edit-step') {
    const next=$('#journey-form')?updateJourneyAnswers($('#journey-form')):{...draft};
    if(!next)return;
    next.step=Math.max(0,Math.min(3,Number(id)));next.phase='questions';next.productIds=[];next.history=[];next.historyNotice='';next.alternativeAccepted=false;
    if(saveDraft(next)){render();window.scrollTo(0,0);$('#main').focus();}return;
  }
  if(action==='journey-budget') {
    const form=$('#journey-form');form.elements.budget.value=el.dataset.value;
    if(saveDraft(updateJourneyAnswers(form)))syncJourneyBudget(form);return;
  }
  if(action==='journey-change') {
    try {
      refreshCatalog();const choices=replacementOptions(products,draft.answers,draft.productIds,id,draft.alternative===true);
      modal(`<section class="replacement-panel"><p class="eyebrow">HAZLO MÁS TUYO</p><h2 id="modal-title">Cambia esta prenda.</h2><p>Estas opciones conservan tu talla y el presupuesto total. Cada cambio de estilo se señalará antes de guardar; la ocasión se mantiene.</p>${choices.length?`<div class="replacement-grid">${choices.map(({product:p,result})=>`<article><div>${visual(p)}</div><h3>${esc(p.name)}</h3><small>${esc(p.source?.Tienda||'Marca local')} · Talla ${esc(result.selectedSizes[p.id])}</small><p>${money(p.price)} · Outfit ${money(result.total)}</p>${result.alternative?'<span class="result-match">Otro estilo compatible</span>':''}<button class="btn secondary" data-action="journey-replace" data-id="${esc(p.id)}" data-from="${esc(id)}">Elegir prenda</button></article>`).join('')}</div>`:'<p class="notice">No hay otra prenda compatible con tu talla y el presupuesto restante. Conservamos tu combinación actual.</p>'}</section>`,'replacement-dialog');
    }catch(error){notify(error.message);}return;
  }
  if(action==='journey-previous'){try{refreshCatalog();if(catalogIssue)throw Error(catalogIssue);const previous=previousLook(draft.history||[],products);if(saveDraft({...draft,answers:previous.result.answers,productIds:previous.result.items.map(p=>p.id),variant:previous.variant,alternative:!!previous.result.alternative,alternativeAccepted:false,noMatch:false,history:previous.history,historyNotice:previous.notice})){render();$('.outfit-history-notice')?.scrollIntoView({block:'center'});notify(previous.notice);}}catch(error){notify('No pudimos recuperar esa propuesta. Conservamos la actual. '+error.message);}return;}
  if(action==='journey-replace') {
    try {
      refreshCatalog();const current=journeyResult(),result=replaceFlowPiece(products,draft.answers,draft.productIds,el.dataset.from,id,draft.alternative===true);
      const history=appendLookHistory(appendLookHistory(draft.history||[],current,draft.variant||0),result,draft.variant||0);
      if(saveDraft({...draft,productIds:result.items.map(p=>p.id),alternative:result.alternative,alternativeAccepted:false,history,historyNotice:''})){ $('#modal').close();render();notify('Prenda cambiada. Tus tallas y presupuesto se mantienen.');}
    }catch(error){notify(error.message);}return;
  }
  if(action==='journey-back') {const next=updateJourneyAnswers($('#journey-form'));next.step=Math.max(0,next.step-1);if(saveDraft(next)){render();window.scrollTo(0,0);}return;}
  if(action==='journey-skip-budget') return advanceJourney($('#journey-form'),true);
  if(action==='journey-adjust') {const next={...draft,phase:'questions',step:0,productIds:[],history:[],historyNotice:''};if(saveDraft(next))render();return;}
  if(action==='journey-alternative') {try{refreshCatalog();if(catalogIssue)throw Error(catalogIssue);const current=journeyResult(),variant=(draft.variant||0)+1,result=recommendForFlow(products,{...draft.answers,variant});if(!result.valid||result.items.map(p=>p.id).join()===draft.productIds.join())return notify('No hay otra combinación con estas condiciones. Conservamos tu propuesta actual.');const history=appendLookHistory(current.valid?appendLookHistory(draft.history||[],current,draft.variant||0):draft.history||[],result,variant);if(saveDraft({...draft,variant,productIds:result.items.map(p=>p.id),alternative:!!result.alternative,alternativeAccepted:false,history,historyNotice:''}))render();}catch(error){notify(error.message);}return;}
  if(action==='journey-save') return completeJourney();
  if(action==='account-menu') {
    const open = el.getAttribute('aria-expanded') !== 'true';
    closeAccessMenus();
    closeAccountMenu();
    el.setAttribute('aria-expanded', String(open));
    $('#account-menu').hidden = !open;
    return;
  }
  if(action==='access-menu') {
    const open = el.getAttribute('aria-expanded') !== 'true';
    closeAccessMenus();
    el.setAttribute('aria-expanded', String(open));
    document.getElementById(el.getAttribute('aria-controls')).hidden = !open;
    return;
  }
  if(action==='toggle-password') {
    const input = document.getElementById(el.getAttribute('aria-controls'));
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    el.textContent = visible ? 'Ocultar' : 'Mostrar';
    el.setAttribute('aria-pressed', String(visible));
    return;
  }
  if(action==='switch-profile' || action==='logout') {
    try {
      if(action==='logout') { auth.logout(); session = null; }
      else session = auth.switchRole(id);
      resetAccountContext();
      route(session ? sessionHome() : 'inicio');
      notify(session ? `Ahora estás en tu perfil de ${session.role}.` : 'Sesión cerrada.');
    } catch(error) { notify(error.message); }
    return;
  }
  if(action==='follow-brand') {
    if(!requireUser())return;
    if(!brands.some(b=>b.id===id))return notify('La marca ya no está disponible.');
    const followed=state.followedBrands.includes(id);
    if(commitAccount({...state,followedBrands:followed?state.followedBrands.filter(v=>v!==id):[...state.followedBrands,id]})){render();notify(followed?'Dejaste de seguir esta marca.':'Marca seguida. La encontrarás entre tus preferencias.');}return;
  }
  if(action==='favorites-tab'){favoritesTab=id==='outfits'?'outfits':'products';render();$('#favorites-'+favoritesTab+'-tab')?.focus();return;}
  if(action==='favorite-look') {if(!requireUser())return;if(!state.looks.some(l=>l.id===id))return;const list=state.favoriteLooks.includes(id)?state.favoriteLooks.filter(v=>v!==id):[...state.favoriteLooks,id];if(commitAccount({...state,favoriteLooks:list})){render();if(list.includes(id))void playNotificationSound('favorite');}return;}
  if(action==='rename-look') {if(!requireUser())return;const look=state.looks.find(l=>l.id===id);if(!look)return;modal(`<form id="rename-look-form" data-id="${esc(id)}"><h2 id="modal-title">Ponle nombre a tu outfit</h2><label>Nombre<input name="name" maxlength="80" required value="${esc(look.name||'Mi outfit')}"></label><p id="rename-error" class="form-error" role="alert"></p><button class="btn" type="submit">Guardar nombre</button></form>`,'rename-dialog');return;}
  if(action==='restore-look'){if(!requireUser())return;const look=state.deletedLooks[0];if(!look)return;if(state.looks.length>=30)return notify('Puedes guardar hasta 30 outfits.');if(commitAccount({...state,looks:[look,...state.looks],deletedLooks:state.deletedLooks.slice(1),favoriteLooks:look.wasFavorite?[...state.favoriteLooks,look.id]:state.favoriteLooks}))render();return;}
  if(action==='look-adjust') {const details=$('.creator-preferences');details.open=true;details.scrollIntoView({behavior:'smooth',block:'start'});details.querySelector('select')?.focus({preventScroll:true});return;}
  if(action==='product-size-guide'){modal(sizeGuide()+'<button class="text-link" data-action="back-product">Volver a la prenda →</button>','size-guide-dialog');return;}
  if(action==='back-product'){const size=detailSize,color=detailColor;productModal(detailProductId);for(const choice of document.querySelectorAll('#product-form [name=color]'))choice.checked=choice.value===color;updateProductSelection();const input=$('#product-form input[name="size"][value="'+size+'"]');if(input&&!input.disabled){input.checked=true;updateProductSelection();}return;}
  if(action==='product-photo'){const p=findProduct(detailProductId),src=productGallery(p)[Number(id)];if(src){$('#detail-gallery-main img').src=src;document.querySelectorAll('.gallery-thumbs button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));}return;}
  if(action==='look-change') {
    try{refreshCatalog();const choices=replacementOptions(products,currentLook.answers,currentLook.items.map(p=>p.id),id,currentLook.alternative===true);modal(`<section><p class="eyebrow">TU OUTFIT, A TU MANERA</p><h2 id="modal-title">Cambia esta prenda</h2><p>Opciones en tu talla y dentro del presupuesto total.</p><div class="replacement-grid">${choices.map(({product:p,result})=>`<article><div>${visual(p)}</div><h3>${esc(p.name)}</h3><p>${money(p.price)} · Outfit ${money(result.total)}</p><small>Talla ${esc(result.selectedSizes[p.id])}</small>${result.alternative?'<p>Otro estilo compatible</p>':''}<button class="btn secondary" data-action="look-replace" data-id="${esc(p.id)}" data-from="${esc(id)}">Elegir prenda</button></article>`).join('')||'<p>No hay reemplazos compatibles. Conservamos tu combinación.</p>'}</div></section>`,'replacement-dialog');}catch(error){notify(error.message);}return;
  }
  if(action==='look-replace'){try{refreshCatalog();rememberLook(currentLook,preferences.variant||0);currentLook=replaceFlowPiece(products,currentLook.answers,currentLook.items.map(p=>p.id),el.dataset.from,id,currentLook.alternative===true);lookAccepted=false;rememberLook(currentLook,preferences.variant||0);$('#modal').close();render();notify('Prenda cambiada. Se mantienen talla y presupuesto.');}catch(error){notify(error.message);}return;}
  if(action==='detail-favorite'){if(!requireUser())return;const active=state.favorites.includes(id),snap={...state.favoriteSnapshots};if(!active)snap[id]=findProduct(id);if(commitAccount({...state,favorites:active?state.favorites.filter(v=>v!==id):[...state.favorites,id],favoriteSnapshots:snap})){el.setAttribute('aria-pressed',String(!active));el.textContent=active?'Guardar en favoritos':'Quitar de favoritos';if(!active)void playNotificationSound('favorite');}return;}
  if(action==='close-modal') return $('#modal').close();
  if(action==='look-previous'){if(!requireUser())return;try{refreshCatalog();if(catalogIssue)throw Error(catalogIssue);const previous=previousLook(lookHistory,products);lookHistory=previous.history;currentLook=previous.result;preferences={...preferences,...previous.result.answers,variant:previous.variant};lookAccepted=false;lookHistoryNotice=previous.notice;persistCreatorHistory();render();$('.outfit-history-notice')?.scrollIntoView({block:'center'});notify(previous.notice);}catch(error){notify('No pudimos recuperar esa propuesta. Conservamos la actual. '+error.message);}return;}
  if(['cart','checkout','favorite','regenerate','save-look','buy-look','delete-look','reuse-look','view-order','qty','remove-cart','download-order','order-contact','order-request','order-review'].includes(action) && !requireUser()) return;
  if(action==='view-order')return orderDetailModal(id);
  if(action==='download-order')return downloadOrder(id);
  if(action==='order-request')return openRequestCreation(id,el.dataset.brandId);
  if(['order-contact','order-review'].includes(action))return supportModal(id,action,el.dataset.productId);
  if(action==='product') return productModal(id);
  if(action==='cart') return cartModal();
  if(action==='checkout') return checkout();
  if(action==='favorite') {
    const active=state.favorites.includes(id),snap={...state.favoriteSnapshots};if(!active){const p=findProduct(id);if(!p)return;snap[id]=p;}
    if(commitAccount({...state,favorites:active?state.favorites.filter(v=>v!==id):[...state.favorites,id],favoriteSnapshots:snap})){const scroll=window.scrollY;render();window.scrollTo(0,scroll);notify(active?'Prenda retirada de favoritos.':'Prenda guardada en favoritos.');if(!active)void playNotificationSound('favorite');}return;
  }
  if(action==='filter') { filters.type=id; render(); }
  if(action==='clear-filters') { filters={...emptyFilters(),brand:view==='coleccion'?collectionBrandId:'all'};render(); }
  if(action==='brand') { filters={...emptyFilters(),brand:id};if($('#modal').open)$('#modal').close();route('marca/'+id); }

  if(action==='occasion') { if(!session)return startJourney(id);resetCreatorHistory();pendingCreatorOccasion=id;const normalized=reconcileStyles(preferences,id);preferences={...normalized.answers,styleNotice:styleChangeNotice(normalized.removed)};currentLook=null;route('outfits'); }
  if(action==='regenerate') {try{refreshCatalog();if(catalogIssue)throw Error(catalogIssue);const variant=(preferences.variant||0)+1,result=recommendForFlow(products,{...preferences,variant});if(!result.valid||result.items.map(p=>p.id).join()===currentLook?.items?.map(p=>p.id).join())return notify('No hay otra combinación con estas condiciones. Conservamos tu propuesta actual.');rememberLook(currentLook,preferences.variant||0);preferences.variant=variant;currentLook=result;lookAccepted=false;rememberLook(result,variant);render();notify('Una nueva combinación para tu plan. Puedes volver a la anterior.');}catch(error){notify(error.message);}return;}
  if(action==='save-look' && currentLook?.valid && currentLook.items.length) {
    if(!editingLookId&&state.looks.length>=30)return notify('Puedes guardar hasta 30 outfits.');
    try{revalidateLook();}catch(error){return notify(error.message);}
    const previous=state.looks,look={id:editingLookId||'look-'+crypto.randomUUID(),name:state.looks.find(l=>l.id===editingLookId)?.name||'',createdAt:state.looks.find(l=>l.id===editingLookId)?.createdAt||new Date().toISOString(),occasion:preferences.occasion,style:preferences.style,source:preferences.source,items:currentLook.items,answers:currentLook.answers,selectedSizes:currentLook.selectedSizes,format:currentLook.format,total:currentLook.total,alternative:!!currentLook.alternative,alternativeAccepted:lookAccepted,selectedVariants:Object.fromEntries(currentLook.items.map(p=>[p.id,selectedVariant(p,currentLook.selectedSizes[p.id]).id]))};
    state.looks=editingLookId?state.looks.map(saved=>saved.id===editingLookId?look:saved):[look,...state.looks];
    if(!persist()){state.looks=previous;return notify('No pudimos guardar el outfit. Vuelve a intentarlo.');}
    editingLookId=look.id;persistCreatorHistory();render();notify('Outfit guardado. Lo encontrarás en Mis outfits.');
  }
  if(action==='buy-look') return buyLookModal();
  if(action==='delete-look') {const look=state.looks.find(l=>l.id===id);if(!look)return;if(commitAccount({...state,looks:state.looks.filter(l=>l.id!==id),favoriteLooks:state.favoriteLooks.filter(v=>v!==id),deletedLooks:[{...look,wasFavorite:state.favoriteLooks.includes(id)},...state.deletedLooks].slice(0,5)})){if(editingLookId===id)editingLookId=null;render();notify('Outfit retirado. Puedes deshacerlo desde Mis outfits.');}return;}
  if(action==='reuse-look') {
    resetCreatorHistory();
    const l=state.looks.find(l=>l.id===id);
    if(l) {
      if(l.source==='closet'||l.items.some(p=>p.owned)) return modal(ownOutfitPreview(l,{esc,visual}));
      editingLookId=l.id;lookAccepted=l.alternativeAccepted===true;
      const storedPreferences={...preferences,...(l.answers||{}),...(l.answers?.styles===undefined?{styles:undefined}:{}),occasion:l.occasion,style:l.style,source:'marketplace',variant:0};
      const compatible=reconcileStyles(storedPreferences);preferences={...compatible.answers,styleNotice:styleChangeNotice(compatible.removed)};
      {try {currentLook=resolveFlowCombination(products,storedPreferences,l.items.map(p=>p.id),l.alternative===true);if(l.selectedVariants&&currentLook.items.some(p=>l.selectedVariants[p.id]&&l.selectedVariants[p.id]!==selectedVariant(p,currentLook.selectedSizes[p.id]).id))throw new Error('La variante guardada cambió. Revisa la combinación.');}catch(error){currentLook={valid:false,historicalItems:l.items,error:'Esta combinación ya no cumple las tallas, estilo o existencias actuales. Ajusta tus respuestas y crea otra.'};}}
      rememberLook(currentLook,0);route('outfits');
    }
    return;
  }
  if(action==='qty') {const index=Number(el.dataset.index),item=state.cart[index];if(item)updateCart(index,{qty:item.qty+Number(el.dataset.delta)});}
  if(action==='remove-cart') {const cart=state.cart.filter((_,index)=>index!==Number(el.dataset.index));if(commitAccount({...state,cart,cartIntent:cart.length?'cart-'+crypto.randomUUID():null})){cartModal();notify('Prenda retirada del carrito.');}}
});
document.addEventListener('input',e=>{
  if(e.target.id==='assistant-message'){assistantInput=e.target.value;$('#assistant-message-error').textContent='';return;}
  if(e.target.closest('#notification-filters')){updateNotificationFilters();return;}
  if(e.target.closest('#order-review-form')){
    const form=e.target.closest('form'),group=e.target.closest('[data-review-fields]');
    if(group&&e.target.type==='radio'){group.querySelector('.review-stars').dataset.score=e.target.value;group.querySelector('[data-review-score]').textContent=e.target.value+' de 5 · '+reviewLabels[Number(e.target.value)];}
    if(group&&e.target.tagName==='TEXTAREA')group.querySelector('[data-review-counter]').textContent=e.target.value.length+'/600';
    const savedHint=form.querySelector('.review-success');if(savedHint)savedHint.hidden=true;
    if($('#modal-title').textContent==='Tu valoración está guardada')$('#modal-title').textContent='Edita tu valoración';
    form.querySelector('.form-error').textContent='';return;
  }

  if(e.target.id==='message-text'){
    const form=e.target.closest('form'),saved=rememberMessageDraft(form);$('#message-counter').textContent=e.target.value.length+'/1000';$('#message-draft-status').textContent=e.target.value?(saved?'Borrador guardado en esta pestaña':'Borrador en memoria; no se conservará al recargar'):'';form.querySelector('.form-error').textContent='';return;
  }
  if(e.target.closest('#merchant-inventory-filters'))updateInventoryFilters();
  if(e.target.closest('.brand-editor')&&e.target.type!=='file')syncBrandPreview(e.target.closest('form'),esc);
  if(e.target.closest('#checkout-form')){e.target.removeAttribute('aria-invalid');rememberCheckout();}
  if(e.target.closest('#checkout-form'))$('#checkout-error').textContent='';
  if(e.target.closest('#outfit-form')&&e.target.name==='styles'){const form=e.target.closest('form'),count=form.querySelectorAll('[name="styles"]:checked').length;form.querySelector('[type="submit"]').disabled=!count;const counter=form.querySelector('#creator-style-count');if(counter)counter.textContent=`${count} ${count===1?'estilo seleccionado':'estilos seleccionados'}`;}
  if(e.target.closest('#journey-form') && draft) {
    saveDraft(updateJourneyAnswers($('#journey-form')));
    if($('#selected-style-count')) {const count=selectedStyleIds(draft.answers).length;$('#selected-style-count').textContent=`${count} ${count===1?'estilo seleccionado':'estilos seleccionados'}`;$('#journey-form [type="submit"]').disabled=!count;}
    if(e.target.name==='budget')syncJourneyBudget($('#journey-form'));
    e.target.removeAttribute('aria-invalid');
    if(['styles','clothingSize','shoeSize','pantsSize'].includes(e.target.name)) $('#journey-form').querySelectorAll(`[name="${e.target.name}"]`).forEach(input=>input.removeAttribute('aria-invalid'));
    const hint=$('#journey-error');if(hint&&!journeyError){hint.textContent='';hint.hidden=true;}
  }
  if(e.target.id==='search'){ filters.query=e.target.value;updateCatalog(); }
  if(['min-price','max-price'].includes(e.target.id)){ filters[e.target.id==='min-price'?'minPrice':'maxPrice']=e.target.value;updateCatalog(); }
  if(e.target.closest('#auth-form')) {
    e.target.removeAttribute('aria-invalid');
    const hint = document.getElementById(`${e.target.name}-error`);
    if(hint) { hint.textContent = ''; hint.hidden = true; }
    $('#auth-error').hidden = true;
  }
  if(e.target.closest('#profile-form')) {
    e.target.removeAttribute('aria-invalid');
    const hint = document.getElementById(`profile-${e.target.name}-error`);
    if(hint) { hint.textContent = ''; hint.hidden = true; }
    $('#profile-error').hidden = true;
    formProfileErrorClear(e.target);
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#modal').open&&(assistantMenuOpen||assistantResetPending||assistantWidgetOpen)){e.preventDefault();if(assistantMenuOpen){assistantMenuOpen=false;renderAssistantWidget();$('[data-action=assistant-menu]')?.focus();}else if(assistantResetPending){assistantResetPending=false;paintAssistant(true);}else closeAssistantWidget();return;}
  if(e.target.id==='assistant-message'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.closest('form').requestSubmit();return;}
  if(e.key==='Escape') { closeAccessMenus(true); closeAccountMenu(true);document.querySelectorAll('.inventory-more[open]').forEach(details=>{if(details.contains(document.activeElement))details.querySelector('summary').focus();details.open=false;}); }
  if(e.target.matches('.favorites-tabs [role="tab"]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();const target=e.key==='Home'?'products':e.key==='End'?'outfits':favoritesTab==='products'?'outfits':'products';
    favoritesTab=target;render();$('#favorites-'+target+'-tab').focus();
  }
});
document.addEventListener('change',e=>{
  if(e.target.closest('#assistant-preferences-form')&&e.target.name==='occasion'){const select=$('#assistant-style');select.innerHTML=assistantStyleOptions(e.target.value,select.value,styles,esc);if(select.options.length>1&&!select.value)select.selectedIndex=1;return;}
  if(e.target.closest('[data-location-fields]')){updateLocationFields(e.target,esc);if(e.target.closest('#checkout-form'))rememberCheckout();}
  if(e.target.closest('#outfit-form')&&e.target.name==='occasion'){syncCreatorOccasion(e.target.closest('form'));return;}
  if(e.target.closest('#notification-filters')){updateNotificationFilters();return;}
  const requestForm=e.target.closest('#request-create-form');
  if(requestForm&&['brandId','type'].includes(e.target.name)){
    const order=buyerOrder(requestForm.dataset.orderId);if(!order)return;
    const values=new FormData(requestForm);requestForm.querySelector('[data-request-scope]').innerHTML=requestCreateScope(order,values.get('brandId'),values.get('type'),esc,money);
    requestForm.querySelector('[type="submit"]').disabled=!!requestEligibility(order,values.get('brandId'),values.get('type'));requestForm.querySelector('.form-error').textContent='';return;
  }
  if(e.target.closest('#restock-form')){syncRestockAvailability();return;}
  if(e.target.id==='inventory-sort'){inventoryFilters.sort=e.target.value;inventoryFilters.page=1;updateInventoryFilters(false);return;}
  if(e.target.closest('#merchant-inventory-filters')){updateInventoryFilters();return;}
  if(e.target.closest('.brand-editor')) {
    const form=e.target.closest('form');
    if(e.target.type==='file')void changeBrandMedia(e.target,esc);
    else {if(e.target.name.startsWith('remove-')&&e.target.checked)clearBrandMedia(form,e.target.name.slice(7));syncBrandPreview(form,esc);}
    return;
  }
  if(e.target.dataset.cartField){const field=e.target.dataset.cartField;updateCart(Number(e.target.dataset.cartIndex),{[field]:field==='qty'?Number(e.target.value):e.target.value});return;}
  if(e.target.closest('#order-review-form')&&e.target.name==='productId'){document.querySelectorAll('[data-review-fields],[data-review-context]').forEach(group=>group.hidden=(group.dataset.reviewFields||group.dataset.reviewContext)!==e.target.value);const selected=[...document.querySelectorAll('[data-review-fields]')].find(group=>group.dataset.reviewFields===e.target.value);$('#order-review-form [type=submit]').textContent=selected?.dataset.revision==='none'?'Guardar valoración':'Actualizar valoración';$('#order-review-form .form-error').textContent='';return;}
  if(e.target.id==='look-alternative-accept'){lookAccepted=e.target.checked;return;}
  if(e.target.closest('#product-form')&&['size','color'].includes(e.target.name)){updateProductSelection();return;}
  if(e.target.id==='journey-alternative-accept' && draft) {
    if(saveDraft({...draft,alternativeAccepted:e.target.checked})){const hint=$('#journey-error');if(hint){hint.hidden=true;hint.textContent='';}}
  }
  if(e.target.closest('#checkout-form'))$('#checkout-error').textContent='';
  if(e.target.closest('#buy-look-form')&&e.target.name.startsWith('color-')){syncOutfitVariantFields(e.target.closest('form'));$('#outfit-stock-error').textContent='';return;}
  if(e.target.closest('#buy-look-form')&&e.target.name==='product') {
    const form=e.target.closest('form'),selected=new FormData(form).getAll('product');
    e.target.closest('.outfit-buy-piece').querySelector('select').disabled=!e.target.checked;
    const total=currentLook.items.filter(p=>selected.includes(p.id)).reduce((sum,p)=>sum+Math.round(p.price*100),0)/100;
    form.querySelector('[type="submit"]').innerHTML=`Agregar prendas · ${money(total)} ${icon('bag')}`;form.querySelector('[type="submit"]').disabled=!selected.length;
  }
  if(e.target.closest('#journey-form') && draft) {
    const form=$('#journey-form'), saved=saveDraft(updateJourneyAnswers(form));
    if(e.target.name==='occasion') {
      form.querySelector('[type="submit"]').disabled=!saved || !draft.answers.occasion;
      const status=$('#occasion-selection');
      if(status)status.textContent=saved?`Tu ocasión: ${occasions[draft.answers.occasion]}. ${draft.styleNotice||''}`:'No pudimos guardar tu selección. Inténtalo de nuevo.';
    }
  }
  const keys = {'brand-filter':'brand','category-filter':'type','style-filter':'style','size-filter':'size','color-filter':'color','occasion-filter':'occasion','availability-filter':'availability'};
  if(keys[e.target.id]) {
    filters[keys[e.target.id]] = e.target.value;
    if(e.target.id==='brand-filter') $('#category-filter').innerHTML=categoryFilterOptions();
    updateCatalog();
  }
  if(e.target.id==='product-size') {
    const form=e.target.closest('form'), p=findProduct(form.dataset.id), size=e.target.value;
    $('#product-error').textContent = '';
    $('#product-availability').textContent = size ? `${unitLabel(stockFor(p,size))} en talla ${size}.` : 'Elige una talla para ver las existencias.';
    form.querySelector('[type="submit"]').disabled = !size || stockFor(p,size) < 1;
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target; e.preventDefault();const data=new FormData(form);
  if(form.id==='message-filters'){
    if(!session)return;rememberMessageDraft();messageFilters={query:String(data.get('query')||'').slice(0,100),unread:data.get('unread')==='on'};render();return;
  }
  if(form.id==='message-form'){
    if(!session||form.dataset.actor!==messageActor()||form.dataset.busy==='true')return;
    const button=form.querySelector('[type="submit"]'),actor=messageActor();form.dataset.busy='true';button.disabled=true;button.textContent='Guardando…';rememberMessageDraft(form);
    try{
      marketplace.sendMessage(form.dataset.orderId,{brandId:form.dataset.brandId,text:data.get('text'),intentId:form.dataset.intentId});
      messageDrafts.clear(actor,form.dataset.orderId,form.dataset.brandId);form.elements.text.value='';form.dataset.intentId='send-'+crypto.randomUUID();messageNotice='';refreshMessages({bottom:true,focus:true});notify('Mensaje guardado.');
    }catch(error){const hint=form.querySelector('.form-error');hint.textContent=error.message;hint.focus();}
    finally{if(form.isConnected){form.dataset.busy='false';button.disabled=false;button.textContent='Enviar mensaje';}}return;
  }
  if(form.id==='notification-filters'){if(session)updateNotificationFilters();return;}
  if(form.id==='requests-filters'){if(!session)return;requestFilters={query:String(data.get('query')||'').slice(0,100),status:data.get('status'),type:data.get('type')};selectedRequestId=null;render();return;}
  if(form.id==='request-create-form'||form.matches('.request-resolution-form,.request-refund-form')){
    if(!session||form.dataset.busy==='true')return;const button=form.querySelector('[type="submit"]');form.dataset.busy='true';button.disabled=true;
    try{
      const values={...Object.fromEntries(data),confirmed:data.get('confirmed')==='on'};
      if(form.id==='request-create-form'){
        if(!requireUser())return;if(!values.confirmed)throw Error('Revisa las prendas y confirma el alcance de la solicitud.');
        const order=marketplace.createRequest(form.dataset.orderId,values);selectedRequestId=order.requests.at(-1).id;requestFilters={query:orderCode(order.id)};requestFilterActor=session.account.id+':'+session.role;
        syncBuyerOrders();persist();$('#modal').close();route('solicitudes');notify('Solicitud enviada a revisión.');
      }else{
        if(session.role!=='emprendedor')throw Error('Entra como emprendedora para responder.');
        if(form.matches('.request-refund-form'))marketplace.recordRefund(form.dataset.orderId,form.dataset.id,values);
        else marketplace.resolveRequest(form.dataset.orderId,form.dataset.id,{...values,expectedStatus:form.dataset.expectedStatus});
        selectedRequestId=form.dataset.id;const scroll=window.scrollY;refreshCatalog();render();window.scrollTo(0,scroll);document.querySelector('.request-row[open]>summary')?.focus({preventScroll:true});notify(form.matches('.request-refund-form')?'Registro de reembolso guardado.':'Resolución guardada.');
      }
    }catch(error){const hint=form.querySelector('.form-error');hint.textContent=error.message;hint.focus();}
    finally{if(form.isConnected){form.dataset.busy='false';button.disabled=false;}}return;
  }
  if(form.matches('.payment-received-form,.proof-upload-form')) {
    if(form.dataset.busy==='true')return;
    const button=form.querySelector('button[type=submit]'),label=button.textContent,orderId=form.dataset.orderId,brandId=form.dataset.brandId,actor=proofActor(),hint=form.querySelector('.form-error');
    form.dataset.busy='true';button.disabled=true;button.textContent='Guardando…';hint.textContent='';
    try {
      if(form.matches('.payment-received-form'))marketplace.confirmPayment(orderId,brandId,{method:String(data.get('receivedMethod')||''),reference:String(data.get('reference')||''),confirmed:data.get('confirmed')==='on',expectedStatus:form.dataset.expectedStatus});
      else await saveDeliveryProof({marketplace,store:proofStore,getActor:proofActor,orderId,brandId,file:data.get('deliveryPhoto'),id:'proof-'+crypto.randomUUID()});
      if(actor!==proofActor()||!form.isConnected)return;
      refreshSale(orderId,form.matches('.payment-received-form')?'Pago recibido registrado. El stock y los importes del pedido se conservan.':'Comprobante de entrega guardado.');
    }catch(error){if(actor===proofActor()&&form.isConnected){hint.textContent=error.message;hint.focus();}}
    finally{if(form.isConnected){form.dataset.busy='false';button.disabled=false;button.textContent=label;}}
    return;
  }
  if(form.matches('.shipment-status-form')) {
    if(form.dataset.busy==='true')return;
    const button=form.querySelector('button[type="submit"]');
    form.dataset.busy='true';button.disabled=true;
    try {
      marketplace.updateOrderStatus(form.dataset.orderId,form.dataset.brandId,form.dataset.nextStatus,form.dataset.expectedStatus);
      const scroll=window.scrollY,orderId=form.dataset.orderId;render();setSaleDetailOpen(orderId,true);window.scrollTo(0,scroll);document.getElementById('sale-toggle-'+orderId)?.focus({preventScroll:true});notify('Estado del envío actualizado.');
    }catch(error){const hint=form.querySelector('.shipment-error');hint.textContent=error.message;hint.focus();}
    finally{if(form.isConnected){form.dataset.busy='false';button.disabled=false;}}
    return;
  }
  if(form.id==='rename-look-form') {
    if(!requireUser())return;const name=String(data.get('name')||'').trim();if(!name||name.length>80){$('#rename-error').textContent='Escribe un nombre de 1 a 80 caracteres.';return;}
    if(commitAccount({...state,looks:state.looks.map(l=>l.id===form.dataset.id?{...l,name}:l)})){$('#modal').close();render();}return;
  }
  if(form.id==='journey-form') return advanceJourney(form);
  if(form.id==='auth-form') return submitAuth(form, data);
  if(form.id==='profile-form') return submitProfile(form, data);
  if(form.id==='assistant-message-form')return sendAssistantMessage(data.get('message'));
  if(form.id==='assistant-preferences-form'){
   try{if(ensureAssistant().pending)throw Error('Espera la respuesta antes de cambiar las preferencias.');if(form.elements.budget.validity.badInput)throw Error('Escribe un máximo válido o deja el campo vacío.');saveAssistant(updateChatContext(ensureAssistant(),Object.fromEntries(data)));paintAssistant(true);}catch(error){const hint=$('#assistant-preferences-error');hint.textContent=error.message;hint.focus();}return;
  }
  if(form.id==='news-editor-form')return submitNews(form,data,e.submitter?.value||'draft');
  if(form.id==='news-filters'){newsFilters={...newsFilters,...Object.fromEntries(data),page:1,expanded:false};render();return;}
  if(form.id==='archive-news-form'){try{brandNews.changeStatus(form.dataset.id,'archived',Number(form.dataset.revision));$('#modal').close();render();notify('Novedad archivada. Puedes recuperarla como borrador.');}catch(error){$('#news-archive-error').textContent=error.message;}return;}
  if(form.id==='merchant-sales-filters') {
    if(session?.role!=='emprendedor')return;
    salesFilters={query:String(data.get('query')||'').trim().slice(0,100),period:String(data.get('period')||'all'),brandId:String(data.get('brandId')||'all'),status:String(data.get('status')||'all'),payment:String(data.get('payment')||'all'),productId:String(data.get('productId')||'all'),expanded:false,page:1};
    render();return;
  }
  if(form.id==='merchant-inventory-filters'){updateInventoryFilters();return;}
  if(['brand-form','edit-brand-form','delete-brand-form','archive-product-form','publication-form','edit-product-form','restock-form'].includes(form.id)) {
    const actor=session?.account.id,actorBrand=ownBrand()?.id;
    if(form.dataset.busy==='true')return;form.dataset.busy='true';
    const submit=form.querySelector('[type="submit"]'),submitLabel=submit.innerHTML; submit.disabled=true;
    form.setAttribute('aria-busy','true');submit.textContent=form.id==='publication-form'?'Publicando…':'Guardando…';
    form.querySelectorAll('[aria-invalid]').forEach(field=>{field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');});
    form.querySelector('#merchant-error').textContent='';
    try {
      if(['brand-form','edit-brand-form'].includes(form.id)) {
        const values=await brandEditorValues(form);
        if(!form.isConnected||(form.dataset.inline!=='true'&&!$('#modal').open)||session?.account.id!==actor||session?.role!=='emprendedor')return;
        if(form.id==='brand-form'){const brand=marketplace.registerBrand(values,baseBrands);eventQueue.marca(brand);recordWelcome('marca',brand);void playNotificationSound('welcome');}
        else marketplace.updateBrand(form.dataset.id,values);
      }
      else if(form.id==='delete-brand-form')marketplace.deleteBrand(form.dataset.id,data.get('confirmation'));
      else if(form.id==='archive-product-form')marketplace.changePublicationStatus(form.dataset.id,'archived');
      else if(form.id==='restock-form') marketplace.restock(form.dataset.id,data.get('size'),data.get('quantity'),data.get('color')??undefined);
      else {
        const values=await registrationValues(form);
        if(!form.isConnected||(form.id==='edit-product-form'&&form.dataset.inline!=='true'&&!$('#modal').open)||session?.account.id!==actor||session?.role!=='emprendedor'||ownBrand()?.id!==actorBrand) return;
        if(form.id==='edit-product-form')marketplace.update(form.dataset.id,values);
        else {marketplace.publish(values);try{publicationDrafts.clear(values.publicationIntent);}catch(error){notify(error.message);}}
        markRegistrationSaved(form);
      }
      if(['edit-brand-form','delete-brand-form','archive-product-form','edit-product-form','restock-form'].includes(form.id))$('#modal').close();
      refreshCatalog();currentLook=null;if(form.id==='publication-form')route('productos');else if(form.id==='edit-product-form'){if(!finishRegistrationLeave(form))render();}else render();notify(form.id==='archive-product-form'?'Producto retirado. Puedes recuperarlo desde Retirados.':form.id==='edit-brand-form'?'Tu marca está actualizada.':form.id==='delete-brand-form'?'Marca eliminada del catálogo. Puedes restaurarla desde Mi marca.':form.id==='brand-form'?'Tu marca está registrada. Ya puedes publicar tus prendas.':form.id==='edit-product-form'?'Producto actualizado.':form.id==='restock-form'?'Existencias añadidas.':'Prenda publicada. Ya aparece en el catálogo del usuario.');
    } catch(error) {
      if(error.code==='product-conflict')registrationExternalChange(form);
      const hint=form.querySelector('#merchant-error');hint.textContent=error.message;
      let first;
      for(const name of Object.keys(error.fields||{})) {
        const matched=form.elements.namedItem(name),field=matched?.setAttribute?matched:matched?.[0];
        if(field?.setAttribute) {field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','merchant-error');first ||= field;}
      }
      (first||hint).focus();
    }
    finally { if(form.isConnected) {submit.disabled=false;submit.innerHTML=submitLabel;form.dataset.busy='false';form.removeAttribute('aria-busy');if(form.id==='edit-product-form')refreshRegistrationState(form);} }
    return;
  }
  if(['outfit-form','product-form','buy-look-form','checkout-form','order-request-form','order-review-form'].includes(form.id) && !requireUser()) return;
  if(form.id==='outfit-form') {
    try {
      if(form.elements.budget.validity.badInput)throw new Error('Escribe un presupuesto válido.');
      const answers=validateAnswers({...preferences,...Object.fromEntries(data),styles:data.getAll('styles')});
      if(!commitAccount({...state,outfitPreferences:answers,outfitPreferencesRevision:session.account.preferencesRevision||0}))return;
      resetCreatorHistory();preferences={...preferences,...answers,styleNotice:'',variant:0,source:'marketplace'};buildLook();
    }catch(error){const hint=$('#creator-error');hint.textContent=[error.message,...Object.values(error.fields||{})].join(' ');hint.focus();}
    return;
  }
  if(form.id==='product-form'){
    refreshCatalog();
    try{selectedVariant(findProduct(form.dataset.id),String(data.get('size')||''),data.get('color'));const error=cartAdditionError(findProduct(form.dataset.id),data.get('size'),state.cart,1,data.get('color'));if(error)throw new Error(error);const previous=JSON.parse(JSON.stringify(state));if(!addToCart(form.dataset.id,data.get('size'),1,data.get('color')))return;if(!persist()){state=previous;throw new Error('No pudimos guardar el carrito. Inténtalo otra vez.');}$('#modal').close();notify('Prenda agregada al carrito.');}catch(error){$('#product-error').textContent=error.message;$('#product-error').focus();}return;
  }

  if(form.id==='buy-look-form'){
    try{revalidateLook();}catch(error){$('#outfit-stock-error').textContent=error.message;return;}
    let selected;try{selected=selectOutfitItems(currentLook.items,data.getAll('product'));}catch(error){$('#outfit-stock-error').textContent=error.message;return;}
    const errors=selected.map(p=>cartAdditionError(findProduct(p.id),data.get('size-'+p.id),state.cart,1,data.get('color-'+p.id)??undefined)).filter(Boolean);
    if(errors.length) { $('#outfit-stock-error').textContent=errors[0]; return; }
    for(const p of selected) addToCart(p.id,data.get('size-'+p.id),1,data.get('color-'+p.id)??undefined);persist();cartModal();notify('Las prendas elegidas están en el carrito.');
  }
  if(['order-request-form','order-review-form'].includes(form.id)){
    if(form.dataset.busy==='true')return;form.dataset.busy='true';form.querySelector('[type="submit"]').disabled=true;
    try{
      if(form.id==='order-request-form')marketplace.createRequest(form.dataset.id,Object.fromEntries(data));
      else {const productId=data.get('productId');marketplace.saveReview(form.dataset.id,{productId,rating:data.get('rating-'+productId),comment:data.get('comment-'+productId),expectedRevision:[...form.querySelectorAll('[data-review-fields]')].find(g=>g.dataset.reviewFields===productId)?.dataset.revision});}
      syncBuyerOrders();persist();render();if(form.id==='order-review-form')supportModal(form.dataset.id,'order-review',data.get('productId'),true);else orderDetailModal(form.dataset.id);notify(form.id==='order-request-form'?'Solicitud guardada. Está pendiente de atención.':'Valoración guardada.');
    }catch(error){const hint=form.querySelector('.form-error');hint.textContent=error.message;hint.focus();form.dataset.busy='false';form.querySelector('[type="submit"]').disabled=false;}
    return;
  }
  if(form.id==='checkout-form'){
    if(!state.cart.length)return cartModal();
    if(form.dataset.busy==='true')return;
    form.dataset.busy='true';form.querySelector('[type="submit"]').disabled=true;
    let order,details;rememberCheckout();
    try{
      details=validateCheckout({...Object.fromEntries(data),location:locationInput(data)});
      refreshCatalog();if(catalogIssue)throw new Error(catalogIssue);
      order=marketplace.placeOrder(state.cart,{paymentMethod:details.paymentMethod,intentId:state.cartIntent,delivery:details,expectedTotal:Number(form.dataset.total)});
      eventQueue.pedido(order);
    }catch(error){
      const hint=$('#checkout-error');hint.textContent=error.message;
      for(const name of Object.keys(error.fields||{}))form.querySelector('[name="'+name+'"]')?.setAttribute('aria-invalid','true');
      (form.querySelector('[aria-invalid="true"]')||hint).focus();form.dataset.busy='false';form.querySelector('[type="submit"]').disabled=false;return;
    }
    state.orders=[{...order,name:details.name},...state.orders.filter(saved=>saved.id!==order.id)];
    state.cart=[];state.cartIntent=null;checkoutDraft={};refreshCatalog();persist();
    modal(confirmationPage({order,esc,money,icon}),'confirmation-dialog');
    $('#modal').dataset.orderId=order.id;
    void playNotificationSound('purchase');
    notify('¡Tu pedido quedó registrado! Puedes volver a verlo desde la campanita.');

  }
});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
window.visualViewport?.addEventListener('resize',updateAssistantViewport);
window.visualViewport?.addEventListener('scroll',updateAssistantViewport);
window.addEventListener('resize',updateAssistantViewport);
window.addEventListener('hashchange',onRoute);
window.addEventListener('storage', e => {
  if(e.key===PUBLIC_SOUND_KEY){if(!session){const card=$('.notification-sound-card');if(card)card.outerHTML=notificationSoundControls({soundEnabled:soundEnabled(),icon});}return;}
  if(e.key?.startsWith(EXPERIENCE_PREFIX)){
    if(session&&e.key===notificationExperience.key(session)){if(view==='notificaciones'&&!$('#modal').open)refreshNotifications();else renderNav();}return;
  }
  if(e.key===BRAND_NEWS_KEY){
   const form=$('#news-editor-form');if(form){try{const current=brandNews.editor(form.dataset.id||null);if(current.record&&current.record.revision!==Number(form.dataset.revision))newsExternalChange(form);}catch(error){newsExternalChange(form,error.message);}return;}
   if(view==='novedades'){$('[data-news-updated]')?.removeAttribute('hidden');if(selectedNewsId)render();}
   else if(view==='coleccion'&&!$('#modal').open){const section=$('.collection-news');if(section)section.outerHTML=collectionNews(collectionBrandId);}return;
  }
  if(e.key?.startsWith(NOTIFICATIONS_PREFIX)){
    if(session&&e.key===notificationStore.key(session)){if(view==='notificaciones'&&!$('#modal').open)refreshNotifications('La lectura se actualizó desde otra pestaña.');else renderNav();}return;
  }
  if(e.key === MARKETPLACE_KEY) {
    const openOrder=$('#modal').open?$('#modal').dataset.orderId:null;
    const openCheckout=!!$('#checkout-form'),openCart=$('#modal').open&&!!$('#modal .cart-groups');rememberCheckout();
    refreshCatalog();
    renderNav();
    if($('#news-editor-form')){newsExternalChange($('#news-editor-form'),'La marca o el catálogo cambiaron. Conservamos tu texto y comprobaremos los productos al guardar.');return;}
    if(view==='novedades'){if(!$('#modal').open)render();return;}
    if(view==='perfil'&&$('#profile-form')){syncBuyerOrders();return;}
    if(view==='notificaciones'){if(!$('#modal').open)refreshNotifications('Hay actividad actualizada.');return;}
    if(view==='mensajes'&&session){messageNotice='La conversación se actualizó. Tu borrador se conserva.';refreshMessages();return;}
    const editor=$('#main #edit-product-form');
    if(editor&&session?.role==='emprendedor'){try{registrationExternalChange(editor,marketplace.inventory().products.find(p=>p.id===editor.dataset.id));}catch{registrationExternalChange(editor);}return;}
    if(view==='ventas'&&session?.role==='emprendedor'&&document.querySelector('.sale-expanded-row:not([hidden])')){const hint=$('[data-sales-updated]');if(hint)hint.hidden=false;return;}
    if(view==='solicitudes'&&$('.request-row[open]')){const hint=$('[data-requests-updated]');if(hint)hint.hidden=false;return;}
    if($('#request-create-form')){const hint=$('#request-create-form .form-error');hint.textContent='El pedido cambió. Revisa las prendas antes de enviar; validaremos el estado actual al guardar.';return;}
    if($('#order-review-form')){const hint=$('#order-review-form .form-error');hint.textContent='Hay cambios en otra pestaña. Tu valoración escrita se conserva y se comprobará la versión al guardar.';return;}
    syncBuyerOrders();currentLook=null;
    if($('#modal').open) $('#modal').close();
    render();
    if(openOrder&&session?.role==='usuario')orderDetailModal(openOrder);
    else if(openCheckout){checkout();const hint=$('#checkout-error');if(hint)hint.textContent='El catálogo se actualizó. Revisa el resumen antes de confirmar.';}
    else if(openCart)cartModal();
    return;
  }
  if(e.key === SESSION_KEY || e.key === ACCOUNTS_KEY || e.key === null) {
    const fresh=auth.getSession();
    if(e.key!==null&&fresh&&session&&fresh.account.id===session.account.id&&fresh.role===session.role){
      const profileChanged=fresh.account.profileRevision!==session.account.profileRevision;
      session=fresh;renderNav();
      if(!profileChanged)return;
      if(view==='perfil'){
        if(profileHasChanges($('#profile-form')))profileExternalChange($('#profile-form'));
        else render();
        return;
      }
      if(view==='outfits'){notify('Los datos de tu cuenta cambiaron. Puedes aplicar tus preferencias guardadas desde el creador.');return;}
      preferences=creatorDefaults(session.account,state);return;
    }
    session = fresh;
    resetAccountContext();
    if($('#modal').open) $('#modal').close();
    route(session ? sessionHome() : 'inicio');
  }
});
onRoute();
if(storageIssue)notify('El navegador no pudo recuperar los datos guardados.');
if(catalogIssue)notify(catalogIssue);

document.addEventListener('click',event=>{const link=event.target.closest('[data-order-section]');if(link){event.preventDefault();document.getElementById(link.dataset.orderSection)?.scrollIntoView({behavior:'smooth',block:'start'});}});

document.addEventListener('reload-product',event=>{if(event.target.id==='edit-product-form')render();});

$('#modal').addEventListener('close',()=>{if(!$('#modal').open&&proofObjectURL){URL.revokeObjectURL(proofObjectURL);proofObjectURL=null;}});
