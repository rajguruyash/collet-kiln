// Product page: live object, finish picker (radio group with arrow keys), live price, story, specs.
import { reveal, flipToProduct } from '../../motion/index.js';
import { products, variantOf, priceOf, money, esc, nameHTML, describe, isCeramic } from '../catalog.js';
import { stageHTML, mountStills, liveStage } from '../stage.js';
import * as cart from '../cart.js';
import { announce } from '../announce.js';

function variantButton(variant, selected) {
  return `
    <button type="button" class="variant" role="radio" data-testid="variant-option" data-variant="${variant.id}"
      aria-checked="${selected}" tabindex="${selected ? 0 : -1}" style="--swatch:${variant.swatch}">
      <span class="variant__swatch" aria-hidden="true"></span>
      <span class="variant__name">${esc(variant.name)}</span>
      <span class="stamp variant__delta">${variant.priceDelta ? `+${money(variant.priceDelta)}` : 'Base'}</span>
    </button>`;
}

function template(product, variant) {
  const next = products[(products.indexOf(product) + 1) % products.length];
  return `
    <article class="product product--${isCeramic(product) ? 'ceramic' : 'brass'}">
      <div class="product__hero">
      ${stageHTML({ productId: product.id, variantId: variant.id, view: 'detail', className: 'product__stage', label: describe(product, variant) })}
      <p class="stamp product__caption">${esc(product.specs.Dimensions)}</p>
      <div class="product__info">
        <p class="stamp product__crumb"><a class="text-link" href="/collection">Collection</a> / ${esc(product.category)}</p>
        <h1 class="product__name">${nameHTML(product)}</h1>
        <p class="product__line">${esc(product.line)}</p>
        <p class="product__price" aria-live="polite" aria-atomic="true">${money(priceOf(product, variant))}</p>
        <p class="product__blurb">${esc(product.blurb)}</p>
        <div class="variants">
          <p class="stamp variants__label"><span id="finish-label">Finish</span>: <span class="variants__current">${esc(variant.name)}</span></p>
          <div class="variants__list" role="radiogroup" aria-labelledby="finish-label">
            ${product.variants.map((v) => variantButton(v, v.id === variant.id)).join('')}
          </div>
        </div>
        <button type="button" class="button button--buy product__add" data-testid="add-to-cart"><span>Add to cart&nbsp;·&nbsp;<span data-add-price>${money(priceOf(product, variant))}</span></span></button>
        <p class="stamp product__batch">Made in Longport in batches of twelve</p>
      </div>
      </div>
      <div class="product__body">
      <section class="product__story" aria-labelledby="story-title" data-reveal>
        <h2 id="story-title">From the <em>bench</em></h2>
        <p>${esc(product.story)}</p>
      </section>
      <section class="product__specs" aria-labelledby="specs-title" data-reveal>
        <h2 class="stamp" id="specs-title">Specification</h2>
        <dl class="specs">
          ${Object.entries(product.specs).map(([key, value]) => `<div class="specs__row"><dt class="stamp">${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}
        </dl>
      </section>
      </div>
      <nav class="product__next" aria-label="Next lamp" data-reveal>
        <a class="product__next-link" href="/product/${next.id}">
          ${stageHTML({ productId: next.id, variantId: next.variants[0].id, className: 'product__next-stage', still: true })}
          <span class="stamp">Next on the shelf</span>
          <span class="product__next-name">${nameHTML(next)}</span>
        </a>
      </nav>
    </article>`;
}

export function mount(root, { product, drawer, flip }) {
  let variant = product.variants[0];
  root.innerHTML = template(product, variant);
  const stage = root.querySelector('.product__stage');
  const group = root.querySelector('.variants__list');
  const buttons = [...group.querySelectorAll('.variant')];
  const addButton = root.querySelector('[data-testid="add-to-cart"]');
  let live = null;
  let alive = true;

  async function arrive() {
    if (flip) {
      document.body.append(flip);
      try { await flipToProduct(flip, stage); } catch { /* the page is complete without the flourish */ }
      // Seed the stage with the card's last picture so there is no blank frame while the live view starts.
      const seed = flip.querySelector('canvas');
      if (alive && seed && flip.classList.contains('is-drawn') && variant === product.variants[0]) {
        seed.removeAttribute('class'); // or the live view would adopt it
        seed.style.cssText = 'width:100%;height:100%;object-fit:contain';
        stage.querySelector('.stage__poster').replaceChildren(seed);
      }
      flip.remove();
    }
    if (alive) live = liveStage(stage);
  }

  function select(id, { focus = false } = {}) {
    const next = variantOf(product, id);
    buttons.forEach((button) => {
      const on = button.dataset.variant === next.id;
      button.setAttribute('aria-checked', String(on));
      button.tabIndex = on ? 0 : -1;
      if (on && focus) button.focus();
    });
    if (next === variant) return;
    variant = next;
    const price = money(priceOf(product, variant));
    root.querySelector('.product__price').textContent = price;
    root.querySelector('[data-add-price]').textContent = price;
    root.querySelector('.variants__current').textContent = variant.name;
    stage.setAttribute('aria-label', describe(product, variant));
    if (live) live.setVariant(variant.id);
    else stage.dataset.variant = variant.id; // picked mid-flight: the live view will start on this finish
  }

  group.addEventListener('click', (event) => {
    const button = event.target.closest('.variant');
    if (button) select(button.dataset.variant);
  });
  group.addEventListener('keydown', (event) => {
    const at = buttons.indexOf(event.target.closest('.variant'));
    if (at < 0) return;
    const last = buttons.length - 1;
    const to = {
      ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1,
      ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1,
      Home: 0, End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    select(buttons[to].dataset.variant, { focus: true });
  });
  addButton.addEventListener('click', () => {
    const added = cart.add(product.id, variant.id);
    announce(added ? `${product.name}, ${variant.name}, added to your cart.` : `Your cart already holds a full batch of ${cart.MAX_QTY}.`);
    drawer.open(addButton);
  });

  arrive();
  const stopStills = mountStills(root);
  const stopReveal = reveal(root);
  return () => {
    alive = false;
    flip?.remove();
    live?.destroy();
    stopStills();
    stopReveal();
  };
}
