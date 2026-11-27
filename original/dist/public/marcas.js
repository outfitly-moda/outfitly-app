import {locationLabel} from '../ubicacion/peru.js';
// Ventanas CSS sobre el collage original: no se redibujan ni alteran los logos.
export function brandMark(brand, esc) {
  if (brand.logoCrop && !brand.published) {
    const [x, y, width, height] = brand.logoCrop;
    return `<span class="brand-logo-crop" style="--logo-ratio:${width / height};--logo-width:${1254 / width * 100}%;--logo-left:${-x / width * 100}%;--logo-top:${-y / height * 100}%"><img src="${esc(brand.logo)}" alt="Logo de ${esc(brand.name)}" width="1254" height="1254" loading="lazy" decoding="async"></span>`;
  }
  return brand.logo
    ? `<img class="brand-logo" src="${esc(brand.logo)}" alt="Logo de ${esc(brand.name)}" width="220" height="110" loading="lazy" decoding="async">`
    : `<span class="brand-initials" aria-hidden="true">${esc(brand.initials)}</span>`;
}

export function brandsPage({ brands, esc, icon, heading }) {
  const references = brands.filter(b => !b.published), published = brands.filter(b => b.published);
  const cards = list => `<div class="brands-grid">${list.map(b => `<article class="brand-card"><div class="brand-cover ${b.logo ? 'has-logo' : ''}" style="--brand-color:${esc(b.color)}">${brandMark(b, esc)}</div><div><p class="eyebrow">${esc(b.categoryLabel || b.category || 'Moda femenina')}</p><h2>${esc(b.name)}</h2><p class="brand-city">${esc(locationLabel(b.location,b.city))}</p><p>${esc(b.tagline)}</p><button class="text-link" data-action="brand" data-id="${esc(b.id)}">Explorar la colección ${icon('arrow')}</button></div></article>`).join('')}</div>`;
  return `<section class="section inner buyer-page brands-page">${heading('MODA CON ACENTO LOCAL', 'Conoce a tus próximas favoritas.', 'Calzado, prendas y complementos de marcas locales para tus outfits.')}<p class="brands-news-access"><a class="text-link" href="#novedades">Descubre las novedades de las marcas →</a></p><div class="section-heading"><h2>Marcas del catálogo</h2><span>${references.length} marcas para descubrir</span></div>${cards(references)}${published.length ? `<div class="section-heading local-merchants-heading"><h2>Emprendimientos registrados</h2></div>${cards(published)}` : '<p class="quiet small">Los nuevos emprendimientos registrados aparecerán en su propia sección.</p>'}<div class="local-story">${icon('leaf')}<div><h2>Una elección que empieza cerca.</h2><p>Descubre prendas y calzado para mujeres, explora cada colección y encuentra nuevas formas de combinarlos.</p></div></div></section>`;
}
