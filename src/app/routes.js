import { productById } from './catalog.js';
import * as home from './pages/home.js';
import * as collection from './pages/collection.js';
import * as product from './pages/product.js';
import * as checkout from './pages/checkout.js';
import * as notfound from './pages/notfound.js';

const BRAND = 'Collet & Kiln';

export function createRoutes({ hero, drawer }) {
  return (path) => {
    if (path === '/') return { name: 'home', page: home, title: `${BRAND} · Desk lamps from Longport`, params: { hero } };
    if (path === '/collection') return { name: 'collection', page: collection, title: `The collection · ${BRAND}`, params: {} };
    if (path === '/checkout') return { name: 'checkout', page: checkout, title: `Checkout (demo) · ${BRAND}`, params: {} };
    const item = productById(/^\/product\/([a-z0-9-]+)$/.exec(path)?.[1]);
    if (item) return { name: 'product', page: product, title: `${item.name} · ${BRAND}`, params: { product: item, drawer } };
    return { name: 'notfound', page: notfound, title: `Not on the shelf · ${BRAND}`, params: {} };
  };
}
