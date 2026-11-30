// Collection: six lamps in a 5-4-3 rhythm. A card's render travels with you to its product page.
import { reveal } from '../../motion/index.js';
import { products, money, esc, nameHTML, isCeramic } from '../catalog.js';
import { stageHTML, mountStills } from '../stage.js';
import { navigate, isRouted } from '../router.js';

const RHYTHM = ['l', 'm', 's', 's', 'l', 'm'];

function card(product, index) {
  const size = RHYTHM[index % RHYTHM.length];
  const finishes = product.variants.map((v) => v.name).join(', ');
  return `
    <li class="card card--${size} card--${isCeramic(product) ? 'ceramic' : 'brass'}" data-reveal>
      <a class="card__link" href="/product/${product.id}" data-testid="product-card" data-product="${product.id}">
        ${stageHTML({ productId: product.id, variantId: product.variants[0].id, className: 'card__stage', still: true })}
        <span class="card__meta">
          <span class="card__name">${nameHTML(product)}</span>
          <span class="card__price">${money(product.price)}</span>
          <span class="card__line">${esc(product.line)}</span>
          <span class="card__swatches">
            ${product.variants.map((v) => `<span class="dot" style="--swatch:${v.swatch}" aria-hidden="true"></span>`).join('')}
            <span class="visually-hidden">Finishes: ${esc(finishes)}</span>
          </span>
        </span>
      </a>
    </li>`;
}

/** Lifts the card's render into a fixed box at the same spot, so it can outlive this page. */
function makeGhost(link) {
  const stage = link.querySelector('.stage');
  const box = stage.getBoundingClientRect();
  const ghost = document.createElement('div');
  ghost.className = `${stage.className} flip-ghost`;
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
    margin: '0', zIndex: '20', pointerEvents: 'none',
  });
  ghost.append(...stage.childNodes);
  return ghost;
}

export function mount(root) {
  const lowest = Math.min(...products.map((p) => p.price));
  root.innerHTML = `
    <header class="collection-head">
      <p class="stamp">Six lamps · batches of twelve</p>
      <h1 class="collection-head__title">Brass and <em>fired clay</em></h1>
      <p class="collection-head__note">Three are turned from solid brass. Three are stoneware with a turned brass ring or cap. All run at 2700 K on a cord dimmer, from ${money(lowest)}.</p>
    </header>
    <ul class="collection">${products.map(card).join('')}</ul>`;

  const list = root.querySelector('.collection');
  const onClick = (event) => {
    const link = event.target.closest('.card__link');
    if (!link || !isRouted(event, link)) return;
    event.preventDefault();
    navigate(link.href, { flip: makeGhost(link) });
  };
  list.addEventListener('click', onClick);
  const stopStills = mountStills(root);
  const stopReveal = reveal(root);
  return () => {
    list.removeEventListener('click', onClick);
    stopStills();
    stopReveal();
  };
}
