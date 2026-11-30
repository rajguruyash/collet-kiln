// Demo checkout. Nothing is sent: there is no request, no card field and no stored personal data.
import { reveal } from '../../motion/index.js';
import * as cart from '../cart.js';
import { products, money, esc, priceOf } from '../catalog.js';
import { stageHTML, mountStills } from '../stage.js';
import { announce } from '../announce.js';

const field = ({ name, label, type = 'text', autocomplete, size = 'full' }) => `
  <div class="field field--${size}">
    <label class="field__label" for="co-${name}">${label}</label>
    <input class="field__input" id="co-${name}" name="${name}" type="${type}" autocomplete="${autocomplete}" required aria-describedby="co-${name}-error" />
    <p class="field__error" id="co-${name}-error" hidden></p>
  </div>`;

const formHTML = `
  <header class="checkout__head">
    <p class="demo-banner" role="note"><strong>Demonstration shop.</strong> Nothing is sent, nothing is charged and no lamp will arrive.</p>
    <h1 class="checkout__title">Checkout</h1>
  </header>
  <form class="checkout__form" data-testid="checkout-form" novalidate>
    <fieldset class="fieldset"><legend class="stamp fieldset__legend">1 · Contact</legend>
      ${field({ name: 'email', label: 'Email', type: 'email', autocomplete: 'email' })}
    </fieldset>
    <fieldset class="fieldset"><legend class="stamp fieldset__legend">2 · Shipping</legend>
      ${field({ name: 'name', label: 'Full name', autocomplete: 'name' })}
      ${field({ name: 'address', label: 'Street address', autocomplete: 'street-address' })}
      ${field({ name: 'city', label: 'Town or city', autocomplete: 'address-level2', size: 'half' })}
      ${field({ name: 'postcode', label: 'Postcode or ZIP', autocomplete: 'postal-code', size: 'half' })}
      <div class="field field--full">
        <label class="field__label" for="co-country">Country</label>
        <select class="field__input" id="co-country" name="country" autocomplete="country-name">
          <option>United Kingdom</option><option>United States</option><option>Ireland</option><option>Somewhere else</option>
        </select>
      </div>
    </fieldset>
    <fieldset class="fieldset fieldset--demo"><legend class="stamp fieldset__legend">3 · Payment (demo)</legend>
      <div class="paycard">
        <p class="stamp paycard__label">Pretend card</p>
        <p class="paycard__number">0000 0000 0000 0000</p>
        <p class="paycard__note">This block is a stand-in. It asks for no card details and sends nothing.</p>
      </div>
    </fieldset>
    <button type="submit" class="button button--buy checkout__submit">Place demo order</button>
    <p class="stamp checkout__hint" data-hint hidden>Add a lamp to your cart to place the demo order.</p>
  </form>
  <aside class="summary" aria-labelledby="summary-title">
    <h2 class="summary__title" id="summary-title">Your order</h2>
    <div data-summary></div>
  </aside>`;

function summaryHTML(lines, total) {
  if (!lines.length) return `<div class="empty"><p>Your cart is empty.</p><p><a class="text-link" href="/collection">Choose a lamp</a></p></div>`;
  return `
    <ul class="summary__lines">
      ${lines.map((line) => `
        <li class="summary__line">
          ${stageHTML({ productId: line.product.id, variantId: line.variant.id, kind: 'thumb', className: 'summary__thumb', still: true })}
          <span class="summary__name">${esc(line.product.name)}<span class="stamp">${esc(line.variant.name)} × ${line.qty}</span></span>
          <span class="summary__price">${money(line.total)}</span>
        </li>`).join('')}
    </ul>
    <dl class="summary__totals">
      <div class="summary__row"><dt>Subtotal</dt><dd>${money(total)}</dd></div>
      <div class="summary__row"><dt>Shipping</dt><dd>Not charged in this demo</dd></div>
      <div class="summary__row summary__row--total"><dt>Total</dt><dd>${money(total)}</dd></div>
    </dl>`;
}

const sampleOrder = () => {
  const [product] = products;
  const variant = product.variants[0];
  const total = priceOf(product, variant);
  return { name: 'Sample Reader', lines: [{ product, variant, qty: 1, total }], total };
};

function confirmHTML({ name, lines, total }) {
  return `
    <section class="confirm">
      <p class="stamp confirm__stamp">Demo order · not sent</p>
      <h1 class="confirm__title" tabindex="-1">Noted, <em>${esc(name.trim().split(/\s+/)[0])}.</em></h1>
      <p class="confirm__body">Nothing left this page and nothing was charged. In a working shop, this is where your lamp would join the next batch of twelve.</p>
      <div class="summary confirm__summary">${summaryHTML(lines, total)}</div>
      <p><a class="button" href="/collection">Back to the collection</a> <a class="text-link" href="/">Home</a></p>
    </section>`;
}

function problemWith(input) {
  const value = input.value.trim();
  if (!value) return `Enter your ${input.labels[0].textContent.toLowerCase()}.`;
  if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter an email address like name@example.com.';
  return '';
}

export function mount(root, { query }) {
  const cleanups = [];
  let stopStills = () => {};

  function showConfirmation(order) {
    cleanups.splice(0).forEach((fn) => fn());
    stopStills();
    root.innerHTML = `<div class="checkout">${confirmHTML(order)}</div>`;
    stopStills = mountStills(root);
  }

  // /checkout?preview=confirm shows the confirmation state with a sample order, for design review and QA shots.
  if (query.get('preview') === 'confirm') {
    showConfirmation(sampleOrder());
    return () => stopStills();
  }

  root.innerHTML = `<div class="checkout">${formHTML}</div>`;
  const form = root.querySelector('form');
  const summary = root.querySelector('[data-summary]');
  const submit = form.querySelector('[type="submit"]');
  const hint = form.querySelector('[data-hint]');
  const required = [...form.querySelectorAll('input[required]')];

  function renderSummary() {
    stopStills();
    const lines = cart.lines();
    summary.innerHTML = summaryHTML(lines, cart.subtotal());
    submit.disabled = !lines.length;
    hint.hidden = lines.length > 0;
    stopStills = mountStills(summary);
  }

  function check(input) {
    const message = problemWith(input);
    const error = form.querySelector(`#${input.id}-error`);
    error.textContent = message;
    error.hidden = !message;
    input.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  }

  form.addEventListener('input', (event) => {
    if (event.target.getAttribute('aria-invalid') === 'true') check(event.target);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = required.filter((input) => !check(input));
    if (invalid.length) {
      invalid[0].focus();
      announce(`${invalid.length} ${invalid.length === 1 ? 'field needs' : 'fields need'} attention.`);
      return;
    }
    const order = { name: form.elements.namedItem('name').value, lines: cart.lines(), total: cart.subtotal() };
    if (!order.lines.length) return;
    showConfirmation(order);
    cart.clear();
    window.scrollTo({ top: 0, behavior: 'instant' });
    root.querySelector('.confirm__title').focus({ preventScroll: true });
  });

  renderSummary();
  cleanups.push(cart.subscribe(renderSummary), reveal(root));
  return () => {
    cleanups.splice(0).forEach((fn) => fn());
    stopStills();
  };
}
