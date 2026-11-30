// No. 06 Dimmet: stoneware cylinder Ø 14, cut across at 30° (tall edge 26, short 18); light leaves the cut face.
import { CircleGeometry, CylinderGeometry, Group, RingGeometry } from 'three';
import { material } from '../materials.js';
import { mesh, shade, smooth, bulb, flat, lathe } from './parts.js';

const R = 0.07;
const TALL = 0.26;
const SHORT = 0.18;
const ANGLE = Math.atan((TALL - SHORT) / (2 * R));
const topAt = (x) => TALL - ((x + R) / (2 * R)) * (TALL - SHORT); // tall edge on the left
const MID = (TALL + SHORT) / 2;

function cut(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) { if (p.getY(i) > 0.05) p.setY(i, topAt(p.getX(i))); }
  geometry.computeVertexNormals();
  return geometry;
}

export default {
  shadowRadius: 0.075,
  turn: -1.15, // tall edge to the back left, so the lit cut face looks at you
  glow: { pool: 0.24 },
  build(finish) {
    const group = new Group();
    const wall = new CylinderGeometry(R, R, 0.2, 96, 8, true);
    wall.translate(0, 0.1, 0);
    const body = mesh(shade(cut(wall), (y) => { const k = 1 - 0.3 * smooth(SHORT - 0.03, SHORT + 0.01, y); return [k, k * 0.97, k * 0.94]; }), finish);
    const base = mesh(flat(new CircleGeometry(R, 64)), finish);
    base.rotation.x = Math.PI / 2;
    // Lay a flat part on the cut plane: face up, then tip it down to the right by the cut angle (ellipse via x scale).
    const onCut = (m, depth) => {
      m.rotation.order = 'ZXY';
      m.rotation.set(-Math.PI / 2, 0, -ANGLE);
      m.scale.set(1 / Math.cos(ANGLE), 1, 1);
      m.position.set(0, MID - depth, 0);
      return m;
    };
    const rim = onCut(mesh(flat(new RingGeometry(R - 0.006, R, 96, 1), 0.62), finish), -0.0005);
    const glow = onCut(mesh(new CircleGeometry(R - 0.006, 64), 'shade-opal'), 0.012);
    const lamp = bulb(MID - 0.05, 0.018, 0.3);
    lamp.light.position.y = MID + 0.03;
    const ring = mesh(lathe([[R - 0.002, 0], [R + 0.004, 0], [R + 0.005, 0.002], [R + 0.005, 0.014], [R + 0.004, 0.016], [R - 0.002, 0.016]], 96), 'brass-satin');
    group.add(body, base, rim, glow, ring, ...lamp.meshes, lamp.light);
    const glazed = [body, base, rim];
    return { group, light: lamp.light, glowMats: [], setFinish(key) { glazed.forEach((m) => { m.material = material(key); }); } };
  },
};
