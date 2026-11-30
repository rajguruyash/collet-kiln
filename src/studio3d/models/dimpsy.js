// No. 02 Dimpsy: stoneware dome H 30, base Ø 24, brass gallery ring at the rim; light leaves through the open base.
import { Group } from 'three';
import { material } from '../materials.js';
import { lathe, mesh, ring, shade, smooth, bulb } from './parts.js';

const N = 40;
const H = 0.296;
const R = 0.12;
const RIM = 0.018; // dome sits on the gallery ring
const outer = [];
for (let i = 0; i <= N; i += 1) {
  const t = (i / N) * (Math.PI / 2);
  outer.push([R * Math.pow(Math.cos(t), 0.62) * (1 - 0.04 * Math.sin(t * 2)), RIM + (H - RIM) * Math.pow(Math.sin(t), 0.92)]);
}
const T = 0.006; // wall
const inner = outer.slice().reverse().map(([r, y]) => [Math.max(0, r - T), Math.min(y - T * 0.6, H - T)]);
const PROFILE = [...inner.slice(0, -1), [R - T, RIM + 0.001], [R - T * 0.4, RIM - 0.0005], [R, RIM + 0.001], ...outer.slice(1)];

export default {
  shadowRadius: 0.125,
  glow: { pool: 0.3 },
  build(finish) {
    const group = new Group();
    const body = new Group();
    body.position.y = 0.008; // three small brass feet lift it so the light escapes under the rim
    // Glaze pools thicker and darker towards the rim; the inside stays a dimmer, thinner coat.
    const geo = shade(lathe(PROFILE, 128), (y, r) => {
      const insideK = r < outer.find(([, oy]) => oy >= y)?.[0] - T * 0.5 ? 0.72 : 1;
      const k = (1 - 0.32 * smooth(0.075, RIM, y)) * insideK;
      return [k, k * 0.99, k * 0.97];
    });
    const dome = mesh(geo, finish);
    const foot = ring(R - T * 0.5, 0.0032, RIM - 0.0005, 'clay-raw'); // raw foot ring, left unglazed
    const gallery = mesh(lathe([[R + 0.0035, 0], [R + 0.0045, 0.002], [R + 0.0045, RIM - 0.002], [R + 0.0035, RIM], [R - 0.008, RIM], [R - 0.008, 0]], 128), 'brass-satin');
    const knob = mesh(lathe([[0, H - 0.001], [0.011, H - 0.001], [0.012, H + 0.006], [0.008, H + 0.011], [0, H + 0.012]], 32), 'brass-satin');
    const lamp = bulb(0.085, 0.024, 0.3);
    const feet = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      return mesh(lathe([[0, 0], [0.006, 0], [0.006, 0.006], [0.004, 0.0085], [0, 0.0085]], 16), 'brass-satin', [Math.cos(a) * (R - 0.002), 0, Math.sin(a) * (R - 0.002)]);
    });
    body.add(dome, foot, gallery, knob, ...lamp.meshes, lamp.light);
    group.add(body, ...feet);
    return {
      group,
      light: lamp.light,
      glowMats: [],
      setFinish(key) { dome.material = material(key); },
    };
  },
};
