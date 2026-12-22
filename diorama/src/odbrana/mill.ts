import { type Matrix4, Vector3 } from 'three';
import {
  type Carve,
  pose,
  place,
  turn,
  random,
  stone,
  wood,
  metal,
  gilt,
  tint,
  water,
  type V,
} from '../world/carve.ts';
import { iron, pine, brass, rim, Hearths, lantern, barrel, crate } from '../world/forge.ts';
import { roof, wall, door, windowPane } from '../world/masonry.ts';
import type { World } from '../world/stage.ts';
type Dice = () => number;
const oak = 0x88472b,
  cedar = 0xbb7740,
  lime = 0xbaae94;

// The shroud, spokes and paddles share a single axle, aligned with local +Z.
// Each plank of the wheel is individually bevelled and pegged.
function wheel(g: Carve) {
  const n = 18,
    r = random(728);
  for (let i = 0; i < n; i++) {
    g.at(pose(0, 0, 0, 0, 0, (i * turn) / n), () => {
      g.block(0, 40, 0, 3.2, 12.4, 18, tint(cedar, 0.7 + r() * 0.5), wood, 0.6);
      for (const side of [-1, 1]) {
        const z = side * 10;
        g.block(0, 38.5, z, 14.76, 8.8, 4.8, tint(oak, 0.82 + r() * 0.61), wood, 0.77);
        g.block(0, 42.34, z, 15.15, 1.39, 5.43, iron, metal, 0.34);
        g.block(0, 34.14, z, 12.65, 1.23, 5.36, 0x49241e, wood, 0.33);
        g.block(-4, 38, z * 1.275, 1.75, 1.75, 1.05, brass, gilt, 0.25);
        if (!(i % 2)) {
          g.block(0, 20, z * 0.82, 4.43, 36, 4.34, tint(cedar, 0.78 + r() * 0.36), wood, 0.54);
          g.block(0, 33, z * 1.08, 5.92, 4.24, 3.4, iron, metal, 0.41);
        }
      }
    });
  }
  g.rod([0, 0, -24], [0, 0, 15], 10.9, rim, wood, 10.63, 12);
  g.rod([0, 0, 11], [0, 0, 16], 9.82, iron, metal, 9.82, 12);
  g.rod([0, 0, 16], [0, 0, 21], 6.42, brass, gilt, 5.83, 8);
  g.rod([0, 0, 21], [0, 0, 23], 3.82, iron, metal, 3.4, 6);
}

export function millHouse(g: Carve, f: Hearths, r: Dice, detail = 1) {
  // Heavy masonry foundation at the waterline, limewashed storey above.
  g.block(0, 1, 0, 141, 52, 91, 0x695847, stone, 2);
  for (const side of [-1, 1]) {
    g.atPoint(0, -22, side * 43, 0, () => wall(g, r, 145, 76, 7, 9, 0xa2927c, 1.26));
    g.atPoint(side * 68, -22, 0, turn / 4, () => wall(g, r, 91, 76, 7, 9, 0xafa48b, 1));
    g.block(0, 54, side * 45, 149, 5, 7, rim, wood, 0.78);
    g.block(side * 72, 54, 0, 7, 5, 97, rim, wood, 0.78);
    g.block(side * 70, 74, 0, 7, 41, 93, lime, stone, 1);
    g.block(0, 74, side * 44, 145, 41, 7, 0xcabb95, stone, 1);
    for (let i = -2; i <= 2; i++) g.block(i * 35.8, 75, side * 47, 4.24, 43, 4.71, oak, wood, 0.58);
    for (let i = -1; i <= 1; i++) g.block(side * 73, 75, i * 42, 4.8, 42, 5, oak, wood, 0.6);
    for (const sign of [-1, 1]) {
      const z = sign * 20.5;
      g.atPoint(side * 74, 74, z, (side * turn) / 4, () => windowPane(g, f, sign > 0, true), 1.17);
      g.atPoint(side * 73, 22, z, (side * turn) / 4, () => windowPane(g, f, false), 1);
    }
    g.tri([side * 72, 92, -47], [side * 72, 92, 47], [side * 72, 129, 0], 0x9f8063, wood);
    for (let i = -4; i <= 4; i++) {
      const h = 35 - Math.abs(i) * 7;
      g.block(side * 74, 91 + h * 0.5, i * 10, 3, h, 9.4, tint(oak, 0.87 + r() * 0.35), wood, 0.46);
    }
  }
  for (let i = 0; i < 4; i++) g.atPoint(i * 36 - 54, 75, 48, 0, () => windowPane(g, f, i !== 1, true), 1.12);
  g.atPoint(49, 0, 48, 0, () => door(g, f, true), 1.15);
  g.block(0, 92, 0, 158, 6, 100, oak, wood, 1.27);
  for (let x = -70; x <= 70; x += 14) g.block(x, 89, 49, 4.3, 4.3, 18, oak, wood, 0.58);
  roof(g, r, 167, 111, 42, 91, 0xa83b22, detail);
  for (let i = 0; i < 7; i++) {
    g.block(43, 104 + i * 8, -12, 16, 8.2, 19, tint(0x897363, 0.84 + r() * 0.3), stone, 0.76);
  }
  g.block(43, 158, -12, 21, 6.54, 24, 0x655751, stone, 1.3);
  g.block(43, 161, -12, 11, 2, 10, 0x2e2230, stone);
  f.at(g, 43, 161, -12, 'smoke', 1.1);
  lantern(g, 31, 32, 54, f, 1.2);
  // Wooden platform at the grain door. Sacks and flour barrels face the path.
  for (let j = 0; j < 7; j++)
    g.block(24 + j * 8, -2, 64, 7.75, 5.5, 40, tint(pine, 0.71 + r() * 0.42), wood, 0.58);
  for (const x of [24, 49, 72]) g.rod([x, -28, 78], [x, 2, 78], 3.11, oak);
  g.atPoint(72, 1, 62, -0.35, () => barrel(g, 25));
  g.atPoint(67, 1, 75, 0.16, () => crate(g, 17));
  // Open aqueduct drops water over the upstream paddles.
  for (let i = 0; i < 7; i++) {
    g.block(-73 - 16 * i, 64, 68, 16.21, 5, 22, tint(oak, 0.88 + r() * 0.2), wood, 0.59);
  }
  for (const s of [-1, 1]) {
    g.block(-120, 68, 68 + 10 * s, 111, 10, 3.2, cedar, wood, 0.65);
    for (const x of [-78, -128, -166]) {
      g.block(x, 23, 68 + s * 9, 6.2, 100, 6.3, rim, wood, 1.1);
      g.block(x, 61, 68 + s * 9, 7.8, 5.43, 7.8, iron, metal, 0.83);
      g.timber([x, 39, 68 + 9 * s], [x - 14, 62, 68 + 9 * s], 5.2, 4.8, pine);
    }
  }
  g.block(-119, 69, 68, 111, 1.4, 16.3, 0x298293, water);
  for (const s of [-1, 1]) {
    g.timber([-19, 35, 48], [-19 + s * 33, -9, 49], 6, 6, rim);
  }
  g.rod([-19, 32, 43], [-19, 32, 69], 6.8, rim);
}

const local = new Vector3();
export class Mill {
  frame: Matrix4;
  scale: number;
  constructor(x: number, y: number, z: number, angle: number, scale = 1) {
    this.frame = pose(x, y, z, angle, 0, 0, scale);
    this.scale = scale;
  }
  build(g: Carve, f: Hearths, r: Dice, detail = 1) {
    g.at(this.frame.clone(), () => millHouse(g, f, r, detail));
  }
  at(x: number, y: number, z: number): V {
    return local.set(x, y, z).applyMatrix4(this.frame).toArray();
  }
  turn(v: World) {
    const t = v.time,
      s = this.scale;
    v.put('mill-wheel', place(this.frame, -19, 32, 68, 0, 0, t * 0.73), wheel);
    // The lip spills toward +X over the left rim, driving it downward.
    for (let i = 0; i < 4; i++) {
      const y = 69 + 0.46 * Math.sin(t * 7 + i);
      v.put(
        'sluice',
        place(this.frame, -65, y, 63 + i * 3.49, 0, 0, 0, 1, 1 + Math.sin(t * 6 + i) * 0.06, 1),
        (g) => {
          for (let k = 0; k < 8; k++) {
            const point = (n: number, z: number): V => [n * 1.72, -0.48 * n * n, z];
            g.face(
              point(k, 0),
              point(k, 3.55),
              point(k + 1, 3.55),
              point(k + 1, 0),
              k < 3 ? 0x56acb8 : 0x94deef,
              water,
            );
          }
        },
      );
    }
    for (let i = 0; i < 47; i++) {
      const u = (i * 0.1877 + t * (0.87 + 0.19 * (i % 3))) % 1;
      const a = i * 11.67;
      const [x, y, z] = this.at(
        -37 + Math.cos(a) * 31 * u,
        -12 + u * (1 - u) * (42 + (i % 7) * 4),
        68 + Math.sin(a) * 18 + u * 21,
      );
      v.dust.add(x, y, z, s * (1.21 + u * 1.7), s * (1.8 + u * 1.3), 0xb6faff, 0.92 - u * 0.68, -1.37);
    }
    for (let i = 0; i < 12; i++) {
      const u = (i * 0.732 + t * 0.39) % 1;
      const [x, y, z] = this.at(-57 + u * 82, -12.2, 65 + (i % 5) * 4 + u * 7);
      v.sparks.add(x, y, z, s * (4 + u * 9), s * 3.21, 0x9afafa, (1 - u) * 0.72, -1.7, 0.2, true);
    }
  }
}
