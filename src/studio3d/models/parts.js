// Small builders shared by the lamp models. All sizes in metres.
import {
  BufferAttribute, CatmullRomCurve3, CylinderGeometry, LatheGeometry, Mesh, PointLight, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { material } from '../materials.js';

/** A turned part from [radius, height] pairs, bottom to top (outward normals). */
export function lathe(points, segments = 96) {
  const g = new LatheGeometry(points.map(([r, y]) => new Vector2(Math.max(r, 0), y)), segments);
  g.computeVertexNormals();
  return g;
}

/** Bakes a per-vertex brightness (glaze pooling, raw rims) from height y and radius r. */
export function shade(geometry, fn) {
  const pos = geometry.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
    const [r, g, b] = fn(y, Math.hypot(x, z));
    col.set([r, g, b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(col, 3));
  return geometry;
}

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function mesh(geometry, key, at = [0, 0, 0]) {
  const m = new Mesh(geometry, material(key));
  m.position.set(...at);
  return m;
}

export function ring(radius, tube, y, key) {
  const m = mesh(new TorusGeometry(radius, tube, 10, 96), key, [0, y, 0]);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function rod(r, length, key, at, rot = [0, 0, 0]) {
  const m = mesh(new CylinderGeometry(r, r, length, 12), key, at);
  m.rotation.set(...rot);
  return m;
}

/** A cloth cord that leaves the lamp at `from` and runs off across the desk, with an inline dimmer. */
export function cord(from, points) {
  const curve = new CatmullRomCurve3([new Vector3(...from), ...points.map((p) => new Vector3(...p))]);
  const parts = [mesh(new TubeGeometry(curve, 80, 0.0028, 8), 'cord')];
  const at = curve.getPointAt(0.42);
  const dir = curve.getTangentAt(0.42);
  const dimmer = mesh(new CylinderGeometry(0.009, 0.009, 0.05, 20), 'cord', [at.x, at.y + 0.006, at.z]);
  dimmer.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const wheel = mesh(new CylinderGeometry(0.0065, 0.0065, 0.006, 20), 'brass-satin', [at.x, at.y + 0.014, at.z]);
  wheel.quaternion.copy(dimmer.quaternion);
  parts.push(dimmer, wheel);
  return parts;
}

/** The bulb and its 2700 K point light. `cd` is a scene intensity, not real candela. */
export function bulb(y, radius, cd) {
  const b = mesh(new SphereGeometry(radius, 20, 14), 'bulb', [0, y, 0]);
  const light = new PointLight('#ffb15c', cd, 2.5, 2);
  light.position.set(0, y, 0);
  return { meshes: [b], light };
}

/** A round bar from point a to point b (arms, stems). */
export function beam(a, b, r, key) {
  const from = new Vector3(...a); const to = new Vector3(...b);
  const dir = to.clone().sub(from);
  const m = mesh(new CylinderGeometry(r, r, dir.length(), 16), key);
  m.position.copy(from).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  return m;
}

/** Glaze meshes multiply by vertex colour; give plain parts a flat one so they never read black. */
export const flat = (geometry, k = 1) => shade(geometry, () => [k, k, k]);
