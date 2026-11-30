// Cart drawer: modal dialog with a focus trap, Escape, quantity steppers and an empty state.
import { drawer as drawerMotion } from '../motion/index.js';
import * as cart from './cart.js';
import { esc, money } from './catalog.js';
import { stageHTML, mountStills } from './stage.js';
import { navigate } from './router.js';
import { announce } from './announce.js';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initDrawer() {
  const el = document.querySelector('.drawer');
  const panel = el.querySelector('.drawer__panel');
  const list = el.querySelector('.drawer__lines');
  const empty = el.querySelector('.drawer__empty');
  const foot = el.querySelector('.drawer__foot');
  const total = el.querySelector('[data-subtotal]');
  const closeButton = el.querySelector('[data-testid="cart-close"]');
  const cartButton = document.querySelector('[data-testid="cart-button"]');
  const countEl = cartButton.querySelector('.site-header__count');
  const outside = () => document.querySelectorAll('.skip-link, .site-header, #app, .site-footer');
  const motion = drawerMotion(el);
  const rows = new Map(); // key -> { node, cleanup }
  let isOpen = false;
  let opener = null;

  function createRow(line) {
    const { product, variant, key } = line;
    const node = document.createElement('li');
    node.className = 'line';
    node.dataset.key = key;
    const label = `${product.name}, ${variant.name}`;
    node.innerHTML = `
      ${stageHTML({ productId: product.id, variantId: variant.id, kind: 'thumb', className: 'line__thumb', still: true })}
      <div class="line__info">
        <a class="line__name" href="/product/${product.id}">${esc(product.name)}</a>
        <p class="stamp line__finish">${esc(variant.name)} · ${money(line.unit)} each</p>
      </div>
      <p class="line__price"></p>
      <div class="stepper" role="group" aria-label="Quantity, ${esc(label)}">
        <button type="button" class="stepper__btn" data-testid="qty-decrease" data-step="-1" aria-label="One fewer ${esc(label)}">&minus;</button>
        <span class="stepper__value"></span>
        <button type="button" class="stepper__btn" data-testid="qty-increase" data-step="1" aria-label="One more ${esc(label)}">+</button>
      </div>
      <button type="button" class="text-link line__remove" aria-label="Remove ${esc(label)}">Remove</button>`;
    list.append(node);
    return { node, cleanup: mountStills(node) };
  }

  function render() {
    const lines = cart.lines();
    const keys = new Set(lines.map((l) => l.key));
    rows.forEach((row, key) => {
      if (keys.has(key)) return;
      row.cleanup();
      row.node.remove();
      rows.delete(key);
    });
    lines.forEach((line) => {
      if (!rows.has(line.key)) rows.set(line.key, createRow(line));
      const { node } = rows.get(line.key);
      node.querySelector('.stepper__value').textContent = line.qty;
      node.querySelector('.line__price').textContent = money(line.total);
      node.querySelector('[data-step="-1"]').disabled = line.qty <= 1;
      node.querySelector('[data-step="1"]').disabled = line.qty >= cart.MAX_QTY;
    });
    list.hidden = !lines.length;
    foot.hidden = !lines.length;
    empty.hidden = lines.length > 0;
    total.textContent = money(cart.subtotal());
    countEl.textContent = cart.count();
    countEl.dataset.count = cart.count();
    cartButton.querySelector('[data-count-unit]').textContent = cart.count() === 1 ? ' item' : ' items';
  }

  function open(from) {
    if (isOpen) return;
    isOpen = true;
    opener = from || document.activeElement;
    el.hidden = false;
    outside().forEach((node) => { node.inert = true; });
    document.documentElement.classList.add('is-locked');
    document.documentElement.style.overflow = 'hidden';
    cartButton.setAttribute('aria-expanded', 'true');
    motion.open();
    closeButton.focus({ preventScroll: true });
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    outside().forEach((node) => { node.inert = false; });
    document.documentElement.classList.remove('is-locked');
    document.documentElement.style.overflow = '';
    cartButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) (opener?.isConnected ? opener : cartButton).focus({ preventScroll: true });
    else if (el.contains(document.activeElement)) document.activeElement.blur();
    Promise.resolve(motion.close()).then(() => { el.hidden = !isOpen; });
  }

  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    const node = button?.closest('.line');
    if (!node) return;
    const { key } = node.dataset;
    const line = cart.lines().find((l) => l.key === key);
    if (!line) return;
    if (button.dataset.step) {
      const next = line.qty + Number(button.dataset.step);
      cart.setQty(key, next);
      announce(`${line.product.name}: ${Math.min(cart.MAX_QTY, Math.max(1, next))}. Subtotal ${money(cart.subtotal())}.`);
      // A button that has just disabled itself would drop focus out of the dialog.
      if (button.disabled) node.querySelector('.stepper__btn:not([disabled])')?.focus();
      return;
    }
    const neighbour = node.nextElementSibling || node.previousElementSibling;
    cart.remove(key);
    announce(`${line.product.name} removed.`);
    (neighbour?.querySelector('.line__remove') || closeButton).focus();
  });

  el.addEventListener('click', (event) => {
    if (event.target.closest('.drawer__scrim, [data-testid="cart-close"]')) close();
    if (event.target.closest('[data-testid="checkout"]')) {
      close({ restoreFocus: false });
      navigate('/checkout');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const items = [...panel.querySelectorAll(FOCUSABLE)].filter((n) => !n.closest('[hidden]'));
    const first = items[0];
    const last = items[items.length - 1];
    const inside = panel.contains(document.activeElement);
    if (event.shiftKey && (!inside || document.activeElement === first)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (!inside || document.activeElement === last)) { event.preventDefault(); first.focus(); }
  });

  cartButton.addEventListener('click', () => open(cartButton));
  window.addEventListener('app:navigate', () => close({ restoreFocus: false }));
  cart.subscribe(render);
  render();
  return { open, close };
}
