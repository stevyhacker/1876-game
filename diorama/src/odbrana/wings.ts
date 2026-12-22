import { type Carve, pose, place, cloth, hide, skin, tint, metal } from '../world/carve.ts';
import type { World } from '../world/stage.ts';

const slate = 0x45414a,
  fawn = 0x8c6944,
  foot = 0xe09831;
function breast(g: Carve, perch: boolean) {
  const bend = perch ? 0.36 : 1.14;
  g.at(pose(0, 0, 0, 0, bend), () => {
    g.sculpt(
      [
        [-9, 1, 1],
        [-5, 3.11, 3.61],
        [0.81, 4.17, 4.01],
        [4.86, 3.46, 3.52],
        [6.21, 2.63, 2.7],
      ],
      fawn,
      cloth,
      10,
    );
    g.round(0, 1.2, 1.3, 3.24, 4.5, 3.18, 0xd9c7a1, cloth);
    for (const s of [-1, 1]) {
      g.rod([s * 1.5, -14, -2], [s * 0.9, -3, -1], 1.7, slate, cloth, 1.52);
      g.rod([s * 1.5, -13.4, -2], [s * 0.9, -12, -1.86], 1.8, 0xeddfcf, cloth, 1.81);
      if (perch) g.round(s * 2.62, -1.88, -1.06, 2.06, 6.86, 2.36, slate, cloth);
    }
  });
  const y = Math.cos(bend) * 5.6,
    z = Math.sin(bend) * 6.2;
  g.round(0, y, z, 3.35, 3.32, 3.29, slate, cloth, 9, 6);
  g.rod([0, y - 0.3, z + 1.56], [0, y - 0.56, z + 5.03], 1.61, foot, skin, 0.43);
  g.rod([0, y - 0.5, z + 4.65], [0, y - 1.83, z + 4.39], 0.69, 0x211d19, metal, 0.09);
  for (const s of [-1, 1]) {
    g.round(s * 1.99, y + 0.22, z + 2.33, 0.82, 0.81, 0.59, 0x1a1716, metal, 6, 4);
    if (perch) {
      g.rod([s * 1.7, -1, 1], [s * 2, -7, 0.3], 0.67, foot, skin, 0.48);
      g.rod([s * 2, -7, 0], [s * 2, -7, 3.2], 0.64, foot, skin, 0.31);
    }
  }
}
function wing(g: Carve) {
  g.round(6, 0.23, 0.3, 8.41, 1.58, 4.24, slate, hide);
  for (let j = 0; j < 8; j++) {
    const f = j / 7;
    const z = 3 - 9.34 * f;
    g.rod([6, 0, 2 - 5 * f], [23 - 10 * f, 0, z - 2.5], 1.38, tint(slate, 0.8 + 0.32 * (j % 2)), cloth, 0.53);
    g.rod([16 - 5 * f, 0, z - 0.5], [19 - 7 * f, 0, z - 1.38], 1, 0xaa9b88, cloth, 0.91);
  }
}
export function falcon(v: World, x: number, y: number, z: number, yaw: number, size: number, perched = true) {
  const root = pose(x, y, z, yaw, perched ? 0 : 0.12, 0.07 * Math.sin(v.time * 4), size);
  v.put('falcon' + perched, root, (g) => breast(g, perched));
  if (!perched)
    for (const s of [-1, 1]) {
      const flap = 0.68 * Math.sin(v.time * 23);
      v.put('primary', place(root, s * 2, 0, 1, 0, 0.07, s * flap, s, 1, 1), wing);
    }
}
