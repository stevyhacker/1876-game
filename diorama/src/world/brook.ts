import { Carve, clamp, water, wood, stone, turn, metal, tint, random, pose, type V } from './carve.ts';
import type { Height, World } from './stage.ts';
import type { Surface, Path } from './land.ts';
import { outcrop, scrub } from './highlands.ts';
import { rubble } from './paving.ts';
import { lantern, type Hearths } from './forge.ts';
type Roll = () => number;
type Crossing = {
  t: number;
  center: V;
  cos: number;
  sin: number;
  grade: number;
  length: number;
  span: number;
  stone: boolean;
};
type Wake = { x: number; z: number; time: number; size: number; force: number };
const waterLevel = -3.69;
const smooth = (v: number) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
const limestone = 0x968c7b;

export type River = {
  line: (t: number) => number;
  height: (t: number) => number;
  radius: number;
  seed: number;
  horizontal?: boolean;
  icy?: boolean;
};
// Coordinates normal to the stream and along the stream are independent of
// the screen. A narrow river can continue across the portrait map as well.
export class Brook {
  private crossings: Crossing[] = [];
  private decks: { center: V; mesh: NonNullable<ReturnType<World['fixed']>> }[] = [];
  // Only destructible crossings are moved. The abutments remain on the banks.
  lowerDeck(x: number, z: number, amount: number) {
    for (const { center, mesh } of this.decks) {
      const drop = Math.hypot(center[0] - x, center[2] - z) < 72 ? amount : 0;
      if (mesh.matrix.elements[13] === -drop * 38) continue;
      mesh.matrix.makeTranslation(0, -drop * 38, 0);
      mesh.matrixWorldNeedsUpdate = true;
    }
  }
  private line: River['line'];
  private height: River['height'];
  private r: number;
  private seed: number;
  private swap: boolean;
  private icy: boolean;
  private foam: V[] = [];
  private footprints = new WeakMap<object, number>();
  private wakes: Wake[] = [];
  constructor(info: River) {
    this.line = info.line;
    this.height = info.height;
    this.seed = info.seed;
    this.r = info.radius;
    this.swap = !!info.horizontal;
    this.icy = !!info.icy;
  }
  private at(d: number, z: number, h = 0): V {
    const x = this.line(z) + d;
    return this.swap ? [z, this.height(z) + h, x] : [x, this.height(z) + h, z];
  }
  road(points: Path, span: number, arch = false) {
    const point = (i: number) => (this.swap ? { x: points[i].y, y: points[i].x } : points[i]);
    for (let i = 1; i < points.length; i++) {
      const a = point(i - 1),
        b = point(i);
      const u = a.x - this.line(a.y),
        v = b.x - this.line(b.y);
      if (u < 0 === v < 0 || Math.abs(v - u) < 0.03) continue;
      let lo = 0,
        hi = 1;
      for (let k = 0; k < 13; k++) {
        const m = (lo + hi) / 2;
        const delta = a.x + (b.x - a.x) * m - this.line(a.y + (b.y - a.y) * m);
        if (delta < 0 === v < 0) hi = m;
        else lo = m;
      }
      const z = a.y + (b.y - a.y) * ((lo + hi) / 2);
      const slope = clamp((b.y - a.y) / (v - u), -1.14, 1.14);
      if (this.crossings.some((other) => Math.abs(other.t - z) <= (span + other.span) * 0.66 + 17)) continue;
      // The constructed bridge is straight, even across a bend. Store its axes
      // once so placement, the riverbank and both boots use the same plane.
      const p = this.at(-this.r, z - this.r * slope),
        q = this.at(this.r, z + this.r * slope);
      const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
      this.crossings.push({
        t: z,
        center: this.at(0, z),
        cos: (q[0] - p[0]) / len,
        sin: (q[2] - p[2]) / len,
        grade: (q[1] - p[1]) / len,
        length: len + 33,
        span,
        stone: arch,
      });
    }
    return this;
  }
  private deck(c: Crossing, x: number, z: number) {
    const dx = x - c.center[0],
      dz = z - c.center[2];
    const end = Math.abs(dx * c.cos + dz * c.sin) - 0.5 * c.length;
    const side = Math.abs(dz * c.cos - dx * c.sin) - 0.5 * c.span;
    // Keep the transition shallower than the viewing angle. A screen
    // coordinate must identify one point on the ford, even at low zoom.
    return smooth(1 - Math.max(end, side) / 35);
  }
  near(x: number, z: number, margin = 18) {
    const u = this.swap ? z : x,
      t = this.swap ? x : z;
    return Math.abs(u - this.line(t)) < this.r + margin;
  }
  // Walkers use the bridge deck. Wading in the shallows lowers the feet,
  // leaving the stone abutments and the animated water on their own layers.
  terrain(base: Height): Height {
    return (x, z) => {
      const u = this.swap ? z : x,
        t = this.swap ? x : z,
        d = u - this.line(t),
        ad = Math.abs(d);
      const bank = smooth((this.r + 129 - ad) / 112),
        ground = base(x, z);
      if (!bank) return ground;
      let river = this.height(t) + 1.2 - (this.icy ? 4.1 : 10.7) * smooth((this.r + 16 - ad) / 45);
      for (const c of this.crossings) {
        const blend = this.deck(c, x, z);
        if (!blend) continue;
        const along = (x - c.center[0]) * c.cos + (z - c.center[2]) * c.sin;
        const top = c.center[1] + 2 + along * c.grade;
        river += (top - river) * blend;
      }
      return ground + (river - ground) * bank;
    };
  }
  bed = (x: number, z: number) => {
    const u = this.swap ? z : x,
      t = this.swap ? x : z;
    const rough = 4.92 * Math.sin(t * 0.064) + 1.77 * Math.sin(t * 0.217) + 2.31 * Math.cos(u * 0.11);
    return 21 * smooth((this.r + 12 - Math.abs(u - this.line(t)) + rough) / 27);
  };
  private bridge(g: Carve, c: Crossing, f: Hearths, r: Roll, part: 'whole' | 'piers' | 'deck') {
    const [x, y, z] = c.center,
      { length, span: w } = c;
    const angle = Math.atan2(-c.sin, c.cos);
    const n = Math.ceil(length / (c.stone ? 17 : 8.3)),
      l = length / n;
    g.at(pose(x, y + 1.9, z, angle, 0, Math.atan(c.grade)), () => {
      for (const side of [-1, 1]) {
        if (part !== 'piers')
          g.block(
            0,
            -6.89,
            side * (w * 0.5 - 5),
            length,
            7,
            5.93,
            c.stone ? 0x70624e : 0x5e3d29,
            c.stone ? stone : wood,
            1.01,
          );
        if (part !== 'deck')
          for (const i of [-1, 1]) {
            const x = i * (length * 0.5 - 16);
            g.block(x, -14, side * (w * 0.5 - 6), 22, 22, 19, limestone, stone, 1.49);
            if (c.stone) {
              g.block(x, -1, side * w * 0.5, 18, 24, 13, 0x8d8272, stone, 1.54);
              g.block(x, 12, side * w * 0.5, 22, 5, 17, 0xb2a58f, stone, 1.43);
            } else {
              g.block(x, 1, side * (w * 0.5 - 2), 5.11, 38.01, 5.11, 0x72513e, wood, 0.62);
              g.block(x, 16, side * (w * 0.5 - 2), 5.47, 2.73, 5.44, 0x4f4136, metal, 0.17);
            }
          }
        if (!c.stone && part !== 'piers') {
          g.block(0, 13, side * (w * 0.5 - 2), length - 26, 3.26, 3.41, 0x8a623d, wood, 0.47);
          g.block(0, 5.71, side * (w * 0.5 - 2), length - 26, 2.41, 2.47, 0x714326, wood, 0.41);
          for (let i = -1; i <= 1; i++)
            g.block(i * length * 0.246, 1, side * (w * 0.5 - 2), 4.14, 32.06, 4.1, 0x68472e, wood, 0.71);
        }
      }
      if (part !== 'piers')
        for (let j = 0; j < n; j++) {
          const x = (j + 0.5) * l - length * 0.5;
          if (c.stone) {
            for (let k = 0; k < 3; k++)
              g.block(
                x,
                -4.24,
                ((k - 1) * w) / 3,
                l - 0.26,
                8.64,
                w / 3 - 0.14,
                tint(0xb6ab98, 0.83 + r() * 0.22),
                stone,
                0.94,
              );
            for (const side of [-1, 1])
              g.block(
                x,
                1.43,
                side * w * 0.5,
                l - 0.41,
                9,
                10.18,
                tint(0x9c907a, 0.86 + r() * 0.18),
                stone,
                0.86,
              );
          } else {
            g.block(
              x,
              -1.93,
              r() - 0.5,
              l - 0.31,
              4 + r() * 0.7,
              w + 2.43 + r() * 4,
              tint(0x865a37, 0.73 + r() * 0.51),
              wood,
              0.64,
            );
            for (const side of [-1, 1])
              g.cone(x, 0.12, side * (w * 0.5 - 6.32), 0.79, 0.42, 0.76, 0x4e4138, metal, 6);
          }
        }
      if (c.stone && part !== 'deck') lantern(g, 15 - length * 0.5, 21, -w * 0.5, f, 0.78);
    });
  }
  build(
    land: Surface,
    f: Hearths,
    from: number,
    to: number,
    allow: (x: number, z: number) => boolean = () => true,
    destructible = false,
  ) {
    const r = random(this.seed),
      v = land.world;
    this.foam = [];
    for (let base = from; base < to; base += 249) {
      v.fixed((g) => {
        for (let j = 0; j < 21; j++) {
          const z = base + (j * 249) / 21,
            d = z + 249 / 21;
          for (let i = 0; i < 5; i++) {
            const left = (i * 0.4 - 1) * (this.r + 24),
              right = left + 0.4 * (this.r + 24);
            const color = this.icy ? 0x799296 : i === 0 || i === 4 ? 0x486457 : 0x275359;
            const depth = this.icy ? -2.77 : waterLevel;
            g.face(
              this.at(left, z, depth),
              this.at(left, d, depth),
              this.at(right, d, depth),
              this.at(right, z, depth),
              color,
              water,
              [0, 1, 0],
            );
          }
        }
        for (let i = 0; i < 58; i++) {
          const side = i % 2 ? 1 : -1;
          const z = base + r() * 249,
            d = side * (this.r + 26 * r() - 4);
          const [x, y, q] = this.at(d, z);
          if (this.crossings.some((c) => this.deck(c, x, q) > 0.02)) continue;
          if (!allow(x, q)) continue;
          const size = 2.74 + r() ** 2 * 10.71;
          g.atPoint(x, y - 4.24, q, r() * turn, () => {
            outcrop(
              g,
              r,
              size,
              size * (0.64 + r() * 0.84),
              size * 1.21,
              tint(0x817c70, 0.62 + r() * 0.43),
              0,
              this.icy,
            );
            if (d * side > this.r + 4 && r() < 0.52)
              g.atPoint(0, 3.75, 0, 0, () => scrub(g, r, 6.56 + r() * 7.12, this.icy ? 0x8a6544 : 0x627336));
            if (r() < 0.23) rubble(g, r, 6, 13, 16);
          });
          land.shade(x, q, 17, 15, 0.45);
          if (d * side < this.r && !this.icy) this.foam.push(this.at(d * 0.97, z, -2.51));
        }
      });
    }
    this.decks = [];
    for (const c of this.crossings) {
      v.fixed((g) => this.bridge(g, c, f, r, destructible ? 'piers' : 'whole'));
      if (destructible) {
        const mesh = v.fixed((g) => this.bridge(g, c, f, r, 'deck'));
        if (mesh) this.decks.push({ center: c.center, mesh });
      }
    }
  }
  // Spawn a single ring at touchdown. Leave it in the river when the
  // character moves on, so fast crossings leave a trail of footfalls.
  plant(v: World, walker: object, side: number, x: number, z: number, size: number, force: number) {
    if (this.icy || force < 0.15 || this.footprints.get(walker) === side) return;
    this.footprints.set(walker, side);
    const t = this.swap ? x : z;
    if (!this.near(x, z, 0) || this.height(t) + waterLevel - v.groundY(x, z) < 0.22) return;
    if (this.wakes.length < 112) this.wakes.push({ x, z, time: v.time, size, force });
  }
  private ripples(v: World) {
    let n = 0;
    for (const wake of this.wakes) {
      const { x, z, time, size, force } = wake;
      const dt = v.time - time;
      if (dt < 0 || dt > 0.57) continue;
      this.wakes[n++] = wake;
      const y = this.height(this.swap ? x : z) + waterLevel + 1.04;
      if (!v.visible(x, y, z, 24)) continue;
      const f = dt / 0.57;
      const k = (1 - f) ** 2 * force;
      const radius = size * (4 + 22 * (1 - (1 - f) ** 1.6));
      const u = this.swap ? dt * 6 : 0,
        w = this.swap ? 0 : dt * 6;
      v.dust.add(x + u, y, z + w, radius, radius * 0.94, 0xd4f9ff, 0.76 * k, 0.65 + 0.22 * f, 0, true);
      v.dust.add(x + u, y + 0.04, z + w, radius * 0.82, radius * 0.78, 0xaff9ff, 0.33 * k, -1.6, 0, true);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + x + z;
        const rise = dt / (0.177 + 0.031 * j);
        if (rise > 1) continue;
        const width = size * (0.86 + 0.26 * (j % 2));
        const distance = size * (2 + rise * (4 + j * 2));
        v.dust.add(
          x + Math.cos(a) * distance,
          y + size * force * rise * (1 - rise) * (12 + 7 * j),
          z + Math.sin(a) * distance,
          width,
          width * (1.86 - rise),
          0xe0f8ff,
          0.94 * force * (1 - rise * rise),
          -0.45,
          Math.cos(a) * 0.65,
        );
      }
    }
    this.wakes.length = n;
  }
  animate(v: World) {
    if (!this.icy && v.time > 0) {
      v.brook = this;
      this.ripples(v);
    } else if (this.wakes.length) this.wakes.length = 0;
    let i = 0;
    for (const [x, y, z] of this.foam) {
      const t = (v.time * 0.74 + i++ * 0.286) % 1;
      if (!v.visible(x, y, z, 16)) continue;
      const k = Math.sin(Math.PI * t);
      v.dust.add(
        x + (this.swap ? 14 * t : 0),
        y,
        z + (this.swap ? 0 : 14 * t),
        3 + 3 * t,
        2,
        0xd8d2ac,
        k * 0.67,
        -1.6,
        t,
        true,
      );
    }
  }
}
