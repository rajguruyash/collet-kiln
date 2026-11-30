// QA interaction suite. Only bundled when built with VITE_SELFTEST=1 (see main.js); normal builds leave it out.
// Open /product/dimpsy: results are printed over the page, so a studio screenshot records them.
// Key presses are synthetic events and Tab stops are counted from the DOM (each one is focused to prove it can be).
const results = [];
const notes = [];
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const id = (t) => $(`[data-testid="${t}"]`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000) => {
  const end = performance.now() + ms;
  while (!fn() && performance.now() < end) await wait(40);
  return !!fn();
};
const key = (el, k, shiftKey = false) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }));
const active = () => document.activeElement;

const box = document.createElement('pre');
box.style.cssText = 'position:fixed;inset:0;z-index:99999;margin:0;padding:6px;background:#fff;color:#000;font:10px/1.25 monospace;white-space:pre-wrap;overflow:hidden';
function show(done = false) {
  const failed = results.filter(([pass]) => !pass);
  box.textContent = [
    `${done ? 'DONE' : 'running'}: ${results.length - failed.length}/${results.length} pass`,
    ...failed.map(([, name]) => `FAIL ${name}`),
    ...notes,
    ...results.filter(([pass]) => pass).map(([, name]) => `ok ${name}`),
  ].join('\n');
  if (!box.isConnected) document.body.append(box);
}
const ok = (name, pass, extra = '') => { results.push([!!pass, name + (extra && !pass ? ` (${extra})` : '')]); show(); };

async function go(path) {
  const link = document.createElement('a');
  link.href = path;
  document.body.append(link);
  link.click();
  link.remove();
  await wait(60);
}

/** Counts what Tab can reach on the current page and notes any target under 24 px. */
function tabStops(label) {
  const stops = $$('a[href], button, input, select, textarea, [tabindex]').filter((el) => !box.contains(el)
    && el.tabIndex >= 0 && !el.disabled && !el.closest('[hidden], [inert]') && el.getClientRects().length
    && getComputedStyle(el).visibility !== 'hidden');
  const before = active();
  const unfocusable = stops.filter((el) => { el.focus({ preventScroll: true }); return active() !== el; });
  before?.focus?.({ preventScroll: true });
  const small = stops.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 24 || r.height < 24; })
    .map((el) => `${el.className || el.tagName} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
  notes.push(`TABS ${label}: ${stops.length}${unfocusable.length ? ` (${unfocusable.length} refused focus)` : ''}${small.length ? ` SMALL ${small.join('; ')}` : ''}`);
  show();
}

/** Mean brightness and warmth of the live canvas: moves a lot between glazes, barely with the idle turn. */
function tone() {
  const canvas = $('.product__stage > canvas');
  if (!canvas?.width) return null;
  const small = document.createElement('canvas');
  small.width = 32; small.height = 32;
  const ctx = small.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 32, 32);
  const data = ctx.getImageData(8, 8, 16, 16).data;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
  return sum / (data.length / 4);
}

async function run() {
  const price = () => $('.product__price').textContent;
  const options = () => $$('[data-testid="variant-option"]');

  ok('3D live view drawn', await until(() => $('.product__stage').classList.contains('is-drawn'), 6000));
  await wait(1300);
  const bisque = tone();
  options()[2].click();
  const changed = await until(() => bisque !== null && Math.abs(tone() - bisque) > 8);
  ok('3D finish change repaints', changed, `tone ${bisque} -> ${tone()}`);
  options()[0].click();

  const v = options();
  const checked = () => v.findIndex((b) => b.getAttribute('aria-checked') === 'true');
  v[0].focus({ preventScroll: true }); key(v[0], 'ArrowRight');
  ok('arrow right picks 2nd and focuses it', checked() === 1 && active() === v[1]);
  ok('price follows finish', price() === '$220', price());
  key(v[1], 'ArrowLeft'); key(v[0], 'ArrowLeft'); ok('arrow left wraps', checked() === 2 && price() === '$235');
  key(v[2], 'Home'); key(v[0], 'ArrowDown'); ok('Home then ArrowDown', checked() === 1);
  ok('one tab stop in the finish group', v.filter((b) => b.tabIndex === 0).length === 1);
  tabStops('/product/dimpsy');

  const drawer = $('.drawer');
  const add = id('add-to-cart');
  add.focus({ preventScroll: true }); add.click(); await wait(80);
  ok('add opens drawer', !drawer.hidden);
  ok('focus on close', active() === id('cart-close'));
  ok('page inert', $('#app').inert && $('.site-header').inert);
  ok('decrease disabled at 1', id('qty-decrease').disabled);
  ok('3D drawer thumb drawn', await until(() => !!$('.line__thumb.is-drawn')));
  id('qty-increase').click();
  ok('increase to 2 and subtotal', $('[data-subtotal]').textContent === '$440' && !id('qty-decrease').disabled);
  for (let i = 0; i < 9; i += 1) id('qty-increase').click();
  id('qty-increase').focus(); id('qty-increase').click();
  ok('increase disabled at 12', id('qty-increase').disabled && $('.stepper__value').textContent === '12');
  ok('focus stays in dialog at limit', drawer.contains(active()) && !active().disabled);
  await wait(700);
  tabStops('drawer, one line at 12');
  const inside = $$('.drawer__panel a[href], .drawer__panel button:not([disabled])').filter((n) => !n.closest('[hidden]'));
  inside.at(-1).focus(); key(inside.at(-1), 'Tab'); ok('Tab wraps to first', active() === inside[0]);
  key(inside[0], 'Tab', true); ok('Shift+Tab wraps to last', active() === inside.at(-1));
  key(active(), 'Escape');
  ok('Escape closes', await until(() => drawer.hidden) && !$('#app').inert);
  ok('focus back on add', active() === add);
  id('cart-button').click(); await wait(80); $('.line__remove').click();
  ok('remove shows empty state', !$('.drawer__empty').hidden && $('.drawer__foot').hidden && drawer.contains(active()));
  id('cart-close').click(); ok('close button closes', await until(() => drawer.hidden));

  add.click(); await wait(80); id('checkout').click();
  ok('drawer checkout routes', await until(() => drawer.hidden) && location.pathname === '/checkout' && !!id('checkout-form'));
  tabStops('/checkout with 1 lamp');
  const form = id('checkout-form');
  form.requestSubmit();
  ok('empty submit shows 5 errors', $$('.field__error:not([hidden])').length === 5);
  ok('focus on first invalid field', active().name === 'email', active().name);
  const set = (name, value) => { const input = form.elements.namedItem(name); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
  set('email', 'bad'); form.requestSubmit(); ok('bad email rejected', form.isConnected);
  [['email', 'a@b.co'], ['name', '<b>Ada</b> L'], ['address', '1 Canal St'], ['city', 'Stoke'], ['postcode', 'ST6']].forEach(([n, val]) => set(n, val));
  form.requestSubmit();
  ok('confirmation shown, name escaped', !!$('.confirm__title') && !$('.confirm__title b'));
  ok('cart cleared', $('.site-header__count').textContent === '0');
  tabStops('/checkout confirmation');
  await go('/'); await go('/checkout');
  tabStops('/checkout empty cart');

  await go('/'); ok('home hero returns', $$('[data-testid="hero"]').length === 1);
  tabStops('/');
  id('nav-collection').click(); await wait(60);
  ok('collection has 6 cards', $$('[data-testid="product-card"][data-product]').length === 6);
  tabStops('/collection');
  const card = $('[data-product="glim"]');
  card.scrollIntoView({ block: 'center' });
  ok('3D card still drawn', await until(() => !!card.querySelector('.stage.is-drawn'), 5000));
  card.click(); await wait(60);
  ok('card lifts a ghost', !!$('.flip-ghost') || matchMedia('(prefers-reduced-motion: reduce)').matches);
  ok('card to product, ghost gone', await until(() => !$('.flip-ghost')) && location.pathname === '/product/glim');
  ok('3D live after card click', await until(() => $('.product__stage').classList.contains('is-drawn'), 6000));
  ok('card still not adopted as live canvas', !$('.product__stage .stage__poster canvas.stage__canvas'));
  history.back();
  ok('back returns to collection', await until(() => location.pathname === '/collection' && $$('.card').length === 6));
  for (const slug of ['gloaming', 'owl-light', 'glim', 'cockshut', 'dimmet']) {
    await go(`/product/${slug}`);
    tabStops(`/product/${slug}`);
  }
  await go('/nope'); tabStops('404');
}

run().catch((error) => ok(`threw: ${error.message}`, false)).finally(() => show(true));
