// Home, composed as a magazine spread: night hero, the workshop, the process, one featured lamp.
import { reveal } from '../../motion/index.js';
import { productById, money, nameHTML, describe } from '../catalog.js';
import { stageHTML, mountStills, liveStage } from '../stage.js';

const STEPS = [
  ['40 min', 'Turned', 'Gloaming starts as a 2.1 kg bar of brass. Its shaft spends about 40 minutes on the lathe.'],
  ['2.2 cm', 'Brushed', 'The finished shaft is brushed by hand along its length, so the grain runs straight and catches the light in one line.'],
  ['Fired twice', 'Glazed', 'Dimpsy is cast in two halves and the seam sanded out. Bisque fire, glaze, then the kiln again.'],
  ['30°', 'Cut', 'Dimmet is cut across after its first firing. The cut edge is dipped twice and reads darker than the body.'],
  ['12', 'Counted', 'A batch is twelve lamps. When the shelf is empty, the kiln is cooling.'],
];

const MATERIALS = [
  ['celadon', 'Celadon', 'Goes into the kiln grey and comes out the colour of a canal in March.'],
  ['tenmoku', 'Tenmoku', 'A dark brown glaze. On Glim it is brushed on, so top and sides take the light differently.'],
  ['brass', 'Raw brass', 'Darkens where your hand goes. Leave it, or rub it back with the cloth in the box.'],
];

function body() {
  const dimpsy = productById('dimpsy');
  const owl = productById('owl-light');
  const celadon = dimpsy.variants.find((v) => v.id === 'glaze-celadon');
  return `
    <section class="story" aria-labelledby="story-title">
      <p class="stamp story__note">The workshop</p>
      <div class="story__body" data-reveal>
        <h2 class="story__title" id="story-title">Two benches in an old <em>potbank.</em></h2>
        <p class="story__lede">We work beside the Trent &amp; Mersey canal in Longport, Stoke-on-Trent. One bench turns brass. The other casts, throws and glazes stoneware. The same person signs both.</p>
        <p>A desk lamp sits closer to you than any other light in the house. Ours stay low and warm, at 2700 K, with the dimmer on the cord where your hand already is.</p>
      </div>
      <figure class="story__figure" data-reveal>
        ${stageHTML({ productId: dimpsy.id, variantId: celadon.id, className: 'story__stage', label: describe(dimpsy, celadon), still: true })}
        <figcaption class="stamp story__caption">${dimpsy.name} in celadon. Light leaves through the open base. ${money(dimpsy.price + celadon.priceDelta)}.</figcaption>
      </figure>
    </section>
    <section class="process" aria-labelledby="process-title">
      <h2 class="process__title" id="process-title" data-reveal>How a lamp <em>gets made</em></h2>
      <ol class="process__list" data-reveal="stagger">
        ${STEPS.map(([measure, name, text]) => `
          <li class="process__step">
            <p class="stamp process__measure">${measure}</p>
            <h3 class="process__name">${name}</h3>
            <p>${text}</p>
          </li>`).join('')}
      </ol>
      <ul class="glaze" data-reveal="stagger">
        ${MATERIALS.map(([key, name, text]) => `
          <li class="glaze__block glaze__block--${key}">
            <h3 class="glaze__label"><em>${name}</em></h3>
            <p>${text}</p>
          </li>`).join('')}
      </ul>
    </section>
    <section class="featured" aria-labelledby="featured-title">
      ${stageHTML({ productId: owl.id, variantId: owl.variants[0].id, view: 'detail', className: 'featured__stage', label: describe(owl, owl.variants[0]) })}
      <div class="featured__text" data-reveal>
        <p class="stamp">Two joints · 60 cm reach · 800 lm</p>
        <h2 class="featured__title" id="featured-title">${nameHTML(owl)}</h2>
        <p>${owl.blurb}</p>
        <p class="featured__price">From ${money(owl.price)}</p>
        <p><a class="button" href="/product/${owl.id}">Look closer</a> <a class="text-link" href="/collection">All six lamps</a></p>
      </div>
    </section>`;
}

export function mount(root, { hero }) {
  const heroNode = hero.cloneNode(true);
  // On first load the painted hero is still in the page; the router has detached it, so put that same markup back.
  root.append(heroNode);
  root.insertAdjacentHTML('beforeend', body());
  heroNode.querySelector('[data-hero-price]').textContent = money(productById('gloaming').price);

  const live = [liveStage(heroNode.querySelector('.hero__stage'))];
  const featured = root.querySelector('.featured__stage');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    live.push(liveStage(featured));
  }, { rootMargin: '120px' });
  observer.observe(featured);

  const stopStills = mountStills(root);
  const stopReveal = reveal(root);
  return () => {
    observer.disconnect();
    live.forEach((handle) => handle.destroy());
    stopStills();
    stopReveal();
  };
}
