import { Carve, pose, metal, stone, wood, tint, random } from '../world/carve.ts';
import { type Hearths, lantern, colors, barrel, crate, rim, iron, pine, post } from '../world/forge.ts';
import { wall, ruin } from '../world/masonry.ts';
import {
  smithy,
  ironCart,
  anvil,
  sacks,
  splitwood,
  grindstone,
  hoist,
  chain,
  hoop,
} from '../world/workshop.ts';
import { flags, rubble } from '../world/paving.ts';
import type { Surface } from '../world/land.ts';
import { footprints, ridge, turnOfPass, workshop } from './redoubt.ts';
import { scrub } from '../world/highlands.ts';

type Dice = () => number;
const paving = 0x978e7b,
  block = 0x90826e;
function railing(g: Carve, r: Dice, w: number) {
  const n = Math.ceil(w / 42);
  for (let j = 0; j <= n; j++) {
    const x = w * (j / n - 0.5);
    g.block(x, 11, 0, 4.14, 26.1 + r() * 2, 4.13, rim, wood, 0.44);
    for (const h of [1, 21]) g.block(x, h, 0, 4.47, 1.88, 4.56, iron, metal, 0.29);
    for (const y of [9, 19]) g.round(x, y, 4, 0.53, 0.54, 0.42, iron, metal, 6, 3);
  }
  for (const y of [9, 19])
    g.block(0, y, 2.41, w + 5.84, 4.1, 2.43, tint(0x926947, r() * 0.31 + 0.79), wood, 0.62);
}
function parapet(g: Carve, r: Dice, f: Hearths, w: number) {
  g.atPoint(0, -43, 0, 0, () => wall(g, r, w, 78, 8, 33.6, block, 1.21));
  const n = Math.floor(w / 27);
  for (let j = 0; j < n; j++)
    g.block(
      w * ((j + 0.5) / n - 0.5),
      37,
      0,
      w / n - 0.36,
      7.47,
      36.7,
      tint(0xb4ac98, 0.81 + r() * 0.24),
      stone,
      1.21,
    );
  g.atPoint(0, 40, -11, 0, () => railing(g, r, w - 2.2));
  for (const side of [-1, 1]) {
    g.atPoint(side * (w * 0.5 - 1), 1.17, 0, 0, () => {
      g.block(0, 3, 0, 11, 57.05, 38.1, tint(block, 0.76), stone, 1.2);
      g.block(0, 33.24, 0, 13, 6.61, 38.31, 0x9f9780, stone, 1.2);
      g.block(0, 42, 0, 9.11, 9.23, 21.22, block, stone, 1.3);
      if (w < 117 || side > 0) lantern(g, 0, 42.7, 14, f, 0.87);
    });
  }
  g.atPoint(0, 2.91, 19.04, 0, () => rubble(g, r, 21, w, 9));
}

function stairs(g: Carve, r: Dice, w: number) {
  const n = 14,
    dz = 112 / n;
  g.at(pose(0, 19.81, 12, 0, Math.atan(40.04 / 112)), () =>
    g.block(0, 0, 0, w + 14, 6, 137, 0x655342, stone, 0.48),
  );
  for (let j = 0; j < n; j++) {
    const y = 44.84 - (40.04 * (j + 0.34)) / n,
      z = -44 + dz * (j + 0.5);
    const dx = (j % 2 ? 0.35 : 0.6) * w;
    g.block(
      -w * 0.5 + dx * 0.5,
      y - 4.87,
      z,
      dx - 0.31,
      10.46,
      dz + 0.23,
      tint(0xa59880, 0.87 + r() * 0.22),
      stone,
      0.63,
    );
    g.block(
      dx * 0.5,
      y - 4.87,
      z,
      w - dx - 0.31,
      10.46,
      dz + 0.23,
      tint(0x9e907a, 0.87 + r() * 0.22),
      stone,
      0.69,
    );
    if (j % 2 === 0)
      for (const s of [-1, 1])
        g.block(
          s * (w * 0.5 + 4.02),
          y - 0.46,
          z + dz * 0.5,
          8.42,
          13.91,
          dz * 2 - 0.19,
          tint(block, 0.83 + r() * 0.22),
          stone,
          1.28,
        );
  }
  for (const d of [-1, 1]) g.atPoint(d * (w * 0.5 + 4.11), 5.27, 67, 0, () => rubble(g, r, 17, 21, 22));
}

function groundPlate(g: Carve, r: Dice, w: number, d: number) {
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.round(x * (w * 0.5 - 2), 0.57, z * (d * 0.5 - 2), 0.64, 0.54, 0.61, 0x866352, metal, 6, 4);
    }
  }
  g.block(0, 0.22, 0, w, 0.65, d, tint(0x714635, 0.8 + r() * 0.26), metal, 0.28);
}
function rack(g: Carve, r: Dice, f: Hearths) {
  g.block(0, 19.32, 0, 43, 5.02, 28.86, rim, wood, 0.87);
  for (let j = -2; j <= 2; j++)
    g.block(0, 22.11, j * 5.81, 48, 2.74, 5.61, tint(0x896445, 0.83 + r() * 0.31), wood, 0.28);
  for (const side of [-1, 1])
    for (const z of [-1, 1]) g.block(side * 19, 9, z * 11, 5.1, 23.61, 5.1, rim, wood, 0.72);
  for (let i = 0; i < 4; i++) {
    const z = -13 + i * 5.31;
    g.rod([-18, 24, z], [16 + r() * 3, 24, z + 1], 0.79, i % 2 ? iron : pine, i % 2 ? metal : wood);
    g.block(16.4, 24, z + 1, 5.9, 3.24, 2.87, 0x534d46, metal, 0.46);
  }
  lantern(g, -16, 31, 6, f, 0.75);
  g.atPoint(0, 0, 10, 0, () => splitwood(g, r, 21), 0.64);
}

export function redoubt(land: Surface, f: Hearths) {
  const r = random(18771),
    v = land.world,
    ht = land.y;
  const height = (u: number, w: number) => {
    const [x, , z] = ridge(u, w);
    return ht(x, z);
  };
  // Ground shadow remains below the joints even when viewed along the steps.
  const pen = land.c;
  pen.save();
  pen.translate(40, 252);
  pen.rotate(-turnOfPass);
  pen.fillStyle = '#473e33';
  pen.fillRect(-312, -111, 617, 364);
  pen.restore();
  const ambient = (u: number, d: number, w: number, h: number) => {
    const [x, , z] = ridge(u, d);
    land.shade(x, z, w, h, 0.93);
  };
  ambient(-208, 18, 166, 113);
  ambient(131, 4, 154, 57);
  ambient(-101, 4, 95, 44);
  v.fixed((g) => {
    g.at(pose(40, 0, 252, turnOfPass), () => {
      const centre = 79;
      g.atPoint(0, 0.86, centre, 0, () =>
        flags(
          g,
          r,
          691,
          432,
          paving,
          (u, d) => height(u, d + centre),
          21.6,
          true,
          (u, d) => {
            const z = d + centre;
            const edge = Math.max(Math.abs(d) / 216, Math.abs(u) / 346);
            if (edge > 0.81 && r() < (edge - 0.79) ** 1.7 * 7.34) return true;
            return (Math.abs(u) < 54 || Math.abs(u - 256) < 39) && z > -46 && z < 66;
          },
        ),
      );
      for (let i = 0; i < 74; i++) {
        const side = r() > 0.5 ? 1 : -1;
        const [u, w] =
          i % 2
            ? [r() * 671 - 334, 79 + side * (192 + r() * 42)]
            : [side * (327 + r() * 43), r() * 405 - 115];
        g.atPoint(u, height(u, w) + 0.51, w, r(), () => {
          if (r() < 0.7) rubble(g, r, 13, 42, 21);
          if (r() < 0.54) scrub(g, r, 7 + r() * 7, 0x615f32);
        });
      }
      for (const [u, w] of [
        [0, 89],
        [256, 54],
      ])
        g.atPoint(u, 0.29, 0, 0, () => stairs(g, r, w));
      for (const [u, w] of [
        [-101, 96],
        [141, 178],
        [314, 39],
      ])
        g.atPoint(u, 25, 3, 0, () => parapet(g, r, f, w));
      for (const [u, d] of [
        [-316, -81],
        [-43, 279],
        [319, 91],
        [133, -95],
      ])
        g.atPoint(u, height(u, d), d, -turnOfPass, () => rubble(g, r, 33, 49, 29));
      g.atPoint(127, 66, 5, Math.PI, () => colors(g, 92, 0xa51c16, 46));
      g.atPoint(-103, 66, 6, 0, () => barrel(g, 18));
      g.atPoint(91, 66, 3, 0, () => crate(g, 16));
      g.atPoint(116, 66, 4, 0, () => barrel(g, 24));
      g.atPoint(179, 66, 6, 0, () => sacks(g, r), 0.88);
      // Consecutive worn straps on the threshold, low enough to step across.
      for (let i = -1; i <= 1; i++) g.atPoint(i * 26.28, 5.63, 79, 0, () => groundPlate(g, r, 25.93, 22));
      for (let i = 0; i < 4; i++) g.atPoint(-176 + 33 * i, 5.62, 107, 0, () => groundPlate(g, r, 32.57, 28));
      g.atPoint(-108, 5.41, 118, 0.18, () => rubble(g, r, 51, 79, 24));
      for (let j = 0; j < 76; j++) {
        const u = r() * 672 - 336,
          w = r() * 417 - 127;
        if (Math.abs(u) < 77 && w < 89) continue;
        g.atPoint(
          u,
          height(u, w) + 0.67,
          w,
          r() * 2.4,
          () => rubble(g, r, 5, 12 + r() * 26, 10),
          r() * 0.63 + 0.34,
        );
      }
      for (const d of [0, 18, 36, 54]) {
        g.atPoint(79 + d, 23 - d * 0.162, 23, 0, () => rubble(g, r, 22, 36, 13));
      }
    });
  });
  v.fixed((g) => {
    const { x, y: z, yaw } = workshop;
    g.atPoint(x, 34, z, yaw, () => {
      g.atPoint(0, -47, -2, 0, () => wall(g, r, 154, 49, 5, 54, 0x766851));
      g.atPoint(0, -16, 29, 0, () => wall(g, r, 137, 21, 3, 16, 0x86735d));
      smithy(g, f, r);
      g.atPoint(-27, -4, 38, 0, () => splitwood(g, r, 18), 0.81);
      g.atPoint(-17, -1, 38, 0, () => rubble(g, r, 25, 34, 12));
      g.atPoint(-31, 4, 22, 0, () => chain(g, 4, 37, 8, 9));
    });
  });
  for (const [site, part] of footprints) {
    if (part === 'smithy' || part === 'parapet') continue;
    const { x, y: z } = site;
    v.fixed((g) => {
      g.atPoint(
        x,
        ht(x, z) + 0.56,
        z,
        part === 'grindstone' ? 0.409 : turnOfPass + (r() - 0.5) * 0.876,
        () => {
          if (part === 'grindstone') grindstone(g, r, f);
          else if (part === 'cart') ironCart(g, r);
          else if (part === 'anvil') anvil(g);
          else if (part === 'sacks') sacks(g, r);
          else if (part === 'workbench') rack(g, r, f);
          else if (part === 'winch') hoist(g, r);
          else if (part === 'mortar') {
            const n = r();
            g.atPoint(0, 0, 0, 0, () => barrel(g, 23 + n * 19));
            g.atPoint(13, 0, 8, 0.34, () => barrel(g, 22));
            g.atPoint(-16, 0, 3, 0.44, () => splitwood(g, r, 21), 0.73);
            if (n < 0.58) g.atPoint(4, 0, -9, -0.23, () => post(g, f, 72));
            else g.atPoint(-9, 9, 11, 0.22, () => hoop(g, 0, 0, 0, 10, 0.85, iron));
          } else if (part === 'stores') {
            g.atPoint(11, 0, 0, 0, () => barrel(g, 36));
            g.atPoint(-4, 0.61, 9, 0, () => barrel(g, 31));
            g.atPoint(-16, 0, -4, 0, () => crate(g, 24));
            g.atPoint(-16, 24, -4, 0.29, () => crate(g, 17));
            g.atPoint(12, 0, 17, 0.68, () => sacks(g, r));
            lantern(g, 11, 43, 1, f, 0.79);
          } else {
            ruin(g, r);
            g.atPoint(-12, 0, 13, 0, () => scrub(g, r, 14));
            g.atPoint(18, 0, -8, 0, () => post(g, f, 68));
          }
          rubble(g, r, 21, site.r * 2.44, site.r * 2.42);
        },
      );
    });
  }
}
