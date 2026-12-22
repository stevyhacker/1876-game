import { stepAt } from '../world/motion.ts';
import {
  type Carve,
  pose,
  place,
  hide,
  hair,
  metal,
  cloth,
  wood,
  gilt,
  clamp,
  beamPose,
  turn,
  tint,
  type V,
} from '../world/carve.ts';
import type { World } from '../world/stage.ts';
import type { Actor } from '../world/figures.ts';

const leather = 0x432419,
  rim = 0xc88f3d,
  black = 0x231b19,
  ivory = 0xe9d5ac;
const sides = [-1, 1];
function buildHorse(g: Carve, bay: number, silk: number) {
  // The contour runs from the croup through the back to the base of the neck.
  g.at(pose(0, 44, 0, 0, Math.PI / 2), () =>
    g.sculpt(
      [
        [-28, 1.7, 3, 0, -3],
        [-25, 7.4, 8.1, 0, -2],
        [-20, 10.6, 11.8, 0, -1],
        [-13, 11.3, 12.2],
        [-2, 11.1, 12.1, 0, 1.34],
        [7, 10.6, 12.39, 0, 1.33],
        [14, 10.6, 13.21, 0, -0.47],
        [20, 9.8, 12, 0, -1],
        [24, 7.31, 9.44],
        [26.7, 2, 4],
      ],
      bay,
      hide,
      12,
    ),
  );
  g.sculpt(
    [
      [43, 8.8, 10, 0, 15],
      [54, 8.1, 11.6, 0, 18],
      [62, 6.22, 9.44, 0, 21.72],
      [68, 4.62, 7.76, 0, 25],
      [72, 4.43, 5.82, 0, 28],
      [73, 1.2, 3.43, 0, 29],
    ],
    bay,
    hide,
    11,
  );
  for (let i = 0; i < 9; i++) {
    const y = 54 + i * 2.1,
      z = 6.76 + i * 1.98;
    g.rod([0, y + 2.41, z + 1.5], [-4, y - 4.6, z - 1.64], 3.6, black, hair, 0.74, 7);
  }
  // Woven saddlecloth, crupper, girth, cantle and stirrup irons.
  g.round(0, 52, -2, 12.42, 4.01, 14.38, silk, cloth);
  for (const s of sides) {
    g.at(pose(10 * s, 46, -2, 0, 0, s * 0.2), () => {
      g.block(0, 0, 0, 1.93, 16.6, 27, silk, cloth, 0.75);
      g.block(s * 0.89, -6, 0, 0.58, 1.4, 26, rim, gilt);
      g.block(s * 1.32, 0, 4, 0.95, 19, 2.52, leather, hide);
      g.rod([0.67 * s, 7, 0], [s * 3.37, -12, 8], 0.72, leather, hide);
      g.block(s * 3.37, -12.3, 8, 6.72, 1.1, 3, rim, metal, 0.32);
    });
    g.round(10.5 * s, 51.7, -12.21, 3.2, 5.29, 5.81, 0x4e281a, hide);
    g.block(13.42 * s, 52, -11.5, 1, 7.1, 1.72, rim, gilt);
    g.rod([s * 10.63, 49, 8], [s * 5, 43.3, 25], 1.44, leather, hide);
    g.rod([s * 5, 43.3, 25], [0, 42, 26], 1.44, leather, hide);
  }
  g.round(0, 42, 26, 2.4, 2.4, 0.9, rim, gilt, 9, 5);
  g.round(0, 54.6, -1.36, 10.41, 2.71, 12, leather, hide);
  for (const s of sides) g.round(0, 56, s * 10, 7.8, 4.72, 2.5, leather, hide);
}
function head(g: Carve, bay: number) {
  g.sculpt(
    [
      [-13, 3.21, 4.02, 0, 10.1],
      [-10.93, 3.97, 4.34, 0, 10.44],
      [-6, 3.7, 4.62, 0, 7.43],
      [-3, 5.36, 6.51, 0, 3.11],
      [2, 5.66, 7.01, 0, 1.66],
      [5.62, 4.01, 5.88, 0, 0.28],
      [7.01, 2.27, 3.78, 0, -0.42],
    ],
    bay,
    hide,
    11,
  );
  g.round(0, -11, 10, 4.01, 3.31, 4.76, 0x39241e, hide);
  g.rod([0, 4, 5.6], [0, -9, 14], 1.58, ivory, hair, 0.66);
  for (const s of sides) {
    g.rod([s * 2.92, 4.78, -1.84], [s * 4.42, 11.48, -0.14], 1.93, bay, hide, 0.411);
    g.round(4.31 * s, 1.6, 6.01, 1.26, 1.28, 1.39, 0x141212, metal, 7, 4);
    g.round(3.11 * s, -10, 12.46, 0.88, 0.79, 1.55, 0x141212, hide, 7, 4);
    g.rod([5.1 * s, 3, -0.6], [s * 4, -9.63, 11], 0.81, leather, hide);
    g.rod([4.12 * s, -9.6, 11], [0, -9, 14.59], 0.86, leather, hide);
    g.round(4.41 * s, -9.66, 10, 1.42, 1.44, 1.23, rim, gilt, 7, 4);
    g.rod([4.76 * s, -9.53, 10], [8.13 * s, -14, -4.62], 0.43, leather, hide);
    g.rod([8.13 * s, -14, -4.62], [5.2 * s, -6, -17.21], 0.43, leather, hide);
  }
}
function thigh(g: Carve, bay: number) {
  g.sculpt(
    [
      [-0.621, 1.95, 2.32],
      [-0.5, 2.47, 2.55],
      [-0.22, 3.35, 4.16],
      [0.11, 4.1, 5.71],
      [0.38, 4.6, 6.81],
      [0.62, 3.67, 5.17],
      [0.83, 0.94, 1.38],
    ],
    bay,
    hide,
    8,
  );
}
function shank(g: Carve, bay: number) {
  g.sculpt(
    [
      [-0.56, 1.77, 1.79],
      [-0.432, 1.93, 2],
      [-0.22, 1.41, 1.51],
      [0.32, 1.54, 1.72],
      [0.5, 2.43, 2.43],
      [0.61, 2.17, 2.14],
    ],
    tint(bay, 0.68),
    hide,
    8,
  );
}
function hoof(g: Carve) {
  g.sculpt(
    [
      [0.2, 2.68, 3.25, 0, 1],
      [2.44, 2.22, 2.76],
      [3.82, 2, 1.81, 0, -0.74],
    ],
    0x211e1b,
    wood,
    8,
  );
  g.rod([0, 3, -0.4], [0, 7, -1], 1.81, ivory, hair, 1.57);
}
function tail(g: Carve) {
  g.sculpt(
    [
      [-31, 1.2, 0.9, 0, -12],
      [-24, 3.34, 3.48, 0, -8.72],
      [-13, 3.12, 3.11, 0, -5.1],
      [-4, 2.6, 3.52, 0, -4.24],
      [0.94, 2.32, 4.21, 0, -1],
    ],
    black,
    hair,
    8,
  );
}
// Two diagonal pairs share the support phase in trot. Solve the knee and
// hock in the sagittal plane, with opposite flexion for the hind limb.
export function cavalry(v: World, a: Actor, id: number, chief: boolean) {
  const size = a.size ?? 1,
    run = a.pace ?? 0,
    t = a.low ? 0 : v.time,
    travel = a.travel ?? 0;
  const bay = chief ? 0xc1ac8d : [0x844529, 0x66412e, 0x533426][id % 3];
  const stride = travel / (size * 106) + id * 0.317,
    lift = run * Math.cos((stride - 0.409) * turn * 2);
  const nod = run * Math.sin(stride * turn * 2 - 0.72);
  const bank = a.step?.bank ?? 0;
  const y = 1.71 * lift + (1 - run) * 0.39 * Math.sin(t * 2.2 + id);
  const root = pose(a.x, a.y, a.z, a.yaw, 0, 0, size);
  v.contact(a.x, a.y, a.z, 22 * size, 1, 0.75);
  v.put('horse' + bay, place(root, 0, y, 0, 0, nod * 0.021, -0.072 * bank), (g) =>
    buildHorse(g, bay, chief ? 0x922823 : 0x183949),
  );
  v.put(
    'mane' + bay,
    place(
      root,
      1.3 * bank,
      68 + y - nod * 0.47,
      29 + nod * 1.12,
      bank * 0.28 + 0.061 * Math.sin(t * 1.83 + id),
      0.084 * nod + 0.043 * Math.sin(t * 2.6),
    ),
    (g) => head(g, bay),
  );
  v.put(
    'tail',
    place(
      root,
      0,
      51 + y,
      -24,
      -bank * 0.24,
      run * 0.63 + lift * 0.079,
      0.176 * Math.sin(t * 3.88 + id) + bank * 0.34,
    ),
    tail,
  );
  for (const s of sides)
    for (const front of sides) {
      const step = stepAt(stride + (s === front ? 0.5 : 0) + (front < 0 ? 0.035 : 0), 106, 1);
      const reach = run * step.along;
      const up = run * step.lift * (front > 0 ? 0.93 : 0.72);
      const endZ = front * 17 + reach + s * 1.53,
        endX = s * 6.46;
      const X = a.x + size * (Math.cos(a.yaw) * endX + Math.sin(a.yaw) * endZ);
      const Z = a.z + size * (Math.cos(a.yaw) * endZ - Math.sin(a.yaw) * endX);
      const dh = clamp((v.groundY(X, Z) - a.y) / size, -3, 3);
      const ankle: V = [endX, dh + 6 + up, endZ - 1],
        high: V = [endX, 44 + y - nod * 0.36 * front, front * 16];
      const dz = ankle[2] - high[2],
        dy = ankle[1] - high[1],
        d = Math.hypot(dz, dy);
      const flex = Math.sqrt(Math.max(0.03, 21.1 ** 2 - (d * d) / 4)) * front;
      const joint: V = [endX, high[1] + dy * 0.5 + (flex * dz) / d, high[2] + dz * 0.5 - (flex * dy) / d];
      v.put('thigh' + bay, beamPose(joint, high).premultiply(root), (g) => thigh(g, bay));
      v.put('shank' + bay, beamPose(ankle, joint).premultiply(root), (g) => shank(g, bay));
      v.put('hoof', place(root, endX, dh + up, endZ, 0, step.flex * run * 0.47), hoof);
    }
  a.y += (20.3 + y * 0.92 - nod * 0.81) * size;
  a.lean = 0.034 - nod * 0.073;
  a.pose = 'saddle';
}
