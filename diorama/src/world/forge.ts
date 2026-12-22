import {
  Carve,
  pose,
  turn,
  wood,
  metal,
  gilt,
  lit,
  flame,
  coal,
  stone,
  cloth,
  tint,
  random,
  type V,
} from './carve.ts';
import type { World } from './stage.ts';
export const iron = 0x454553,
  brass = 0xd89836,
  pine = 0x97532b,
  rim = 0x5b3422;
type Vent = { p: V; kind: 'torch' | 'smoke' | 'window' | 'embers'; scale: number };
// Firelight is anchored in world space, including on rotated buildings.
export class Hearths {
  readonly vents: Vent[] = [];
  at(g: Carve, x: number, y: number, z: number, kind: Vent['kind'], s = 1) {
    this.vents.push({ p: g.point(x, y, z), kind, scale: s });
  }
  light(v: World) {
    for (const {
      p: [x, y, z],
      kind,
      scale,
    } of this.vents) {
      if (!v.visible(x, y, z, 125 * scale)) continue;
      if (kind === 'torch' || kind === 'embers') burn(v, x, y, z, kind === 'torch' ? scale : 0.5 * scale);
      else if (kind === 'smoke') smoke(v, x, y, z, scale);
      else {
        v.lamp(x, y, z, 80 * scale, false, 0.71);
        v.sparks.add(x, y, z, 39 * scale, 34 * scale, 0xff851f, 0.41, -3.1);
        v.sparks.add(x, y, z, 14 * scale, 13 * scale, 0xffac3e, 0.23, -2.6);
      }
    }
  }
}
export function smoke(v: World, x: number, y: number, z: number, s = 1) {
  for (let i = 0; i < 12; i++) {
    const u = (v.time * 0.24 + i / 12 + x * 0.11) % 1;
    const f = (u + 1) % 1,
      w = s * (6 + f * 31);
    v.dust.add(
      x + s * f * (44 + 10 * Math.sin(x + f * 9 - v.time * 0.6)),
      y + s * f * 95,
      z + f * 8,
      w,
      w * 0.82,
      0xc2bfba,
      0.19 * (1 - f),
      -2.3,
    );
  }
}
function dart(g: Carve) {
  // Forked flame with a rolling, darker edge. Distortion in the vertex
  // shader breaks the silhouette up as fresh embers rise through it.
  for (let j = 0; j < 7; j++) {
    const a = (turn * j) / 7,
      x = j ? 4.8 * Math.cos(a) : 0,
      z = j ? 4.77 * Math.sin(a) : 0,
      h = j ? 10.4 + 2.6 * (j % 4) : 25;
    g.sculpt(
      [
        [-1, 1.72, 1.69, x, z],
        [2, 2.88, 2.88, x, z],
        [h * 0.29, 2.54, 2.22, x * 0.81, z * 1.04],
        [h * 0.57, 1.93, 1.81, 0.91 * x - 1.17, z * 0.67],
        [h * 0.88, 0.54, 0.61, 0.68 * x + 0.27, z * 0.63],
        [h, 0.078, 0.081, x * 0.86 + 1.18, 0.77 * z],
      ],
      0xff813b,
      flame,
      7,
    );
  }
}
export function burn(v: World, x: number, y: number, z: number, s = 1, radius = 129 * s) {
  const t = v.time + z * 33;
  const f = 1 + 0.21 * Math.sin(t * 11) + 0.13 * Math.sin(t * 6.3);
  v.lamp(x, y + 12 * s, z, radius, false, 1.5);
  v.put('fire', pose(x, y, z, t * 1.4, 0.09 * Math.sin(t * 5), -0.14 * Math.cos(t * 8), s, f * s, s), dart);
  v.sparks.add(x, y + 9 * s, z + 3 * s, 47 * s, 48 * s, 0xff5b13, 0.367, -3.1);
  v.sparks.add(x, y + 6 * s, z + 7 * s, 12 * s, 17 * s * f, 0xff8524, 0.41, -1.5);
  for (let j = 0; j < 6; j++) {
    const u = (t * 0.76 + j * 0.17 + 1e6) % 1;
    v.sparks.add(
      x + s * u * (9 + 12 * Math.cos(j * 7 + u * 8)),
      y + s * (9 + 42 * u),
      z + s * (6 - j),
      s * 0.96,
      s * 2.3,
      0xffba4e,
      0.95 * (1 - u * u),
      0,
      -0.41,
    );
  }
}

export function lantern(g: Carve, x: number, y: number, z: number, fires: Hearths, s = 1) {
  g.at(pose(x, y, z, 0, 0, 0, s), () => {
    g.cone(0, -7, 0, 5, 2.8, 5.6, iron, metal, 6);
    g.cone(0, -4.5, 0, 4.1, 9, 4.4, 0xffad3e, lit, 6);
    g.cone(0, 4.5, 0, 6.1, 4, 2, 0x5e3a27, metal, 6);
    g.cone(0, 8.5, 0, 1.1, 2, 1, brass, gilt);
    for (let i = 0; i < 6; i++) {
      const a = (turn * i) / 6;
      g.cone(Math.cos(a) * 4.6, -5, Math.sin(a) * 4.6, 0.48, 10, 0.51, iron, metal, 4);
    }
    fires.at(g, 0, 0, 3, 'window', s * 1.22);
  });
}
export function post(g: Carve, f: Hearths, h = 55) {
  g.block(0, h / 2 - 3, 0, 5, h + 8, 5, rim, wood, 0.7);
  g.block(6, h - 4, 0, 24, 4, 4, pine, wood, 0.67);
  g.timber([1, h - 17, 0], [11, h - 4, 0], 2.2, 3, rim);
  g.block(0, h - 8, 0, 5.8, 3, 5.8, iron, metal);
  g.block(0, 4, 0, 8.8, 10, 8.8, 0x80776c, stone, 1.3);
  g.rod([16, h - 4, 0], [16, h - 12, 0], 0.52, iron, metal);
  lantern(g, 16, h - 20, 0, f);
}

export function brazier(g: Carve, litNow = true) {
  for (let j = 0; j < 3; j++) {
    const a = (turn * j) / 3,
      x = Math.cos(a),
      z = Math.sin(a);
    g.rod([x * 12, 0, z * 12], [x * 6, 23, z * 6], 1.9, iron, metal);
  }
  g.loft(
    0,
    0,
    [
      [15, 7, 7],
      [20, 13, 13],
      [23, 13.4, 13.4],
    ],
    iron,
    metal,
    10,
  );
  g.cone(0, 22, 0, 13.65, 1.85, 13.9, 0x92572f, metal, 18);
  g.cone(0, 23.5, 0, 12, 1.4, 10, litNow ? 0xff6311 : 0x352523, litNow ? coal : stone);
  for (let i = 0; i < 13; i++) {
    const a = (i * turn) / 13;
    g.round(Math.cos(a) * 13.74, 22.86, Math.sin(a) * 13.74, 0.47, 0.45, 0.48, 0xc69159, metal, 6, 3);
    g.rod(
      [Math.cos(a) * 8.16, 17, Math.sin(a) * 8.16],
      [Math.cos(a) * 13.29, 21.8, Math.sin(a) * 13.29],
      0.39,
      0x58311c,
      metal,
    );
    g.oval(
      Math.cos(a) * 8.32,
      24.49,
      Math.sin(a) * 8.32,
      2.96,
      1.59 + (i % 2),
      2.84,
      litNow ? 0xc2360f : 0x272122,
      litNow ? coal : stone,
      6,
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * turn) / 6;
    g.rod(
      [Math.cos(a) * 11, 23, Math.sin(a) * 11],
      [Math.cos(a + 0.3) * 5, 28 + (i % 3), Math.sin(a + 0.3) * 5],
      2.6,
      litNow ? 0x422412 : 0x775034,
      litNow ? coal : wood,
    );
  }
}
export function campfire(g: Carve, f: Hearths) {
  const r = random(513);
  g.cone(0, -2, 0, 20, 4, 17, 0x2c2625);
  for (let j = 0; j < 11; j++) {
    const a = (j * turn) / 11;
    g.atPoint(16 * Math.cos(a), 0, 16 * Math.sin(a), -a, () =>
      g.block(0, 1, 0, 6, 5 + r() * 3, 9, tint(0x69605b, 0.72 + r() * 0.57), stone, 1.8),
    );
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * turn) / 8;
    g.rod(
      [11 * Math.cos(a), 2, 11 * Math.sin(a)],
      [3 * Math.cos(a + 1), 14, 3 * Math.sin(a + 1)],
      2.5,
      0x73361c,
    );
  }
  f.at(g, 0, 5, 0, 'torch', 1.29);
  f.at(g, 0, 19, 0, 'smoke', 0.49);
}
// A cross banner, cut into narrow panels which bend in the vertex wind field.
export function colors(g: Carve, h = 80, red = 0xc01d21, w = 37) {
  g.cone(0, -4, 0, 1.72, h + 5, 1.16, rim, wood, 7);
  g.cone(0, h - 1, 0, 2.23, 7, 0, brass, gilt);
  g.cone(0, h - 4, 0, 2.16, 2, 2.16, brass, gilt);
  const p = (x: number, j: number): V => [
    1.49 + x * w,
    h - 5 - (j * 0.665 + 0.062 * Math.sin(5 * x) * x) * w,
    Math.sin(x * 7 + j * 0.66) * w * 0.077 * x,
  ];
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 5; j++) {
      const a = i / 18,
        b = (i + 1) / 18,
        t = j / 5,
        d = (j + 1) / 5;
      g.fabric(p(a, t), p(a, d), p(b, d), p(b, t), a, b, t, d, red);
    }
}

export function barrel(g: Carve, h = 22) {
  const r = h * 0.363;
  for (let i = 0; i < 10; i++) {
    const a = (turn * i) / 10,
      b = a + turn * 0.096;
    const p = (u: number, y: number, k: number): V => [Math.cos(u) * r * k, y * h, Math.sin(u) * r * k];
    const c = tint(0x9d5d30, 0.81 + ((i * 13) % 5) * 0.069);
    for (let j = 0; j < 2; j++) {
      const q = j * 0.5,
        s = j ? 0.99 : 0.87,
        t = j ? 0.87 : 0.99;
      g.face(p(a, q, s), p(a, q + 0.5, t), p(b, q + 0.5, t), p(b, q, s), c, wood);
    }
  }
  for (const k of [0.09, 0.47, 0.83])
    g.cone(
      0,
      h * k,
      0,
      r * (k === 0.47 ? 1.02 : 0.93),
      h * 0.084,
      r * (k === 0.47 ? 1.02 : 0.93),
      0x524846,
      metal,
      10,
    );
  g.cone(0, h * 0.93, 0, r * 0.85, h * 0.06, r * 0.836, 0x885331, wood, 10);
}
export function crate(g: Carve, l = 17) {
  g.block(0, l * 0.5, 0, l, l, l, 0x8c512c, wood, 1.17);
  for (let j = 0; j < 4; j++)
    g.at(pose(0, 0, 0, (j * turn) / 4), () => {
      g.block(-l * 0.44, l * 0.5, l * 0.51, l * 0.13, l, l * 0.108, 0xb07943, wood);
      g.timber([-l * 0.39, l * 0.1, l * 0.52], [l * 0.39, l * 0.9, l * 0.52], l * 0.12, l * 0.079, 0xa06538);
      g.block(0, l * 0.92, l * 0.52, l, l * 0.15, l * 0.114, 0xc68d54, wood);
    });
}
export function supplyCart(g: Carve) {
  for (let j = -2; j <= 2; j++) g.block(0, 14, j * 6.16, 52, 5, 6, pine, wood, 0.78);
  for (const i of [-1, 1]) {
    g.rod([i * 15, 11, -22], [i * 15, 11, 22], 2.5, rim, wood);
    for (let j = 0; j < 3; j++)
      g.block(0, 18 + j * 4.3, i * 15, 54, 4, 2.1, i < 0 ? pine : 0xb26d33, wood, 0.53);
    g.timber([-21, 15, i * 13], [-42, 23, i * 13], 2.45, 2.45, pine);
    g.rod([-35, 20, i * 13], [-43, 23.4, i * 13], 1.74, rim);
  }
  g.atPoint(-14, 16, 0, 0, () => barrel(g));
  g.atPoint(7, 16, 0, 0.07, () => crate(g, 21));
  g.oval(8, 39, 0, 17, 5, 9, 0xe1c59a, cloth);
}

export function wheel(g: Carve) {
  g.at(pose(0, 0, 0, 0, turn * 0.25), () => {
    for (let k = 0; k < 10; k++) {
      const a = (turn * k) / 10,
        b = a + turn / 10;
      const pt = (v: number): V => [Math.sin(v) * 11, 0, Math.cos(v) * 11];
      g.rod([0, 0, 0], pt(a), 0.85, pine);
      g.rod(pt(a), pt(b), 2.02, iron, metal);
    }
    g.cone(0, -3, 0, 3.4, 6, 3.4, brass, gilt);
  });
}
