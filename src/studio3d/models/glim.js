// No. 04 Glim: low stoneware pebble, H 16, W 28 oval, brass cap; light spills from under the lifted rim.
import { Group } from 'three';
import { material } from '../materials.js';
import { lathe, mesh, shade, smooth, bulb } from './parts.js';

const N = 32;
const R = 0.14;
const H = 0.15;
const LIFT = 0.002;
const outer = [];
for (let i = 0; i <= N; i += 1) {
  const t = (i / N) * (Math.PI / 2);
  outer.push([R * Math.pow(Math.cos(t), 0.42), LIFT + H * Math.pow(Math.sin(t), 1.25)]);
}
const T = 0.007;
const inner = outer.slice().reverse().map(([r, y]) => [Math.max(0, r - T), Math.max(LIFT + 0.002, y - T)]);
const PROFILE = [...inner.slice(0, -1), [R - T, LIFT + 0.001], [R, LIFT + 0.001], ...outer.slice(1)];

export default {
  shadowRadius: 0.13,
  glow: { pool: 0.34 },
  build(finish) {
    const group = new Group();
    const geo = shade(lathe(PROFILE, 128), (y) => { const k = 1 - 0.28 * smooth(0.05, LIFT, y); return [k, k, k]; });
    const body = mesh(geo, finish);
    body.scale.set(1, 1, 0.72); // oval, 28 x 20
    const top = LIFT + H;
    const cap = mesh(lathe([[0.014, top + 0.012], [0.021, top + 0.016], [0.025, top + 0.01], [0.024, top - 0.006], [0.014, top - 0.006]].reverse(), 64), 'brass-satin'); // bottom to top: outward normals
    const opal = mesh(lathe([[0, top + 0.009], [0.0145, top + 0.009], [0.0145, top + 0.006], [0, top + 0.006]].reverse(), 32), 'shade-opal');
    const lamp = bulb(top - 0.03, 0.012, 0.28);
    lamp.light.position.y = top + 0.04; // light leaves through the cap and spreads across the table
    group.add(body, cap, opal, ...lamp.meshes, lamp.light);
    return { group, light: lamp.light, glowMats: [material('shade-opal')], setFinish(key) { body.material = material(key); } };
  },
};
