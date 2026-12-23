import { Brush, Finish, TAU, choose, clamp, mix, smooth, seed, tint, rgb, P, type V } from './geometry.ts';
import type { Point } from '../../v6/src/year.ts';
import type { Estate } from '../../pc/katun/estate.ts';
import type { Ink } from './ink.ts';

export const SCALE = 0.064;
export const X = (p: Point) => (p.x - 500) * SCALE;
export const Z = (p: Point) => (p.y - 320) * SCALE;
export const point = (x: number, z: number): Point => ({
  x: Math.round(x / SCALE + 500),
  y: Math.round(z / SCALE + 320),
});
export const river = (z: number) => 36.6 + Math.sin(0.161 * z) * 1.5 + Math.cos(0.31 * z) * 1.27;
export const bridgeZ = 4.5;
export const water = -0.47;
const axis = 38,
  approach = 4.65,
  fade = 7.5;
const bend = { long: 0.16, short: 0.46, rise: 3.35, ripple: 0.49 };
const riverBend = (x: number) =>
  Math.sin((x - axis) * bend.long) * bend.rise + Math.sin((x - axis) * bend.short) * bend.ripple;
// Straighten both approaches. The planks span 9.04 m and the dirt path must
// line up with the gap in the rails at each end, even on the far bank.
export const trail = (x: number) =>
  bridgeZ + riverBend(x) * smooth((Math.abs(x - river(bridgeZ)) - approach) / fade);

// The GPU paints directly onto the ground. Share the centreline with the
// software mesh, the terrain shelf and the visitors' path to the bridge.
export const pathDistance = `
float distanceToRoad(vec2 point) {
  float x=point.x-${axis}.;
  float bank=abs(point.x-${river(bridgeZ)});
  float bend=sin(x*${bend.long})*${bend.rise}+sin(x*${bend.short})*${bend.ripple};
  return point.y-${bridgeZ}-bend*smoothstep(${approach},${approach + fade},bank);
}`;

export type Hit = { x: number; z: number; rx: number; rz: number; y: number; i?: number; box?: boolean };
export function land(season = 0, region = 0, cover = false) {
  const winter = season === 3,
    autumn = season === 2,
    summer = season === 1;
  const green = [0x5d9c50, 0x92a948, 0xd68937, 0xe0ecf4][season];
  const moss = [0x216246, 0x376944, 0x7d4831, 0x86a6c4][season];
  const light = [0xb2ca5c, 0xe7c45c, 0xffbe4c, 0xfff8ee][season];
  const shade = region === 1 ? 0x205365 : region === 2 ? 0x145749 : 0x295555;
  const hues = [winter ? 0xe0ece2 : green, winter ? 0x8a998b : autumn ? 0x85492a : shade, light];
  const rand = seed(9716 + region * 16341 + (summer ? 835 : 0));
  const hits: Hit[] = [];
  function y(x: number, z: number) {
    const { sin, cos, abs, max } = Math;
    const g =
      sin(x * 0.23 + z * 0.09) * 0.13 +
      cos(z * 0.31) * 0.068 +
      0.083 * sin(z * 0.21 - x * 0.11) +
      sin(x * 0.16 + z * 0.23) * 0.044;
    const edge = max(0, abs(x) - 32, abs(z) - 21);
    const hill =
      0.5 + sin(x * 0.13 + region * 3) * 0.33 + cos(z * 0.19) * 0.23 + 0.12 * cos(0.23 * x - 0.28 * z);
    let h =
      g + smooth(edge / 30) * (3.45 + hill * 6.8 + sin(0.32 * x + z * 0.073) * 1.07) + smooth(edge / 55) * 4;
    if (cover)
      h = mix(
        h,
        0.051 * sin(x * 1.42) * cos(z * 0.63) - smooth(-z / 6) * 1.4,
        1 - smooth((Math.hypot(x, z) - 2.2) / 10),
      );
    if (cover) h -= smooth((-z - 8) / 18) * 11.3;
    else {
      // Cut a shelf into the far bank so the road can meet the bridge deck.
      const path = 1 - smooth((abs(z - trail(x)) - 1.61) / 3.52);
      const edgeRamp = smooth((abs(x) - 26) / 5);
      const rise = smooth((x < 0 ? -x - 32 : x - 42) / 21);
      h = mix(h, 0.098 + rise * 5.65, edgeRamp * path);
    }
    const stream = abs(x - river(z));
    if (stream < 5.3) {
      h = mix(-0.92, mix(-0.13, h, smooth((stream - 2.4) / 2.9)), smooth((stream - 1.35) / 1.1));
    }
    return h;
  }
  function walkY(x: number, z: number) {
    if (onBridge(x, z)) return Math.max(y(x, z), 0.21 + 0.25 * Math.cos((x - river(bridgeZ)) * 0.384));
    return y(x, z);
  }
  return {
    region,
    season,
    summer,
    winter,
    autumn,
    cover,
    green,
    moss,
    light,
    shade,
    hues,
    rand,
    hits,
    y,
    walkY,
  };
}
export type Land = ReturnType<typeof land>;
export const onBridge = (x: number, z: number) =>
  Math.abs(z - bridgeZ) < 1.13 && Math.abs(x - river(bridgeZ)) < 4.65;
export const estateLand = (s: Estate) => land(s.season, s.region);

export function pine(b: Brush, x: number, y: number, z: number, h: number, l: Land, lod = 0, detail = true) {
  const r = l.rand;
  const col = choose([0x16645b, 0x0e5c55, 0x2b8062, 0x41773b, 0x1b6969, 0x16615c, 0x0e4754], r);
  const layers = lod === 2 ? 2 : lod ? 3 : 5;
  const rad = h * (0.135 + r() * 0.095);
  const lean = r() * 0.082 - 0.041;
  const prev = b.finish;
  b.finish = Finish.post;
  b.rod(
    [x, y - h * 0.07, z],
    [x + h * lean * 0.87, y + h * 0.934, z],
    h * 0.032,
    h * 0.008,
    0x4c3021,
    lod === 2 ? 3 : 5,
  );
  b.finish = Finish.needles;
  const n = lod === 2 ? 4 : lod ? 5 : 7;
  for (let j = 0; j < layers; j++) {
    const u = j / layers,
      k = rad * (1 - u * 0.74),
      a = y + h * (0.14 + u * 0.78),
      dh = j === layers - 1 ? y + h - a : h * (lod === 2 ? 0.59 : lod ? 0.45 : 0.31);
    const ox = x + (a - y) * lean,
      p = r() * 0.3,
      c = tint(col, u * 0.17 - 0.06 + r() * 0.069);
    const ring = b.ring(a, k, k, ox, z, p, n);
    // Keep the same crown samples at all quality settings. The placement
    // generator also determines obstacles, so refinements must never advance it.
    for (const v of ring) {
      v[1] += (r() - 0.41) * dh * 0.28;
      v[0] += (r() - 0.5) * k * 0.36;
      v[2] += (r() - 0.5) * k * 0.36;
    }
    const shadow = rgb(0x0c2435, c, 0.38),
      frost = l.winter ? 0xebf2fd : tint(c, 0.24);
    const crown: V = [ox + lean * dh, a + dh, z];
    const heart: V[] = ring.map(([vx, vy, vz]) => [
      mix(ox, vx, 0.697),
      mix(a, vy, 0.61) + dh * 0.092,
      mix(z, vz, 0.697),
    ]);
    for (let i = 0; i < n; i++) {
      b.tri(heart[i], heart[(i + 1) % n], crown, shadow, shadow, frost);
      // Broad, overlapping fans under the leader. The ridge rises away from
      // the trunk, folds down under its weight and breaks into forked tips.
      const [tx, ty, tz] = ring[i];
      const nx = (tx - ox) / k,
        nz = (tz - z) / k;
      const reach = lod ? 1 : 0.94 + r() * 0.18;
      const color = lod ? c : tint(c, r() * 0.15 - 0.074);
      const count = !detail ? 1 : lod === 2 ? 2 : lod ? 3 : 4;
      for (let f = 0; f < count; f++) {
        const v = f / count,
          twist = (TAU * v) / n,
          dx = Math.cos(twist) * nx + Math.sin(twist) * nz,
          dz = Math.cos(twist) * nz - Math.sin(twist) * nx;
        const w = Math.sin(i * 11.7 + f * 13.17 + j * 7.52 + p * 44);
        const length = k * reach * (1.03 + w * 0.16 - v * 0.25);
        const width = (detail ? 3.41 / (count * n) : 0.6) * length;
        const base = mix(ty, a, v) + dh * (v * 0.38 + 0.036 * w);
        const pt = (d: number, side: number, t: number): V => [
          ox + length * d * dx + width * side * dz + lean * dh * t,
          base + dh * t,
          z + length * d * dz - width * side * dx,
        ];
        const high = pt(0.04, 0, 0.77 - v * 0.22);
        const spine = pt(0.68, w * 0.16, 0.266);
        const left = pt(0.74, -1, 0.025 + w * 0.046);
        const right = pt(0.79, 0.94, 0.06 - w * 0.065);
        const tip = pt(1.05, w * 0.13, 0.044 + w * 0.066);
        const topDye = l.winter ? rgb(0x8ca5c3, frost, 0.73 + w * 0.18) : tint(color, 0.13 + w * 0.092);
        const underside = rgb(shadow, color, 0.36);
        const middle = l.winter ? 0xa9bccc : color;
        b.tri(high, left, spine, underside, underside, topDye);
        b.tri(high, right, spine, underside, middle, topDye);
        b.tri(spine, left, tip, topDye, underside, middle);
        b.tri(spine, right, tip, topDye, middle, frost);
        if (!detail) continue;
        if (lod === 2) {
          b.tri(left, right, tip, shadow, underside, middle);
          continue;
        }
        const root = pt(0.12, 0, 0.074);
        b.tri(root, left, tip, shadow, shadow, color);
        b.tri(root, right, tip, shadow, shadow, color);
        for (const s of [-1, 1]) {
          const spur = pt(0.959 + w * s * 0.09, s * 0.73, -0.036 - w * 0.074);
          b.tri(spine, s < 0 ? left : right, spur, topDye, underside, middle);
          b.tri(spine, tip, spur, topDye, middle, topDye);
          if (!lod || (lod === 1 && f === 0)) {
            const spray = pt(0.75, s * (1.29 + 0.21 * w), 0.06 + w * 0.08);
            b.tri(pt(0.35, 0, 0.51), spine, spray, color, topDye, middle);
            b.tri(spine, spur, spray, frost, underside, middle);
          }
        }
      }
    }
  }
  b.finish = prev;
}
export function beech(b: Brush, x: number, y: number, z: number, h: number, l: Land, fruit = false, lod = 0) {
  const r = l.rand;
  const col = l.winter
    ? 0x9b8d7e
    : l.autumn
      ? choose([0xae4318, 0xdb7220, 0xdba728], r)
      : choose([0x779325, 0x4e722d, 0x92a32b, 0x62782c], r);
  const leaf = seed((x * 15671 + z * 8951 + h * 3217) | 0);
  const prev = b.finish;
  b.finish = Finish.post;
  const at = [x, y + h * 0.41, z] as V;
  b.rod([x, y - 0.17, z], [x, y + h * 0.79, z], h * 0.071, h * 0.035, P.bark, lod ? 4 : 7);
  for (let i = 0; i < (lod ? 3 : 6); i++) {
    const a = 2.4 * i + 0.15,
      k = h * (i ? 0.19 : 0.01),
      q: V = [x + k * Math.cos(a), y + h * (i ? 0.61 + r() * 0.19 : 0.87), z + k * Math.sin(a)];
    b.finish = Finish.post;
    b.rod(at, q, h * 0.037, h * 0.014, P.bark, 5);
    const rr = h * (0.165 + r() * 0.073);
    b.finish = Finish.needles;
    b.oval(...q, rr, rr * 0.92, rr, tint(col, r() * 0.19 - 0.17), lod ? 5 : 7, lod ? 2 : 3, 0.27, r);
    for (let j = 0; j < (lod ? 3 : 7); j++) {
      const ang = j * 2.4 + a;
      const dx = Math.sin(ang),
        dz = Math.cos(ang);
      const size = rr * (0.47 + 0.27 * leaf());
      const high = 0.47 - 0.82 * leaf();
      const foliage = l.winter
        ? rgb(0x9faabb, 0xf5f1ee, high + 0.43)
        : tint(col, high * 0.48 - leaf() * 0.14);
      b.oval(
        q[0] + dx * rr * 0.67,
        q[1] + rr * high,
        q[2] + dz * rr * 0.67,
        size * 1.23,
        size * 0.87,
        size,
        foliage,
        lod ? 5 : 7,
        3,
        0.32,
        leaf,
      );
    }
    if (l.winter)
      b.oval(q[0], q[1] + rr * 0.56, q[2], rr * 0.92, rr * 0.53, rr * 0.88, 0xeee7d0, 5, 3, 0.34, r);
    b.finish = Finish.plain;
    if (fruit && !l.winter)
      for (let j = 0; j < 7; j++) {
        const ang = j * 2.38,
          w = rr * (0.81 + r() * 0.15);
        b.oval(
          q[0] + w * Math.cos(ang),
          q[1] + rr * (r() - 0.65),
          q[2] + w * Math.sin(ang),
          0.083,
          0.076,
          0.08,
          l.season === 0 ? 0xffe2d0 : 0xcf3817,
          5,
          2,
        );
      }
  }
  b.finish = prev;
}

export function rock(
  b: Brush,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  l: Land,
  detail = 0,
) {
  const r = l.rand;
  const prev = b.finish;
  b.finish = Finish.karst;
  const col = choose([0x8c8270, 0xb3a284, 0xb8a886, 0xa09077, 0xd5bc90, 0x838373], r);
  const n = detail ? 6 : 5;
  const low = b.ring(y - h * 0.16, w, d, x, z, r() * 0.27, n);
  const mid = b.ring(y + h * 0.51, w * 0.84, d * 0.91, x + w * 0.01, z - d * 0.034, 0.031, n);
  const top = b.ring(
    y + h * 0.92,
    w * 0.53,
    d * 0.47,
    x + w * (r() - 0.61) * 0.56,
    z + d * (r() - 0.52) * 0.61,
    0.074,
    n,
  );
  for (let i = 0; i < n; i++) {
    mid[i][1] += h * (r() - 0.5) * 0.41;
    top[i][1] += h * (r() - 0.5) * 0.25;
  }
  const ridge = top.map(([px, py, pz], i): V => [
    mix(mid[i][0], px, 0.71),
    mix(mid[i][1], py, 0.83),
    mix(mid[i][2], pz, 0.71),
  ]);
  b.surface([low, mid, ridge, top], (band, i, upper) =>
    tint(col, [-0.38, -0.135, 0.027, 0.17][band + Number(upper)] + (i % 3) * 0.024),
  );
  b.cap(top, l.winter ? 0xf6f2d8 : tint(col, 0.32));
  if (detail) {
    for (let i = 0; i < n; i++)
      if (r() > 0.3)
        b.tri(
          top[i],
          mid[i],
          top[(i + 1) % n].map((a, j) => mix(top[i][j], a, 0.23) + (j === 1 ? 0.006 : 0)) as V,
          tint(col, 0.51),
        );
  }
  b.finish = prev;
}

function mountains(ink: Ink, l: Land) {
  // Build three complete rings of ridgelines. Their valleys line up across adjacent
  // wedges but there is no painted backdrop, even when looking back across the river.
  const b = new Brush(),
    r = seed(3651 + l.region * 171 + (l.summer ? 8845 : 0));
  for (let belt = 0; belt < 3; belt++) {
    const n = (ink.software ? 128 : 334) + belt * 36,
      d = 94 + belt * 53,
      peak = [17, 45, 67][belt];
    const lines: V[][] = [];
    const colors: number[][] = [];
    for (let j = 0; j < n; j++) {
      const theta = (TAU * j) / n;
      const bias = l.region === 1 ? 1.16 : l.region === 2 ? 0.83 : 1;
      const c =
        0.54 +
        0.34 * Math.sin(theta * 7.0 + 0.5 + belt * 1.73) +
        0.21 * Math.cos(theta * 13.0 + 1.9) +
        0.18 * Math.sin(theta * 31 + belt + 0.65) +
        0.044 * r() +
        0.067 * Math.sin(theta * 49 + 7.32) +
        0.081 * Math.cos(theta * 21);
      let p = peak * (0.52 + c * 0.58) * bias;
      if (belt === 0) p = 6 + Math.abs(c) * 11;
      if (!l.cover) p *= 0.821 + Math.abs(Math.sin(theta * 0.47)) * 0.086;
      if (l.cover && Math.cos(theta) > 0.1)
        p *= (0.37 + smooth((Math.sin(theta) + 0.259) * 5.6) * 0.4) * (0.68 + r() * 0.44);
      const spoke: V[] = [],
        hue: number[] = [];
      const dark = belt === 0 ? 0x0f4554 : belt === 1 ? 0x183766 : 0x435e8b;
      const middle = belt ? choose([0x52699a, 0x6f86ae, 0x725f86, 0x69779e, 0x849dbc], r) : 0x3d7368;
      const heat = r();
      for (let k = 0; k <= 7; k++) {
        const u = k / 7;
        const a = theta + (r() - 0.47) * 0.009 + Math.sin(theta * 11) * 0.015 * u;
        const h = mix(-5, p, u) + Math.sin(Math.PI * u) * (r() - 0.5) * 7;
        const dist =
          d +
          (u - 0.92) * 32 +
          heat * 3.7 +
          Math.sin(a * 9) * 9 +
          Math.sin(theta * 24 + 3 * u) * 3.4 +
          (r() - 0.5) * 2.1;
        spoke.push([Math.sin(a) * dist, h, -Math.cos(a) * dist]);
        const snowline = (0.755 + (r() - 0.5) * 0.24) * (l.winter ? 0.65 : l.summer ? 1.07 : 1);
        const snow = belt && h > peak * snowline * bias * (l.cover ? 0.562 : 0.914);
        hue.push(
          snow ? choose([0xffeede, 0xfefbfa, 0xd7e0f4], r) : rgb(dark, middle, smooth((u - 0.31) * 1.51)),
        );
      }
      lines.push(spoke);
      colors.push(hue);
    }
    for (let j = 0; j < n; j++) {
      const a = lines[j],
        c = lines[(j + 1) % n],
        h = colors[j],
        q = colors[(j + 1) % n];
      for (let k = 0; k < 7; k++) {
        b.tri(a[k], c[k], c[k + 1], h[k], q[k], q[k + 1]);
        b.tri(a[k], a[k + 1], c[k + 1], h[k], h[k + 1], q[k + 1]);
        if (belt && k > 2 && (h[k + 1] > 0xdfdfbe || q[k + 1] > 0xdfdfbe)) {
          const at = (v: V, w: V, n: number): V => [
            mix(v[0], w[0], n) * 0.997,
            mix(v[1], w[1], n) + 0.074,
            mix(v[2], w[2], n) * 0.997,
          ];
          b.tri(
            at(a[k + 1], c[k + 1], 0.004),
            at(a[k + 1], c[k + 1], 0.31),
            at(a[k], c[k + 1], 0.14),
            0xf4edd8,
            0xf0eee0,
            0xbec4bc,
          );
        }
      }
    }
  }
  b.mesh(ink.env, ink.mat.mountain);
}

export function flower(b: Brush, x: number, y: number, z: number, size: number, l: Land, fine = false) {
  const r = l.rand,
    col = choose([0xffc338, 0xfff9ec, 0xab90ff, 0xfff4e5, 0xfb2834, 0xf76934, 0xfeba2a, 0x7388eb], r);
  const dx = size * (r() - 0.5) * 0.61;
  const p: V = [x + dx, y + size, z];
  b.tri([x - 0.012, y - 0.03, z], [x + 0.012, y - 0.03, z], p, 0x247142, 0x318436, 0xa4d04a);
  const w = size * 0.231;
  for (const s of [-1, 1]) {
    const cy = y + size * (s === 1 ? 0.43 : 0.26);
    const x0 = x + (dx * (cy - y)) / size;
    b.tri(
      [x0, cy, z],
      [x0 + s * w, cy + w * 0.44, z + w * 0.47],
      [x0 + s * w * 1.47, cy + w * 1.8, z - w * 0.56],
      0x13643d,
      0x328741,
      0xbdd952,
    );
  }
  if (fine) {
    for (let j = 0; j < 5; j++) {
      const a = j * TAU * 0.2;
      b.oval(
        p[0] + w * 0.64 * Math.sin(a),
        p[1] - 0.007,
        p[2] + w * 0.64 * Math.cos(a),
        w * 0.54,
        w * 0.44,
        w * 0.5,
        col,
        4,
        2,
      );
    }
    b.oval(p[0], p[1] + 0.016, p[2], w * 0.51, w * 0.57, w * 0.53, 0xf59e21, 5, 2);
  } else {
    for (let j = 0; j < 4; j++) {
      const a = (j * TAU) / 4;
      const petal = (d: number): V => [
        p[0] + w * Math.cos(a + d),
        p[1] + w * 0.44,
        p[2] + w * Math.sin(a + d),
      ];
      b.tri(p, petal(-0.734), petal(0.734), 0xf5a824, col, col);
    }
    b.tri(
      [p[0] - 0.48 * w, p[1] + w * 0.58, p[2]],
      [p[0] + w * 0.52, p[1] + 0.63 * w, p[2]],
      [p[0], p[1] - w * 0.37, p[2]],
      col,
    );
  }
}
export function blades(
  b: Brush,
  x: number,
  y: number,
  z: number,
  h: number,
  l: Land,
  c = l.green,
  count = 4,
) {
  const r = l.rand;
  for (let i = 0; i < count; i++) {
    const a = r() * TAU,
      g = h * (0.61 + r() * 0.47),
      dx = Math.sin(a) * g * 0.54,
      dz = Math.cos(a) * g * 0.54;
    const w = g * 0.136,
      base: V = [x + dx * 0.48, y - g * 0.11, z + dz * 0.48];
    const tip: V = [x + dx * 1.87, y + g, z + dz * 1.82];
    const light = tint(c, 0.31 + r() * 0.15);
    const a1: V = [base[0] - w, base[1], base[2] + w * 0.632];
    const a2: V = [base[0] + w, base[1], base[2] - w * 0.632];
    if (g > 0.238) {
      const left: V = [x + dx * 0.77 - w * 0.58, y + g * 0.572, z + dz * 0.81 + w * 0.31];
      const right: V = [left[0] + w * 1.13, left[1], left[2] - w * 0.59];
      b.quad(a1, a2, right, left, tint(c, -0.25), tint(c, -0.177), c, c);
      b.tri(left, right, tip, c, c, light);
    } else b.tri(a1, a2, tip, tint(c, -0.16), c, light);
  }
}
// Split the leaf along the midrib. The two planes have different albedos,
// making even a small fan of leaves legible in the high farm camera.
export function rosette(b: Brush, x: number, y: number, z: number, h: number, col: number, n = 9) {
  for (let i = 0; i < n; i++) {
    const f = (i + 1) / n;
    const a = i * 2.4 + x + z;
    const dx = Math.sin(a),
      dz = Math.cos(a);
    const reach = (0.46 + 0.71 * f) * h;
    const q = h * (1.25 - f * 0.74 + 0.12 * Math.sin(7.3 * i));
    const at = (t: number, s: number, u: number): V => [
      x + dx * reach * t + dz * h * s,
      y + q * u,
      z + dz * reach * t - dx * h * s,
    ];
    const base = at(0, 0, -0.21),
      mid = at(0.53, 0, 0.87),
      tip = at(1, -0.018, 1 - f * 0.45);
    const deep = tint(col, -0.49),
      edge = tint(col, 0.43 - 0.29 * f);
    for (const side of [-1, 1]) {
      const rim = at(0.57, 0.19 * side, 0.77);
      const leaf = tint(col, side * 0.091 - f * 0.14);
      b.tri(base, mid, rim, deep, leaf, col);
      b.tri(rim, mid, tip, col, leaf, edge);
    }
  }
}

type TileAt = (x: number, z: number) => Brush;
function meadow(l: Land, ground: Ink['ground'], leaf: TileAt, rocks: TileAt) {
  // An independent seed keeps decorative detail out of gameplay decisions.
  const r = seed(74176 + l.region * 419);
  const decor = { ...l, rand: r };
  const colors = [l.green, rgb(l.moss, l.green, 0.41), rgb(l.green, l.light, 0.45), l.moss];
  const plant = (x: number, z: number, size: number, riverbed: boolean) => {
    const y = l.y(x, z);
    if (y < water - 0.06) return;
    const b = leaf(x, z),
      c = choose(colors, r);
    if (!l.winter) {
      rosette(b, x, y - 0.013, z, size, c, 6 + Math.floor(4 * r()));
      for (let i = 0; i < (riverbed ? 4 : 2); i++) {
        const u = x + (r() - 0.5) * 0.82,
          v = z + (r() - 0.5) * 0.78;
        const a = l.y(u, v);
        blades(b, u, a - 0.02, v, size * (0.79 + r() * 0.77), decor, c, 6);
        if (!riverbed && r() < 0.58) flower(b, u, a, v, size * (1 + r() * 0.83), decor);
      }
    }
    if (riverbed && r() < 0.32) {
      for (let j = 0; j < 4; j++) {
        const x0 = x + r() * 0.23,
          z0 = z + r() * 0.26;
        const tip: V = [x0 + r() * 0.33, y + 0.48 + r() * 0.4, z0 - r() * 0.21];
        b.rod([x0, y - 0.187, z0], tip, 0.014, 0.012, 0x9ca952, 4);
        b.rod(
          tip,
          [tip[0] + 0.024, tip[1] + 0.16, tip[2] - 0.027],
          0.033,
          0.023,
          l.winter ? 0xc1ab8d : 0x874627,
          4,
        );
      }
    }
  };
  for (let i = 0; i < (l.cover ? 125 : 970); i++) {
    const x = (r() - 0.5) * (l.cover ? 21 : 87);
    const z = (r() - 0.5) * (l.cover ? 16 : 68);
    if (l.cover && Math.abs(x) < 2.4 && z > -1.45) continue;
    if (!l.cover && (Math.abs(x - river(z)) < 3.11 || Math.abs(trail(x) - z) < 1.68)) continue;
    const h = 0.116 + r() ** 2 * 0.193;
    plant(x, z, h, false);
    if (!l.winter && r() < 0.32) {
      const b = leaf(x, z);
      for (let j = 0; j < 7; j++) {
        const u = x + (r() - 0.5) * 0.93,
          v = z + (r() - 0.5) * 0.82;
        flower(b, u, l.y(u, v), v, 0.151 + r() * 0.26, decor);
      }
    }
  }
  if (l.cover) return;
  // Dense pockets of bilberry and fallen scree break up the high banks.
  // They are outside the building plots and never cross the sheep trail.
  for (let i = 0; i < 238; i++) {
    const z = (r() - 0.5) * 77;
    const x = (i % 2 ? 1 : -1) * (35.2 + r() * 19);
    const d = Math.abs(x - river(z));
    if (d < 3.9 || Math.abs(trail(x) - z) < 2.16) continue;
    const y = l.y(x, z);
    const b = rocks(x, z);
    const w = 0.27 + r() ** 2 * 0.925;
    rock(b, x, y - 0.202, z, w, w * (0.61 + r() * 0.59), w * 1.34, decor);
    ground?.pool(x, z, w * 1.58, w * 2, 0.79);
    if (l.winter) continue;
    for (let j = 0; j < 3; j++) {
      const a = x + (r() - 0.5) * 1.83,
        u = z + (r() - 0.5) * 2.83,
        sz = 0.19 + r() * 0.34;
      const foliage = leaf(a, u);
      foliage.finish = Finish.needles;
      foliage.oval(a, l.y(a, u) + 0.037, u, sz * 1.53, sz, sz * 1.22, choose(colors, r), 7, 4, 0.49, r);
      foliage.finish = Finish.plain;
      ground?.pool(a, u, sz * 2.14, sz * 2.18, 0.71);
    }
  }
  for (const s of [-1, 1]) {
    for (let z = -42; z < 43; z += 0.21 + r() * 0.53) {
      if (Math.abs(z - bridgeZ) < 1.49) continue;
      const x = river(z) + s * (1.96 + r() * 1.26);
      plant(x, z, 0.25 + r() * 0.34, true);
      if (r() > 0.27) continue;
      const w = 0.24 + r() * 0.39;
      const y = Math.max(l.y(x, z) - 0.087, water - 0.127);
      rock(rocks(x, z), x, y, z, w, w * 0.63, w * 1.34, decor);
      ground?.pool(x, z, w * 2, w * 2.1, 0.91);
    }
    // Limestone fragments are washed toward the verges and cluster
    // in the wheel ruts. Keep the middle clear for the flock.
    for (let x = -49; x < 54; x += 0.13 + r() * 0.52) {
      if (Math.abs(x - river(bridgeZ)) < 4.64) continue;
      const z = trail(x) + s * (0.81 + r() * 0.67);
      if (r() < 0.53) plant(x, z, 0.084 + r() ** 2 * 0.242, false);
      if (r() < 0.31) continue;
      const b = rocks(x, z);
      b.finish = Finish.limestone;
      for (let j = 0; j < 4; j++) {
        const u = x + r() * 0.46,
          v = z + s * (r() - 0.55) * 0.57;
        const w = (j ? 0.019 : 0.068) + r() ** 2 * 0.127;
        const c = choose([0x876a4b, 0xc0ac89, 0x85796d, 0xad9472, 0xd9bd90], r);
        b.oval(
          u,
          l.y(u, v) - 0.008,
          v,
          w,
          w * 0.38 + 0.012,
          w * (0.48 + r() * 0.59),
          l.winter ? rgb(c, 0xe9f1ff, 0.59) : c,
          5,
          3,
          0.4,
          r,
        );
        if (!j) ground?.pool(u, v, w * 2.38, w * 1.95, 0.42);
      }
    }
  }
}

export function landscape(ink: Ink, l: Land) {
  // Group scenic geometry for coarse frustum culling. Keep the software
  // renderer's tiles smaller as it projects every vertex in a visible batch.
  function tiles(cell: number) {
    if (!ink.software) cell *= 1.84;
    const batch = new Map<number, Brush>();
    return {
      at(x: number, z: number) {
        const key = Math.floor(x / cell) * 1000 + Math.floor(z / cell);
        let b = batch.get(key);
        if (!b) batch.set(key, (b = new Brush()));
        return b;
      },
      draw(group: typeof ink.env, mat: typeof ink.mat.earth) {
        for (const b of batch.values()) if (b.triangles) b.mesh(group, mat);
        batch.clear();
      },
    };
  }
  const r = l.rand,
    earth = tiles(12),
    bank = tiles(13),
    stream = new Brush(),
    forest = tiles(14),
    near = tiles(13),
    patches = tiles(6);
  mountains(ink, l);
  function grass(x: number, z: number, h: number) {
    const n =
      0.48 +
      Math.sin(x * 0.113 + z * 0.21) * 0.17 +
      Math.sin(z * 0.09 - x * 0.191) * 0.143 +
      0.12 * Math.cos(x * 0.49 - z * 0.53) +
      (r() - 0.57) * 0.18;
    let color = n < 0.49 ? rgb(l.moss, l.green, n / 0.49) : rgb(l.green, l.light, (n - 0.49) / 0.52);
    const cool = l.region === 1 ? 0.185 : l.region === 2 ? 0.265 : 0;
    color = rgb(color, l.region === 1 ? 0x588886 : 0x22685a, l.winter ? cool * 0.3 : cool);
    if (h > 1) color = rgb(color, l.shade, clamp((h - 1) * 0.075, 0, l.winter ? 0.29 : 0.91));
    if (Math.abs(river(z) - x) < 3) color = rgb(color, l.winter ? 0xadb3a9 : 0x957c53, 0.52);
    return color;
  }
  const xs: number[] = [];
  for (let x = -102; x < 105;) {
    xs.push(x);
    x += Math.abs(x) > 49 ? 3.4 : Math.abs(x - 36) < 8 ? 0.69 : 1.56;
  }
  let above: V[] = [],
    previous: number[] = [];
  for (let z = -102; z < 104; z += Math.abs(z) > 44 ? 3 : 1.26) {
    const row: V[] = [],
      cs: number[] = [];
    for (const x of xs) {
      const a = x + (r() - 0.5) * 0.46,
        d = z + (r() - 0.5) * 0.62,
        h = l.y(a, d);
      row.push([a, h, d]);
      cs.push(grass(a, d, h));
    }
    if (above.length)
      for (let i = 1; i < row.length; i++) {
        const a = above[i - 1],
          c = above[i],
          d = row[i],
          e = row[i - 1];
        const b = earth.at(a[0], a[2]);
        b.tri(a, c, d, previous[i - 1], previous[i], cs[i]);
        b.tri(a, d, e, previous[i - 1], cs[i], cs[i - 1]);
      }
    above = row;
    previous = cs;
  }
  earth.draw(ink.env, ink.mat.earth);
  for (let z = -84; z < 84; z += 0.75) {
    const ra = river(z),
      rb = river(z + 0.75);
    for (let i = -4; i < 4; i++) {
      const c = Math.abs(i) < 2 ? 0x22797b : 0x65ada0;
      stream.quad(
        [ra + i * 0.64, water, z],
        [rb + i * 0.64, water, z + 0.75],
        [rb + (i + 1) * 0.64, water, z + 0.75],
        [ra + (i + 1) * 0.64, water, z],
        tint(c, r() * 0.12 - 0.08),
      );
    }
    for (const side of [-1, 1])
      if (r() > 0.23) {
        const x = ra + side * (1.57 + r() * 1.32),
          w = 0.19 + r() * 0.63;
        ink.ground?.pool(x, z, w * 1.63, w * 1.61, 0.91);
        rock(
          bank.at(x, z),
          x,
          Math.max(water - 0.21, l.y(x, z)) - 0.08,
          z,
          w,
          w * (0.62 + r() * 0.69),
          w * 0.81,
          l,
        );
      }
  }
  stream.mesh(ink.env, ink.mat.stream);
  // Tree silhouettes are progressively simpler on the far slopes. The playable
  // meadow stays clear so the exact same placement rules as on desktop apply.
  for (let i = 0; i < 1770; i++) {
    const x = (r() - 0.5) * 160,
      z = (r() - 0.5) * 140,
      far = Math.max(Math.abs(z) - 22, Math.abs(x) - 33);
    if (
      far < 1.1 ||
      Math.abs(river(z) - x) < 3.46 ||
      Math.abs((l.cover ? bridgeZ + riverBend(x) : trail(x)) - z) < 2.6 ||
      Math.hypot(x + 13, z + 30) < 9.4
    )
      continue;
    if (l.cover && Math.abs(x) < 16 && z < 0 && z > -38) continue;
    const y = l.y(x, z),
      lod = far > 13 ? 2 : 1,
      h = (lod === 2 ? 2.6 : 3.6) + r() ** 2 * 6.9;
    ink.ground?.pool(x, z, h * 0.37, h * 0.372, 0.78);
    if (lod === 1 && r() < (l.region === 2 ? 0.39 : 0.12))
      beech(near.at(x, z), x, y - 0.2, z, h * 0.77, l, false, 1);
    else pine((lod === 2 ? forest : near).at(x, z), x, y - 0.14, z, h, l, lod, !ink.software);
    if (lod === 1) l.hits.push({ x, z, y: y + h, rx: 0.42, rz: 0.42 });
  }
  for (let i = 0; i < 280; i++) {
    const x = (r() - 0.5) * 96,
      z = (r() - 0.5) * 76;
    if (
      (Math.abs(x) < 32 && Math.abs(z) < 22) ||
      Math.abs((l.cover ? bridgeZ + riverBend(x) : trail(x)) - z) < 2.2 ||
      Math.abs(river(z) - x) < 3.49
    )
      continue;
    const w = 0.26 + r() ** 2 * 1.91;
    ink.ground?.pool(x, z, w * 1.72, w * 1.33, 0.97);
    rock(bank.at(x, z), x, l.y(x, z) - 0.076, z, w, w * (0.69 + r() * 0.88), w * 0.77, l);
  }
  forest.draw(ink.env, ink.mat.woodland);
  near.draw(ink.props, ink.mat.woodland);
  if (!ink.software) meadow(l, ink.ground, patches.at, bank.at);
  bank.draw(ink.props, ink.mat.stone);
  for (let i = 0; i < (l.cover ? 3800 : 8350); i++) {
    const x = (r() - 0.5) * (l.cover ? 31 : 76),
      z = (r() - 0.5) * (l.cover ? 22 : 56);
    if (
      Math.abs(river(z) - x) < 2.67 ||
      (!l.cover && Math.abs(trail(x) - z) < 1.48) ||
      (l.cover && z > 1.64 && Math.abs(x) < 2.2)
    )
      continue;
    const y = l.y(x, z),
      sz = (0.076 + r() ** 3 * 0.236) * (l.cover ? 0.93 : 1);
    if (l.winter && r() > 0.14) continue;
    const flowers = patches.at(x, z);
    blades(flowers, x, y - 0.014, z, sz, l, choose([l.moss, l.green, l.light], r), 3);
    if (r() > 0.72 && !l.winter)
      flower(flowers, x, y, z, 0.14 + r() * 0.21, l, l.cover && Math.abs(x) < 4 && Math.abs(z) < 2);
  }
  patches.draw(ink.env, ink.mat.leaf);
  ink.ground?.saveValley();
}
