import { riverAt } from './courses.ts';
import type { Brook } from '../world/brook.ts';
import { redoubt } from './court.ts';
import { paved, footprints, floor, isRedoubt, court } from './redoubt.ts';
import { landmarks } from './villages.ts';
import { vignette } from './district.ts';
import { terrain, edge, type Stone } from '../../../v5/src/field.ts';
import { chapters } from '../../../pc/junak/catalog.ts';
import type { Party } from '../../../pc/junak/arms.ts';
import { clamp, pose, turn, random, tint, stone } from '../world/carve.ts';
import type { Height, World, Atmosphere } from '../world/stage.ts';
import { Surface, dist, karst, meadow, frost, alpine, autumn, type Path } from '../world/land.ts';
import { boulder, outcrop, fir, scrub, rowan, peaks } from '../world/highlands.ts';
import { Hearths, post, campfire, colors, barrel, crate, lantern } from '../world/forge.ts';
import { cottage, keep, ruin, tent, wall, roofTile, slate } from '../world/masonry.ts';

export const rivers = new WeakMap<Party, Brook>();
export function elevation(s: Party): Height {
  const i = s.quest?.id ?? 0,
    mission = s.quest ? chapters[i] : undefined;
  const hills = mission?.mission === 'fires' ? mission.stops : [];
  const piles = hills.map((a) => [a.x, a.y]);
  const heights: Height = (x, z) => {
    let y =
      -0.028 * z +
      8 * Math.sin(x * 0.0094 + i) * Math.cos(z * 0.0124) +
      7 * Math.sin(x * 0.005 + z * 0.005) +
      2.4 * Math.cos(z * 0.026 + x * 0.021);
    for (const [a, b] of piles) y += 33 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 20622);
    if (isRedoubt(i)) y = floor(x, z, y);
    // Beyond the last walkable stones, the hillside drops away into the valley.
    return y - clamp((Math.max(Math.abs(x) - edge.x, Math.abs(z) - edge.y) - 22) / 157) ** 1.4 * 106;
  };
  const stream = mission && riverAt(i, mission, s.climate === 'snow');
  if (!stream) return heights;
  rivers.set(s, stream);
  return stream.terrain(heights);
}
export function daylight(s: Party): Atmosphere {
  const q = s.quest ? chapters[s.quest.id] : null;
  return {
    night: q?.night ?? 0.53,
    mist: { snow: 0.73, rain: 0.53, mist: 0.88, clear: 0.22, wind: 0.36 }[s.climate],
    veil: s.climate === 'mist' ? 0.24 : s.climate === 'snow' ? 0.16 : 0,
    wet: s.climate === 'rain' ? 1 : s.climate === 'mist' ? 0.47 : 0,
    wind: s.climate === 'wind' || s.climate === 'rain' ? 2.03 : 0.86,
    snow: s.climate === 'snow',
    sun: [0.74, 1, (q?.night ?? 0) > 0.38 ? -0.62 : 0.24],
  };
}
const outside = (x: number, z: number) => Math.max(Math.abs(x) - edge.x, Math.abs(z) - edge.y);

function border(land: Surface, f: Hearths, icy: boolean) {
  const { world: v, rand: r, y } = land;
  // The surrounding slopes are made of overlapping limestone shelves. The last
  // walkable stone is always on the inside of this line, including in co-op.
  v.fixed((g) => peaks(g, r, -1460, -475, 570, true));
  for (let side = 0; side < 4; side++) {
    const row = side % 2 === 0;
    const sign = side < 2 ? -1 : 1,
      length = row ? 1100 : 730;
    for (let base = -length; base < length; base += 255) {
      v.fixed((g) => {
        for (let j = 0; j < 13; j++) {
          const t = base + r() * 255,
            d = 37 + r() ** 1.91 * 176;
          const x = row ? t : sign * (edge.x + d),
            z = row ? sign * (edge.y + d) : t;
          const k = row && sign > 0 ? 0.44 : 1;
          const sz = (d > 72 ? 59 : 31) + r() * 32;
          g.atPoint(x, y(x, z) - 4, z, r() * turn, () =>
            outcrop(g, r, sz, k * (16 + r() * 71), sz * 0.95, 0x767578, 0x7b8247, icy),
          );
        }
        for (let j = 0; j < 15; j++) {
          const u = base + r() * 255,
            d = 66 + r() * 269;
          const x = row ? u : sign * (edge.x + d),
            z = row ? sign * (edge.y + d) : u;
          const h = 55 + r() * 125;
          if (row && sign === 1 && d < 170) continue;
          g.atPoint(x, y(x, z), z, r() * turn, () => fir(g, h, r, icy, 0));
        }
      });
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = -979 + i * 224,
      z = -901 + r() * 102;
    v.fixed((g) =>
      g.atPoint(
        x,
        y(x, z),
        z,
        r() - 0.43,
        () => {
          if (i % 3 === 1) keep(g, f, r, i % 2 === 1, false);
          else cottage(g, f, r, r() > 0.42 ? roofTile : slate, 0);
        },
        1.28,
      ),
    );
  }
}

function prop(land: Surface, f: Hearths, rock: Stone, icy: boolean, night: number, i: number) {
  const { world: v, rand: r, y, dy } = land;
  const { x, y: z, r: size, kind } = rock;
  const a = (r() - 0.5) * 1.31,
    yp = y(x, z);
  land.shade(x, z, size * 1.92, size * 1.78, 0.77);
  land.shade(x + 4, z + 4, size * 1.17, size * 1.19, 0.83);
  v.fixed((g) => {
    g.atPoint(x, yp, z, a, () => {
      switch (kind) {
        case 'rock':
          boulder(g, r, size, size * (0.78 + r() * 0.54), dy.grass, icy);
          if (night > 0.35 && i % 3 === 0)
            g.atPoint(0.45 * size, 0, size * 0.78, -0.18, () => post(g, f, 48));
          break;
        case 'tower':
          g.at(pose(0, -3, 0, 0, 0, 0, size / 35, size / 27, size / 35), () => keep(g, f, r, i % 3 === 2));
          break;
        case 'pine':
          if (!icy && i % 5 === 0) rowan(g, 92 + r() * 31, r, night > 0.5 ? 0xa85829 : 0xb26d18);
          else fir(g, 121 + r() * 69, r, icy);
          if (i % 3 === 0) g.atPoint(11, -1, 8, 0.43, () => fir(g, 63 + r() * 25, r, icy));
          if (night > 0.48 && i % 2 === 0) g.atPoint(-size * 0.6, 0, size * 0.47, 0, () => post(g, f, 47));
          break;
        case 'camp':
          g.at(pose(0, 0, 0, 0, 0, 0, size / 40), () => tent(g, f));
          break;
        case 'hut':
          g.at(pose(0, 0, 0, 0, 0, 0, size / 31, size / 25.1, size / 31), () =>
            cottage(g, f, r, i % 3 === 0 ? slate : roofTile),
          );
          break;
        case 'ruin':
          ruin(g, r);
          g.atPoint(14, 0, -7, -0.31, () => (i % 2 === 0 ? post(g, f, 68) : colors(g, 68)));
          if (i % 2) lantern(g, -21, 12, 12, f, 0.95);
          break;
        case 'fire':
          campfire(g, f);
          break;
        case 'post':
          post(g, f, 67);
          g.atPoint(-8, 0, 6, -0.47, () => crate(g, 14));
          break;
      }
    });
    for (let j = 0; j < 3; j++) {
      const t = turn * r(),
        u = x + size * 0.98 * Math.cos(t),
        w = z + size * 0.94 * Math.sin(t);
      if (kind === 'fire' || (kind === 'hut' && j === 2)) continue;
      g.atPoint(u, y(u, w) - 1, w, r(), () =>
        scrub(g, r, 6 + r() * 8, icy ? 0x5f7f71 : j % 2 ? 0x425624 : 0x868039, j === 1),
      );
      land.shade(u, w, 16, 13, 0.39);
    }
  });
}
function terrace(land: Surface, x: number, z: number) {
  const { world: v, y, rand: r } = land;
  land.shade(x, z, 105, 105, 0.73, 0x665443);
  v.fixed((g) => {
    for (let k = 0; k < 3; k++) {
      const n = [6, 14, 21][k],
        rad = 12 + k * 19;
      for (let i = 0; i < n; i++) {
        const a = (turn * (i + k * 0.5)) / n,
          p = x + Math.sin(a) * rad,
          q = z + Math.cos(a) * rad;
        g.atPoint(p, y(p, q) - 3.2, q, a, () => {
          g.block(
            0,
            0,
            0,
            (turn * rad) / n - 0.36,
            9 + r() * 0.93,
            18.74,
            tint(0xa2937e, 0.76 + r() * 0.32),
            stone,
            1.32,
          );
        });
      }
    }
  });
}
export function highlands(v: World, s: Party) {
  const ch = s.quest ? chapters[s.quest.id] : null,
    night = ch?.night ?? 0.46;
  const icy = s.climate === 'snow',
    r = random(1876 + (s.quest?.id ?? 61) * 430);
  const f = new Hearths(),
    dye = icy ? frost : ch?.tone === 1 ? meadow : ch?.tone === 2 ? karst : ch?.tone === 3 ? autumn : alpine;
  const y = v.groundY;
  v.lightBox(0, 0, 0, 1230);
  const bounds: [number, number, number, number] = [-1575, -1250, 3150, 2500];
  const land = new Surface(v, bounds, dye, (s.quest?.id ?? 64) * 41431, 3072).meadow(1.3);
  const paths: Path[] = ch?.roads ?? [
    [
      { x: -940, y: 440 },
      { x: -500, y: -245 },
      { x: 20, y: 0 },
      { x: 570, y: 402 },
      { x: 952, y: -161 },
    ],
    [
      { x: 120, y: -731 },
      { x: 335, y: -413 },
      { x: 20, y: 0 },
      { x: -294, y: 652 },
    ],
  ];
  const width = (i: number) => (i === 0 ? 64 : 42);
  for (let i = paths.length - 1; i >= 0; i--) land.road(paths[i], width(i), i === 0 ? 0.48 : 0.21);
  border(land, f, icy);
  const stream = rivers.get(s);
  const rocks = terrain(s);
  if (stream) stream.build(land, f, -1494, 1494, (x, z) => Math.abs(x) < 1028 && Math.abs(z) < 790);
  const fort = isRedoubt(s.quest?.id);
  if (fort) redoubt(land, f);
  rocks.forEach((a, i) => {
    const site = landmarks.get(a);
    if (site) vignette(land, f, site, icy, stream);
    else if (!footprints.has(a)) prop(land, f, a, icy, night, i);
  });
  if (ch?.mission === 'fires') for (const p of ch.stops) terrace(land, p.x, p.y);
  if (ch?.mission === 'defend') terrace(land, ch.exit.x, ch.exit.y);
  // Clumps of short broken stone, brush, and flowers in the negative space
  // between authored paths. None of these exceed the height of the boots.
  const clearings = ch?.mission === 'fires' ? ch.stops : ch?.mission === 'defend' ? [ch.exit] : [];
  const away = (x: number, z: number) =>
    (!stream || !stream.near(x, z)) &&
    (!fort || !paved(x, z)) &&
    clearings.every((p) => (p.x - x) ** 2 + (p.y - z) ** 2 > 77 ** 2) &&
    paths.every((p, i) => dist(x, z, p) > width(i) * 0.55);
  for (let j = 0; j < 74; j++) {
    const x = (r() - 0.5) * 1830,
      z = (r() - 0.5) * 1210;
    if (!away(x, z) || clearings.some((p) => (p.x - x) ** 2 + (p.y - z) ** 2 < 104 ** 2)) continue;
    const a = r() * turn;
    v.fixed((g) => {
      for (let k = -2; k < 2; k++) {
        const u = x + Math.cos(a) * k * 12 + r() * 11 - 6,
          w = z + Math.sin(a) * k * 12 + r() * 11 - 6;
        land.shade(u, w, 20, 18, 0.36);
        g.atPoint(u, y(u, w) - 1, w, a, () => {
          if (k % 2) outcrop(g, r, 11, 3 + r() * 6, 9, 0x938d80, 0, icy);
          else scrub(g, r, 6 + r() * 5, icy ? 0x6b7167 : k ? dye.grass : dye.accent, k === 0);
        });
      }
    });
  }
  for (const q of s.zones) {
    const c = q.kind === 'spring' ? 0x258d87 : q.kind === 'bog' ? 0x44372d : 0x502116;
    land.shade(q.x, q.y, q.r * 1.31, q.r * 1.31, 0.97, c);
    land.shade(q.x, q.y, q.r, q.r, 0.86, c);
  }
  if (ch) {
    // A small checkpoint behind the spawn, and settlements just beyond the
    // boundary where the roads leave the map.
    const { x, y: z } = ch.start;
    const t = paths[0],
      id = t.findIndex((o) => o.x === x && o.y === z),
      next = t[id + 1] ?? t[1];
    const a = Math.atan2(next.y - z, next.x - x);
    if (!fort)
      for (const side of [-1, 1]) {
        const u = x - Math.cos(a) * 68 + side * Math.sin(a) * 63,
          w = z - Math.sin(a) * 68 - side * Math.cos(a) * 63;
        if (rocks.some((o) => (o.x - u) ** 2 + (o.y - w) ** 2 < (o.r + 22) ** 2) || outside(u, w) > 19)
          continue;
        v.fixed((g) => {
          g.atPoint(u, y(u, w), w, 0.35 * side, () => {
            if (side === -1) {
              barrel(g, 17);
              g.atPoint(-3, 0, 7, 0.4, () => post(g, f, 54));
            } else {
              colors(g, 77);
              g.atPoint(0, 1, 13, -0.41, () => crate(g, 14));
              lantern(g, 1, 22, 13, f, 0.87);
            }
          });
        });
        land.shade(u, w, 25, 24, 0.59);
      }
    // A fortified northern approach frames the high route.
    v.fixed((g) => {
      for (let i = 0; i < 5; i++) {
        const x = ch.exit.x + (i - 2) * 83;
        g.atPoint(x, y(x, -711) - 1, -711, 0.06, () => {
          if (i === 0 || i === 4) keep(g, f, r, false, false);
          else wall(g, r, 86, 47, 6, 21);
        });
      }
    });
  }
  land.sow((x, z) => outside(x, z) < 18 && away(x, z), 1.57);
  land.finish(
    fort || stream ? 12 : 18,
    fort
      ? (x, z) => {
          const { u, v } = court(x, z);
          return clamp((337 - Math.abs(u)) / 17) * clamp((205 - Math.abs(v - 79)) / 18) * 4.31;
        }
      : stream?.bed,
  );
  return f;
}
