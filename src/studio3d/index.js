// Tracy owns src/studio3d/. The only 3D entry the app imports (interface frozen in company/05-architecture.md).
// ONE WebGLRenderer on a detached canvas; every view gets its pixels by drawImage into its own 2D canvas.
import { AgXToneMapping, WebGLRenderer, MathUtils } from 'three';
import { buildView, fit, hasModel, compileAll } from './views.js';
import { material, warmTextures } from './materials.js';
import { environment } from './env.js';

const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const frame = () => new Promise((r) => requestAnimationFrame(r));
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const MAX_LIVE = 2;
const LINEN_BASE = 1.4;

function idleTokens() {
  const css = getComputedStyle(document.documentElement);
  const num = (name, fallback) => { const v = parseFloat(css.getPropertyValue(name)); return Number.isFinite(v) ? v : fallback; };
  return {
    turn: MathUtils.degToRad(num('--idle-turn-deg', 6)), turnPeriod: num('--idle-turn-period', 14) * 1000,
    breath: num('--idle-breath', 0.04), breathPeriod: num('--idle-breath-period', 6) * 1000,
  };
}

let renderer = null;
let glW = 0;
let glH = 0;

// Renders at `scale` of the target size and lets drawImage scale it up (the adaptive budget lowers scale first).
function draw(view, ctx, w, h, scale = 1) {
  const rw = Math.max(1, Math.round(w * scale)); const rh = Math.max(1, Math.round(h * scale));
  if (rw > glW || rh > glH) {
    glW = Math.max(glW, rw); glH = Math.max(glH, rh);
    renderer.setSize(glW, glH, false);
  }
  renderer.setViewport(0, glH - rh, rw, rh);
  renderer.setScissor(0, glH - rh, rw, rh);
  renderer.render(view.scene, view.camera);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(renderer.domElement, 0, 0, rw, rh, 0, 0, w, h);
}

// Frame budget, from measured cost on THIS device (no environment sniffing). Over ~12 ms a frame: render smaller
// (down to half size). Still costly: skip frames so drawing takes at most a third of the main thread. Over 50 ms at
// half size: the device cannot idle-animate without hurting input, so it holds a still frame and redraws only on change.
const BUDGET = { scaleAt: 12, skipAt: 8, stillAt: 50, minScale: 0.5 };
function budget(live, cost, now) {
  live.frames += 1;
  if (live.frames <= 2) return; // the first frames carry one-off uploads
  live.cost = live.cost ? live.cost * 0.7 + cost * 0.3 : cost;
  if (live.cost > BUDGET.scaleAt && live.scale > BUDGET.minScale) { live.scale = Math.max(BUDGET.minScale, live.scale * 0.8); live.cost = 0; }
  live.next = live.cost > BUDGET.skipAt ? now + live.cost * 3 : 0;
  if (live.cost > BUDGET.stillAt && live.scale <= BUDGET.minScale) live.still = true;
}

function pose(view, now, idle, still) {
  const t = still ? 0 : now;
  view.turntable.rotation.y = idle.turn * Math.sin((2 * Math.PI * t) / idle.turnPeriod);
  const k = 1 + idle.breath * Math.sin((2 * Math.PI * t) / idle.breathPeriod);
  view.lamps.forEach((l) => { l.light.intensity = l.baseLight * (still ? 1 : k); });
  material('shade-linen').emissiveIntensity = LINEN_BASE * (still ? 1 : k);
}

// ---------- live views ----------
const lives = [];
let idle = null;
let rafId = 0;

function loop(now) {
  rafId = 0;
  if (document.hidden) return;
  const still = reducedMQ.matches;
  let again = false;
  for (const live of lives) {
    if (!live.view || live.paused || !live.onScreen || !live.w) continue;
    const calm = still || live.still;
    if (calm && !live.dirty) continue;
    if (!calm && !live.dirty && now < live.next) { again = true; continue; }
    const t0 = performance.now();
    pose(live.view, now, idle, calm);
    draw(live.view, live.ctx, live.w, live.h, live.scale);
    budget(live, performance.now() - t0, now);
    live.dirty = false;
    if (!live.drawn) { live.drawn = true; live.el.classList.add('is-drawn'); }
    live.waiting.splice(0).forEach((resolve) => resolve());
    if (!calm) again = true;
  }
  if (again) kick();
}
function kick() { if (!rafId) rafId = requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lives.forEach((l) => { l.dirty = true; }); kick(); } });
reducedMQ.addEventListener?.('change', () => { idle = idleTokens(); lives.forEach((l) => { l.dirty = true; }); kick(); });

function mountLive(el, { productId, variantId, view = 'detail' }) {
  const live = {
    el, view: null, paused: false, onScreen: true, dirty: true, drawn: false, dead: false, waiting: [], w: 0, h: 0, variantId,
    scale: 1, cost: 0, next: 0, frames: 0, still: false,
  };
  const noop = {
    setVariant: () => Promise.resolve(), pause() {}, resume() {}, destroy() {},
  };
  if (!hasModel(productId)) return noop;
  let canvas = el.querySelector('canvas.stage__canvas');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.className = 'stage__canvas'; el.append(canvas); }
  live.ctx = canvas.getContext('2d');

  const size = () => {
    const w = Math.round(el.clientWidth * DPR()); const h = Math.round(el.clientHeight * DPR());
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    live.w = w; live.h = h; live.dirty = true;
    if (live.view) fit(live.view.camera, live.view.frame, w / h);
    kick();
  };
  const ro = new ResizeObserver(size);
  const io = new IntersectionObserver(([e]) => { live.onScreen = e.isIntersecting; if (live.onScreen) { live.dirty = true; kick(); } });
  ro.observe(el); io.observe(el);

  lives.push(live);
  const active = lives.filter((l) => !l.paused);
  if (active.length > MAX_LIVE) active[0].paused = true;

  (async () => {
    try {
      await frame();
      const v = buildView(renderer, productId, live.variantId, view);
      await frame();
      await compileAll(renderer, v); // every finish's shader now, so a variant pick never stalls on a compile
      if (live.dead) return;
      live.view = v;
      size();
    } catch { /* the poster stays */ }
  })();

  return {
    setVariant(next) {
      live.variantId = next;
      if (!live.view) return Promise.resolve();
      live.view.lamps.filter((l) => !l.fixed).forEach((l) => l.setFinish(next));
      live.dirty = true;
      if (live.paused || !live.onScreen || document.hidden) return Promise.resolve();
      kick();
      return new Promise((resolve) => live.waiting.push(resolve));
    },
    pause() { live.paused = true; },
    resume() { live.paused = false; live.dirty = true; kick(); },
    destroy() {
      live.dead = true;
      ro.disconnect(); io.disconnect();
      live.waiting.splice(0).forEach((resolve) => resolve());
      const i = lives.indexOf(live);
      if (i >= 0) lives.splice(i, 1);
    },
  };
}

// ---------- snapshots ----------
const cardViews = new Map(); // productId -> view (shared, finish swapped per shot)
const shots = new Map(); // key -> canvas copy
let queue = Promise.resolve();

async function cardView(productId) {
  if (!cardViews.has(productId)) {
    const v = buildView(renderer, productId, 'brass-satin', 'card');
    if (!v) return null;
    await compileAll(renderer, v);
    cardViews.set(productId, v);
  }
  return cardViews.get(productId);
}

function snapshot(target, { productId, variantId }) {
  const run = async () => {
    await frame();
    const w = Math.round((target.clientWidth || 480) * DPR());
    const h = Math.round((target.clientHeight || 600) * DPR());
    const key = `${productId}|${variantId}|${w}x${h}`;
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    const ctx = target.getContext('2d');
    if (!shots.has(key)) {
      const v = await cardView(productId);
      if (!v) throw new Error('no model');
      v.lamps.forEach((l) => l.setFinish(variantId));
      fit(v.camera, v.frame, w / h);
      pose(v, 0, idle, true);
      const copy = document.createElement('canvas');
      copy.width = w; copy.height = h;
      draw(v, copy.getContext('2d'), w, h);
      shots.set(key, copy);
      if (shots.size > 30) shots.delete(shots.keys().next().value);
    }
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(shots.get(key), 0, 0);
  };
  const p = queue.then(run);
  queue = p.catch(() => {});
  return p;
}

async function ready(ids = []) {
  for (const id of ids) {
    // eslint-disable-next-line no-await-in-loop
    await frame();
    // eslint-disable-next-line no-await-in-loop
    try { await cardView(id); } catch { /* poster stays */ }
  }
}

let studio = null;
export async function createStudio() {
  if (studio) return studio;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('studio: no WebGL2');
  renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  idle = idleTokens();
  await warmTextures(frame); // one texture per frame
  await frame();
  environment(renderer); // PMREM from the softboxes, in its own task
  await frame();
  studio = { snapshot, mountLive, ready };
  return studio;
}
