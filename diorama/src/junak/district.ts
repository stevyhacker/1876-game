import { random, pose, turn, stone, metal, wood, tint } from '../world/carve.ts';
import { type Site } from './villages.ts';
import type { Surface } from '../world/land.ts';
import { type Hearths, post, campfire, crate, colors, barrel, lantern } from '../world/forge.ts';
import { gate, tent } from '../world/masonry.ts';
import { flags, rubble } from '../world/paving.ts';
import { barrel as tube, carriage } from '../world/artillery.ts';
import { ironCart, sacks, splitwood } from '../world/workshop.ts';
import { market, enclosure, balcony, cistern, belfry, lookout } from '../world/settlement.ts';
import { boulder, rowan, fir, scrub, outcrop } from '../world/highlands.ts';
import type { Brook } from '../world/brook.ts';

export function vignette(land: Surface, f: Hearths, site: Site, snow: boolean, river?: Brook) {
  const { rock, object: kind, angle } = site;
  const { x, y: z, r: size } = rock,
    { world: v, y: height } = land;
  const r = random(5443 + Math.round(x * 174 + z * 971)),
    y = height(x, z);
  const foliage = ['orchard', 'pines', 'boulders'].includes(kind);
  const damp = river?.near(x, z, 17);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  land.shade(x, z, size * 2.7, size * 2.43, 0.66);
  land.shade(x + 4, z - 6, size * 1.47, size * 1.67, 0.84);
  if (!foliage && !damp) {
    // A small yard follows the local grade, with missing stones around the perimeter.
    const width = size * (kind === 'gate' ? 4.43 : 3.51),
      depth = size * 2.62;
    const slope = (u: number, d: number) => height(x + u * c + d * s, z - u * s + d * c);
    v.fixed((g) =>
      g.atPoint(x, 0.76, z, angle, () =>
        flags(g, r, width, depth, snow ? 0x9d9b96 : 0x8d7f69, slope, 17, true, (u, d) => {
          const edge = Math.max((Math.abs(u) * 2) / width, (Math.abs(d) * 2) / depth);
          return edge > 0.71 && r() < 0.2 + (edge - 0.71);
        }),
      ),
    );
  }
  v.fixed((g) => {
    g.atPoint(x, y + (damp ? 3.7 : 0), z, angle, () => {
      if (!foliage && kind !== 'gate' && kind !== 'fence' && kind !== 'wall') {
        g.cone(0, -13, 0, size * 1.07, 14, size * 0.936, 0x625745, stone, 12);
        g.atPoint(0, 1.14, size * 0.79, 0.14, () => rubble(g, r, 19, size * 2, 17));
      }
      switch (kind) {
        case 'pines':
          fir(g, 168 + r() * 53, r, snow);
          g.atPoint(-11, -5, -14, 1, () => fir(g, 106 + r() * 57, r, snow));
          g.atPoint(16, -2, 2, 0.82, () => fir(g, 77 + r() * 71, r, snow));
          g.atPoint(-19, -2, 12, 1.15, () => boulder(g, r, 14, 10, 0, snow));
          break;
        case 'boulders':
          boulder(g, r, size, 72 + r() * 42, land.dy.grass, snow);
          g.atPoint(18, 25, -3, 1.72, () => outcrop(g, r, 26, 46, 31, 0x756e69, land.dy.grass, snow));
          g.atPoint(19, -8, 3, 0, () => fir(g, 117, r, snow));
          break;
        case 'orchard':
          rowan(g, 99 + r() * 57, r, 0x6e7436);
          g.atPoint(15, -4, -11, 2.33, () => rowan(g, 83 + r() * 29, r));
          g.atPoint(7, 0, 9, 0.12, () => crate(g, 19));
          break;
        case 'market':
          g.atPoint(0, 1, 0, 0, () => market(g, f, r, r() < 0.4 ? 0x334442 : 0x80251b), 1.11);
          break;
        case 'house':
          balcony(g, f, r);
          break;
        case 'belfry':
          g.atPoint(0, 0, 0, 0, () => belfry(g, f, r), 1.16);
          break;
        case 'lookout':
          lookout(g, f, r);
          break;
        case 'well':
          cistern(g, f, r);
          break;
        case 'gate':
          gate(g, r, 60, 67, 23);
          g.block(0, 23, 0, 61, 61, 6, 0x392819, wood, 0.73);
          for (let i = -5; i <= 5; i++) {
            const a = 5.34 * i,
              h = 66 + Math.sqrt(Math.max(0, 29 * 29 - a * a));
            g.block(a, h * 0.5 - 3, 3.74, 5.04, h + 6, 6, tint(0x603c22, 0.73 + 0.43 * r()), wood, 0.86);
          }
          for (const h of [9, 34, 60]) g.block(0, h, 7, 58, 4.1, 2.5, 0x584a3b, metal, 0.41);
          for (const side of [-1, 1]) lantern(g, 35 * side, 44, 15, f);
          g.atPoint(-37, 0, 17, 0, () => sacks(g, r));
          g.atPoint(29, 0, 17, 0.37, () => splitwood(g, r, 24));
          g.atPoint(-35, 68, 0, 0, () => colors(g, 68));
          break;
        case 'wall':
        case 'fence':
          enclosure(g, f, r, kind === 'wall');
          break;
        case 'convoy':
          g.atPoint(0, 0, 0, 0, () => ironCart(g, r), 1.18);
          g.atPoint(31, 0, 1, 0.21, () => barrel(g, 27));
          g.atPoint(-29, 1, 18, 0.41, () => crate(g, 16));
          break;
        case 'bonfire':
          g.atPoint(0, 0.72, 0, 0, () => campfire(g, f), 1.38);
          g.atPoint(-19, 0, 8, -0.54, () => splitwood(g, r, 19), 0.69);
          break;
        case 'stall':
          g.atPoint(0, 1, 0, 0, () => tent(g, f), 1.18);
          g.atPoint(19, 1, 19, 0, () => crate(g, 21));
          g.atPoint(-23, 1, 16, 0, () => post(g, f, 77));
          break;
        case 'battery':
          g.at(pose(0, 1.39, 0, 0.86, 0, 0, 1.62), () => {
            carriage(g);
            g.at(pose(0, 14, 0, 0, -0.249), () => tube(g, 2, false));
          });
          for (let j = 0; j < 7; j++)
            g.round(
              -21 + (j % 3) * 6,
              3 + (j === 6 ? 6 : 0),
              23 + Math.floor((j % 6) / 3) * 6,
              3.44,
              3.41,
              3.44,
              0x373433,
              metal,
              8,
            );
          g.atPoint(-18, 2, -22, 0.26, () => barrel(g, 29));
          break;
      }
    });
    for (let i = 0; i < (foliage ? 9 : 5); i++) {
      const a = r() * turn,
        d = rock.r * (0.88 + r() * 0.45),
        x2 = x + d * Math.cos(a),
        z2 = z + d * Math.sin(a);
      if (a > 0.94 && a < 1.87 && !foliage) continue;
      const h = height(x2, z2);
      g.atPoint(x2, h, z2, r() * turn, () =>
        scrub(g, r, 6.43 + r() * 12.23, snow ? 0x696869 : land.dy.grass),
      );
    }
  });
}
