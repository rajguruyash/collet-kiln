// No. 01 Gloaming: turned brass column, 58 cm, foot Ø 16, undyed linen drum Ø 22 x 18 lit from inside.
import { Group } from 'three';
import { material } from '../materials.js';
import { lathe, mesh, ring, rod, cord, bulb } from './parts.js';

const BODY = [
  [0, 0], [0.0775, 0], [0.08, 0.0025], [0.08, 0.0125], [0.0775, 0.015], [0.034, 0.0175], [0.03, 0.021],
  [0.03, 0.026], [0.026, 0.029], [0.016, 0.032], [0.011, 0.036], [0.011, 0.392], [0.0155, 0.394],
  [0.016, 0.398], [0.016, 0.412], [0.0125, 0.415], [0.0125, 0.442], [0.0185, 0.445], [0.0185, 0.478],
  [0.014, 0.481], [0, 0.481],
];
const SHADE = Array.from({ length: 13 }, (_, i) => [0.11, 0.4 + (0.18 * i) / 12]); // even v along the height

export default {
  shadowRadius: 0.085,
  glow: { pool: 0.32, y: 0.5 },
  build(finish) {
    const group = new Group();
    const body = mesh(lathe(BODY, 128), finish);
    const top = ring(0.11, 0.0022, 0.58, finish);
    const bottom = ring(0.11, 0.0022, 0.4, finish);
    const finial = mesh(lathe([[0, 0.574], [0.009, 0.574], [0.009, 0.584], [0.006, 0.588], [0, 0.589]], 32), finish);
    const spokes = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const s = rod(0.0016, 0.104, finish, [Math.cos(a) * 0.057, 0.577, Math.sin(a) * 0.057], [0, -a, Math.PI / 2]);
      return s;
    });
    const drum = mesh(lathe(SHADE, 128), 'shade-linen');
    const lamp = bulb(0.505, 0.026, 0.38);
    const wire = cord([0, 0.006, -0.07], [[0.02, 0.003, -0.16], [0.16, 0.003, -0.22], [0.42, 0.003, -0.14], [0.9, 0.003, -0.2]]);
    group.add(body, top, bottom, finial, ...spokes, drum, ...lamp.meshes, lamp.light, ...wire);
    const finishMeshes = [body, top, bottom, finial, ...spokes];
    return {
      group,
      light: lamp.light,
      glowMats: [material('shade-linen')],
      setFinish(key) { finishMeshes.forEach((m) => { m.material = material(key); }); },
    };
  },
};
