import { turn, pose, clamp, wood, stone, tint, type Carve } from '../world/carve.ts';
import type { World, Atmosphere, Height } from '../world/stage.ts';
import { Surface, dist, karst, alpine, meadow, autumn, frost, type Path, type Dye } from '../world/land.ts';
import { Brook } from '../world/brook.ts';
import { boulder, fir, rowan, scrub, outcrop } from '../world/highlands.ts';
import { Hearths, lantern, colors, pine, post, barrel, crate, campfire } from '../world/forge.ts';
import { cottage, wall, ruin, gate, tent, slate, roofTile, keep } from '../world/masonry.ts';
import { enclosure } from '../world/settlement.ts';
import { rubble } from '../world/paving.ts';
import type { Valley } from './atlas.ts';
import { Mill } from './mill.ts';
import type { Stage } from '../../../mobile/odbrana/campaign.ts';
import type { Point } from '../../../v2/src/field.ts';

type Dice = () => number;
const square = (v: number) => v * v;
const inside = (x: number, z: number, p: Point, r: number) => square(x - p.x) + square(z - p.y) < square(r);
const between = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export function air(m: Stage): Atmosphere {
  const wet = m.weather === 'rain',
    mist = m.weather === 'mist',
    cold = m.weather === 'frost';
  const dark = m.weather === 'night' || m.terrain === 2;
  return {
    night: dark ? 0.99 : wet ? 0.53 : mist ? 0.44 : m.weather === 'heat' ? 0.088 : cold ? 0.22 : 0.282,
    mist: mist ? 0.86 : wet ? 0.68 : dark ? 0.56 : 0.44,
    veil: mist ? 0.327 : wet ? 0.11 : cold ? 0.123 : 0,
    wind: wet ? 1.49 : m.weather === 'wind' ? 1.83 : 0.81,
    wet: wet ? 0.87 : mist ? 0.46 : 0.13,
    snow: cold,
    sun: dark ? [0.72, 1, -0.79] : m.id % 3 === 2 ? [-0.787, 1, -0.51] : [0.77, 1, -0.83],
  };
}
function colorsOf(m: Stage): Dye {
  if (m.weather === 'frost') return frost;
  if (m.weather === 'heat') return { ...autumn, field: 0x9d884c, trail: 0xd7b178 };
  if (m.terrain === 3) return { ...karst, field: 0x897e61, grass: 0x729042, trail: 0xcbb28e };
  if (m.terrain === 2 || m.size?.width === 1600) return { ...alpine, trail: 0xd0ac7c };
  if (m.terrain === 1) return { ...karst, field: 0x477949, trail: 0xd2ac7b };
  return { ...meadow, field: 0x427949, grass: 0x88be44, loam: 0x693f29, trail: 0xbc8659, accent: 0xc69243 };
}
export class Landscape {
  readonly walk: Height;
  readonly lights = new Hearths();
  readonly paths: Path[];
  readonly river?: Brook;
  readonly mill?: Mill;
  private port: boolean;
  private field: Stage;
  private atlas: Valley;
  private occupied: { p: Point; r: number }[] = [];
  private sites: Point[];
  private edge: (x: number, z: number) => number;
  private mountain: boolean;

  constructor(a: Valley, m: Stage) {
    this.field = m;
    this.atlas = a;
    this.paths = m.roads.map((road) => road.dots.map((p) => a.ground(p)));
    this.sites = m.sites.map((p) => a.ground(p));
    this.port = m.size?.width === 1440;
    this.mountain = m.size?.width === 1600;
    const { span: w, depth: h } = a;
    const id = m.id;
    this.edge = (x, z) => Math.max(-x, -z, x - w, z - h);
    const grade = (x: number, z: number) => {
      const outside = this.edge(x, z);
      const y =
        5.22 * Math.sin(x * 0.016 + id) * Math.cos(z * 0.0142) +
        8.51 * Math.sin(x * 0.006 + z * 0.0082 + id * 0.451) +
        3.11 * Math.sin(x * 0.021 - z * 0.0161) +
        10.08 * (0.5 - z / h);
      return (
        y + (this.mountain ? 51 : 24) * between(-z, -112, 46) ** 2 - 58 * between(outside, 72, 283) ** 1.82
      );
    };
    const mill = m.name === 'Stari mlin';
    if (m.terrain === 1 || mill) {
      const factor = a.portrait ? a.stretch : 1;
      const line = (v: number) => {
        const t = a.portrait ? v : v / a.stretch;
        return (
          (mill
            ? 627 + 21 * Math.cos((t - 89) * 0.01) + 9 * Math.sin(t * 0.021)
            : 530 + 9 * Math.cos(t * 0.013 + id) + 5 * Math.sin(t * 0.027)) * factor
        );
      };
      const level = (v: number) => -8 - v * 0.008 - 1.24 * Math.sin(v * 0.011);
      const stream = (this.river = new Brook({
        line,
        height: level,
        radius: (mill ? 36 : 44) * factor,
        seed: 5671 + id,
        horizontal: a.portrait,
        icy: m.weather === 'frost',
      }));
      for (const path of this.paths) stream.road(path, 75, id % 2 !== 0 || m.name === 'Kameni most');
      // The wheel dips just below the spillway. Keep the upstream abutment
      // out of the build site on either orientation of the very first map.
      if (mill) {
        const u = a.portrait ? 72 : line(127) + 23;
        const z = a.portrait ? line(72) - 47 : 94;
        this.mill = new Mill(u, level(a.portrait ? u : z) + 6.25, z, a.portrait ? -0.138 : -0.272, 0.768);
        this.occupied.push({ p: { x: u, y: z }, r: 86 });
      }
    } else if (this.port) {
      const margin = 149;
      const bank = (s: number) =>
        m.size!.height * (a.portrait ? 1 : a.stretch) -
        31 +
        margin +
        23 * Math.cos(s * 0.009 + id) +
        9 * Math.cos(s * 0.023);
      this.river = new Brook({
        line: bank,
        height: () => -14,
        radius: margin,
        seed: 5000 + id,
        horizontal: !a.portrait,
      });
    }
    this.walk = this.river ? this.river.terrain(grade) : grade;
  }
  private clear(x: number, z: number, r: number, canWade = false) {
    return (
      (canWade || !this.river?.near(x, z, r + 6)) &&
      !this.sites.some((p) => inside(x, z, p, r + 52)) &&
      !this.occupied.some((q) => inside(x, z, q.p, r + q.r)) &&
      this.paths.every((road) => dist(x, z, road) > r + 32)
    );
  }
  build(v: World) {
    const m = this.field,
      a = this.atlas,
      { span: w, depth: h } = a,
      dy = colorsOf(m);
    v.lightBox(w * 0.5, 22, h * 0.5, Math.hypot(w, h) * 0.57 + 131);
    const land = new Surface(
      v,
      [-476, -453, w + 952, h + 906],
      dy,
      m.id * 4423 + 13571,
      w > 1300 ? 2496 : 2048,
    );
    land.meadow(0.91);
    // Adjacent lanes often share the same last bend. Draw common segments
    // once to avoid a brighter seam where two companies meet.
    const seen = new Set<string>();
    for (const path of this.paths) {
      let open: Path = [path[0]];
      const stroke = () => {
        if (open.length < 2) return;
        land.road(open, 70, m.terrain === 3 ? 0.54 : 0.31);
        land.stroke(open, 31, dy.trail, 0.23);
      };
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1],
          q = path[i];
        const tag = [p.x, p.y, q.x, q.y].join('/');
        if (seen.has(tag)) {
          stroke();
          open = [q];
        } else {
          seen.add(tag);
          open.push(q);
        }
      }
      stroke();
    }
    const stream = this.river,
      f = this.lights,
      r = land.rand;
    if (stream) {
      const length = this.port ? (a.portrait ? h : w) : a.portrait ? w : h;
      stream.build(land, f, -510, length + 480, (x, z) => this.edge(x, z) < 105 && this.clear(x, z, 5, true));
      if (this.port) this.docks(land);
    }
    const mill = this.mill;
    if (mill) {
      const [x, y, z] = mill.at(0, 0, 0);
      land.shade(x, z, 109, 88, 0.73);
      v.fixed((g) => {
        mill.build(g, f, r);
        g.at(mill.frame.clone(), () => {
          for (let i = 0; i < 2; i++)
            g.atPoint(-56 + i * 106, -31, -3, 0, () => wall(g, r, 35, 35, 4, 96, 0x75664f));
          g.atPoint(53, 0, 87, 0, () => rubble(g, r, 27, 71, 22));
        });
        g.atPoint(x + 61, y - 4, z + 33, 0.32, () => boulder(g, r, 19, 17, dy.grass));
      });
    }
    for (const p of this.sites) land.shade(p.x, p.y, 57, 53, 0.78);
    this.hold(land);
    this.crest(land);
    this.surround(land);
    const allow = (x: number, z: number) => this.edge(x, z) < 91 && this.clear(x, z, -12);
    land.sow(allow, this.mountain ? 1.39 : 1.01);
    land.finish(this.mountain ? 14 : 11, stream?.bed);
  }
  animate(v: World) {
    this.lights.light(v);
    this.river?.animate(v);
    this.mill?.turn(v);
    if (this.port) this.fishing(v);
  }
  private hold(land: Surface) {
    const { world: v, rand: r } = land,
      f = this.lights;
    const route = this.paths[0],
      exit = route.at(-1)!,
      near = route.at(-2)!;
    const x = exit.x,
      z = exit.y,
      h = this.walk(x, z);
    const heading = Math.atan2(near.x - x, near.y - z);
    const yaw = heading - Math.sin(heading) * 0.492;
    this.occupied.push({ p: exit, r: 91 });
    land.shade(x, z, 102, 69, 0.74);
    v.fixed((g) =>
      g.atPoint(x, h, z, yaw, () => {
        gate(g, r, 55, 48, 26);
        for (const side of [-1, 1]) {
          g.atPoint(side * 54, -13, 0, 0, () => wall(g, r, 31, 66, 9, 29, 0xaa9981));
          g.block(side * 54, 54, 0, 34, 7, 32, 0xc3b597, stone, 1.17);
          for (const n of [-1, 1]) g.block(side * 54 + 9 * n, 62, 0, 10, 11, 27, 0xb09d83, stone, 0.96);
          g.atPoint(side * 49, 3, 21, 0, () => barrel(g, 19));
          for (const q of [-1, 1]) lantern(g, 34 * side, 44, 16 * q, f, 1.04);
        }
        g.atPoint(38, 56, 0, 0.62 - yaw, () => colors(g, 85, 0xa41e15, 55));
        g.atPoint(-44, -1, -17, -0.32, () => crate(g, 17));
        if (this.field.boss) g.atPoint(-85, -7, -10, 0, () => keep(g, f, r, true, false), 0.81);
      }),
    );
    for (const path of this.paths) {
      const enter = path[0],
        next = path[1];
      const a = Math.atan2(next.x - enter.x, next.y - enter.y);
      for (const side of [-1, 1]) {
        const x = enter.x + side * Math.cos(a) * 41,
          z = enter.y - side * Math.sin(a) * 41;
        if (this.sites.some((p) => inside(x, z, p, 65))) continue;
        this.occupied.push({ p: { x, y: z }, r: 18 });
        v.fixed((g) =>
          g.atPoint(x, this.walk(x, z), z, a * 0.27, () => {
            g.atPoint(0, 0, 0, 0, () => post(g, f, 51));
            if (side === 1) crate(g, 14);
            else g.atPoint(-6, 0, 1, 0, () => barrel(g, 21));
          }),
        );
      }
    }
  }

  private crest(land: Surface) {
    const { world: v, rand: r, dy } = land,
      { span: w, depth: h } = this.atlas;
    const snow = this.field.weather === 'frost';
    // A rim of receding limestone and broken pines encloses the map. Divide
    // into short stretches so zooming in removes whole unseen groves.
    for (let edge = 0; edge < 4; edge++) {
      const wide = edge < 2,
        far = edge % 2;
      const length = wide ? w : h;
      for (let start = -111; start < length + 93; start += 257) {
        v.fixed((g) => {
          for (let i = 0; i < 13; i++) {
            const along = start + 257 * r(),
              out = r() * (wide && far ? 171 : 227);
            const high = wide && !far;
            const across = far ? (wide ? h : w) + 31 + out : -18 - out;
            const x = wide ? along : across,
              z = wide ? across : along;
            const radius = 23 + r() * 51;
            if (!this.clear(x, z, i < 5 ? radius * 0.52 : 13)) continue;
            const y = this.walk(x, z);
            land.shade(x, z, radius * 1.57, radius * 1.37, 0.74);
            const drop = far && wide ? clamp(out / 120, 0.17, 1) : 1;
            g.atPoint(x, y - 6, z, turn * r(), () => {
              if (i < 5 || r() < 0.31) {
                const rise = (high ? 1.71 : 1.11) * radius * (0.64 + 0.91 * r()) * drop;
                outcrop(
                  g,
                  r,
                  radius,
                  rise,
                  radius * 0.874,
                  tint(0x838181, 0.62 + r() * 0.46),
                  dy.grass,
                  snow,
                );
              } else {
                const height = (69 + 87 * r() + 24 * +this.mountain) * drop;
                fir(g, height, r, snow, i % 4 === 0 && out < 70 ? 1 : 0);
              }
            });
          }
        });
      }
    }
  }
  private surround(land: Surface) {
    const { world: v, rand: r, dy } = land,
      { span: w, depth: h } = this.atlas;
    const m = this.field,
      f = this.lights,
      icy = m.weather === 'frost',
      rocky = m.terrain === 3,
      war = m.terrain === 2;
    const n = this.mountain || this.port ? 1.8 : 1;
    const add = (x: number, z: number, rad: number, angle: number, make: (g: Carve) => void) => {
      if (!this.clear(x, z, rad)) return false;
      const ground = this.walk(x, z);
      // Keep the projected roof away from a build disc behind it.
      if (this.sites.some((p) => p.y < z && p.y > z - rad * 2.13 - 42 && Math.abs(p.x - x) < rad + 36))
        return false;
      this.occupied.push({ p: { x, y: z }, r: rad });
      land.shade(x, z, rad * 1.91, rad * 1.56, 0.76);
      land.shade(x, z, rad * 1.23, rad * 0.94, 0.73);
      v.fixed((g) => g.atPoint(x, ground, z, angle, () => make(g)));
      return true;
    };
    // Roofs, market fences, watchtents and grain plots collect in small
    // groups on the shoulders of the lanes. Nothing depends on the viewport.
    let homes = 0;
    for (let i = 0; i < 179 && homes < 5 * n; i++) {
      const x = r() * (w + 67) - 29,
        z = r() * (h + 71) - 39;
      const type = (homes + m.id) % 5;
      const size = type < 3 ? 43 : 34;
      const yaw = 0.24 + r() * 0.43 - r() * 0.95;
      if (
        add(x, z, size, yaw, (g) => {
          if (type >= 3) {
            if (war || rocky) g.atPoint(0, -3, 0, 0, () => ruin(g, r));
            else g.atPoint(0, -1, 0, 0, () => enclosure(g, f, r, false), 0.73);
            if (war) g.atPoint(-16, 0, 12, 0.04, () => campfire(g, f));
          } else if (war || m.name === 'Vučji do') {
            g.atPoint(0, -2, 0, 0, () => tent(g, f), 0.89);
            g.atPoint(31, 1, 21, 0.9, () => campfire(g, f), 0.71);
          } else {
            const k = 0.71 + r() * 0.21;
            g.atPoint(
              0,
              -1,
              0,
              0,
              () => cottage(g, f, r, icy || r() < 0.52 ? slate : roofTile, homes < 2 ? 1 : 0),
              k,
            );
            g.atPoint(-34, -1, 22, 0.27, () => barrel(g, 18));
            g.atPoint(-26, -1, 29, 0.67, () => crate(g, 14));
          }
          for (let j = -1; j <= 1; j++)
            g.atPoint(j * 22, 0, 29 + r() * 14, 0.27, () => scrub(g, r, 9, dy.grass));
          g.atPoint(0, 1, 26, 0.16, () => rubble(g, r, 14, 84, 27));
        })
      ) {
        homes++;
        if (!war && m.terrain === 0) add(x + 77, z + 15, 37, yaw, (g) => sheaves(g, r));
      }
    }
    let thickets = 0;
    for (let i = 0; i < 640 * n && thickets < 61 * n; i++) {
      const x = r() * w,
        z = r() * h,
        large = thickets < 11 * n;
      const radius = large ? 25 + r() * 7 : 8 + r() * 13;
      const chance = r();
      if (
        add(x, z, radius, turn * r(), (g) => {
          if (chance < (large ? (rocky ? 0.61 : 0.37) : 0.47)) {
            const h = radius * (0.62 + r() * 0.93);
            boulder(g, r, radius, h, dy.grass, icy);
            if (large) g.atPoint(radius * 0.57, 0, -11, 0.6, () => scrub(g, r, 17, dy.grass));
          } else if (large) {
            if (!icy && !this.mountain && r() < 0.42)
              rowan(g, 76 + 23 * r(), r, thickets % 3 ? 0x7a8537 : 0xb45f18);
            else {
              fir(g, 81 + 56 * r(), r, icy);
              g.atPoint(-17, 0, 8, 0.3, () => fir(g, 55 + r() * 29, r, icy, 0));
            }
            g.atPoint(radius * 0.4, 0, radius * 0.64, 0.4, () => scrub(g, r, 11, dy.grass, true));
          } else {
            g.atPoint(0, 0, 0, 0, () => scrub(g, r, radius, dy.grass, true));
            g.atPoint(-7, 0, 11, 0, () => outcrop(g, r, 9, 7, 8, dy.flagstone, 0, icy));
          }
        })
      )
        thickets++;
    }
    // Curbstones and paired cart ruts follow the same rounded bends as the units.
    for (const road of m.roads) {
      const a = this.atlas;
      for (const side of [-1, 1]) {
        const rut: Path = [];
        for (let d = 0; d < road.length; d += 12) rut.push(a.ground(road.at(d, side * 11)));
        land.stroke(rut, 2.4, dy.loam, 0.31);
      }
      v.fixed((g) => {
        for (let d = 13; d < road.length; d += 16 + r() * 18) {
          const side = r() < 0.5 ? 1 : -1;
          const p = a.ground(road.at(d, side * (29 + r() * 6)));
          if (this.river?.near(p.x, p.y, 9) || this.paths.some((route) => dist(p.x, p.y, route) < 19))
            continue;
          const dst = a.ground(road.at(d + 2, side * 29));
          const yaw = Math.atan2(p.y - dst.y, dst.x - p.x);
          g.atPoint(p.x, this.walk(p.x, p.y), p.y, yaw, () => {
            if (r() < 0.34)
              g.block(
                0,
                0.26,
                0,
                7 + r() * 6,
                4.12,
                4 + r() * 2,
                tint(dy.flagstone, 0.78 + r() * 0.18),
                stone,
                0.76,
              );
            else if (r() < 0.57) rubble(g, r, 3, 17, 10, 0.56);
            else scrub(g, r, 5.8, dy.grass);
          });
        }
      });
    }
  }
  private moor(index: number) {
    const a = this.atlas;
    const t = (0.114 + 0.238 * index + 0.026 * Math.sin(this.field.id + index * 4)) * a.logicalWidth;
    const s = t * (a.portrait ? a.stretch : 1);
    const q =
      a.logicalHeight * (a.portrait ? 1 : a.stretch) -
      31 +
      23 * Math.cos(s * 0.009 + this.field.id) +
      9 * Math.cos(s * 0.023);
    return { x: a.portrait ? q : s, z: a.portrait ? s : q, yaw: a.portrait ? turn * 0.25 : 0 };
  }
  private docks(land: Surface) {
    const r = land.rand,
      f = this.lights;
    for (let i = 0; i < 4; i++) {
      const { x, z, yaw } = this.moor(i);
      land.world.fixed((g) =>
        g.atPoint(x, -9, z, yaw, () => {
          for (let j = -3; j < 13; j++)
            g.block(0, 0, j * 8.2, 41 + 2 * r(), 4.31, 7.96, tint(pine, 0.71 + r() * 0.39), wood, 0.56);
          for (const side of [-1, 1]) {
            for (const j of [0, 37, 89]) {
              g.rod([side * 21, -41, j], [side * 21, 18, j], 3.79, 0x604228, wood, 3.26);
              g.cone(side * 21, 13, j, 3.71, 2, 3.72, 0x252c37, stone);
            }
          }
          g.atPoint(-12, 2, 45, 0, () => barrel(g, 25));
          g.atPoint(7, 2, 36, 0.34, () => crate(g, 16));
          lantern(g, -21, 24, 89, f, 0.85);
        }),
      );
    }
  }
  private fishing(v: World) {
    for (let i = 0; i < 4; i++) {
      const { x, z, yaw } = this.moor(i);
      const t = v.time * 1.71 + 2.27 * i;
      const side = i % 2 ? 1 : -1;
      v.put(
        'lake-skip',
        pose(
          x + Math.sin(yaw) * 69 + Math.cos(yaw) * side * 46,
          -17.8 + 0.85 * Math.cos(t),
          z + Math.cos(yaw) * 69 - Math.sin(yaw) * side * 46,
          yaw + side * (0.13 + 0.036 * Math.sin(t)),
          0.033 * Math.sin(t),
          0.051 * Math.sin(t + 1.24),
        ),
        boat,
      );
    }
  }
}
function sheaves(g: Carve, r: Dice) {
  for (const s of [-1, 1])
    for (let j = -3; j < 4; j++) {
      g.block(j * 8, 0.2, s * 27, 8.04, 3.6, 6, tint(0x765432, 0.8 + r() * 0.36), stone, 0.86);
    }
  for (let a = -2; a < 3; a++)
    for (let b = -2; b < 3; b++) {
      const x = a * 11,
        z = b * 10,
        h = 10 + 7 * r();
      g.cone(x, 0, z, 5.62, h, 2.71, tint(0xd59a3d, 0.85 + r() * 0.32), wood, 6);
      g.cone(x, h * 0.65, z, 3.97, h * 0.096, 3.87, 0x7e4a22, wood, 6, 0);
      for (let k = -1; k < 2; k++)
        g.rod(
          [x + k * 2, h * 0.56, z],
          [x + 3.1 * k, h + 2 * r(), z + 2.4 * r()],
          1.04,
          0xe7b651,
          wood,
          0.56,
          4,
        );
    }
}
function boat(g: Carve) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const p = (n: number, h: number): [number, number, number] => {
        const f = n / 10,
          bend = 1 - (2 * f - 1) ** 2;
        return [side * (1 + bend * (11 + h * 0.23)), h + (1 - bend) * 6, (f - 0.5) * 81];
      };
      for (const y of [-4, 1, 6])
        g.face(
          p(i, y),
          p(i + 1, y),
          p(i + 1, y + 4.76),
          p(i, y + 4.76),
          tint(0x855534, 1 + y * 0.022),
          wood,
          [side, 0.21, 0.1],
        );
      g.rod(p(i, 11), p(i + 1, 11), 0.97, 0xdeb174, wood);
      g.face([0, 0, p(i, 0)[2]], p(i, 0), p(i + 1, 0), [0, 0, p(i + 1, 0)[2]], 0x532f1c, wood, [0, 1, 0]);
    }
    if (side === 1)
      for (const j of [-2, -1, 0, 1, 2])
        g.block(0, 8, j * 12, 22 - 2.87 * Math.abs(j), 2, 5.14, pine, wood, 0.33);
    g.rod([side * 6, 9, -24], [side * 19, 10, 21], 1.27, 0xaf8051, wood);
  }
}
