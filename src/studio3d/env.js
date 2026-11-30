// Studio light: a PMREM environment from our own softbox planes, a warm 2700 K key from low left, a soft rim,
// and baked contact shadows / light pools on the desk.
import {
  AmbientLight, BackSide, BoxGeometry, Color, DirectionalLight, Mesh, MeshBasicMaterial, PlaneGeometry,
  PMREMGenerator, Scene, CircleGeometry, MeshStandardMaterial,
} from 'three';
import { material, radialTexture } from './materials.js';

const KEY = new Color('#ffe2c2'); // ~3500 K studio key; 2700 K stays on the lamps' own light

let envTex = null;
/** Builds the environment map once and shares it between every scene. */
export function environment(renderer) {
  if (envTex) return envTex;
  const room = new Scene();
  room.add(new Mesh(new BoxGeometry(12, 8, 12), new MeshBasicMaterial({ color: '#0f0c0a', side: BackSide })));
  const box = (w, h, color, k, pos, look) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) }));
    m.position.set(...pos);
    m.lookAt(...look);
    room.add(m);
  };
  box(3.2, 2.2, KEY, 6, [-4.2, 0.6, 2.4], [0, 0, 0]);      // key softbox, low left, in front
  box(0.6, 4.5, '#ffe8cc', 4, [3.6, 1.2, -3.2], [0, 0, 0]); // rim strip, back right
  box(4.5, 1.2, '#fff3e2', 1.1, [0, 3.9, 0], [0, 0, 0]);    // faint top fill
  box(6, 0.5, '#ffe2c2', 1.4, [0, -0.2, 4.5], [0, 0, 0]);   // warm bounce off the desk edge
  const pmrem = new PMREMGenerator(renderer);
  envTex = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return envTex;
}

/** Key + rim + a little ambient. The lamp's own light is added by its model. */
export function lights(scene) {
  const key = new DirectionalLight(KEY, 2.2);
  key.position.set(-3, 1.1, 2.2);
  const rim = new DirectionalLight('#ffe9cf', 1.6);
  rim.position.set(2.6, 1.8, -3);
  scene.add(key, rim, new AmbientLight('#2b2723', 0.4));
}

// The long shadow falls right, away from the low-left key: a soft ellipse stretched and shifted to +x.
export function contactShadow(radius, reach = 2.6) {
  const m = new Mesh(new PlaneGeometry(1, 1), material('shadow'));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(radius * 2 * reach, radius * 2.2, 1);
  m.position.set(radius * (reach - 1) * 0.85, 0.0006, -radius * 0.25);
  m.renderOrder = 1;
  const core = new Mesh(new PlaneGeometry(1, 1), material('shadow'));
  core.rotation.x = -Math.PI / 2;
  core.scale.set(radius * 2.3, radius * 2.3, 1);
  core.position.y = 0.0008;
  core.renderOrder = 2;
  return [m, core];
}

/** Warm light pooling on the desk under a lit shade (additive). */
export function lightPool(radius, y = 0.001) {
  const m = new Mesh(new PlaneGeometry(1, 1), material('pool'));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(radius * 2, radius * 2, 1);
  m.position.y = y;
  m.renderOrder = 3;
  return m;
}

let deskMat = null;
/** A dark desk top that fades out at its edges into the night ground behind the stage. */
export function desk(size = 2.4) {
  deskMat ??= new MeshStandardMaterial({
    color: '#1d1712', roughness: 0.7, metalness: 0, transparent: true, depthWrite: false,
    alphaMap: radialTexture(0, [[0, 1], [0.45, 0.85], [1, 0]]),
  });
  const m = new Mesh(new CircleGeometry(size / 2, 48), deskMat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 0;
  return m;
}
