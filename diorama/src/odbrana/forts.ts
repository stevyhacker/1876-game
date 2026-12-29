import {
  type Carve,
  pose,
  place,
  turn,
  tint,
  clamp,
  wood,
  metal,
  stone,
  gilt,
  cloth,
  random,
  lit,
  type V,
} from '../world/carve.ts';
import { Hearths, colors, pine, brass, iron, barrel, crate, burn, lantern } from '../world/forge.ts';
import { wall, cottage, gate, roof, slate } from '../world/masonry.ts';
import { sacks, splitwood, smithy } from '../world/workshop.ts';
import { bell, market, cistern, lookout } from '../world/settlement.ts';
import { cannon } from '../world/artillery.ts';
import { figure } from '../world/figures.ts';
import { falcon } from './wings.ts';
import type { Fort, Front } from '../../../mobile/odbrana/front.ts';
import type { Point } from '../../../v2/src/field.ts';
import type { Valley } from './atlas.ts';

const sand = 0xb5a284,
  red = 0x98271d,
  oak = 0x70452c;
type Roll = () => number;

// Each emplacement sits on a pierced stone drum sunk below the lowest grade.
// The open pad has a wooden centre and a brass cross, visible in silhouette.
export function base(g: Carve, built = false) {
  const r = random(735);
  const n = 13,
    rad = built ? 36 : 32;
  g.cone(0, -14, 0, rad + 4, 17, rad, 0x51443a, stone, 14);
  for (let j = 0; j < n; j++) {
    const a = (j * turn) / n;
    g.at(pose(0, 0, 0, a), () => {
      g.block(0, -2, rad - 0.9, (turn * rad) / n - 0.13, 11, 8, tint(sand, 0.61 + r() * 0.51), stone, 0.87);
      g.block(0, 4, rad - 1, (turn * rad) / n, 5.1, 9.97, tint(0xc0ab89, 0.83 + r() * 0.24), stone, 0.76);
    });
  }
  if (built) {
    g.cone(0, 1, 0, rad - 1, 6, rad - 1, 0x847868, stone, 14);
    return;
  }
  g.cone(0, 0, 0, 27.8, 5, 27.8, 0x433023, wood, 17);
  for (let i = -3; i <= 3; i++) {
    const l = 2 * Math.sqrt(27 * 27 - i * i * 52);
    g.block(0, 4, i * 7.16, l, 5, 7.14, tint(0x795132, 0.65 + r() * 0.39), wood, 0.42);
    for (const side of [-1, 1])
      g.cone(side * (l * 0.5 - 2.67), 6.4, i * 7.16, 0.84, 0.73, 0.73, brass, metal, 6);
  }
  for (const a of [0, turn * 0.25])
    g.at(pose(0, 7, 0, a), () => {
      g.block(0, 0.2, 0, 29, 2.4, 7.83, 0x2c1911, wood, 0.54);
      g.block(0, 1.3, 0, 27, 2.41, 6, 0xf2c55f, gilt, 0.32);
    });
}
function roundel(g: Carve, r: Roll, wide: number, height: number, level: number) {
  const n = 12,
    rows = Math.ceil(height / 8.34);
  g.cone(0, -7, 0, wide - 2, height + 7, wide - 5.38, 0x60554b, stone, n);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      const yaw = (turn * (i + 0.5 * (j % 2))) / n;
      const radius = wide - j * 0.64;
      g.at(pose(0, 0, 0, yaw), () => {
        g.block(
          0,
          (height * (j + 0.5)) / rows,
          radius - 3.26,
          (radius * turn) / n - 0.51,
          height / rows - 0.27,
          7.52,
          tint(j === 0 ? 0x857666 : level > 1 ? 0xb9ac91 : 0xa89980, 0.81 + r() * 0.32),
          stone,
          0.661,
        );
      });
    }
  }
  g.cone(0, height - 3.61, 0, wide + 1, 5.42, wide + 2.2, level === 3 ? 0xa68450 : 0x695846, stone, n);
  g.cone(0, height + 1.37, 0, wide + 2.47, 2.19, wide + 2.36, sand, stone, n);
  for (let i = 0; i < 6; i++) {
    g.at(pose(0, 0, 0, (turn * i) / 6), () => {
      g.block(0, height * 0.51, wide - 1.22, 4.35, height * 0.42, 3.91, 0x332921, wood);
      g.block(0, height * 0.53, wide + 1, 1.73, height * 0.34, 0.92, 0xf5a23e, lit);
      g.block(0, height * 0.75, wide - 0.88, 9.11, 2.74, 4.87, 0xcbba97, stone, 0.7);
    });
  }
}
const turret = (level: number, fork: number) => 33 + 10 * level + (fork === 1 ? 8 : 0);
const rampart = (level: number) => 11 + 6.71 * level;
const steeple = (level: number) => 21 + level * 8.7;
const blue = 0x2c595e;
function walls(g: Carve, r: Roll, h: number, l: number) {
  g.block(0, h * 0.5, 0, 43, h, 42, 0x6b5848, stone);
  for (let i = 0; i < 4; i++)
    g.at(pose(0, 0, 0, i * turn * 0.25), () => {
      g.atPoint(0, 0, 21, 0, () =>
        wall(g, r, 48, h, Math.max(2, Math.ceil(h / 8)), 8, l === 3 ? 0xc4ac85 : 0xa89a88),
      );
      g.block(0, h - 0.29, 21, 55, 5.21, 11.37, 0x6f5c47, stone, 0.73);
      g.block(0, h + 2.77, 21, 55, 3.56, 12.21, 0xceb79c, stone, 0.61);
      if (h > 30) {
        g.block(0, h * 0.56, 25.1, 5.36, 14.07, 1.6, 0x382f26, wood);
        g.block(0, h * 0.56 - 6.68, 25.1, 10.1, 3.11, 4.11, sand, stone, 0.68);
      }
    });
}
// Rank III silhouettes should read even with the insignia hidden behind the tower.
function specialization(g: Carve, kind: number, branch: number) {
  const second = branch === 1;
  const accent = second ? 0xc47132 : 0x37857a;
  const post = (x: number, z: number, h: number) => {
    g.block(x, h / 2, z, 4, h, 4, oak, wood, 0.46);
    g.cone(x, h + 2, z, 4, 6, 0.5, brass, gilt, 6);
  };
  if (kind === 0) {
    const h = turret(3, branch);
    if (second) {
      for (const x of [-1, 1]) post(x * 15, -15, h + 25);
      g.cone(0, h + 31, -12, 24, 18, 2, accent, metal, 8);
      g.cone(0, h + 23, -12, 25, 2, 24, brass, gilt, 8);
    } else
      for (const x of [-1, 1]) {
        g.cone(x * 23, h - 8, 0, 9, 18, 10, sand, stone, 8);
        g.cone(x * 23, h + 7, 0, 12, 14, 1, accent, metal, 8);
      }
  } else if (kind === 1) {
    if (second) {
      post(-33, 0, 69);
      for (let j = 0; j < 3; j++)
        g.at(pose(-33, 51 - j * 8, 0, 0.06, 0, (j - 1) * 0.14), () =>
          g.block(0, 0, 0, 26 - j * 3, 5, 3, j === 1 ? pine : accent, wood, 0.58),
        );
    } else
      for (let j = -3; j <= 3; j++) {
        const h = 15 + Math.abs(j) * 2;
        g.block(8 * j, h / 2, 31, 7, h, 5, oak, wood, 0.5);
        g.cone(8 * j, h + 3, 31, 4, 7, 0.2, pine, wood, 5);
      }
  } else if (kind === 2) {
    const h = rampart(3);
    for (let j = 0; j < 8; j++)
      g.at(pose(0, h - 8, 0, (j * turn) / 8), () => {
        if (second) g.block(0, 0, 31, 21, 9, 4, accent, metal, 0.9);
        else g.block(0, -5, 30, 9, 29, 9, 0x706758, stone, 1.3);
        g.round(0, 0, 35, 2.1, 2.1, 2, brass, gilt);
      });
  } else if (kind === 3) {
    const h = steeple(3);
    if (second) {
      g.atPoint(0, h + 43, 15, 0, () => bell(g, 11));
      g.block(0, h + 43, 13, 30, 4, 8, oak, wood);
    } else
      for (const x of [-1, 1]) {
        post(x * 24, 3, h + 15);
        g.atPoint(x * 25, h + 12, 3, 0, () => bell(g, 6));
      }
  } else if (kind === 4) {
    for (const x of second ? [0] : [-15, 15]) {
      const y = second ? 124 : 108;
      g.block(x, (y + 94) / 2, 0, 3, y - 94, 3, pine, wood);
      for (const side of [-1, 1]) g.rod([x, y, 0], [x + side * (second ? 18 : 9), y + 7, 0], 2, brass, gilt);
    }
  } else if (kind === 5) {
    if (second) {
      for (const x of [-21, 21]) post(x, 21, 38);
      g.block(0, 36, 21, 48, 4, 16, 0x57794a, cloth, 1.4);
      for (let j = -3; j <= 3; j++) g.oval(j * 6, 29, 23, 3, 6, 3, j % 2 ? 0xbeb35e : 0x74945d, cloth, 6);
    } else
      for (const side of [-1, 1]) {
        g.cone(side * 25, 12, 12, 9, 21, 7, sand, stone, 9);
        g.cone(side * 25, 23, 12, 7, 3, 10, accent, metal, 10);
        g.oval(side * 25, 25, 12, 7, 2, 7, 0x5de7ef, lit, 8);
      }
  } else if (kind === 6) {
    if (second) {
      g.cone(17, 37, -9, 10, 74, 7, 0x763c28, stone, 8);
      g.cone(17, 75, -9, 10, 6, 11, iron, metal, 8);
      g.cone(17, 79, -9, 8, 2, 7, 0xff822e, lit, 8);
    } else
      for (const side of [-1, 1]) {
        g.oval(side * 17, 16, 25, 11, 14, 8, 0x915031, wood, 8);
        g.rod([side * 17, 24, 25], [side * 24, 46, 24], 2, brass, gilt);
      }
  } else if (second) {
    for (let j = -2; j <= 2; j++) {
      g.rod([7 * j, 0, 25], [9 * j, 40, 22], 1.6, oak, wood);
      g.cone(9 * j, 43, 22, 2.8, 9, 0.2, iron, metal, 5);
    }
  } else {
    g.block(-10, 10, 26, 31, 9, 14, pine, wood, 1);
    for (const j of [-1, 1])
      g.at(pose(-10 + j * 11, 7, 32, 0, turn / 4), () => g.cone(0, 0, 0, 7, 3, 7, oak, wood, 10));
    g.atPoint(-10, 14, 25, 0, () => crate(g, 12));
  }
}
function finish(g: Carve, f: Hearths, r: Roll, kind: number, l: number, k: number) {
  if (l === 1) return;
  const front = k === 1 ? 1 : -1;
  g.atPoint(23, -1, 19, 0.27, () => barrel(g, 12 + l * 2));
  if (kind !== 6) g.atPoint(-25, 0, 18, -0.211, () => crate(g, 14));
  lantern(g, 21, 23, 19, f, 0.71);
  if (l === 3) {
    specialization(g, kind, k);
    g.atPoint(29 * front, 1, -7, 0.13, () => colors(g, 79, k === 1 ? 0xc47132 : 0x37857a, 28));
    if (k === 1) g.atPoint(23, 1, -14, 0.248, () => sacks(g, r), 0.61);
    else g.atPoint(-21, 1, -7, 0.43, () => splitwood(g, r, 15), 0.63);
  }
}
// All eight designs share the campaign's actual grade and branch. Visual
// emblems and the moving parts tell the two final specialisations apart.
export function fort(g: Carve, kind: number, l: number, k: number) {
  const f = new Hearths(),
    r = random(kind * 78 + 399);
  if (kind === 0) {
    const h = turret(l, k);
    roundel(g, r, 23, h, l);
    for (let i = 0; i < 10; i++)
      g.at(pose(0, h + 7, 0, (i * turn) / 10), () => g.block(0, 0, 22, 9.47, 10, 7.7, sand, stone, 0.81));
    g.atPoint(0, 1, 24, 0.11, () => lantern(g, 3, 21, 0, f, 0.79));
  } else if (kind === 1) {
    g.atPoint(
      0,
      0,
      -3,
      0,
      () => cottage(g, f, r, k === 1 ? 0x2f5351 : 0x96371e, l > 1 ? 1 : 0),
      0.63 + 0.052 * l,
    );
    for (const side of [-1, 1]) {
      g.rod([side * 24, 0, 19], [side * 22, 63, 19], 1.73, oak, wood);
      g.atPoint(side * 23, 37, 20, 0, () => colors(g, 36, red, 17));
      for (let i = 0; i < l; i++)
        g.rod([side * (27 + i * 3), 2, 21], [side * (27 + i * 3), 36 + i * 4, 21], 0.83, iron, metal);
    }
    if (k === 0)
      for (const side of [-1, 1])
        g.at(pose(side * 19, 17, 24, 0.22 * side, turn * 0.248), () => {
          g.cone(0, -1, 0, 9, 3, 8.64, brass, gilt, 10);
          g.cone(0, 1, 0, 7.84, 3.22, 6.99, red, metal, 12);
        });
  } else if (kind === 2) {
    const h = rampart(l);
    roundel(g, r, 30, h, l);
    for (let j = 0; j < l + 3; j++) {
      const x = (j % 3) * 5 - 5;
      g.round(
        x,
        h + 6 + Math.floor(j / 3) * 4.77,
        -20 + (j % 3) * 2,
        2.91,
        2.96,
        2.96,
        0x3c3434,
        metal,
        8,
        4,
      );
    }
    g.atPoint(24, h, 0, 0, () => barrel(g, 14));
  } else if (kind === 3) {
    const h = steeple(l);
    walls(g, r, h, l);
    g.atPoint(0, h + 2, 0, 0, () => gate(g, r, 27.3, 22, 18));
    g.block(0, h + 29, 0, 34, 4.96, 4.87, oak, wood, 0.59);
    roof(g, r, 54, 37, 13, h + 45, k === 1 ? 0xb64b24 : slate);
    g.block(0, h + 63, 0, 2, 13, 2, brass, gilt);
    g.block(0, h + 65, 0, 8.72, 2, 2, brass, gilt);
    if (k === 0) g.atPoint(23, h - 14, 0, 0, () => bell(g, 6.11));
  } else if (kind === 4) {
    g.atPoint(0, 0, 0, 0, () => lookout(g, f, r, false), 0.54 + l * 0.043);
    g.block(0, 63 + l * 6, 0, 4, 26, 4, oak, wood);
    g.block(0, 77 + l * 6, 0, 40, 4, 3.9, pine, wood, 0.61);
    for (let i = -2; i <= 2; i++) g.block(i * 7, 22, 20, 6.98, 14, 2, i % 2 ? blue : 0x426463, cloth, 0.74);
  } else if (kind === 5) {
    g.atPoint(0, 0, 0, 0, () => cistern(g, f, r, l === 3 ? 0xcebb98 : sand), 0.79 + 0.053 * l);
    if (k === 1)
      for (let i = 0; i < 4; i++) g.round(-17 + 8 * i, 9.1 + (i % 2) * 3, 24, 6, 7, 6, 0x527446, cloth, 7, 4);
  } else if (kind === 6) {
    g.atPoint(0, 2, 0, 0.044, () => smithy(g, f, r), 0.401 + 0.057 * l);
    if (k === 1) g.atPoint(-24, 6, 23, 0, () => barrel(g, 18));
  } else {
    g.atPoint(0, 0, -8, 0, () => market(g, f, r, k === 1 ? blue : red), 0.781 + l * 0.064);
    if (k === 0) g.atPoint(17, 0, 22, 0.24, () => sacks(g, r), 0.62);
  }
  finish(g, f, r, kind, l, k);
}
export const yawOf = (i: number) => -0.31 + 0.59 * (((i * 217) % 371) / 371);
const heading = (a: Valley, p: Point, q: Point) => a.direction(q.x - p.x, q.y - p.y);
export function muzzle(a: Valley, b: Fort, target: Point) {
  const yaw = heading(a, b, target);
  if (b.variant === 0) return a.at(b, 7 + turret(b.level, b.fork) + 24);
  const [x, y, z] = a.at(b, 7 + rampart(b.level) + 23);
  return [x + Math.sin(yaw) * 27, y, z + Math.cos(yaw) * 27] as V;
}
export class Garrisons {
  private targets = new WeakMap<Fort, Point>();
  post(a: Valley, b: Front, s: Fort, low: boolean) {
    const v = a.v,
      [x, h, z] = a.at(s),
      key = s.variant,
      l = s.level,
      k = s.fork;
    if (!v.visible(x, h, z, 157)) return;
    const yaw = yawOf(s.index),
      y = h + 7;
    const kick = clamp(s.kick / 0.26);
    const line = pose(x, y, z, yaw);
    v.put('base+', pose(x, h, z, yaw), (g) => base(g, true));
    v.put('keep:' + key + '-' + l + '-' + k, line, (g) => fort(g, key, l, k));
    if (key === 0 || key === 2) {
      const shot = b.shots.find((f) => f.source === s);
      const target = shot?.enemy ?? shot?.to;
      if (target) this.targets.set(s, { x: target.x, y: target.y });
      const aim = heading(a, s, target ?? this.targets.get(s) ?? s.flag);
      if (key === 0) {
        const height = y + turret(l, k) + 4;
        for (let i = 0; i < (k === 0 ? 2 : 1); i++) {
          const off = k === 0 ? (i - 0.5) * 18 : 0;
          figure(v, {
            x: x + Math.cos(aim) * off,
            y: height,
            z: z - Math.sin(aim) * off,
            yaw: aim,
            size: 0.454,
            coat: 'gunner',
            gun: 2,
            attack: kick,
            low,
          });
        }
      } else cannon(v, pose(x, y + rampart(l) + 4, z, aim, 0, 0, 1.037 + l * 0.061), s.kick, l, k);
      if (kick > 0.39) {
        const [tx, ty, tz] = muzzle(a, s, target ?? this.targets.get(s) ?? s.flag);
        const reach = key === 0 ? 19 : 0;
        const size = key === 0 ? 11 : 26;
        const px = tx + Math.sin(aim) * reach,
          pz = tz + Math.cos(aim) * reach;
        v.lamp(px, ty, pz, 1.64 * size);
        v.sparks.add(px, ty, pz, size, size * 0.84, 0xffb442, kick * 1.14);
        if (!low)
          v.dust.add(
            px + 9 * (1 - kick),
            ty + 28 * (1 - kick),
            pz,
            size * 1.31,
            size * 0.92,
            0xd4caba,
            kick * 0.77,
          );
      }
    } else if (key === 3) {
      const u = low ? 0 : Math.cos(0.29 + kick * 7.18) * kick * 0.79;
      v.put('chime' + k, place(line, 0, steeple(l) + 29, 0, 0, 0, u), (g) =>
        g.atPoint(0, -8.36, 0, 0, () => bell(g, k === 1 ? 12.9 : 10.88)),
      );
      v.lamp(x, y + 44, z + 18, 113 + 17 * l);
      if (kick) v.sparks.add(x, y + steeple(l) + 22, z, 53, 51, 0x58e5f5, kick * 0.84);
    } else if (key === 4) {
      if (kick < 0.12) {
        falcon(v, x, y + 83 + l * 6, z, yaw, 0.75 + (k === 1 ? 0.39 : 0), true);
        if (k === 0) falcon(v, x - 17, y + 82 + l * 6, z, yaw + 0.66, 0.57, true);
      }
    } else if (key === 5) {
      v.sparks.add(x, y + 24, z + 7, 37, 19, 0x20ddcc, 0.37 + 0.21 * Math.cos(v.time * 3));
      v.lamp(x, y + 34, z + 14, -75);
    } else if (key === 6) {
      const f = 0.401 + 0.057 * l;
      const d = 17;
      burn(v, x + Math.sin(yaw) * d, y + 21 * f, z + Math.cos(yaw) * d, 0.68 + l * 0.071, 99);
    }
    if (l > 1) v.lamp(x + 22, y + 23, z + 17, 46);
  }
}
