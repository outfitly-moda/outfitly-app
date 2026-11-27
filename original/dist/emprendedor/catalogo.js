import { brandManagement } from './marcas.js';
import { inventoryPage } from './inventario.js';
import { registrationForm } from './registro.js';
export const publicationForm=registrationForm;
export function merchantCatalogPage({ section, brand, products, esc, icon, card, archivedBrands=[] }) {
  const creating=section==='registrar-producto';
  const head = `<div class="page-heading"><div><p class="eyebrow">MI NEGOCIO${brand?' / '+esc(brand.name):''}</p><h1>${section === 'mi-marca' ? 'Mi marca' : creating?'Registrar producto':'Productos'}</h1><p class="merchant-subtitle">${section==='mi-marca'?'El espacio de tu emprendimiento.':creating?'Dale un lugar a tu próxima prenda favorita.':'Tu colección, en un solo lugar.'}</p></div>${section==='productos'?`<a class="btn" href="#registrar-producto">${icon('plus')} Registrar producto</a>`:`<a class="text-link" href="${creating?'#productos':'#emprendedor'}">${creating?'Volver a Productos':'Volver a mi inicio'} ${icon('arrow')}</a>`}</div>`;
  if (section === 'mi-marca') return `<section class="section inner merchant-section brand-management-page">${head}${brandManagement({brand,archivedBrands,products:brand?products.filter(p=>p.brand===brand.id):[],esc,icon})}</section>`;
  if(creating)return `<section class="section inner merchant-section registration-page">${head}${!brand?'<p class="rule-note">Puedes preparar tu producto aquí. Para publicarlo, registra tu marca en <a href="#mi-marca">Mi marca</a>.</p>':''}${publicationForm({esc,icon})}</section>`;
  return inventoryPage({inventory:{brand,products,archivedBrands},esc,icon,money:value=>'S/ '+value.toFixed(2)});
}
