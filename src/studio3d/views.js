// Scene assembly per view: which lamps stand on the desk, where, and how the camera frames them.
import { Group, Mesh, PerspectiveCamera, Scene, MathUtils, SphereGeometry } from 'three';
import { MODELS } from './models/index.js';
import { FRAMES, frameFor } from './poster.js';
import { FINISHES, material } from './materials.js';
import { environment, lights, contactShadow, lightPool, desk } from './env.js';

const FOV = 24;
const ELEVATION = MathUtils.degToRad(8);

// Hero: Gloaming in front, Dimpsy in celadon behind and to the right to prove the glaze in the same light.
const HERO = {
  frame: FRAMES.hero,
  lamps: [
    { id: 'gloaming', at: [-0.03, 0, 0], turn: 0.3 },
    { id: 'dimpsy', at: [0.26, 0, -0.1], turn: 1.1, finish: 'glaze-celadon' },
  ],
};

export const hasModel = (id) => Boolean(MODELS[id]);

/** Builds a scene for one view. Returns null if the product has no model yet (the poster stays). */
export function buildView(renderer, productId, variantId, view) {
  if (!MODELS[productId]) return null;
  const spec = view === 'hero' && productId === 'gloaming'
    ? HERO
    : { frame: frameFor(productId, view), lamps: [{ id: productId, at: [0, 0, 0], turn: MODELS[productId].turn ?? 0.35 }] };
  const scene = new Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = 0.85;
  lights(scene);
  const turntable = new Group();
  scene.add(turntable);
  if (view !== 'card') scene.add(desk(view === 'hero' ? 2.6 : 2));

  const lamps = spec.lamps.map(({ id, at, turn, finish }) => {
    const model = MODELS[id];
    const inst = model.build(finish ?? variantId);
    inst.group.rotation.y = turn;
    const holder = new Group();
    holder.position.set(...at);
    const pool = lightPool(model.glow.pool);
    pool.position.x = model.glow.x ?? 0;
    holder.add(inst.group, ...contactShadow(model.shadowRadius), pool);
    turntable.add(holder);
    return { ...inst, fixed: Boolean(finish), baseLight: inst.light.intensity };
  });

  const camera = new PerspectiveCamera(FOV, 1, 0.05, 20);
  return { scene, camera, turntable, lamps, frame: spec.frame };
}

/** Frames the view like SVG "meet": the whole frame rectangle is always visible, extra room goes to the sides. */
export function fit(camera, frame, aspect) {
  const visibleH = Math.max(frame.h, frame.w / aspect);
  const d = visibleH / 2 / Math.tan(MathUtils.degToRad(FOV / 2));
  camera.aspect = aspect;
  camera.position.set(frame.cx, frame.cy + Math.sin(ELEVATION) * d, Math.cos(ELEVATION) * d);
  camera.lookAt(frame.cx, frame.cy, 0);
  camera.updateProjectionMatrix();
}

let probeGeo = null;
/** Compiles the view's shaders plus every finish and shade material, then removes the probes. */
export async function compileAll(renderer, view) {
  probeGeo ??= new SphereGeometry(0.0005, 4, 3);
  const probes = [...FINISHES, 'shade-linen', 'shade-opal', 'clay-raw'].map((key) => new Mesh(probeGeo, material(key)));
  view.scene.add(...probes);
  try { await renderer.compileAsync(view.scene, view.camera); } finally { view.scene.remove(...probes); }
}
