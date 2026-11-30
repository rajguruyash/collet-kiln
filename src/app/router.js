// History router. A page module exports mount(root, params) and returns its own unmount.
let root = null;
let resolve = null;
let unmount = null;
let currentPath = '';
let announceTitle = () => {};

const normalise = (path) => path.replace(/\/+$/, '') || '/';

function render({ scrollY = 0, flip = null, initial = false } = {}) {
  const path = normalise(location.pathname);
  const route = resolve(path);
  currentPath = path + location.search;
  window.dispatchEvent(new CustomEvent('app:navigate'));
  unmount?.();
  unmount = null;
  document.querySelectorAll('.flip-ghost').forEach((ghost) => ghost.remove());
  document.documentElement.dataset.page = route.name;
  document.title = route.title;
  document.querySelectorAll('.site-header__link').forEach((link) => {
    if (normalise(link.pathname) === path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  root.replaceChildren();
  window.scrollTo({ top: 0, behavior: 'instant' });
  unmount = route.page.mount(root, { ...route.params, query: new URLSearchParams(location.search), flip });
  root.classList.remove('page--enter');
  if (!initial) {
    void root.offsetWidth; // restart the entrance
    root.classList.add('page--enter');
  }
  if (scrollY) window.scrollTo({ top: scrollY, behavior: 'instant' });
  if (!initial) {
    root.focus({ preventScroll: true });
    announceTitle(route.title);
  }
}

export function navigate(href, options = {}) {
  const url = new URL(href, location.href);
  if (normalise(url.pathname) + url.search === currentPath) {
    window.dispatchEvent(new CustomEvent('app:navigate'));
    window.scrollTo({ top: 0 });
    root.focus({ preventScroll: true });
    return;
  }
  history.replaceState({ y: window.scrollY }, '');
  history.pushState({ y: 0 }, '', url.pathname + url.search);
  render(options);
}

/** True for a plain left click on a same-origin page link that the router should take. */
export function isRouted(event, link) {
  return !(event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    || link.target || link.hasAttribute('download') || link.origin !== location.origin || link.getAttribute('href').startsWith('#'));
}

export function startRouter(options) {
  ({ root, resolve } = options);
  announceTitle = options.announce || announceTitle;
  history.scrollRestoration = 'manual';
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link || !isRouted(event, link)) return;
    event.preventDefault();
    navigate(link.href);
  });
  window.addEventListener('popstate', (event) => {
    if (normalise(location.pathname) + location.search !== currentPath) render({ scrollY: event.state?.y || 0 });
  });
  render({ initial: true, scrollY: history.state?.y || 0 });
}
