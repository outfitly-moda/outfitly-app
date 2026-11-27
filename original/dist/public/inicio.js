import { brandMark } from './marcas.js';
import { occasionCards } from '../outfits/preguntas.js';
export const publicSections = ['que-es-outfitly', 'como-funciona', 'marcas-locales'];

export function publicNavigation() {
  return `<a href="#que-es-outfitly" data-section="que-es-outfitly">Qué es Outfitly</a>
    <a href="#como-funciona" data-section="como-funciona">Cómo funciona</a>
    <a href="#marcas-locales" data-section="marcas-locales">Marcas locales</a>`;
}

export function renderPublicHome({ icon, card, products, brands, occasions, esc }) {
  const benefits = [
    ['spark', 'Outfits que van contigo', 'Encuentra combinaciones según tu estilo y la ocasión. Guarda las que te gustan y explora nuevas posibilidades.'],
    ['store', 'Talento que está cerca', 'Descubre prendas y propuestas de marcas locales, reunidas en un catálogo para explorar a tu manera.'],
    ['heart', 'Tus favoritos, siempre a mano', 'Guarda las prendas y outfits que te gustan y vuelve a ellos cuando quieras.'],
  ];
  const steps = [
    ['Cuéntanos tu plan', 'Elige la ocasión y el estilo que quieres llevar.'],
    ['Descubre tu outfit', 'Explora una combinación de prendas pensada para ese plan.'],
    ['Hazlo tuyo', 'Cambia la combinación, guarda tus favoritos y revisa las prendas.'],
  ];
  const hints = {
    casual: ['sun', 'Cómoda, pero con estilo'],
    trabajo: ['briefcase', 'Lista para conquistar el día'],
    universidad: ['cap', 'De clases a un café'],
    noche: ['moon', 'Un outfit para recordar'],
  };
  return `<section class="hero" aria-labelledby="home-title">
    <div class="hero-copy">
      <p class="eyebrow">TU PRÓXIMO OUTFIT EMPIEZA AQUÍ</p>
      <h1 id="home-title"><span>Tu estilo.</span><span>Tu historia.</span><em>Tu próximo outfit.</em></h1>
      <p class="hero-description">Encuentra combinaciones para cada ocasión y prendas que reflejen tu estilo. Conectamos a compradoras con marcas locales, en un solo lugar.</p>
      <div class="hero-buttons">
        <button class="btn hero-primary" data-action="start-outfit">Encuentra tu outfit</button>
        <a class="btn secondary hero-entrepreneur" href="#registro-emprendedor">Soy emprendedora</a>
      </div>
      <p class="hero-connection">Tu estilo y el talento local, conectados.</p>
    </div>
    <div class="hero-image">
      <img src="assets/portada-editorial-v2.png" alt="Moda femenina: modelo con camisa vino y pantalón marfil en un escenario rosa de luz natural" fetchpriority="high" decoding="async" width="1672" height="941">
    </div>
  </section>

  <div class="value-strip" role="list" aria-label="Lo que puedes hacer en Outfitly">
    <div role="listitem">${icon('hanger')}<div><strong>Outfits según tu ocasión</strong><p>Encuentra combinaciones para cada momento de tu vida.</p></div></div>
    <div role="listitem">${icon('heart')}<div><strong>Guarda tus favoritos</strong><p>Prendas y outfits que te inspiran, siempre a mano.</p></div></div>
    <div role="listitem">${icon('store')}<div><strong>Descubre marcas locales</strong><p>Conectamos a compradoras con emprendimientos de moda.</p></div></div>
  </div>

  <section class="section" aria-labelledby="occasions-title">
    <div class="section-heading"><div><p class="eyebrow">CADA DÍA TIENE SU PROPIO ESTILO</p><h2 id="occasions-title">¿Qué plan tienes hoy?</h2></div><span class="quiet">Tú eliges el plan. Nosotros, la inspiración.</span></div>
    <div class="occasion-grid">${Object.entries(occasions).map(([id, label], i) => {
      const [glyph, hint] = hints[id] || ['spark', 'Encuentra una combinación para ti'];
      return `<button class="occasion-card editorial-occasion" data-action="occasion" data-id="${esc(id)}"><img src="${esc(occasionCards[id]?.photo||'assets/ocasiones/casual.png')}" alt="" loading="lazy" width="200" height="200"><div><strong>${esc(label)}</strong><span>${esc(occasionCards[id]?.description||hint)}</span></div>${icon('arrow')}</button>`;
    }).join('')}</div>
  </section>

  <section id="marcas-locales" class="local-banner" tabindex="-1" aria-labelledby="brands-title">
    <div><p class="eyebrow">EL TALENTO LOCAL SE VISTE BIEN</p><h2 id="brands-title">Pequeñas marcas.<br><em>Grandes historias.</em></h2><p>Outfitly propone conectar tu estilo con el talento de emprendimientos locales. Explora las marcas y encuentra tu próxima inspiración.</p><button class="btn light" data-route="marcas">Explora las marcas</button></div>
    <div class="brand-orbit has-logos">${brands.filter(b => !b.published).map(b => `<button data-action="brand" data-id="${esc(b.id)}" aria-label="Ver prendas de ${esc(b.name)}">${brandMark(b, esc)}<span>${esc(b.name)}</span></button>`).join('')}</div>
  </section>

  <section id="que-es-outfitly" class="section about-section" tabindex="-1" aria-labelledby="about-title">
    <div class="about-intro">
      <p class="eyebrow">MODA, INSPIRACIÓN Y TALENTO LOCAL</p>
      <h2 id="about-title">Menos dudas al elegir.<br><em>Más outfits que se sienten como tú.</em></h2>
      <p>Outfitly conecta a compradoras con marcas y emprendedoras locales. Descubre moda para mujeres, encuentra qué ponerte para cada ocasión y compra las prendas de tus combinaciones favoritas.</p>
    </div>
    <div class="benefit-grid">${benefits.map(([glyph, title, text]) => `<article class="benefit-card"><span class="benefit-icon">${icon(glyph)}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</div>
  </section>

  <section id="como-funciona" class="section how-section" tabindex="-1" aria-labelledby="how-title">
    <div class="section-heading"><div><p class="eyebrow">DE TU PLAN A TU PRÓXIMO OUTFIT</p><h2 id="how-title">Así empieza tu próxima combinación.</h2></div><span class="quiet">Tres pasos. Muchas posibilidades.</span></div>
    <div class="how-grid">${steps.map(([title, text], i) => `<article class="how-card"><span class="how-number">0${i + 1}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</div>
  </section>

  <section class="section" aria-labelledby="featured-title">
    <div class="section-heading"><div><p class="eyebrow">BUEN ESTILO, HECHO CERCA</p><h2 id="featured-title">Prendas que combinan contigo</h2></div><a class="text-link" href="#explorar">Explorar todas ${icon('arrow')}</a></div>
    <p class="section-note">Moda para mujeres de marcas locales, para combinar a tu manera.</p>
    <div class="product-grid">${products.slice(0, 4).map(card).join('')}</div>
  </section>

  <section class="section final-invitation" aria-labelledby="invitation-title">
    <p class="eyebrow">TU ESTILO TIENE MUCHAS POSIBILIDADES</p>
    <h2 id="invitation-title">Tu próximo outfit<br><em>puede empezar aquí.</em></h2>
    <p>Elige tu ocasión y descubre una combinación que va contigo.</p>
    <button class="btn" data-action="start-outfit">Encuentra tu outfit ${icon('arrow')}</button>
  </section>`;
}
