import { Carve, gilt, metal, stone, water, wood, pose, turn, tint, cloth, type V } from './carve.ts';
import { barrel, crate, iron, brass, rim, pine, lantern, colors, type Hearths } from './forge.ts';
import { hoop, chain, splitwood, sacks } from './workshop.ts';
import { wall, windowPane, gate, roof, slate } from './masonry.ts';
import { rubble } from './paving.ts';

type Dice = () => number;
const limestone = 0x9f917b,
  dark = 0x594532,
  board = 0x815c3c;
export function bell(g: Carve, r: number) {
  g.at(pose(0, 0, 0, 0, 0, 0, r), () => {
    g.sculpt(
      [
        [-0.96, 0.93, 0.93],
        [-0.89, 1, 1],
        [-0.82, 1, 1],
        [-0.71, 0.87, 0.87],
        [-0.32, 0.67, 0.67],
        [0.11, 0.61, 0.61],
        [0.36, 0.49, 0.49],
        [0.54, 0.33, 0.33],
        [0.56, 0.12, 0.12],
      ],
      0x997047,
      gilt,
      19,
      undefined,
      2,
    );
    for (const [y, r] of [
      [-0.76, 0.99],
      [-0.64, 0.856],
      [0.172, 0.63],
      [0.26, 0.583],
    ])
      g.cone(0, y, 0, r, 0.049, r, brass, gilt, 19);
    g.rod([0, -1.23, 0], [0, 1.31, 0], 0.102, iron, metal);
    g.round(0, -1.12, 0, 0.21, 0.23, 0.21, 0x534538, metal, 9);
    g.cone(0, -0.95, 0, 0.88, 0.022, 0.86, 0x362419, metal, 16);
  });
}

export function cistern(g: Carve, f: Hearths, r: Dice, col = limestone) {
  const rad = 24;
  g.cone(0, -7, 0, rad + 5.8, 10, rad + 5.8, tint(col, 0.67), stone, 16);
  g.cone(0, 0, 0, rad + 1, 20, rad + 1, 0x3c342a, stone, 16);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++) {
      const a = (turn * (i + (j % 2) * 0.5)) / 12;
      g.at(pose(0, 0, 0, a), () =>
        g.block(
          0,
          j * 6.47 + 3,
          rad,
          12.18,
          6.22,
          j === 3 ? 11.51 : 8.69,
          tint(col, 0.77 + r() * 0.38),
          stone,
          0.71,
        ),
      );
    }
  g.cone(0, 20.2, 0, 20.4, 0.42, 20.4, 0x1c4147, water, 20);
  for (const s of [-1, 1]) {
    g.block(s * 24, 40, 0, 5.19, 58, 6.6, rim, wood, 0.79);
    g.block(s * 24, 23, 0, 6.38, 5.63, 7.44, iron, metal, 0.42);
    g.timber([s * 23, 48, 0], [s * 29, 65, 0], 3.61, 2.28, pine);
  }
  g.rod([-33, 51, 0], [34, 51, 0], 3.75, board, wood, 4.37, 9);
  g.rod([0, 51, 4], [0, 20, 4], 0.672, 0xb09264, cloth);
  for (let j = 0; j < 8; j++) g.rod([j * 1.11 - 6, 51, 0], [j * 1.11 - 5, 51, 0], 4.57, 0xb69763, cloth);
  g.block(34, 46, 0, 2.1, 14, 2.41, iron, metal, 0.32);
  g.rod([34, 40, 0], [42, 40, 0], 1.19, 0x966445, wood);
  roof(g, r, 71, 53, 14, 63, slate);
  lantern(g, -24, 43, 11, f, 0.73);
  g.atPoint(5, 25, 23, 0, () => barrel(g, 13));
  g.atPoint(13, 0, -22, 0.22, () => barrel(g, 21));
}
export function belfry(g: Carve, f: Hearths, r: Dice) {
  g.block(0, 32, 0, 56, 87, 54, 0x6f604e, stone, 0.92);
  for (let j = 0; j < 4; j++)
    g.at(pose(0, 0, 0, (j * turn) / 4), () => {
      g.atPoint(0, -9, 26, 0, () => wall(g, r, 58, 87, 10, 7, 0xb3a790, 0.91));
      g.block(0, 78, 27, 63, 7, 9.32, 0xaca48e, stone, 0.76);
      g.block(0, 4, 27, 62, 16, 9, 0x877866, stone, 1.42);
      g.block(0, 38, 30, 6, 21, 1, 0x36291d);
      for (const k of [-1, 1]) g.block(0, 38 + k * 11.3, 30, 13, 3.2, 4.1, 0x93846a, stone, 0.74);
    });
  g.atPoint(0, 82, 1, 0, () => gate(g, r, 32, 26, 23));
  g.block(0, 109, 0, 36, 4.11, 4.79, rim, wood);
  g.atPoint(0, 99, 0, 0, () => bell(g, 10.73));
  g.atPoint(0, 129, 0, 0, () => roof(g, r, 63, 43, 16, 0, slate));
  g.block(0, 156, 0, 3.04, 18, 2.3, iron, metal);
  g.block(0, 159, 0, 12.01, 2.27, 1.92, iron, metal);
  lantern(g, 12, 34, 34, f, 0.82);
  for (const s of [-1, 1]) g.block(20 * s, 39, 31, 5.76, 86, 5, 0x827765, stone, 0.94);
  g.atPoint(-15, 0, 28, 0, () => barrel(g, 24));
}
export function lookout(g: Carve, f: Hearths, r: Dice, flag = true) {
  for (let i = 0; i < 4; i++)
    g.at(pose(0, 0, 0, i * turn * 0.25), () => {
      g.timber([22, -4, 22], [18, 88, 18], 6.61, 6.61, dark);
      g.block(0, 28, 21, 44, 4.01, 4.06, board, wood, 0.63);
      g.timber([-22, 3, 22], [19, 71, 19], 4.02, 4.32, board);
      g.timber([-18, 75, 20], [20, 27, 21], 3.51, 3.24, board);
      g.block(0, 68, 22, 54, 5.24, 7.11, rim, wood, 0.43);
      for (let j = 0; j < 3; j++)
        g.block(0, 73 + 5.31 * j, 24, 51, 4.93, 3.5, tint(board, 0.78 + 0.31 * r()), wood, 0.48);
      g.block(20, 89, 20, 5.11, 51.7, 6, board, wood, 0.41);
      g.block(0, 107, 20, 57, 6, 6, rim, wood, 0.52);
      g.block(0, 3, 21, 54, 14, 9, 0x736650, stone, 1.1);
      for (const h of [68, 83, 105]) g.rod([20, h, 25], [20, h, 26.14], 0.877, iron, metal);
    });
  for (let i = -3; i <= 3; i++) g.block(i * 7.16, 71, 0, 6.93, 4.1, 57, board, wood);
  roof(g, r, 66, 64, 17, 109, 0x564638);
  if (flag) g.atPoint(20, 111, 20, 0.091, () => colors(g, 69, 0xa4181d, 37));
  for (const x of [-7, 7]) g.timber([x, 0, 31], [x, 75, 24], 1.86, 2.22, 0xa57c52);
  for (let i = 0; i < 10; i++) g.block(0, i * 7.42 + 4, 31 - i * 0.69, 17, 1.81, 2.04, 0x805431, wood);
  g.atPoint(-21, 85, 22, 0, () => lantern(g, 1, 9, 0, f));
  g.atPoint(-31, 0, 4, 0, () => barrel(g, 22));
}
export function enclosure(g: Carve, f: Hearths, r: Dice, stonework: boolean) {
  if (stonework) {
    wall(g, r, 96, 37, 5, 18, limestone);
    for (let i = 0; i < 5; i++)
      g.block((i - 2) * 19, 38, 0, 18.74, 6, 21, tint(0xbab099, 0.82 + r() * 0.27), stone, 1.22);
    for (const x of [-39, 39]) g.block(x, 44, 0, 16, 16, 22, 0x928677, stone, 1.55);
    g.atPoint(17, 0, 10, 0, () => barrel(g, 20));
    g.atPoint(-21, 0, 17, 0, () => sacks(g, r), 1.11);
    g.atPoint(-41, 40, 0, -0.27, () => colors(g, 76, 0xa31917, 35));
  } else {
    for (const x of [-42, 0, 42]) {
      g.block(x, 13, 0, 5.24, 36, 5.76, rim, wood, 0.82);
      g.block(x, 27, 0, 5.74, 2.58, 6.28, iron, metal);
    }
    for (const y of [11, 24]) g.block(0, y, 3, 94, 6.78, 2.75, board, wood, 0.37);
    g.timber([-43, 24, 3], [0, 11, 3], 3.42, 4.55, dark);
    g.atPoint(31, 0, 8, 0.81, () => splitwood(g, r, 26));
    g.atPoint(-16, 0, 4, -0.19, () => crate(g, 17));
    g.atPoint(-29, 2, 9, 0.33, () => hoop(g, 0, 12, 0, 12, 0.88, iron));
  }
  g.atPoint(44, stonework ? 59.64 : 37, 0, 0, () => lantern(g, 0, 0, 0, f, 0.77));
  g.atPoint(0, 0, 13, 0, () => rubble(g, r, 32, 107, 18));
}

export function market(g: Carve, f: Hearths, r: Dice, dye = 0x7e2c22) {
  for (const i of [-1, 1]) {
    g.block(i * 29, 36, -16, 3.91, 81, 4.12, board, wood, 0.41);
    g.block(i * 29, 31, 17, 4.01, 64, 3.93, board, wood, 0.71);
    g.timber([i * 29, 73, -16], [i * 29, 60, 19], 2.93, 3.53, board);
    g.block(0, i === 1 ? 61 : 74, i * 17, 72, 4.61, 3.68, rim, wood, 0.63);
  }
  for (let i = 0; i < 9; i++) {
    const p = (x: number, z: number): V => [-36 + x * 8, 68 - z * 0.351 - 2.12 * Math.cos(z * 0.06), z];
    const col = i % 2 ? 0xc3a67e : dye;
    for (let k = -2; k < 2; k++)
      g.face(
        p(i, k * 11),
        p(i, (k + 1) * 11),
        p(i + 1, (k + 1) * 11),
        p(i + 1, k * 11),
        col,
        cloth,
        [0, 1, 0.27],
      );
    g.face(
      p(i, 22),
      [-36 + i * 8, 53, 22],
      [-28 + i * 8, 53, 22],
      p(i + 1, 22),
      tint(col, 0.87),
      cloth,
      [0, 0, 1],
    );
  }
  g.block(0, 13, 11, 62, 23, 14, 0x553724, wood, 1.11);
  for (let i = 0; i < 13; i++)
    g.block((i - 6) * 4.61, 12, 18, 4.41, 25, 2.37, tint(board, 0.76 + r() * 0.36), wood, 0.41);
  g.block(0, 25, 12, 65, 3.43, 19, 0x8b6041, wood, 0.61);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 14;
    g.block(x, 28, 11, 13, 4.64, 14, 0x9a7149, wood, 0.44);
    for (let j = 0; j < 9; j++)
      g.round(
        x + ((j % 3) - 1) * 3.63,
        30 + r() * 2,
        11 + (Math.floor(j / 3) - 1) * 3.42,
        1.94,
        1.93,
        1.92,
        tint([0x95361d, 0x888340, 0xc8933c, 0x78371d][i], 0.76 + r() * 0.37),
        cloth,
        6,
        3,
      );
  }
  lantern(g, -28, 42, 21, f, 0.73);
  g.atPoint(-31, 0, 25, 0, () => sacks(g, r));
  g.atPoint(34, 0, 19, 0.22, () => barrel(g, 26));
}
export function balcony(g: Carve, f: Hearths, r: Dice) {
  g.atPoint(0, -9, 0, 0, () => wall(g, r, 87, 52, 7, 62));
  for (let i = 0; i < 10; i++)
    g.block(-44.1 + i * 9.8, 43, 0, 9.56, 5, 94, tint(0x805339, 0.87 + r() * 0.29), wood, 0.48);
  g.atPoint(0, 45, -5, 0, () => wall(g, r, 85, 51, 7, 55, 0xad9c82));
  for (const side of [-1, 1]) {
    g.block(side * 37, 64, 36, 4.1, 86, 5, board, wood, 0.66);
    g.timber([side * 37, 49, 35], [side * 37, 22, 19], 3.89, 5.71, rim);
    g.atPoint(side * 21, 75, 24, 0, () => windowPane(g, f, true, true));
    g.atPoint(side * 21, 24, 32, 0, () => windowPane(g, f, false));
  }
  g.block(0, 64, 36, 86, 3.11, 5, board, wood, 0.39);
  g.block(0, 54, 36, 86, 2.71, 4, rim, wood, 0.48);
  for (let k = -6; k <= 6; k++) g.block(6.47 * k, 54, 36, 2.55, 22.51, 2.52, board, wood, 0.34);
  roof(g, r, 102, 99, 39, 97, 0x9c4324);
  g.atPoint(31, 12, 12, 0, () => chain(g, 6, 83, 29, 12));
  g.atPoint(22, 0, 42, 0, () => barrel(g, 36));
}
