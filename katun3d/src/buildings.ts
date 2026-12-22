import { Brush, P, TAU, pi, choose, tint, mix, rgb, seed, type V } from './geometry.ts';
import { blades, flower, pine, beech, rock, bridgeZ, river, trail, type Land } from './land.ts';
import type { Ink } from './ink.ts';
import { wild, type Item, type Spot } from '../../v6/src/year.ts';
import type { Crop } from '../../mobile/katun/household.ts';
import type { Estate } from '../../pc/katun/estate.ts';

const sides = [-1, 1],
  iron = 0x26302b,
  timber = 0x67331a,
  dark = 0x37261e,
  straw = 0xf3af34,
  coal = 0x2d2f28;
export const homes = ['home', 'hut', 'barn', 'dairy', 'sawmill'];
const rockColors = [0xc9b288, 0xb19973, 0x978671, 0x998768, 0xd7c8a6, 0xc5b599];
export function fence(
  b: Brush,
  x: number,
  z: number,
  ex: number,
  ez: number,
  n: number,
  height = 0.88,
  y = 0,
) {
  const r = seed(981);
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      h = height * (r() * 0.18 + 0.94);
    b.box(
      mix(x, ex, u),
      y + h * 0.45 - 0.046,
      mix(z, ez, u),
      0.139,
      h + 0.17,
      0.156,
      i % 2 ? timber : 0x854721,
      r() * 0.236,
      P.cut,
    );
  }
  for (const dy of [0.34, 0.79])
    b.rod([x, y + dy * height, z], [ex, y + dy * height, ez], 0.067, 0.068, 0xa05a28, 5, P.cut);
}
function shingles(
  b: Brush,
  l: Land,
  width: number,
  depth: number,
  eave: number,
  ridge: number,
  red: boolean,
  simple = false,
) {
  const r = l.rand;
  for (const s of sides) {
    const outer = s * width;
    const roof = (t: number, z: number, y = 0): V => [t * outer, mix(ridge, eave, t) + y, z];
    b.quad(roof(0, -depth), roof(1, -depth), roof(1, depth), roof(0, depth), dark);
    const n = simple ? 7 : 15;
    for (let j = 0; j < n; j++) {
      const z = ((j / n) * 2 - 1) * depth,
        back = z + (2 * depth) / n - 0.011;
      const color = tint(red ? 0xb24218 : 0x964a23, r() * 0.36 - 0.19);
      const e = 1 + r() * 0.023;
      b.quad(
        roof(0.0, z, 0.053),
        roof(e, z, 0.055),
        roof(e, back, 0.057),
        roof(0.0, back, 0.052),
        l.winter ? 0xefe5ce : color,
      );
      if (!simple)
        for (let k = 0; k < 3; k++) {
          const u = r() * 0.7,
            v = z + r() * (back - z) * 0.83;
          b.tri(
            roof(u, v, 0.067),
            roof(u + r() * 0.27 + 0.02, v, 0.066),
            roof(u, v + 0.026, 0.066),
            tint(l.winter ? 0xcac8bc : color, r() * 0.72 - 0.42),
          );
        }
    }
    for (let i = 1; i <= 3; i++) {
      const t = i / 3;
      b.rod(
        roof(t, -depth - 0.08, 0.093),
        roof(t, depth + 0.08, 0.093),
        0.059,
        0.069,
        l.winter ? 0xf4efdc : 0x683615,
        5,
        P.cut,
      );
    }
    for (const f of sides) {
      const z = f * (depth + 0.013);
      b.rod(roof(0, z, 0.056), roof(1.035, z, 0.061), 0.115, 0.096, 0xd38034, 5, 0x844221);
      b.rod(roof(0, z, -0.067), roof(1.018, z, -0.065), 0.061, 0.05, timber, 5);
    }
  }
  b.rod(
    [0, ridge + 0.062, -depth - 0.113],
    [0, ridge + 0.062, depth + 0.11],
    0.132,
    0.129,
    l.winter ? 0xfff5db : 0x9e5125,
    7,
    P.cut,
  );
}
function shutters(b: Brush, x: number, y: number, z: number, rotation: number) {
  const window = new Brush();
  window.box(0, 0, 0, 0.667, 0.786, 0.112, timber);
  window.box(0, 0, 0.067, 0.537, 0.628, 0.055, 0xffb435);
  window.box(0, 0, 0.099, 0.063, 0.656, 0.051, dark);
  window.box(0, 0, 0.103, 0.57, 0.058, 0.049, dark);
  window.box(0, -0.41, 0.073, 0.824, 0.104, 0.197, timber, 0, P.cut);
  for (const s of sides) {
    window.box(s * 0.494, 0.032, 0.044, 0.261, 0.694, 0.068, 0x29534b);
    for (const v of [-0.23, 0.27]) window.box(s * 0.494, v, 0.084, 0.262, 0.064, 0.027, 0x16312b);
  }
  b.stamp(window, x, y, z, rotation);
}
export function house(b: Brush, l: Land, kind: Item = 'home', level = 1, simple = false) {
  const { winter, rand: r } = l;
  const barn = kind === 'barn',
    home = kind === 'home',
    dairy = kind === 'dairy',
    mill = kind === 'sawmill';
  const gable = barn ? 2.394 : home ? 2.35 : 1.9,
    width = mill ? 1.72 : home || barn ? 1.83 : 1.612,
    depth = home ? 1.68 : 1.544,
    peak = gable + (home ? 1.96 : barn ? 1.67 : 1.71);
  b.box(0, (gable - 0.43) / 2, 0, width * 2, gable + 0.427, depth * 2, barn || mill ? timber : 0x776757);
  b.box(0, 0.044, 0, width * 2 + 0.21, 0.44, depth * 2 + 0.214, 0x544d41, 0, 0x8d7d63);
  if (!simple)
    for (const s of sides) {
      // Offset individual courses of limestone, with pointed seams.
      if (!(barn || mill)) {
        const rows = home ? 7 : 5;
        for (let row = 0; row < rows; row++)
          for (let wall = 0; wall < 2; wall++) {
            const length = wall ? depth : width,
              step = gable / rows;
            let a = -length - 0.017;
            while (a < length - 0.04) {
              const end = Math.min(length + 0.013, a + 0.346 + r() * 0.653),
                x = (end + a) / 2;
              const w = Math.max(0.041, end - a - 0.026);
              const col = tint(choose(rockColors, r), row === 0 ? -0.28 : -r() * 0.094);
              b.box(
                wall ? (width - 0.025) * s : x,
                (row + 0.5) * step,
                wall ? x : (depth - 0.023) * s,
                wall ? 0.19 : w,
                step - 0.028,
                wall ? w : 0.18,
                col,
                0,
                tint(col, 0.19),
              );
              a = end;
            }
          }
      } else {
        for (let j = 0; j < 11; j++) {
          const y = ((j + 0.44) * gable) / 11;
          b.rod(
            [-width - 0.184, y, depth * s],
            [width + 0.184, y, depth * s],
            0.123,
            0.125,
            tint(0x8c411e, r() * 0.21),
            7,
            P.cut,
          );
          b.rod(
            [width * s, y, -depth - 0.183],
            [width * s, y, depth + 0.183],
            0.127,
            0.129,
            tint(0x773116, r() * 0.19),
            7,
            P.cut,
          );
        }
      }
    }
  for (const s of sides) {
    const end = depth * s;
    b.tri([-width, gable - 0.05, end], [width, gable - 0.05, end], [0, peak + 0.021, end], 0x723814);
    for (let i = 0; i < (simple ? 2 : 7); i++) {
      const n = simple ? 2 : 7,
        u = i / n,
        z = (depth + 0.024) * s;
      b.quad(
        [-width * (1 - u), mix(gable, peak, u), z],
        [width * (1 - u), mix(gable, peak, u), z],
        [width * (1 - u - 1 / n), mix(gable, peak, u + 1 / n) - 0.012, z],
        [-width * (1 - u - 1 / n), mix(gable, peak, u + 1 / n) - 0.012, z],
        tint(0xc57637, r() * 0.25 - 0.14),
      );
    }
    b.box(0, gable + 0.52, (depth + 0.052) * s, 0.594, 0.552, 0.081, 0x37271a);
    b.box(0, gable + 0.52, (depth + 0.099) * s, 0.426, 0.417, 0.047, 0x1c2626);
    b.box(0, gable + 0.52, (depth + 0.136) * s, 0.056, 0.424, 0.043, 0x99531c);
    b.box(0, gable, (depth + 0.11) * s, width * 2 + 0.34, 0.18, 0.152, timber, 0, P.cut);
  }
  shingles(b, l, width + 0.302, depth + 0.33, gable - 0.146, peak + 0.176, home || mill, simple);
  const dx = home ? -0.551 : 0,
    dz = depth + 0.104,
    dw = barn ? 1.97 : 1.08;
  b.box(dx, 0.878, dz, dw, 1.827, 0.124, coal);
  for (let i = 0; i < 6; i++) {
    const w = dw / 6;
    b.box(
      dx + dw * -0.5 + w * (i + 0.5),
      0.862,
      dz + 0.097,
      w - 0.015,
      1.72,
      0.081,
      tint(barn ? 0x984720 : 0x54412e, r() * 0.17),
    );
  }
  for (const s of sides) {
    b.box(dx + s * (dw * 0.5 + 0.041), 0.899, dz + 0.061, 0.139, 1.882, 0.179, timber);
    b.box(dx, 0.946 + 0.606 * s, dz + 0.156, dw, 0.079, 0.05, 0x301f17);
    if (barn) b.rod([s * 0.021, 0.234, dz + 0.184], [s * 0.878, 1.472, dz + 0.184], 0.069, 0.069, P.cut, 5);
    if (!simple) {
      shutters(b, (width + 0.065) * s, 1.239, -0.704, s * pi * 0.5);
      if (home || barn) shutters(b, (width + 0.065) * s, 1.239, 0.761, s * pi * 0.5);
    }
  }
  b.box(dx, 1.851, dz + 0.088, dw + 0.432, 0.147, 0.246, 0x693015, 0, P.cut);
  b.oval(dx + 0.266, 0.851, dz + 0.184, 0.042, 0.042, 0.052, P.gold, 5, 3);
  b.box(dx, 0.074, dz + 0.261, dw + 0.478, 0.191, 0.498, 0x9c8666, 0, 0xc4b18d);
  if (home) shutters(b, 0.771, 1.28, depth + 0.086, 0);
  if (!mill && !barn) {
    b.box(0.826, peak - 0.32, -0.722, 0.502, 1.836, 0.514, 0x9c8870, 0, 0xb29872);
    for (let i = 0; i < 4; i++) b.box(0.826, peak - 0.801 + 0.369 * i, -0.722, 0.543, 0.064, 0.541, 0x77604a);
    b.box(0.826, peak + 0.585, -0.722, 0.652, 0.171, 0.651, winter ? 0xfef4df : 0xc5ae8a, 0, 0x554738);
  }
  if (dairy) {
    for (let i = 0; i < 4; i++) {
      const x = (i < 2 ? -1 : 1) * (i % 2 ? 0.874 : 1.431);
      b.rod([x, 0.16, dz + 0.286], [x, 0.68, dz + 0.286], 0.209, 0.247, 0xa95723, 10, 0xffdda1);
      b.rod([x, 0.71, dz + 0.286], [x, 0.881, dz + 0.286], 0.271, 0.262, 0xfba52d, 10, 0xffdd75);
    }
  }
  if (mill)
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 0.274 - 1.59,
        y = ((i / 3) | 0) * 0.255 + 0.152;
      b.rod([x, y, dz - 0.11], [x, y, dz + 0.676], 0.137, 0.144, timber, 7, P.cut);
    }
  if (level > 1 || home) {
    const yy = 2.014;
    for (const s of sides) b.box(s * 1.61, yy * 0.5, depth + 0.676, 0.111, yy, 0.123, 0x662d16);
    b.box(0, yy, depth + 0.421, 3.62, 0.113, 1.06, winter ? P.bone : 0x824223, 0, P.wood);
    b.box(0, yy - 0.07, depth + 0.884, 3.69, 0.153, 0.138, timber);
    for (let j = -4; j <= 4; j++) b.box(j * 0.414, yy - 0.091, depth + 0.924, 0.067, 0.133, 0.163, P.cut);
  }
  if (level >= 3 || barn) {
    const a = new Brush();
    hay(a, l, 0.573);
    b.stamp(a, 1.735, 0, 1.512);
  }
}
function hay(b: Brush, l: Land, s = 1) {
  const a = new Brush();
  a.rod([0, -0.17, 0], [0, 2.99, 0], 0.082, 0.061, timber, 7, P.cut);
  a.lathe(
    [
      [-0.103, 0.964],
      [0.242, 1.269],
      [1.05, 1.101],
      [2.014, 0.612],
      [2.45, 0.209],
      [2.49, 0.04],
    ],
    [0x9b5919, 0xc47b16, 0xe49a20, 0xf4af29, 0xf8c552],
    15,
    0.233,
  );
  for (let j = 0; j < 5; j++) {
    const y = 0.21 + j * 0.426,
      w = [1.274, 1.238, 1.156, 0.935, 0.701][j];
    const top = a.ring(y + 0.376, w * 0.811, w * 0.811, 0, 0, 0.032 * j, 32);
    const rim = a.ring(y + 0.061, w, w, 0, 0, 0.032 * j, 32);
    const bottom = a.ring(y - 0.12, w * 1.035, w * 1.035, 0, 0, 0.032 * j, 32);
    for (let i = 0; i < rim.length; i++) {
      bottom[i][1] -= 0.141 * Math.sin(21 * i + j);
      rim[i][1] += 0.066 * Math.sin(21 * i + j);
    }
    a.surface([bottom, rim, top], (band, i, up) =>
      tint([0xb66c27, 0xf6be44, 0xe49529][band + Number(up)], Math.sin(i * 14 + j) * 0.11),
    );
  }
  for (let j = 0; j < 72; j++) {
    const y = l.rand() * 2.16 + 0.142,
      ang = TAU * l.rand(),
      w = Math.min(1.28, 1.64 - 0.56 * y);
    const p = (h: number, k: number): V => [
      Math.cos(ang + k) * (w - h * 0.398),
      y + h,
      Math.sin(ang + k) * (w - h * 0.398),
    ];
    a.tri(
      p(0.146, 0.04),
      p(-0.144, 0.014),
      p(-0.247, -0.042),
      choose([0xf8be4d, straw, 0xb77624, 0xf6d37a], l.rand),
    );
  }
  if (l.winter)
    a.lathe(
      [
        [1.89, 0.78],
        [2.546, 0.181],
      ],
      0xf2f3e5,
      9,
    );
  b.stamp(a, 0, 0, 0, 0, s);
}
function well(b: Brush, l: Land) {
  b.rod([0, -0.28, 0], [0, 0.18, 0], 1.727, 1.584, 0x9b8871, 12);
  b.rod([0, 0.16, 0], [0, 0.628, 0], 1.126, 1.159, 0xceb584, 12, 0x33888b);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * TAU) / 12;
    b.box(
      Math.sin(a) * 1.102,
      0.655,
      Math.cos(a) * 1.102,
      0.597,
      0.247,
      0.262,
      choose(rockColors, l.rand),
      a,
    );
  }
  for (const s of sides) b.box(1.014 * s, 1.334, 0, 0.189, 2.68, 0.216, timber);
  b.rod([-1.317, 1.776, 0], [1.519, 1.776, 0], 0.116, 0.123, P.wood, 7, P.cut);
  b.rod([1.487, 1.789, 0], [1.487, 1.376, 0], 0.061, 0.054, timber);
  b.rod([0, 0.796, 0], [0, 1.78, 0], 0.021, 0.022, 0xe4c084, 5);
  b.rod([0, 0.766, 0], [0, 1.115, 0], 0.181, 0.218, timber, 9, 0x382a1e);
  shingles(b, l, 1.438, 0.927, 2.188, 3.291, true);
}
export function makePlot(l: Land, p: Spot, crop?: Crop) {
  const k = p.kind,
    b = new Brush(),
    r = l.rand;
  let high = 2.42,
    rx = 1.98,
    rz = 1.86;
  if (!wild(k) && k !== 'pine' && k !== 'orchard' && k !== 'garden' && k !== 'wall') {
    b.rod(
      [0, -0.28, 0],
      [0, 0.035, 0],
      2.358,
      2.211,
      l.winter ? 0xc8c5b6 : 0xb38a49,
      13,
      l.winter ? 0xf7eed4 : 0xd3a763,
    );
  }
  switch (k) {
    case 'home':
    case 'hut':
    case 'sawmill':
    case 'dairy':
    case 'barn':
      house(b, l, k, p.level);
      high = k === 'home' ? 4.691 : 4.213;
      break;
    case 'spring':
      well(b, l);
      rx = rz = 1.42;
      high = 3.54;
      break;
    case 'pen': {
      const shed = new Brush();
      for (const s of sides) {
        fence(b, s * 2.418, -1.933, s * 2.418, 1.921, 3, 1.02);
        fence(b, s * 2.418, 1.921, s * 0.892, 1.921, 1, 1.02);
        shed.box(s * 1.45, 0.91, 0.714, 0.143, 1.85, 0.186, timber);
      }
      fence(b, -2.418, -1.934, 2.418, -1.934, 5, 1.02);
      shed.box(0, 0.714, -0.872, 2.981, 1.857, 0.14, 0x93512a);
      for (let i = 0; i < 6; i++) shed.box(0, 0.24 + i * 0.229, -0.798, 2.927, 0.036, 0.068, timber);
      shingles(shed, l, 1.82, 1.22, 1.59, 2.778, false);
      b.stamp(shed, -0.34, 0, -0.802);
      b.box(1.623, 0.213, 0.704, 0.638, 0.411, 1.67, timber, 0, straw);
      high = 3.1;
      rx = 1.671;
      rz = 1.17;
      break;
    }
    case 'quarry':
      for (let i = 0; i < 12; i++) {
        const x = (i % 4) - 1.5,
          z = ((i / 4) | 0) - 1.5;
        rock(b, x, 0, z, 0.81, 0.44 + r() * 1.28, 0.764, l, 1);
      }
      for (const s of sides) b.rod([s * 0.82, 0, 1.183], [0, 2.735, 1.231], 0.136, 0.116, timber);
      b.rod([-1.9, 2.763, 1.231], [1.993, 2.763, 1.231], 0.178, 0.123, P.wood, 7, P.cut);
      b.rod([1.813, 0.842, 1.231], [1.813, 2.817, 1.231], 0.027, 0.031, iron);
      b.box(1.813, 0.688, 1.231, 0.58, 0.451, 0.6, 0x857967);
      high = 3;
      break;
    case 'haystack':
    case 'grass': {
      const a = new Brush();
      hay(a, l, k === 'grass' ? 0.784 : 1);
      b.stamp(a, k === 'grass' ? 0 : 0.45, 0.022, -0.359);
      if (k === 'haystack') {
        b.stamp(a, -1.143, 0.023, 0.143, 0.421, 0.73);
        b.stamp(a, 1.478, 0.023, 0.76, 0.183, 0.51);
        fence(b, -2.113, -1.612, 2.291, -1.674, 4);
        fence(b, 0.941, 1.613, 2.104, 1.572, 1);
      }
      for (let i = 0; i < 138; i++) {
        const a = r() * TAU,
          d = 1.142 + r() * 1.372;
        const x = d * Math.cos(a),
          z = d * Math.sin(a) * 0.78;
        blades(
          b,
          x,
          -0.044,
          z,
          0.49 + r() * 0.425,
          l,
          l.winter ? 0xd0c8a4 : choose([straw, 0x96a02c, 0xc28013, 0xf5cc54], r),
        );
      }
      high = k === 'grass' ? 2.343 : 2.981;
      rx = rz = k === 'grass' ? 1 : 1.676;
      break;
    }
    case 'pasture': {
      b.rod([0, -0.31, 0], [0, 0.028, 0], 3.134, 2.935, l.moss, 16, l.winter ? 0xc8d2cd : 0x88ba38);
      fence(b, -2.29, -1.634, 1.386, -2.257, 4);
      fence(b, 1.386, -2.257, 2.78, -0.728, 2);
      for (let j = 0; j < 215; j++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * 2.95,
          x = d * Math.sin(a),
          z = d * Math.cos(a);
        blades(b, x, 0.012, z, 0.25 + r() * 0.27, l, l.winter ? 0xc1c9b9 : 0x70a62f, 4);
        if (j % 2 === 0 && !l.winter) flower(b, x, 0.029, z, 0.24 + r() * 0.227, l);
      }
      high = 1.15;
      rx = rz = 0;
      break;
    }
    case 'forest':
    case 'pine':
    case 'orchard': {
      for (let i = 0; i < (k === 'forest' ? 6 : 3); i++) {
        const x = ((i % 3) - 1) * 1.555 + (i > 2 ? 0.23 : 0),
          z = i > 2 ? 0.803 : k === 'forest' ? -0.92 : i === 1 ? 0.53 : -0.379;
        const h = i === 1 ? 5.694 : 3.21 + r() * 1.37;
        if (k === 'orchard' || (l.region === 2 && k === 'forest' && i % 2 === 0))
          beech(b, x, -0.135, z, h * 0.78, l, k === 'orchard');
        else pine(b, x, -0.063, z, h, l);
      }
      high = k === 'orchard' ? 4.531 : 5.695;
      rx = 2.07;
      rz = 1.32;
      break;
    }
    case 'stone': {
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i / 13) * 2.07;
        rock(
          b,
          d * Math.sin(a),
          -0.151,
          d * Math.cos(a) * 0.88,
          0.68 + r() * 0.775,
          (1 - i / 15) * (2.1 + 0.92 * r()),
          0.691 + r() * 0.71,
          l,
          1,
        );
      }
      high = 2.795;
      rx = 2.382;
      rz = 1.95;
      break;
    }
    case 'garden': {
      b.box(0, -0.026, 0, 3.557, 0.32, 2.737, timber);
      for (let j = 0; j < 5; j++) b.box((j - 2) * 0.684, 0.132, 0, 0.603, 0.098, 2.614, 0x533322);
      const cols = [0xf74613, 0xf4c226, 0xf2ebcd, 0x825b9e];
      for (let i = 0; i < 35; i++) {
        const x = (i % 5) * 0.681 - 1.348,
          z = ((i / 5) | 0) * 0.376 - 1.109;
        const h = crop?.age !== undefined ? Math.min(0.96, 0.192 + crop.age * 0.78) : 0.18;
        blades(b, x, 0.176, z, h, l, 0x688422, 6);
        if (h > 0.35) b.oval(x, 0.149 + h, z, 0.106, 0.106, 0.106, cols[crop?.seed ?? 0], 5, 3);
      }
      fence(b, -1.861, -1.341, 1.861, -1.341, 4, 0.594);
      rx = rz = 0;
      high = 1.25;
      break;
    }
    case 'wall':
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 6; i++) {
          b.box(
            (i - 2.5) * 0.643 + (j % 2) * 0.144,
            0.083 + j * 0.339,
            0,
            0.607,
            0.328,
            0.643,
            choose(rockColors, r),
            r() * 0.121,
            l.winter ? P.bone : 0xd2c19f,
          );
        }
      high = 1.63;
      rx = 2.014;
      rz = 0.414;
      break;
    case 'fire':
      for (let j = 0; j < 12; j++) {
        const a = (j * TAU) / 12;
        rock(b, Math.sin(a), 0, Math.cos(a), 0.293, 0.35, 0.311, l);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * 0.79,
          x = Math.cos(a) * 0.71,
          z = Math.sin(a) * 0.71;
        b.rod([x, 0.23, z], [0, 0.88, 0], 0.128, 0.091, coal, 6, timber);
        b.rod(
          [x * 0.52, 0.432, z * 0.52],
          [0, 1.06 + r() * 0.692, 0],
          0.262,
          0,
          i % 2 ? 0xffb218 : 0xf35810,
          5,
        );
      }
      high = 1.83;
      rx = rz = 0.874;
      break;
  }
  return { b, rx, rz, high, box: homes.includes(k) || k === 'wall' || k === 'pen' };
}

export function roads(ink: Ink, l: Land, s: Estate) {
  const road = new Brush(),
    b = new Brush(),
    r = l.rand;
  const edge = (x: number, width: number): V => {
    const z = trail(x) + width;
    return [x, l.y(x, z) + 0.048, z];
  };
  const color = l.winter ? 0xaea696 : 0xc0924f;
  for (let x = -54; x < 57; x += 0.55) {
    const v = x + 0.55;
    if (Math.abs(x - river(bridgeZ)) < 4.14) continue;
    const a = r() * 0.18,
      d = r() * 0.18;
    road.quad(
      edge(x, -0.938 - a),
      edge(v, -0.993 - d),
      edge(v, 0.983 + d),
      edge(x, 1.02 + a),
      tint(color, r() * 0.16),
    );
    for (const f of sides) {
      road.quad(
        edge(x, f * 0.491),
        edge(v, f * 0.491),
        edge(v, f * 0.726),
        edge(x, f * 0.726),
        rgb(color, P.stone, 0.21),
      );
      for (let i = 0; i < 2; i++) {
        const p = edge(x + r() * 0.61, f * (0.361 + r() * 0.69));
        road.oval(p[0], p[1], p[2], 0.043 + r() * 0.126, 0.042, 0.093, tint(color, -r() * 0.34), 4, 2);
      }
    }
  }
  const bx = river(bridgeZ);
  const deck = (x: number, z: number): V => [x + bx, 0.142 + 0.25 * Math.cos(x * 0.384), z + bridgeZ];
  for (let j = 0; j < 27; j++) {
    const x = (j - 13) * 0.335;
    b.box(
      ...deck(x, 0),
      0.316,
      0.143,
      2.629,
      tint(P.wood, r() * 0.29 - 0.21),
      0,
      l.winter ? P.bone : 0xc08241,
    );
  }
  for (const f of sides) {
    // Keep both the avatar and planned routes between the timber rails.
    l.hits.push({ x: bx, z: bridgeZ + f * 1.214, rx: 4.343, rz: 0.084, y: 1.48, box: true });
    for (let j = 0; j <= 6; j++) {
      const x = (j - 3) * 1.422;
      const p = deck(x, f * 1.214);
      b.box(p[0], p[1] + 0.217, p[2], 0.201, 1.847, 0.209, timber, 0, P.cut);
      if (j > 0) {
        const q = deck(x - 1.422, f * 1.214);
        for (const dy of [0.514, 1.041])
          b.rod([p[0], p[1] + dy, p[2]], [q[0], q[1] + dy, q[2]], 0.071, 0.066, P.wood);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -25 + i * 4.481,
      z = -29.25 - r() * 5.413,
      h = l.y(x, z);
    const villa = new Brush();
    house(villa, l, i % 2 === 0 ? 'home' : 'hut', 1, true);
    const scale = 0.69 + r() * 0.27;
    b.stamp(villa, x, h - 0.176, z, r() - 0.5, scale);
    l.hits.push({ x, z, y: h + 4, rx: 1.844 * scale, rz: 1.716 * scale, box: true });
  }
  if (!s.creative)
    for (const [x, z] of [
      [-31, -15],
      [-30.75, 6.338],
      [29, 11.6],
      [21, -21.5],
    ]) {
      const a = l.y(x, z);
      b.rod([x, a - 0.151, z], [x, a + 2.35, z], 0.078, 0.061, P.bark);
      b.box(x, a + 1.796, z, 1.283, 0.372, 0.136, P.wood);
      b.tri(
        [x + 0.64, a + 1.469, z + 0.05],
        [x + 1.017, a + 1.8, z + 0.05],
        [x + 0.64, a + 2.107, z + 0.05],
        0xd79047,
      );
    }
  road.mesh(ink.env, ink.mat.stone);
  b.mesh(ink.props, ink.mat.stone);
}
