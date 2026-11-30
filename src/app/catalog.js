// Read-only view of Blauman's product data, plus the formatting the pages share.
import data from '../data/products.json';

export const products = data.products;
export const productById = (id) => products.find((p) => p.id === id) || null;
export const variantOf = (product, variantId) => product.variants.find((v) => v.id === variantId) || product.variants[0];
export const priceOf = (product, variant) => product.price + variant.priceDelta;
export const isCeramic = (product) => /ceramic/i.test(product.category);

const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: data.currency, maximumFractionDigits: 0 });
export const money = (n) => format.format(n);

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** "No. 01 Gloaming" -> { number: "No. 01", word: "Gloaming" } */
export function splitName(product) {
  const [, number = '', word = product.name] = /^(No\.\s*\d+)\s+(.+)$/.exec(product.name) || [];
  return { number, word };
}

export function nameHTML(product) {
  const { number, word } = splitName(product);
  return `<span class="name__number">${esc(number)}</span> <em>${esc(word)}</em>`;
}

export const describe = (product, variant) => `${product.name} lamp, ${variant.name.toLowerCase()} finish`;
