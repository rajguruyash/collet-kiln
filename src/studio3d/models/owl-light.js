// No. 03 Owl-light: two-joint brass task arm, 60 cm reach, weighted base Ø 14, head Ø 12 x 14 turned from one billet.
import { CylinderGeometry, Group, Vector3 } from 'three';
import { material } from '../materials.js';
import { lathe, mesh, beam, cord, bulb } from './parts.js';

const BASE = [[0, 0], [0.068, 0], [0.07, 0.003], [0.07, 0.016], [0.066, 0.02], [0.02, 0.024], [0.016, 0.03], [0, 0.03]];
const PIVOT = [0, 0.04, 0];
const ELBOW = [-0.04, 0.3, 0];
const WRIST = [0.25, 0.38, 0];
// Head: a turned shade, open end down; profile along its own axis (y), mouth at y = 0.
const HEAD = [[0.058, 0], [0.06, 0.004], [0.06, 0.03], [0.05, 0.09], [0.03, 0.125], [0.012, 0.14], [0, 0.141]];

function knuckle(at, key) {
  const k = mesh(new CylinderGeometry(0.013, 0.013, 0.034, 28), key, at);
  k.rotation.x = Math.PI / 2;
  return k;
}

export default {
  shadowRadius: 0.075,
  glow: { pool: 0.3, x: 0.27 },
  build(finish) {
    const group = new Group();
    const base = mesh(lathe(BASE, 96), finish);
    const post = beam([0, 0.025, 0], PIVOT, 0.009, finish);
    const lower = [-0.012, 0.012].map((z) => beam([PIVOT[0], PIVOT[1], z], [ELBOW[0], ELBOW[1], z], 0.0055, finish));
    const upper = beam(ELBOW, WRIST, 0.0065, finish);
    const joints = [knuckle(PIVOT, finish), knuckle(ELBOW, finish), knuckle(WRIST, finish)];
    const head = new Group();
    const shell = mesh(lathe(HEAD, 96), finish);
    const inner = mesh(lathe(HEAD.map(([r, y]) => [Math.max(0, r - 0.003), y]).reverse(), 96), finish);
    const lamp = bulb(0.05, 0.022, 0.6);
    head.add(shell, inner, ...lamp.meshes, lamp.light);
    // Hang the head from the wrist, mouth tilted down and slightly forward.
    head.position.set(WRIST[0] + 0.03, WRIST[1] - 0.02, 0);
    head.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-0.45, 1, 0).normalize());
    head.position.y -= 0.12;
    const wire = cord([0, 0.006, -0.06], [[0.03, 0.003, -0.15], [0.2, 0.003, -0.2], [0.5, 0.003, -0.12], [0.9, 0.003, -0.2]]);
    group.add(base, post, ...lower, upper, ...joints, head, ...wire);
    const finishMeshes = [base, post, ...lower, upper, ...joints, shell, inner];
    return { group, light: lamp.light, glowMats: [], setFinish(key) { finishMeshes.forEach((m) => { m.material = material(key); }); } };
  },
};
