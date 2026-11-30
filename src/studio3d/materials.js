// Finish keys -> shared MeshPhysicalMaterials. Every texture is drawn once on a seeded canvas (512 px) and shared.
import {
  CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  RepeatWrapping, SRGBColorSpace, AdditiveBlending,
} from 'three';

/** Seeded PRNG (mulberry32). Same seed, same lamp, every load. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SIZE = 512;
function canvas(draw, { srgb = false, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  draw(c.getContext('2d'), SIZE);
  const tex = new CanvasTexture(c);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Turned-brass lines: rows of fine roughness noise. Lathe UV v runs along the profile, so rows = rings round the axis.
function brushed(base, spread, seed) {
  const r = rng(seed);
  return canvas((g, s) => {
    for (let y = 0; y < s; y += 1) {
      const v = Math.max(0, Math.min(255, (base + ((r() - 0.5) * spread + (r() < 0.04 ? spread : 0)) * 0.5) * 255));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, s, 1);
    }
  }, { repeat: [1, 6] });
}

// Glaze speckle: iron spots in the body showing through. Used as a colour map, white = no change.
function speckle(seed) {
  const r = rng(seed);
  return canvas((g, s) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i += 1) {
      const d = r();
      g.fillStyle = `rgba(${60 + d * 40},${44 + d * 30},${30 + d * 20},${0.25 + r() * 0.5})`;
      g.beginPath();
      g.arc(r() * s, r() * s, 0.3 + r() * r() * 1.4, 0, Math.PI * 2);
      g.fill();
    }
  }, { srgb: true, repeat: [3, 2] });
}

// Undyed linen: a fine weave plus slubs, and a sewn seam down one side. Colour + emissive map.
function linen(seed) {
  const r = rng(seed);
  return canvas((g, s) => {
    g.fillStyle = '#d9c7a6';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 2) {
      g.fillStyle = `rgba(255,246,226,${0.08 + r() * 0.12})`;
      g.fillRect(0, i, s, 1);
      g.fillStyle = `rgba(90,70,40,${0.05 + r() * 0.08})`;
      g.fillRect(i, 0, 1, s);
    }
    for (let i = 0; i < 90; i += 1) {
      g.fillStyle = `rgba(120,95,60,${0.1 + r() * 0.15})`;
      g.fillRect(r() * s, r() * s, 8 + r() * 40, 1);
    }
    g.fillStyle = 'rgba(80,60,35,0.35)';
    g.fillRect(s * 0.62, 0, 3, s);
    // Lit from inside: brightest in the middle band, darker where the brass rings and carrier sit.
    const v = g.createLinearGradient(0, 0, 0, s);
    [[0, 0.5], [0.12, 0.18], [0.45, 0], [0.8, 0.1], [1, 0.45]].forEach(([at, a]) => v.addColorStop(at, `rgba(60,38,18,${a})`));
    g.fillStyle = v;
    g.fillRect(0, 0, s, s);
  }, { srgb: true, repeat: [2, 1] });
}

// Soft blob for contact shadows and light pools: radial falloff, optionally stretched.
export function radialTexture(inner = 0, stops = [[0, 1], [1, 0]]) {
  return canvas((g, s) => {
    g.fillStyle = '#000'; // alphaMap reads the green channel, so draw grey on black, not alpha
    g.fillRect(0, 0, s, s);
    const grad = g.createRadialGradient(s / 2, s / 2, inner * s / 2, s / 2, s / 2, s / 2);
    stops.forEach(([at, a]) => grad.addColorStop(at, `rgba(255,255,255,${a})`));
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}

let cache = null;
const TEX = {
  brushSatin: () => brushed(0.3, 0.12, 11), brushPolished: () => brushed(0.18, 0.06, 12), brushBlack: () => brushed(0.5, 0.16, 13),
  speckle: () => speckle(21), linen: () => linen(31),
};
/** Draws the shared textures one per frame, so no single task holds the main thread. */
export async function warmTextures(yieldFn) {
  cache ??= {};
  for (const [key, make] of Object.entries(TEX)) {
    if (!cache[key]) { await yieldFn(); cache[key] = make(); } // eslint-disable-line no-await-in-loop
  }
}
export const FINISHES = ['brass-satin', 'brass-polished', 'brass-blackened', 'glaze-chalk', 'glaze-celadon', 'glaze-tenmoku'];
function textures() {
  if (cache && Object.keys(TEX).every((k) => cache[k])) return cache;
  cache ??= {};
  Object.entries(TEX).forEach(([key, make]) => { cache[key] ??= make(); });
  return cache;
}

const brass = (color, map, extra) => new MeshPhysicalMaterial({
  color, metalness: 1, roughness: 1, roughnessMap: map, anisotropy: 0.6, anisotropyRotation: 0, ...extra,
});
const glaze = (color, roughness, clearcoat, map) => new MeshPhysicalMaterial({
  color, roughness, clearcoat, clearcoatRoughness: 0.12, map, vertexColors: true,
});

const BUILD = {
  'brass-satin': (t) => brass('#c49a3e', t.brushSatin),
  'brass-polished': (t) => brass('#d6b257', t.brushPolished, { anisotropy: 0.35 }),
  'brass-blackened': (t) => brass('#3b342c', t.brushBlack, { metalness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  'glaze-chalk': (t) => glaze('#e3d8c6', 0.55, 0.25, t.speckle),
  'glaze-celadon': (t) => glaze('#a7b5a0', 0.42, 0.8, t.speckle),
  'glaze-tenmoku': (t) => glaze('#3a2417', 0.34, 1, t.speckle),
  // Fixed parts, not finishes.
  'clay-raw': () => new MeshStandardMaterial({ color: '#c9b79a', roughness: 0.9 }),
  'shade-linen': (t) => new MeshPhysicalMaterial({
    color: '#efe3cc', map: t.linen, emissive: new Color('#ffc874'), emissiveMap: t.linen, emissiveIntensity: 1.4,
    roughness: 0.92, sheen: 0.6, sheenColor: new Color('#fff1d6'), side: DoubleSide,
  }),
  'shade-opal': () => new MeshPhysicalMaterial({
    color: '#f3eadb', emissive: new Color('#ffc27a'), emissiveIntensity: 1.4, roughness: 0.35, clearcoat: 0.6,
  }),
  bulb: () => new MeshBasicMaterial({ color: new Color(4, 2.7, 1.4) }),
  cord: () => new MeshStandardMaterial({ color: '#2a2420', roughness: 0.55 }),
  shadow: () => new MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, alphaMap: radialTexture(0, [[0, 0.75], [0.35, 0.4], [1, 0]]) }),
  pool: () => new MeshBasicMaterial({ color: new Color('#ffb15c'), transparent: true, depthWrite: false, blending: AdditiveBlending, alphaMap: radialTexture(0, [[0, 0.5], [0.5, 0.18], [1, 0]]) }),
};

const made = new Map();
/** One shared material per key. Unknown keys fall back to raw brass, never throw. */
export function material(key) {
  if (!made.has(key)) made.set(key, (BUILD[key] ?? BUILD['brass-satin'])(textures()));
  return made.get(key);
}
export const isGlaze = (key) => key.startsWith('glaze-');
