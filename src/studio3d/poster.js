// Tracy owns this. Inline SVG posters, drawn to the same frame the 3D camera uses, so the cross-fade lands in place.
// No three import: ships in the main chunk. Units are millimetres; desk at y = 0, svg y runs down.

/** Framing rectangles (metres) shared with the 3D camera: centre x/y, width, height. */
export const FRAMES = {
  hero: { cx: 0.1, cy: 0.31, w: 0.7, h: 0.72 },
  gloaming: { cx: 0.02, cy: 0.3, w: 0.5, h: 0.66 },
  dimpsy: { cx: 0.02, cy: 0.15, w: 0.4, h: 0.42 },
  'owl-light': { cx: 0.16, cy: 0.22, w: 0.62, h: 0.56 },
  glim: { cx: 0.02, cy: 0.08, w: 0.42, h: 0.3 },
  cockshut: { cx: 0.02, cy: 0.17, w: 0.36, h: 0.44 },
  dimmet: { cx: 0.02, cy: 0.13, w: 0.3, h: 0.36 },
};

/** The frame for a view: detail views get more air around the lamp; the desk line stays put. */
export function frameFor(productId, view) {
  if (view === 'hero' && productId === 'gloaming') return FRAMES.hero;
  const f = FRAMES[productId] ?? FRAMES.gloaming;
  if (view !== 'detail') return f;
  const k = 1.32;
  return { cx: f.cx, cy: f.cy - f.h / 2 + (f.h * k) / 2 - f.h * 0.06, w: f.w * k, h: f.h * k };
}

const TONE = {
  'brass-satin': ['#7a5726', '#d6b273', '#8a6532'], 'brass-polished': ['#8a6532', '#f0d08e', '#9b7438'],
  'brass-blackened': ['#1c1814', '#5c5144', '#231e19'], 'glaze-chalk': ['#b9ad98', '#efe7d9', '#c9bda8'],
  'glaze-celadon': ['#6f8270', '#b8c7b1', '#7f927e'], 'glaze-tenmoku': ['#1e130c', '#5a3a24', '#26180f'],
};
const BRASS = 'brass-satin';

// Each shape draws at x = 0 on the desk; `m` = main finish fill, `b` = brass fill, `g` = glow fill.
const SHAPES = {
  gloaming: (m, g) => `<path fill="${m}" d="M-80 0h160v-15l-48-4v-10l-14-5h-7v-358h5v-20h-3v-30h6v-36h-37v36h6v30h-3v20h5v358h-7l-14 5v10l-48 4z"/><rect x="-110" y="-580" width="220" height="180" fill="${g}"/><path stroke="${m}" stroke-width="4" d="M-110-580h220M-110-400h220"/>`,
  dimpsy: (m, g, b) => `<path fill="${g}" opacity=".5" d="M-150 0h300l-30-20h-240z"/><rect x="-124" y="-26" width="248" height="18" fill="${b}"/><path fill="${m}" d="M-120-26C-120-170-76-304 0-304S120-170 120-26z"/><rect x="-11" y="-316" width="22" height="12" fill="${b}"/>`,
  'owl-light': (m, g) => `<path fill="${m}" d="M-70 0h140v-14l-50-6h-40l-50 6z"/><path stroke="${m}" stroke-width="12" fill="none" stroke-linecap="round" d="M0-20L-40-300L250-380"/><circle cx="-40" cy="-300" r="12" fill="${m}"/><path fill="${m}" d="M215-410l70 20-24 120-70-20z"/><ellipse cx="226" cy="-280" rx="38" ry="10" fill="${g}"/>`,
  glim: (m, g, b) => `<path fill="${m}" d="M-140-8C-140-100-80-150 0-150S140-100 140-8z"/><rect x="-24" y="-168" width="48" height="20" rx="4" fill="${b}"/><ellipse cy="-4" rx="150" ry="8" fill="${g}" opacity=".5"/>`,
  cockshut: (m, g) => `<path fill="${m}" d="M-90 0h180v-90h-25v-30h-40v-110h-25v-10h-90v10h-25v110h-40v30h-25z" transform="scale(1 1.2)"/><ellipse cy="-312" rx="45" ry="30" fill="${g}"/>`,
  dimmet: (m, g, b) => `<path fill="${m}" d="M-70 0h140v-180l-140-80z"/><path fill="${g}" d="M-70-260l140 80-6 4-134-76z"/><rect x="-74" y="-12" width="148" height="12" fill="${b}"/>`,
};

function grad(id, [dark, light, mid]) {
  return `<linearGradient id="${id}"><stop offset="0" stop-color="${dark}"/><stop offset=".38" stop-color="${light}"/><stop offset=".7" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
}

function lamp(id, variantId, uid) {
  const tone = TONE[variantId] ?? TONE[BRASS];
  const defs = grad(`${uid}m`, tone) + grad(`${uid}b`, TONE[BRASS])
    + `<linearGradient id="${uid}g" x2="0" y2="1"><stop offset="0" stop-color="#f6c98a"/><stop offset=".55" stop-color="#ffe2b0"/><stop offset="1" stop-color="#e9a95e"/></linearGradient>`;
  const shape = (SHAPES[id] ?? SHAPES.gloaming)(`url(#${uid}m)`, `url(#${uid}g)`, `url(#${uid}b)`);
  return { defs, shape };
}

const desk = (x, r, uid, lit) => `<ellipse cx="${x + r * 1.3}" cy="2" rx="${r * 2.6}" ry="${r * 0.28}" fill="url(#${uid}s)"/>`
  + (lit ? `<ellipse cx="${x}" cy="2" rx="${r * 3.4}" ry="${r * 0.55}" fill="url(#${uid}p)"/>` : '');
const deskDefs = (uid) => `<radialGradient id="${uid}s"><stop offset="0" stop-opacity=".55"/><stop offset="1" stop-opacity="0"/></radialGradient>`
  + `<radialGradient id="${uid}p"><stop offset="0" stop-color="#e9b872" stop-opacity=".35"/><stop offset="1" stop-color="#e9b872" stop-opacity="0"/></radialGradient>`;

/** Inline SVG (< 3 kB). Ids are unique per product + variant + view, so many can share a page. */
export function posterSVG(productId, variantId, view = 'card') {
  const uid = `p-${productId}-${variantId}-${view}-`.replace(/[^a-z0-9-]/gi, '');
  const hero = view === 'hero' && productId === 'gloaming';
  const f = frameFor(productId, view);
  const vb = [(f.cx - f.w / 2) * 1000, -(f.cy + f.h / 2) * 1000, f.w * 1000, f.h * 1000].map(Math.round).join(' ');
  const night = view !== 'card';
  let defs = deskDefs(uid);
  let body = '';
  const put = (id, v, x, u) => {
    const l = lamp(id, v, u);
    defs += l.defs;
    body += desk(x, id === 'gloaming' ? 85 : 120, uid, night) + `<g transform="translate(${x} 0)">${l.shape}</g>`;
  };
  if (hero) { put('dimpsy', 'glaze-celadon', 260, `${uid}d`); put('gloaming', variantId, -30, uid); } else put(productId, variantId, 0, uid);
  const bg = night ? '<rect x="-5000" y="-5000" width="10000" height="10000" fill="#14110E"/>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs>${defs}</defs>${bg}${body}</svg>`;
}
