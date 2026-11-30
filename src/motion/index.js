// Tracy owns src/motion/. "Turned, not tossed": settle for arrivals, weight for things with mass, detent for picks.
// The app calls these; motion never touches the cart or the router. Reduced motion: everything instant, same content.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { eases, timing } from './tokens.js';

gsap.registerPlugin(Flip);
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export function reduced() { return mq.matches; }

/** Reveals every [data-reveal] block under root as it nears the viewport. data-reveal="stagger" staggers children. */
export function reveal(root) {
  if (reduced() || !('IntersectionObserver' in window)) return () => {};
  const ease = eases().settle;
  const t = timing();
  const blocks = [...root.querySelectorAll('[data-reveal]')];
  const targets = (el) => (el.dataset.reveal === 'stagger' ? [...el.children] : [el]);
  const tweens = [];
  const pending = new Set(blocks);
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach(({ target }) => {
      io.unobserve(target);
      pending.delete(target);
      tweens.push(gsap.to(targets(target), {
        opacity: 1, y: 0, duration: t.settle, ease, stagger: t.stagger, clearProps: 'opacity,transform',
      }));
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  blocks.forEach((el) => { gsap.set(targets(el), { opacity: 0, y: 24 }); io.observe(el); });
  return () => {
    io.disconnect();
    tweens.forEach((tw) => tw.kill());
    pending.forEach((el) => gsap.set(targets(el), { clearProps: 'opacity,transform' }));
  };
}

/** Shared element: the card's render (a fixed .flip-ghost at its old rect) settles onto the product stage. */
export function flipToProduct(fromEl, toEl) {
  if (reduced() || !fromEl || !toEl) return Promise.resolve();
  const tween = Flip.fit(fromEl, toEl, { duration: timing().settle, ease: eases().settle, absolute: true, scale: false });
  return tween ? tween.then(() => {}) : Promise.resolve();
}

/** The cart drawer: a weighted panel over a dimming scrim. The app un-hides before open() and hides after close(). */
export function drawer(el) {
  const panel = el.querySelector('.drawer__panel');
  const scrim = el.querySelector('.drawer__scrim');
  let tl = null;
  const run = (opening) => {
    tl?.kill();
    if (reduced()) { gsap.set(panel, { xPercent: opening ? 0 : 100 }); gsap.set(scrim, { opacity: opening ? 1 : 0 }); return Promise.resolve(); }
    const d = timing().weight;
    const ease = eases().weight;
    tl = gsap.timeline();
    tl.to(scrim, { opacity: opening ? 1 : 0, duration: d * 0.8, ease }, 0)
      .to(panel, { xPercent: opening ? 0 : 100, duration: d, ease }, 0);
    return tl.then(() => {});
  };
  return {
    open() { gsap.set(panel, { xPercent: 100 }); gsap.set(scrim, { opacity: 0 }); return run(true); },
    close() { return run(false); },
  };
}
