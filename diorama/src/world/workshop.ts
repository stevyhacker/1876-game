import { Carve, pose, turn, tint, metal, gilt, wood, stone, coal, hide, cloth, lit } from './carve.ts';
import { type Hearths, lantern, barrel, crate, iron, rim, brass, supplyCart, wheel } from './forge.ts';
import { wall, gate } from './masonry.ts';

type Roll = () => number;
const millstone = 0x968876,
  oak = 0x69432b,
  stave = 0x875d3d,
  dark = 0x38251c,
  steel = 0x595856,
  copper = 0x9a5b3e;

export function hoop(g: Carve, x: number, y: number, z: number, r: number, d: number, c: number, n = 20) {
  for (let i = 0; i < n; i++) {
    const a = (turn * i) / n,
      b = (turn * (i + 1)) / n;
    g.rod(
      [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
      [x + Math.cos(b) * r, y + Math.sin(b) * r, z],
      d,
      c,
      metal,
      d,
      6,
    );
  }
}

export function chain(g: Carve, x: number, y: number, z: number, n: number, s = 1) {
  for (let j = 0; j < n; j++) {
    g.at(pose(x, y - j * 3.54 * s, z, j % 2 ? 0.97 : -0.25, 0, 0, s, 1.54 * s, s), () =>
      hoop(g, 0, 0, 0, 1.34, 0.34, 0x4c4239, 7),
    );
  }
}

// Timber hoist, guide ropes, pulley and barrel. Anchor is on the ground.
export function hoist(g: Carve, r: Roll) {
  for (const d of [-1, 1]) {
    g.block(0, 4, d * 11, 42, 8, 6, oak, wood, 0.71);
    g.timber([-16, 6, d * 11], [0, 35, 0], 4, 4, rim);
    g.timber([17, 6, d * 11], [0, 35, 0], 5, 4, stave);
    for (let k = -1; k <= 1; k++) g.rod([k * 16, 8, d * 11], [k * 16, 9, d * 11], 1.18, iron, metal);
  }
  g.block(0, 43, 0, 10, 92, 10, rim, wood, 1.24);
  for (const k of [12, 15, 67, 83]) g.block(0, k, 0, 10.7, 2.16, 10.7, steel, metal, 0.37);
  g.timber([-26, 66, 0], [59, 94, 0], 7.3, 8, oak);
  g.timber([1, 43, 0], [38, 89, 0], 5, 6, stave);
  for (let i = 0; i < 4; i++)
    g.timber(
      [48 + i * 1.45, 86.4 + i * 0.49, 0],
      [45.4 + i * 1.45, 96.2 + i * 0.49, 0],
      1.13,
      9.11,
      iron,
      metal,
    );
  for (const a of [0, 1, 2, 3, 4, 5])
    g.round(a * 1.06 + 3, 74 + a * 0.47, 4.18, 0.82, 0.82, 0.82, iron, metal, 6, 3);
  g.rod([-21, 71, 0], [47, 95, 0], 0.57, 0x372518, cloth);
  g.rod([51, 93, 0], [51, 71, 0], 0.68, 0x4c3924, cloth);
  g.rod([-21, 69, 0], [-5, 37, 0], 0.86, 0x423220, cloth);
  for (const a of [-1, 1]) g.rod([-12, 35, 0], [-12, 35, 9 * a], 5.67, oak, wood);
  for (let j = 0; j < 11; j++)
    g.rod([-12, 35, -6 + j], [-12, 35, -5 + j], 6.14 + r() * 0.31, 0x9b7853, cloth);
  g.atPoint(-12, 35, 10, 0, () => wheel(g));
  g.rod([51, 72, -2.7], [51, 72, 2.7], 4.77, iron, metal);
  g.rod([51, 72, -3], [51, 72, 3], 1.57, brass, gilt);
  chain(g, 51, 68, 0, 5, 0.95);
  hoop(g, 51, 49, 0, 3.4, 0.76, steel, 12);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) g.rod([51, 48, 0], [51 + x * 10, 34, z * 10], 0.71, 0x755538, cloth);
  g.atPoint(51, 13, 0, 0, () => crate(g, 21));
  for (let i = 0; i < 3; i++) g.block(51, 13 + i * 9, 0, 22, 1.21, 22, iron, metal);
}
export function anvil(g: Carve) {
  const bark = 0x482d1e;
  g.sculpt(
    [
      [-3, 12, 10],
      [3, 11, 11],
      [13, 9.6, 10.1],
      [19, 10.1, 10.3],
    ],
    bark,
    wood,
    13,
    (p, a) => {
      p[0] *= 1 + 0.053 * Math.sin(5 * a);
      p[2] *= 1 + 0.06 * Math.cos(7 * a);
    },
  );
  g.cone(0, 18.66, 0, 9.66, 0.69, 9.66, 0x97704b, wood, 12);
  for (const y of [3.6, 14.6]) g.cone(0, y, 0, 10.91, 2.32, 10.86, iron, metal, 13);
  g.block(0, 20, 0, 18, 2, 10, steel, metal, 0.64);
  g.sculpt(
    [
      [20, 8, 4.81],
      [22, 6.09, 3.52],
      [24, 5.44, 3.27],
      [26, 7.47, 4],
    ],
    iron,
    metal,
    10,
  );
  g.block(0, 27, 0, 21, 3.78, 8.34, 0x777673, metal, 0.72);
  g.rod([10, 27, 0], [20.78, 28.27, 0], 3.17, 0x7a7573, metal, 0.32, 9);
  g.block(-6, 28.98, 0, 1.65, 0.04, 1.65, dark, metal);
  g.rod([-8, 29.39, 11], [4, 30.12, 2.08], 0.84, stave, wood);
  g.timber([1, 30.75, 0.03], [6.17, 30.75, 6.86], 3.08, 2.94, 0x514944, metal);
  g.rod([8, 19, 4], [16, 0, 14], 1.34, oak, wood);
  g.timber([11, 2, 18.67], [19, 2, 9.27], 4.03, 4.01, iron, metal);
}
export function splitwood(g: Carve, r: Roll, w = 33) {
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 5 - k; i++) {
      const x = (i - 2 + k * 0.5) * 6.31,
        y = 2.9 + 5.47 * k,
        z = r() * 3.15;
      g.rod([x, y, z - w * 0.5], [x, y, z + w * 0.5], 3.22, tint(oak, 0.52 + 0.54 * r()), wood, 3.18, 8);
      g.rod(
        [x, y, z + w * 0.5],
        [x, y, z + w * 0.5 + 0.14],
        2.83,
        tint(0xbd8958, 0.74 + r() * 0.37),
        wood,
        2.81,
        8,
      );
      g.rod([x, y, z + w * 0.5 + 0.13], [x, y, z + w * 0.5 + 0.19], 1.56, stave, wood, 1.61, 7);
    }
}
export function sacks(g: Carve, r: Roll) {
  for (let i = 0; i < 4; i++) {
    const a = (i * turn) / 3,
      d = i === 3 ? 0 : 7.87;
    g.at(pose(Math.sin(a) * d, i === 3 ? 13.52 : -0.5, Math.cos(a) * d, a, 0.14 * r(), -0.12), () => {
      g.sculpt(
        [
          [0, 4.9, 4.51],
          [2.87, 8.92, 6.78],
          [7.87, 9.29, 6.54],
          [12.46, 7.26, 5.87],
          [15, 1.67, 1.49],
          [18.27, 2.94, 2.12],
        ],
        tint(0xb8966c, 0.76 + r() * 0.34),
        cloth,
        11,
        (p, a, i) => (p[2] += 0.42 * Math.sin(a * 4 + i)),
      );
      g.cone(0, 14.75, 0, 2.22, 1.13, 2.03, rim, hide, 8);
    });
  }
}
export function ironCart(g: Carve, r: Roll) {
  supplyCart(g);
  for (let j = -1; j <= 1; j += 2)
    for (let k = -1; k <= 1; k += 2) g.atPoint(j * 15, 11, 19 * k, 0, () => wheel(g));
  for (let i = 0; i < 9; i++) {
    const x = 22 * r() - 11,
      z = r() * 19 - 9;
    g.rod([x, 29, z], [x + 4, 42 + r() * 7, z], 2.72, tint(steel, 0.8 + r() * 0.46), metal);
  }
}

function band(g: Carve, y: number, r: number, h: number, count: number) {
  g.cone(0, y, 0, r, h, r + 0.06, tint(copper, 0.67), metal, 28);
  for (let k = 0; k < count; k++) {
    const a = (k * turn) / count;
    g.round(Math.cos(a) * r, y + h * 0.5, Math.sin(a) * r, 0.81, 0.82, 0.84, 0x90755d, metal, 6, 3);
  }
}
function furnace(g: Carve, f: Hearths, r: Roll) {
  // Low arched mouth and a blackened hood, set on cut stone.
  g.atPoint(0, -8, 0, 0, () => wall(g, r, 61, 24, 3, 47, 0x837467));
  g.block(0, 16, 5, 64, 6.47, 59, 0x625549, stone, 0.99);
  g.block(0, 36, -5, 54, 39.8, 32, 0x42322b, stone, 1.77);
  for (const side of [-1, 1]) {
    g.atPoint(side * 21, 19, 17, Math.PI * 0.5, () => wall(g, r, 30, 31, 5, 11, 0x925339, 0.47));
    for (let i = 0; i < 2; i++) g.block(side * 28, 29 + i * 18, 16, 1.47, 4, 27, iron, metal, 0.62);
  }
  g.atPoint(0, 17, 20, 0, () => gate(g, r, 31, 14, 16), 0.921);
  g.block(0, 29, 13.39, 29, 21, 2.1, 0xff851b, lit, 1.31);
  g.block(0, 42, 13.52, 22, 5, 2.2, 0xc2410d, lit, 0.87);
  for (let k = 0; k < 64; k++) {
    const x = r() * 30 - 15,
      z = r() * 21 + 11;
    g.at(pose(x, 19 + r() * 3.11, z, r() * 1.44, r() * 0.54, r() * 0.62), () => {
      g.block(
        0,
        0,
        0,
        2.8 + r() * 4,
        2.33 + r() * 3,
        4.1,
        z < 27 ? 0xc13411 : 0x2b2017,
        z < 27 || r() > 0.74 ? coal : stone,
        0.65,
      );
    });
  }
  for (const x of [-9, 1, 8]) f.at(g, x, 22, 26, 'torch', x === 1 ? 1.18 : 0.81);
  g.sculpt(
    [
      [46, 32, 28],
      [53, 32, 28],
      [60, 31, 27],
      [80, 14.5, 14.5],
      [87, 14.4, 14.4],
      [127, 13.22, 13.22],
      [131, 13, 13],
    ],
    0x725342,
    metal,
    28,
  );
  band(g, 48.3, 32, 4.7, 22);
  band(g, 57, 31.45, 2.15, 26);
  for (const h of [81, 103, 124]) band(g, h, h < 105 ? 14.93 : 14.51, 3.31, 14);
  g.cone(0, 128, 0, 16.6, 4.94, 16.91, 0x594238, metal, 26);
  g.cone(0, 132.9, 0, 13.61, 0.23, 13.6, 0x271e1a, stone, 23);
  g.block(0, 73, 21, 14.87, 8.37, 1.48, copper, metal, 0.69);
  for (const i of [-1, 1]) g.rod([i * 6, 73, 21], [i * 6, 73, 22.33], 0.89, brass, metal);
  f.at(g, 0, 131.3, 0, 'smoke', 1.69);
  for (const i of [-1, 1]) {
    g.rod([i * 11, 91, 0], [i * 32, 91, 0], 3.73, copper, metal, 3.32, 12);
    g.rod([i * 32, 91, 0], [i * 39, 83, 0], 3.58, copper, metal, 3.36, 12);
    g.rod([i * 39, 83, 0], [i * 39, 16, 0], 3.37, copper, metal, 3.81, 12);
    for (const y of [22, 68, 76]) g.cone(i * 39, y, 0, 4.54, 2.39, 4.5, iron, metal, 12);
  }
  for (const k of [-1, 1]) g.atPoint(k * 18, 0, 35, 0, () => barrel(g, 15));
  g.rod([-4, 22, 21], [22, 22, 38], 0.81, 0x8e6445, metal);
  g.rod([-9, 22, 21], [-4, 22, 42], 1, iron, metal);
  g.rod([-8, 22, 26], [10, 22.44, 31], 1.09, 0xff7719, lit);
}

export function smithy(g: Carve, f: Hearths, r: Roll) {
  g.atPoint(0, 0, 0, 0, () => furnace(g, f, r));
  g.atPoint(1, -6, -26, 0, () => wall(g, r, 164, 71, 9, 16, 0x776951));
  for (const side of [-1, 1]) {
    g.atPoint(side * 57, -7, 1, Math.PI * 0.5, () => wall(g, r, 71, 22, 3, 43, millstone));
    g.block(side * 57, 15, 4, 43, 4, 64, oak, wood, 0.78);
    for (const z of [-24, 21]) {
      g.block(side * 76, 42, z, 6.63, 89, 6.41, rim, wood, 0.99);
      g.block(side * 76, 20, z, 7.82, 3.06, 7.92, iron, metal, 0.621);
      g.timber([side * 76, 55, z], [side * 46, 83, z], 4.02, 4.32, stave);
    }
    g.block(side * 58, 78, -5, 52, 7, 6, oak, wood, 0.83);
    for (let i = 0; i < 6; i++) {
      g.at(pose(side * (39 + i * 8), 82, -5, 0, 0.23), () =>
        g.block(0, 0, 0, 7.82, 3.39, 77 + r() * 4, tint(stave, 0.77 + r() * 0.33), wood, 0.62),
      );
    }
    for (let i = 0; i < 3; i++) {
      g.timber([side * (36 + i * 19), 72, 33], [side * (36 + i * 19), 86, -39], 3.22, 4.14, rim);
    }
    for (let i = 0; i < 6; i++)
      g.block(side * 57, 27 + i * 8, -17, 41, 7.41, 2.1, tint(0x67513b, 0.78 + r() * 0.33), wood, 0.59);
    g.block(side * 57, 56, -14, 43, 4, 3, oak, wood, 0.48);
    for (let i = 0; i < 5; i++) {
      const x = side * (42 + 7 * i);
      g.rod([x, 58, -11], [x, 33 + r() * 12, -11], 0.83, stave, wood);
      g.block(x, 54, -11, 6, 3.39, 2.21, 0x403b35, metal, 0.79);
    }
  }
  g.atPoint(-60, 17, 10, 0.18, () => splitwood(g, r, 24));
  g.atPoint(57, 16, 14, -0.2, () => sacks(g, r), 0.82);
  g.atPoint(65, 0, 33, -0.36, () => barrel(g, 32));
  g.atPoint(-59, 1, 32, 0.26, () => crate(g, 19));
  chain(g, 46, 71, 28, 8, 1.13);
  lantern(g, 74, 54, 26, f, 0.85);
  g.atPoint(-69, 3, 12, 0.25, () => anvil(g), 0.84);
}

// An iron flywheel and sandstone knife grinder share a forged axle.
// The pulley is made of distinct wedges with recessed iron fasteners.
export function grindstone(g: Carve, r: Roll, f: Hearths) {
  for (const z of [-12, 12]) {
    g.block(0, 2.6, z, 54, 6, 5.41, oak, wood, 0.64);
    for (const i of [-1, 1]) {
      g.timber([i * 22, 3.11, z], [0.2 * i, 34.12, z], 5.4, 6.4, tint(stave, 0.83 + 0.31 * r()));
      g.block(19 * i, 6.34, z, 4.87, 4.71, 6.81, iron, metal, 0.46);
    }
    g.block(0, 34, z, 11.52, 11.16, 7.13, iron, metal, 1.2);
  }
  g.rod([0, 34, -28], [0, 34, 26], 3.01, steel, metal, 2.79, 12);
  g.at(pose(0, 34, -2, 0, Math.PI * 0.5), () => {
    g.cone(0, -5, 0, 19, 11, 19, millstone, stone, 24);
    g.cone(0, -6, 0, 9, 14, 9, dark, wood, 16);
  });
  g.atPoint(0, 34, 18, 0, () => {
    for (let j = 0; j < 28; j++) {
      const a = (turn * j) / 28;
      g.at(pose(0, 0, 0, 0, 0, a), () => {
        g.block(0, 28.36, 0, 6.45, 4.43, 5.8, tint(copper, 0.72 + 0.46 * r()), metal, 0.31);
        if (!(j % 2)) g.rod([0, 28, 2.88], [0, 28, 4.04], 0.82, steel, metal, 0.62);
        if (j % 4 === 0) {
          g.block(0, 15.3, 0, 2.95, 25.21, 3.91, copper, metal, 0.38);
          g.block(0, 16, 1.97, 0.62, 20.68, 0.7, brass, metal);
        }
      });
    }
    hoop(g, 0, 0, 2.76, 30.01, 0.83, steel, 32);
    hoop(g, 0, 0, 2.76, 26.33, 0.79, steel, 32);
    g.rod([0, 0, -2], [0, 0, 7], 6.63, copper, metal, 5.68, 13);
    g.rod([0, 0, 6], [0, 0, 10], 3.39, iron, metal, 2.86, 11);
    g.rod([0, 0, 8], [-12, -8, 8], 1.49, iron, metal, 1.3);
    g.rod([-12, -8, 7], [-12, -8, 16], 1.46, oak, wood, 1.6);
  });
  g.atPoint(-19, 0, -13, 0, () => barrel(g, 31));
  lantern(g, -20, 38, -13, f, 1.21);
  g.atPoint(21, 1.1, 10, 0.21, () => splitwood(g, r, 16), 0.62);
}
