import { Brush, TAU, choose, clamp, mix, smooth, seed, tint, rgb, P, type V } from './geometry.ts';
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
const riverBend = (x: number) => Math.sin((x - 38) * 0.16) * 3.35 + Math.sin((x - 38) * 0.46) * 0.49;
// Straighten both approaches. The planks span 9.04 m and the dirt path must
// line up with the gap in the rails at each end, even on the far bank.
export const trail = (x: number) =>
  bridgeZ + riverBend(x) * smooth((Math.abs(x - river(bridgeZ)) - 4.65) / 7.5);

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
  b.rod(
    [x, y - h * 0.07, z],
    [x + h * lean * 0.45, y + h * 0.78, z],
    h * 0.032,
    h * 0.012,
    0x4c3021,
    lod === 2 ? 3 : 5,
  );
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
    // The skirt of a fir bough hangs down, then turns up at the tips. Offset the
    // tiers and vary their radii so adjacent crowns do not line up like stacked cones.
    for (const v of ring) {
      v[1] += (r() - 0.57) * dh * 0.23;
      v[0] += (r() - 0.5) * k * 0.29;
      v[2] += (r() - 0.5) * k * 0.29;
    }
    const tier = (rd: number, height: number, curl: number): V[] =>
      ring.map(([px, py, pz], i) => {
        const bell = rd * (1 + curl * Math.cos(i * 3.8 + p * 21 + j * 1.8));
        return [
          ox + (px - ox) * bell + lean * dh * height,
          mix(py, a + dh, height) + curl * dh * Math.sin(i * 3.8 + j) * 0.24,
          z + (pz - z) * bell,
        ];
      });
    const rows =
      lod === 2
        ? [tier(0.91, 0.025, 0.12), tier(0.77, 0.31, 0.06), tier(0.055, 1, 0)]
        : [
            tier(0.31, 0.046, 0.05),
            tier(1, 0.072, 0.23),
            tier(0.85, 0.29, 0.08),
            tier(0.52, 0.52, 0.15),
            tier(0.062, 1, 0.02),
          ];
    b.surface(rows, (band, i, top) => {
      const u = (band + Number(top)) / (rows.length - 1);
      const light = clamp(u * 0.32 + Math.cos(i * 3.8 + j) * 0.044);
      return l.winter && u > 0.38
        ? rgb(0x72a0b8, 0xfffcf2, u)
        : tint(rgb(0x0c3743, c, smooth(u * 2.5)), light);
    });
    // Build individual sprays out from the central crown. The two sides of
    // the ridge catch different light. An offset vein gives a soft, drooping
    // profile with a brighter upturned tip. No new calls to the terrain RNG.
    if (detail)
      for (let i = 0; i < n; i++) {
        const [tx, ty, tz] = ring[i],
          nx = (tx - ox) / k,
          nz = (tz - z) / k;
        const reach = k * (1.053 + 0.221 * Math.sin(p * 31 + i * 17 + j * 2.11));
        const branch = (t: number, w: number, f: number): V => [
          ox + nx * t * reach + nz * w * k,
          ty + dh * f + Math.abs(w) * dh * 0.071,
          z + nz * t * reach - nx * w * k,
        ];
        const top = branch(0.09, 0, 0.839);
        const ridge = branch(0.702, 0.024, 0.308);
        const left = branch(0.743, -0.369, 0.105),
          right = branch(0.722, 0.322, 0.134);
        const tip = branch(1.051, 0.027, 0.046),
          heel = branch(0.361, 0.01, 0.026);
        const shade = tint(c, -0.25),
          light = l.winter ? 0xf0f6fc : tint(c, 0.13);
        b.tri(top, ridge, left, light, c, c);
        b.tri(top, ridge, right, light, light, c);
        b.tri(ridge, left, tip, c, shade, light);
        b.tri(ridge, right, tip, light, c, light);
        if (lod !== 2) {
          b.tri(heel, left, tip, shade, shade, c);
          b.tri(heel, right, tip, shade, shade, c);
        }
      }
    if (!lod)
      for (let i = 0; i < n; i++) {
        const [tx, ty, tz] = rows[1][i],
          rr = k * (0.25 + r() * 0.14);
        const color = tint(c, r() * 0.11);
        b.oval(mix(tx, ox, 0.25), ty + dh * 0.111, mix(tz, z, 0.25), rr, dh * 0.194, rr, color, 6, 3, 0.14);
      }
  }
}
export function beech(b: Brush, x: number, y: number, z: number, h: number, l: Land, fruit = false, lod = 0) {
  const r = l.rand;
  const col = l.winter
    ? 0x9b8d7e
    : l.autumn
      ? choose([0xae4318, 0xdb7220, 0xdba728], r)
      : choose([0x779325, 0x4e722d, 0x92a32b, 0x62782c], r);
  const at = [x, y + h * 0.41, z] as V;
  b.rod([x, y - 0.17, z], [x, y + h * 0.79, z], h * 0.071, h * 0.035, P.bark, lod ? 4 : 7);
  for (let i = 0; i < (lod ? 3 : 6); i++) {
    const a = 2.4 * i + 0.15,
      k = h * (i ? 0.19 : 0.01),
      q: V = [x + k * Math.cos(a), y + h * (i ? 0.61 + r() * 0.19 : 0.87), z + k * Math.sin(a)];
    b.rod(at, q, h * 0.037, h * 0.014, P.bark, 5);
    const rr = h * (0.165 + r() * 0.073);
    b.oval(...q, rr, rr * 0.92, rr, tint(col, r() * 0.19 - 0.073), lod ? 5 : 7, lod ? 2 : 3, 0.27, r);
    if (l.winter)
      b.oval(q[0], q[1] + rr * 0.56, q[2], rr * 0.92, rr * 0.53, rr * 0.88, 0xeee7d0, 5, 3, 0.34, r);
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
}

function mountains(ink: Ink, l: Land) {
  // Build three complete rings of ridgelines. Their valleys line up across adjacent
  // wedges but there is no painted backdrop, even when looking back across the river.
  const b = new Brush(),
    r = seed(3651 + l.region * 171 + (l.summer ? 8845 : 0));
  for (let belt = 0; belt < 3; belt++) {
    const n = (ink.software ? 128 : 266) + belt * 36,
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
        0.127 * r();
      let p = peak * (0.39 + c * 0.75) * bias;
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
        const dist = d + (u - 0.92) * 34 + heat * 11 + Math.sin(a * 9) * 8 + (r() - 0.5) * 4;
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
export function landscape(ink: Ink, l: Land) {
  // GPU submission favours one batch. The software renderer benefits more
  // from rejecting a whole meadow or grove before projecting any vertices.
  function tiles(cell: number) {
    const batch = new Map<number, Brush>();
    return {
      at(x: number, z: number) {
        const key = ink.software ? Math.floor(x / cell) * 1000 + Math.floor(z / cell) : 0;
        let b = batch.get(key);
        if (!b) batch.set(key, (b = new Brush()));
        return b;
      },
      draw(group: typeof ink.env, mat: typeof ink.mat.earth) {
        for (const b of batch.values()) if (b.triangles) b.mesh(group, mat);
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
    rock(bank.at(x, z), x, l.y(x, z) - 0.076, z, w, w * (0.69 + r() * 0.88), w * 0.77, l);
  }
  forest.draw(ink.env, ink.mat.woodland);
  near.draw(ink.props, ink.mat.woodland);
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
}
