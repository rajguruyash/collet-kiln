// Every render on the site goes through a .stage: poster at once, studio pictures when three.js has loaded.
import { posterSVG } from '../studio3d/poster.js';
import { esc } from './catalog.js';

let studioPromise = null;

function afterLoadIdle() {
  return new Promise((resolve) => {
    const idle = () => ('requestIdleCallback' in window
      ? requestIdleCallback(() => resolve(), { timeout: 1200 })
      : requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
  });
}

/** Resolves to the studio, or null (no WebGL, failed chunk): the posters then stay. */
export function loadStudio() {
  studioPromise ??= afterLoadIdle()
    .then(() => import('../studio3d/index.js'))
    .then((module) => module.createStudio())
    .catch(() => null);
  return studioPromise;
}

/** Markup for a stage. Without a label it is decoration and hidden from assistive tech. */
export function stageHTML({ productId, variantId, view = 'card', kind = view, className = '', label = '', still = false }) {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<div class="stage stage--${kind} ${className}" ${a11y} data-product="${productId}" data-variant="${variantId}" data-view="${view}"${still ? ' data-still' : ''}>`
    + `<div class="stage__poster">${posterSVG(productId, variantId, view)}</div></div>`;
}

/** Draws each still stage under root once it nears the viewport. Returns a cleanup. */
export function mountStills(root) {
  const stages = root.querySelectorAll('.stage[data-still]');
  if (!stages.length) return () => {};
  let alive = true;
  const observer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach(({ target }) => {
      observer.unobserve(target);
      loadStudio().then(async (studio) => {
        if (!studio || !alive || !target.isConnected) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'stage__canvas';
        target.append(canvas);
        try {
          const { product: productId, variant: variantId, view } = target.dataset;
          await studio.snapshot(canvas, { productId, variantId, view });
          target.classList.add('is-drawn');
        } catch {
          canvas.remove();
        }
      });
    });
  }, { rootMargin: '200px' });
  stages.forEach((stage) => observer.observe(stage));
  return () => { alive = false; observer.disconnect(); };
}

/** A live, idling object in `el`. Safe to call setVariant/destroy before the studio has arrived. */
export function liveStage(el) {
  const { product: productId, view } = el.dataset;
  let variantId = el.dataset.variant;
  let handle = null;
  let dead = false;
  loadStudio().then((studio) => {
    if (!studio || dead || !el.isConnected) return;
    try { handle = studio.mountLive(el, { productId, variantId, view }); } catch { handle = null; }
  });
  return {
    setVariant(next) {
      variantId = next;
      el.dataset.variant = next;
      const poster = el.querySelector('.stage__poster');
      if (poster) poster.innerHTML = posterSVG(productId, next, view);
      handle?.setVariant(next)?.catch(() => {});
    },
    destroy() {
      dead = true;
      handle?.destroy();
      handle = null;
    },
  };
}
