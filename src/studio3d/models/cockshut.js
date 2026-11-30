// No. 05 Cockshut: three stepped brass discs Ø 18 / 13 / 9, opal glass top, H 34.
import { Group, SphereGeometry } from 'three';
import { material } from '../materials.js';
import { lathe, mesh, bulb } from './parts.js';

const b = 0.0025; // edge bevel
const disc = (r, y0, y1) => [[r - b, y0], [r, y0 + b], [r, y1 - b], [r - b, y1]];
const BODY = [[0, 0], ...disc(0.09, 0, 0.1), [0.066, 0.1], ...disc(0.065, 0.101, 0.2), [0.046, 0.2], ...disc(0.045, 0.201, 0.28), [0.03, 0.28], [0.03, 0.284], [0, 0.284]];

export default {
  shadowRadius: 0.09,
  glow: { pool: 0.22 },
  build(finish) {
    const group = new Group();
    const body = mesh(lathe(BODY, 128), finish);
    const opal = mesh(new SphereGeometry(0.042, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), 'shade-opal', [0, 0.288, 0]);
    opal.scale.set(1, 1.25, 1);
    const lamp = bulb(0.31, 0.016, 0.35);
    group.add(body, opal, ...lamp.meshes, lamp.light);
    return { group, light: lamp.light, glowMats: [material('shade-opal')], setFinish(key) { body.material = material(key); } };
  },
};
