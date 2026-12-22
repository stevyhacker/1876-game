import { type Matrix4 } from 'three';
import { type World } from './stage.ts';
import { type Carve, place, pose, metal, gilt, wood, turn, tint, clamp } from './carve.ts';
import { brass, iron, rim } from './forge.ts';
const dark = 0x252635,
  bronze = 0xa86b36;
export function carriage(g: Carve) {
  for (const side of [-1, 1]) {
    g.block(8 * side, 6, 0, 3.99, 10, 27, 0xa4542a, wood, 1);
    g.block(8 * side, 11, 3, 4.28, 4.6, 19, 0x91401d, wood, 0.6);
    g.block(8 * side, 8, -12, 5.3, 5, 3, iron, metal, 0.59);
    for (const z of [-9, 8]) {
      g.rod([10 * side, 5.7, z], [14 * side, 5.7, z], 5.7, iron, metal, 5.7, 12);
      g.rod([14 * side, 5.7, z], [14.6 * side, 5.7, z], 4.7, rim, wood, 4.82, 12);
      g.rod([14.6 * side, 5.7, z], [15.26 * side, 5.7, z], 1.94, brass, gilt);
    }
    g.block(11 * side, 13, 0, 3, 4.65, 6, bronze, gilt, 0.82);
  }
  for (let j = 0; j < 4; j++) g.block(0, 4, j * 6 - 9, 19, 5, 5.9, 0xb0632f, wood, 0.38);
  g.rod([-12, 13, 0], [12, 13, 0], 3.2, dark, metal);
}
export function barrel(g: Carve, grade: number, heavy: boolean) {
  const c = grade === 3 ? 0x926033 : 0x494961,
    r = heavy ? 1.22 : 1;
  g.at(pose(0, 0, 0, 0, turn * 0.25, 0, r, 1, r), () => {
    g.loft(
      0,
      0,
      [
        [-14, 3, 3],
        [-12, 6.23, 6.23],
        [-6, 6.11, 6.11],
        [12, 4.8, 4.8],
        [19, 4.69, 4.69],
        [24, 5.87, 5.87],
        [26, 5.65, 5.65],
        [26.4, 4.43, 4.43],
      ],
      c,
      metal,
      14,
    );
    g.cone(0, 26.47, 0, 3.92, 0.39, 3.68, 0x110f16, metal, 14);
    g.oval(0, -15, 0, 2.6, 2.43, 2.6, bronze, gilt);
    for (const [z, s] of [
      [-10, 6.6],
      [-3, 6.31],
      [12, 5.4],
      [24.14, 6.22],
    ])
      g.cone(0, z, 0, s, 1.43, s, grade === 1 ? tint(bronze, 0.87) : brass, gilt, 14);
    if (grade > 1) g.block(0, 3, -5.55, 2.6, 6, 0.67, brass, gilt, 0.3);
  });
}
export function cannon(v: World, frame: Matrix4, kick: number, level = 1, fork = -1, pitch = 0.28) {
  v.put('gunbed', frame, carriage);
  const back = clamp(kick / 0.26);
  const recoil = back * back;
  v.put('bronze' + level + ':' + fork, place(frame, 0, 14, -6 * recoil, 0, -pitch - 0.064 * recoil), (g) =>
    barrel(g, level, fork === 1),
  );
}
