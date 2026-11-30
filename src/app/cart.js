// Cart store. Lives in localStorage when it can; works in memory when storage is blocked.
import { productById, priceOf } from './catalog.js';

const KEY = 'ck-cart-v1';
export const MAX_QTY = 12; // one batch

const keyOf = (productId, variantId) => `${productId}:${variantId}`;
const clamp = (n) => Math.min(MAX_QTY, Math.max(1, Math.round(n) || 1));

/** Drops anything the current product data no longer knows about. */
function clean(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.flatMap((item) => {
    const product = productById(item?.productId);
    const known = product?.variants.some((v) => v.id === item.variantId);
    const key = keyOf(item?.productId, item?.variantId);
    if (!known || seen.has(key)) return [];
    seen.add(key);
    return [{ productId: item.productId, variantId: item.variantId, qty: clamp(item.qty) }];
  });
}

function load() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return []; }
}

let items = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  items = next;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage blocked: keep going in memory */ }
  emit();
}

window.addEventListener('storage', (event) => {
  if (event.key === KEY) { items = load(); emit(); }
});

export function lines() {
  return items.map((item) => {
    const product = productById(item.productId);
    const variant = product.variants.find((v) => v.id === item.variantId);
    const unit = priceOf(product, variant);
    return { key: keyOf(item.productId, item.variantId), product, variant, qty: item.qty, unit, total: unit * item.qty };
  });
}
export const count = () => items.reduce((sum, item) => sum + item.qty, 0);
export const subtotal = () => lines().reduce((sum, line) => sum + line.total, 0);

/** Returns false when that line already holds a full batch. */
export function add(productId, variantId) {
  const key = keyOf(productId, variantId);
  const found = items.find((i) => keyOf(i.productId, i.variantId) === key);
  if (found && found.qty >= MAX_QTY) return false;
  commit(found
    ? items.map((i) => (i === found ? { ...i, qty: i.qty + 1 } : i))
    : clean([...items, { productId, variantId, qty: 1 }]));
  return true;
}
export const setQty = (key, qty) => commit(items.map((i) => (keyOf(i.productId, i.variantId) === key ? { ...i, qty: clamp(qty) } : i)));
export const remove = (key) => commit(items.filter((i) => keyOf(i.productId, i.variantId) !== key));
export const clear = () => commit([]);

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
