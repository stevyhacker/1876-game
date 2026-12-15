import { clamp, mod, random, smooth, TAU } from '../../src/math.ts';
import { poly } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { stroke, box } from '../../v2/src/stone.ts';
import type { Route } from './courses.ts';
import { EDGE, LANE } from './courses.ts';
import type { Rider } from './race.ts';
import { paints } from './scenery.ts';

export const far = 152;
export type Section = { x: number; y: number; q: number; unit: number; at: number };
export class Lens {
  track: Route;
  w: number;
  h: number;
  foot: number;
  horizon: number;
  // q is metres to screen pixels, unit is the illustration scale at ground level.
  q: number;
  unit: number;
  follow: number;
  pos = 0;
  side = 0;
  heading = 0;
  elev = 0;
  offset = 0;
  shift = 0;
  camera = 0;
  delta = 0;
  constructor(track: Route, w: number, h: number, statusTop: number) {
    this.track = track;
    this.w = w;
    this.h = h;
    const wide = smooth((w / h - 0.67) / 0.7);
    // Preserve space for the readout even on short screens and notched phones.
    this.foot = Math.min(h * (0.759 + 0.061 * wide), Math.max(0.64 * h, statusTop - 0.042 * h));
    this.horizon = h * (0.306 + 0.012 * wide);
    this.q = Math.max(Math.min(w * 0.123, h * 0.143), Math.min(h * 0.12, w * 0.07));
    this.unit = clamp(Math.min(h * 0.00155, w * 0.00186), 0.41, 3.5);
    this.follow = 9.9 - 1.75 * wide;
  }
  move(p: Rider, cameraX: number, shake: boolean, t: number) {
    const z = (this.pos = p.d);
    this.heading = (this.track.bend(z + 9) - this.track.bend(z - 4)) / 13;
    this.elev = this.track.rise(z);
    this.offset = this.track.bend(z);
    const thin = clamp((1.38 - this.w / this.h) / 0.94);
    this.side = cameraX * (0.5 + thin * 0.21);
    this.camera = this.w * 0.5;
    this.shift = shake
      ? Math.sin(p.stride * TAU - 0.8) * 0.00265 * this.h * clamp(p.speed / 12) +
        p.landed * Math.sin(p.landed * 12) * 0.027 * this.h +
        p.rattle * this.h * 0.008 * Math.sin(t * 37)
      : 0;
    this.delta = (this.track.rise(z + 12) - this.elev) * this.h * 0.021;
  }
  project(at: number): Section {
    const dz = at - this.pos;
    const s = this.follow / Math.max(this.follow * 0.35, this.follow + dz);
    const vertical = this.track.rise(at) - this.elev;
    const lateral = this.track.bend(at) - this.offset - this.heading * dz;
    const bend = this.w * 0.44 * Math.tanh((lateral * this.q * s) / (this.w * 0.44));
    const x = this.camera + bend - this.side * this.q * s;
    const y =
      this.horizon +
      (this.foot - this.horizon - vertical * this.h * 0.036 + this.shift) * s -
      this.delta * (1 - s);
    return { x, y, q: this.q * s, unit: this.unit * s, at };
  }
}

function strip(c: Pen, a: Section, b: Section, x: number, x2: number, color: string, bx = x, bx2 = x2) {
  poly(c, color, [a.x + a.q * x, a.y, a.x + a.q * x2, a.y, b.x + b.q * bx2, b.y, b.x + b.q * bx, b.y]);
}
type Pigment = (typeof paints)[number];
const mess = Array.from({ length: 137 }, (_, i) => {
  const r = random(i * 578 + 1);
  return Array.from({ length: 22 }, () => r());
});
function planks(c: Pen, a: Section, b: Section, p: Pigment, w: number, seed: number[]) {
  const dark = p === paints[2];
  box(c, dark ? '#153042' : '#2c676e', 0, a.y - 0.7, w, b.y - a.y + 1.5);
  for (let j = 0; j < 6; j++) {
    const x = seed[j + 8] * w;
    poly(c, j % 3 ? '#78b5b587' : '#fff0bb9c', [
      x,
      a.y,
      x + a.q * 1.6,
      a.y + 0.02 * a.q,
      x + 3 * a.q,
      b.y,
      x + a.q * 1.08,
      a.y + 0.07 * a.q,
    ]);
  }
  strip(c, a, b, -EDGE, EDGE, dark ? '#584446' : seed[0] > 0.36 ? '#935132' : '#a36239');
  strip(c, a, b, -EDGE, EDGE, '#332430', -EDGE, EDGE);
  const half = { ...b, x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, q: (a.q + b.q) * 0.5 };
  for (const [u, v] of [
    [a, half],
    [half, b],
  ]) {
    strip(
      c,
      u,
      { ...v, y: v.y - 0.052 * b.q },
      -EDGE,
      EDGE,
      dark ? '#584446' : seed[2] > 0.36 ? '#955538' : '#a36239',
    );
    stroke(c, dark ? '#b98c67' : '#efa65c', b.q * 0.026, [
      v.x - v.q * EDGE,
      v.y - b.q * 0.06,
      v.x + v.q * EDGE,
      v.y - b.q * 0.06,
    ]);
    for (const side of [-1, 1]) {
      const dx = side * 5.15;
      strip(c, u, v, dx - 0.32, dx + 0.32, '#482c25');
      strip(c, u, v, dx - 0.2, dx + 0.2, dark ? '#775147' : '#b06b3c');
      strip(c, u, v, dx - 0.18, dx - 0.11, p.hot);
    }
  }
}
function trail(c: Pen, a: Section, b: Section, pi: number, idx: number, w: number) {
  const p = paints[pi],
    seed = mess[mod(idx, mess.length)],
    prev = mess[mod(idx + 1, mess.length)];
  const near = b.q > 8;
  box(c, p.field, 0, a.y, w, b.y - a.y);
  const bank = EDGE + 0.29;
  if (near) {
    for (const s of [-1, 1]) {
      const x = bank * s;
      strip(c, a, b, x, x + s * (2.3 + prev[3]), p.shade, x, x + s * (2.3 + seed[3]));
      strip(c, a, b, x, x + s * (0.3 + prev[1]), p.light, x, x + s * (0.3 + seed[1]));
      const dx = x + s * (prev[5] * 4 + 3);
      strip(c, a, b, dx, dx + 2.24, p.shade, x + 5 * s, x + 7 * s);
    }
  }
  strip(
    c,
    a,
    b,
    -bank - prev[0] * 0.39,
    bank + prev[4] * 0.39,
    p.cold,
    -bank - seed[0] * 0.39,
    bank + seed[4] * 0.39,
  );
  strip(c, a, b, -EDGE - 0.3 * prev[6], EDGE + 0.3 * prev[2], p.road, -EDGE - 0.3 * seed[6], EDGE + 0.3 * seed[2]);
  strip(
    c,
    a,
    b,
    -EDGE + prev[1] * 0.35,
    EDGE - prev[5] * 0.35,
    p.sand,
    -EDGE + seed[1] * 0.35,
    EDGE - seed[5] * 0.35,
  );
  if (!near) return;
  // Long, broken ruts and wheel marks follow the road's perspective.
  c.globalAlpha = 0.36;
  for (let j = 0; j < 5; j++) {
    const pos = (j - 2) * LANE;
    const line = pos - 0.64 + 0.075 * Math.sin(idx * 0.135);
    const start = prev[j + 3] * 0.17,
      end = seed[j + 3] * 0.17;
    strip(c, a, b, line + start, line + start + 0.29, p.road, line + end, line + end + 0.29);
    strip(c, a, b, line + 0.86 - start, line + 1.12 - start, p.hot, line + 0.86 - end, line + 1.12 - end);
    if (seed[j] > 0.47) strip(c, a, b, line + end, line + end + 0.066, p.rut, line + start, line + start + 0.051);
  }
  c.globalAlpha = 0.65;
  for (let j = 0; j < 7; j++) {
    const tx = (seed[j + 2] - 0.5) * 11;
    const x = a.x + tx * a.q,
      t = seed[j + 11];
    const y = a.y + t * (b.y - a.y);
    const size = seed[j + 14] * 0.26;
    poly(c, j % 3 ? p.road : p.hot, [
      x,
      y,
      x + size * a.q,
      y - size * a.q * 0.16,
      b.x + (tx + size * 0.6) * b.q,
      b.y,
      b.x + tx * b.q,
      b.y,
    ]);
    if (seed[j] < 0.56) {
      const off = (seed[j + 7] - 0.5) * 9.63;
      const px = b.x + b.q * off,
        py = b.y - b.q * 0.044;
      poly(c, p.rut, [
        px,
        py,
        px + 0.071 * b.q,
        py - 0.04 * b.q,
        px + 0.14 * b.q,
        py + 0.02 * b.q,
        px + 0.075 * b.q,
        py + 0.04 * b.q,
      ]);
    }
  }
  c.globalAlpha = 1;
}

export function ground(c: Pen, lens: Lens) {
  const { track, w, h, pos } = lens;
  const p = paints[track.index];
  // Anchor material samples to whole metres so their edges never crawl.
  const end = Math.floor(pos + far);
  const ratio = c.getTransform().a;
  let a = lens.project(end);
  a.y = Math.round(a.y * ratio) / ratio;
  box(c, p.field, 0, a.y - 1, w, h - a.y + 1);
  for (let i = end - 1; i >= Math.floor(pos) - 6; i--) {
    if ((i - pos > 53 && i % 4 !== 0) || (i - pos > 26 && i % 2 !== 0)) continue;
    const b = lens.project(i);
    b.y = Math.round(b.y * ratio) / ratio;
    if (b.y === a.y) continue;
    if (b.y < a.y - 1) {
      a = b;
      continue;
    }
    if (track.bridges.some(([start, finish]) => i >= start && i < finish))
      planks(c, a, b, p, w, mess[mod(i, mess.length)]);
    else trail(c, a, b, track.index, i, w);
    a = b;
    if (b.y > h + 26) break;
  }
  // Haze in the distance, cast shade along the near edge.
  const g = c.createLinearGradient(0, h * 0.355, 0, h * 0.6);
  const haze = track.index === 2 ? '#6f8ead' : '#ffdc93';
  g.addColorStop(0, haze + '59');
  g.addColorStop(1, haze + '00');
  c.fillStyle = g;
  c.fillRect(0, h * 0.355, w, h * 0.25);
  const t = track.length;
  for (const at of [0, t]) {
    if (at < pos - 5 || at > pos + far) continue;
    for (let j = 0; j < 2; j++) {
      const u = lens.project(at + 0.5 - j * 0.5),
        v = lens.project(at - j * 0.5);
      for (let i = 0; i < 20; i++) {
        const x = -EDGE + (2 * EDGE * i) / 20;
        strip(c, u, v, x, x + (2 * EDGE) / 20, (j + i) % 2 ? '#272634' : '#ffedc2');
      }
    }
  }
}
export function bridgeRail(c: Pen, lens: Lens, at: number) {
  const a = lens.project(at),
    b = lens.project(at + 1);
  for (const side of [-1, 1]) {
    const x = a.x + 5.33 * side * a.q,
      other = b.x + 5.33 * side * b.q;
    for (const height of [0.36, 0.82]) {
      stroke(c, '#281d24', a.q * 0.182, [x, a.y - height * a.q, other, b.y - height * b.q]);
      stroke(c, '#ad6037', a.q * 0.122, [x, a.y - height * a.q, other, b.y - height * b.q]);
      stroke(c, '#ffb463', a.q * 0.036, [x, a.y - (height + 0.058) * a.q, other, b.y - (height + 0.058) * b.q]);
    }
    if (at % 2 === 0) {
      box(c, '#362731', x - 0.1 * a.q, a.y - 1.05 * a.q, 0.2 * a.q, 1.14 * a.q);
      box(c, '#d99552', x - 0.098 * a.q, a.y - 1.05 * a.q, 0.06 * a.q, 1.02 * a.q);
    }
  }
}
