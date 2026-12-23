import { lantern, cask, bridge } from './joinery.ts';
import { Brush, Finish, P, TAU, pi, choose, tint, mix, rgb, seed, type V } from './geometry.ts';
import { blades, flower, rosette, pine, beech, rock, bridgeZ, river, trail, type Land } from './land.ts';
import type { Ink } from './ink.ts';
import { type Item, type Spot } from '../../v6/src/year.ts';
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
  const finish = b.finish;
  b.finish = Finish.post;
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
  b.finish = Math.abs(x - ex) > Math.abs(z - ez) ? Finish.plank : Finish.crossbeam;
  for (const dy of [0.34, 0.79])
    b.rod([x, y + dy * height, z], [ex, y + dy * height, ez], 0.067, 0.068, 0xa05a28, 5, P.cut);
  b.finish = finish;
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
  slate = false,
) {
  const r = l.rand,
    previous = b.finish;
  const rows = simple ? 1 : 6;
  const widthTiles = simple ? 7 : Math.min(15, Math.floor(depth * 8.25));
  const pitch = (2 * depth) / widthTiles;
  for (const s of sides) {
    const outer = s * width;
    const roof = (t: number, z: number, y = 0): V => [t * outer, mix(ridge, eave, t) + y, z];
    b.finish = Finish.plank;
    b.quad(roof(0, -depth), roof(1, -depth), roof(1, depth), roof(0, depth), 0x412820);
    b.finish = slate ? Finish.limestone : red ? Finish.tile : Finish.plank;
    for (let j = 0; j < widthTiles; j++) {
      const clay = tint(slate ? 0x4b5865 : red ? 0xac4524 : 0x7b492d, r() * 0.168 - 0.092);
      const slip = r() * 0.018;
      // Alternating overlapping courses. Tile noses catch the sun on the
      // upper bevel and block light from the course underneath.
      for (let k = 0; k < rows; k++) {
        const hue = simple ? clay : tint(clay, r() * 0.248 - 0.13);
        const snow = l.winter ? rgb(0xc7d9e9, 0xfff5e6, 0.5 + Math.sin(j * 4.86 + k * 0.7) * 0.26) : hue;
        const offset = k % 2 ? -0.44 : 0;
        const last = j === widthTiles - 1;
        const a = Math.max(-depth, -depth + (j + offset) * pitch) + 0.006;
        const c = last ? depth - 0.003 : -depth + (j + 1 + offset) * pitch - 0.007;
        const f = (k + 1) / rows + (simple ? slip : slip * 0.44 + r() * 0.011);
        const t = k / rows,
          lip = f - 0.012;
        const y = 0.092 + (l.winter ? 0.029 : 0);
        const center = mix(a, c, 0.43 + 0.07 * Math.sin(j * 5.3));
        const high = roof(t, center, 0.052),
          nose = roof(lip, center, y + (red ? 0.029 : 0.013));
        const left = roof(lip, a, y - 0.014),
          right = roof(lip, c, y - 0.009);
        const bed = tint(snow, -0.32);
        b.quad(roof(t, a, 0.029), high, nose, left, bed, tint(snow, -0.094), tint(snow, 0.15), snow);
        b.quad(high, roof(t, c, 0.03), right, nose, bed, bed, tint(snow, -0.1), snow);
        const edge = roof(f, center, y),
          u = roof(f, a + 0.008, y - 0.03),
          v = roof(f, c - 0.012, y - 0.032);
        const glaze = tint(snow, 0.25);
        b.quad(left, nose, edge, u, snow, glaze, glaze, snow);
        b.quad(nose, right, v, edge, glaze, snow, snow, glaze);
        b.quad(u, edge, roof(f, center, 0), roof(f, a, 0), bed, bed, dark, dark);
        b.quad(edge, v, roof(f, c, 0), roof(f, center, 0), bed, bed, dark, dark);
        if (!simple) {
          b.quad(roof(t, a, 0.031), left, u, roof(f, a, 0), dark, bed, bed, dark);
          b.quad(roof(t, c, 0.03), right, v, roof(f, c, 0), dark, bed, bed, dark);
        }
      }
    }
    b.finish = Finish.crossbeam;
    b.rod(roof(1, -depth - 0.08, -0.043), roof(1, depth + 0.08, -0.043), 0.101, 0.099, 0x673213, 7, P.cut);
    b.finish = Finish.plank;
    for (const f of sides) {
      const z = f * (depth + 0.022);
      b.rod(roof(0, z, 0.077), roof(1.053, z, 0.061), 0.114, 0.104, 0x9e5425, 7, P.cut);
      b.rod(roof(0, z, -0.071), roof(1.038, z, -0.067), 0.079, 0.071, 0x582918, 5);
      if (!simple) {
        b.finish = Finish.iron;
        for (const t of [0.13, 0.91])
          b.rod(roof(t, z, 0.069), roof(t, z + f * 0.132, 0.069), 0.032, 0.028, iron, 6);
        b.finish = Finish.plank;
      }
    }
    if (!simple)
      for (let j = 0; j < 7; j++) {
        const z = (depth * (j - 3)) / 3.41;
        b.rod(roof(0.755, z, -0.123), roof(1.027, z, -0.117), 0.091, 0.073, timber, 5, P.cut);
      }
  }
  // Curved caps seal the ridge.
  b.finish = slate ? Finish.limestone : red ? Finish.tile : Finish.crossbeam;
  const n = simple ? 1 : Math.round(depth * 4);
  for (let i = 0; i < n; i++) {
    const z = -depth - 0.11 + ((2 * depth + 0.22) * i) / n;
    b.rod(
      [0, ridge + 0.078, z],
      [0, ridge + 0.078, z + (2 * depth + 0.22) / n + 0.011],
      0.159,
      0.132,
      l.winter ? 0xfff5ec : tint(slate ? 0x7b7770 : red ? 0xa03e1b : 0x79432a, Math.sin(i * 3.71) * 0.11),
      9,
      0x70351c,
    );
  }
  b.finish = previous;
}
function shutters(b: Brush, x: number, y: number, z: number, rotation: number, blossoms = false) {
  const window = new Brush();
  window.box(0, 0, 0, 0.667, 0.786, 0.112, timber);
  window.finish = Finish.lamp;
  window.box(0, 0, 0.067, 0.537, 0.628, 0.055, 0xffb435);
  window.finish = Finish.post;
  window.box(0, 0, 0.099, 0.063, 0.656, 0.051, dark);
  window.box(0, 0, 0.103, 0.57, 0.058, 0.049, dark);
  window.box(0, -0.41, 0.073, 0.824, 0.104, 0.197, timber, 0, P.cut);
  for (const s of sides) {
    for (let i = -1; i <= 1; i++)
      window.box(s * 0.494 + i * 0.088, 0.032, 0.044, 0.083, 0.694, 0.071, tint(0x276552, i * 0.09));
    for (const v of [-0.23, 0.27]) window.box(s * 0.494, v, 0.084, 0.262, 0.064, 0.027, 0x16312b);
  }
  if (blossoms) {
    window.finish = Finish.plank;
    window.box(0, -0.411, 0.214, 1.072, 0.164, 0.214, 0x8e4421, 0, 0x41341b);
    window.box(0, -0.373, 0.329, 1.11, 0.048, 0.044, 0xbb7332);
    window.finish = Finish.plain;
    const r = seed(Math.floor(Math.abs(x) * 4319 + y * 319));
    for (let i = 0; i < 10; i++) {
      const dx = (i - 4.5) * 0.102,
        h = r() * 0.122;
      rosette(window, dx, -0.338, 0.267, 0.125 + h * 0.49, i % 2 ? 0x639231 : 0x356633, 5);
      window.oval(
        dx,
        -0.251 + h,
        0.278 + r() * 0.041,
        0.06,
        0.055,
        0.071,
        choose([0xe02a1a, 0xff7854, 0xfee2af], r),
        6,
        3,
        0.12,
      );
    }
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
  const previous = b.finish;
  b.finish = Finish.limestone;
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
          b.finish = Finish.plank;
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
          b.finish = Finish.crossbeam;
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
  b.finish = Finish.plank;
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
    if (!simple) {
      const front = (depth + 0.102) * s;
      b.box(0, gable + 0.243, front, 0.775, 0.087, 0.199, 0x552819, 0, P.cut);
      for (const dir of sides) {
        b.rod(
          [dir * width * 0.89, gable + 0.057, front],
          [dir * 0.225, peak - 0.181, front],
          0.074,
          0.067,
          0x73391e,
          6,
        );
        b.rod(
          [dir * 0.922, gable + 0.074, front],
          [dir * 0.423, gable + 0.547, front],
          0.063,
          0.051,
          timber,
          6,
        );
      }
      if (barn) {
        b.finish = Finish.plank;
        b.rod(
          [0, gable + 0.827, front],
          [0, gable + 0.827, front + s * 0.76],
          0.083,
          0.083,
          0x65361f,
          6,
          P.cut,
        );
        b.finish = Finish.iron;
        b.rod(
          [0, gable + 0.803, front + s * 0.613],
          [0, gable + 0.346, front + s * 0.613],
          0.018,
          0.023,
          iron,
          6,
        );
        b.rod(
          [-0.064, gable + 0.683, front + s * 0.621],
          [0.064, gable + 0.683, front + s * 0.621],
          0.113,
          0.121,
          0x544333,
          9,
          0x9f7043,
        );
      } else {
        const z = (depth + 0.112) * s;
        b.finish = Finish.iron;
        b.rod([0, gable + 1.052, z], [0, gable + 1.052, z + 0.042 * s], 0.155, 0.133, 0x723421, 10, 0xc58c46);
        b.rod(
          [0, gable + 1.052, z + 0.041 * s],
          [0, gable + 1.052, z + 0.051 * s],
          0.082,
          0.082,
          0x7a361d,
          8,
        );
      }
      b.finish = Finish.plank;
    }
  }
  shingles(b, l, width + 0.302, depth + 0.33, gable - 0.146, peak + 0.176, home || mill, simple, dairy);
  const dx = home ? -0.551 : 0,
    dz = depth + 0.104,
    dw = barn ? 1.97 : 1.08;
  b.finish = Finish.post;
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
    b.finish = Finish.iron;
    b.box(dx, 0.946 + 0.606 * s, dz + 0.156, dw, 0.079, 0.05, iron);
    for (const f of sides) {
      b.rod(
        [dx + f * dw * 0.42, 0.946 + 0.606 * s, dz + 0.159],
        [dx + f * dw * 0.42, 0.946 + 0.606 * s, dz + 0.207],
        0.026,
        0.021,
        0xc99555,
        6,
      );
    }
    b.finish = Finish.post;
    if (barn) b.rod([s * 0.021, 0.234, dz + 0.184], [s * 0.878, 1.472, dz + 0.184], 0.069, 0.069, P.cut, 5);
    if (!simple) {
      shutters(b, (width + 0.065) * s, 1.239, -0.704, s * pi * 0.5, !winter && !barn);
      if (home || barn) shutters(b, (width + 0.065) * s, 1.239, 0.761, s * pi * 0.5);
    }
  }
  b.finish = Finish.plank;
  b.box(dx, 1.851, dz + 0.088, dw + 0.432, 0.147, 0.246, 0x693015, 0, P.cut);
  b.finish = Finish.iron;
  b.oval(dx + 0.266, 0.851, dz + 0.184, 0.042, 0.042, 0.052, P.gold, 5, 3);
  b.finish = Finish.limestone;
  b.box(dx, 0.074, dz + 0.261, dw + 0.478, 0.191, 0.498, 0x9c8666, 0, 0xc4b18d);
  if (home) shutters(b, 0.771, 1.28, depth + 0.086, 0, !winter);
  if (!mill && !barn) {
    b.box(0.826, peak - 0.32, -0.722, 0.502, 1.836, 0.514, 0x7d634e, 0, 0xb29872);
    if (!simple) {
      for (let j = 0; j < 7; j++) {
        for (const f of sides) {
          const w = j % 2 === 0;
          b.box(
            0.826 + (w ? 0.143 * f : 0),
            peak - 0.977 + j * 0.207,
            -0.722 + (w ? 0 : 0.143 * f),
            w ? 0.277 : 0.572,
            0.196,
            w ? 0.578 : 0.277,
            rockColors[(j * 11 + f + 6) % 6],
          );
        }
      }
    }
    for (let i = 0; i < 4; i++) b.box(0.826, peak - 0.801 + 0.369 * i, -0.722, 0.543, 0.064, 0.541, 0x77604a);
    b.box(0.826, peak + 0.585, -0.722, 0.652, 0.171, 0.651, winter ? 0xfef4df : 0xc5ae8a, 0, 0x9a8268);
    b.box(0.826, peak + 0.676, -0.722, 0.396, 0.021, 0.382, 0x302624);
  }
  if (dairy) {
    for (let i = 0; i < 4; i++) {
      const x = (i < 2 ? -1 : 1) * (i % 2 ? 0.874 : 1.431);
      cask(b, x, 0.034, dz + 0.307, i % 2 === 0 ? 0.935 : 1.147);
    }
  }
  b.finish = Finish.crossbeam;
  if (mill)
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 0.274 - 1.59,
        y = ((i / 3) | 0) * 0.255 + 0.152;
      b.rod([x, y, dz - 0.11], [x, y, dz + 0.676], 0.137, 0.144, timber, 7, P.cut);
    }
  if (level > 1 || home) {
    b.finish = Finish.post;
    const yy = 2.014;
    for (const s of sides) {
      b.rod(
        [s * 1.61, yy - 0.48, depth + 0.672],
        [s * 1.19, yy - 0.09, depth + 0.672],
        0.069,
        0.078,
        0x763d1b,
        6,
      );
      b.box(s * 1.61, 0.155, depth + 0.676, 0.271, 0.37, 0.29, 0x73695a, 0, 0xb2aa94);
    }
    for (const s of sides) b.box(s * 1.61, yy * 0.5, depth + 0.676, 0.111, yy, 0.123, 0x662d16);
    b.finish = Finish.crossbeam;
    for (let i = -6; i <= 6; i++) {
      b.box(
        i * 0.277,
        yy,
        depth + 0.421,
        0.27,
        0.113,
        1.06 + 0.049 * Math.cos(i * 4.12),
        0x7c401e,
        0,
        winter ? P.bone : tint(0x985c29, Math.sin(i * 1.82) * 0.11),
      );
    }
    b.finish = Finish.plank;
    b.box(0, yy - 0.07, depth + 0.884, 3.69, 0.153, 0.138, timber);
    for (let j = -4; j <= 4; j++) b.box(j * 0.414, yy - 0.091, depth + 0.924, 0.067, 0.133, 0.163, P.cut);
  }
  if (!simple) {
    const lx = barn ? -1.432 : dx - dw * 0.5 - 0.316;
    b.finish = Finish.iron;
    b.rod([lx, 1.856, dz], [lx, 1.856, dz + 0.362], 0.029, 0.026, iron);
    lantern(b, lx, 1.574, dz + 0.311, 0.651);
  }
  b.finish = previous;
  if (level >= 3 || barn) {
    const a = new Brush();
    hay(a, l, 0.573);
    b.stamp(a, 1.735, 0, 1.512);
  }
  if (!simple) {
    apron(b, l, dx, dz + 0.432, dw * 0.83, 0.628);
    const ivy = { ...l, rand: seed(Math.floor(829 * width) + level * 87) };
    for (const s of sides) {
      for (let j = 0; j < 12; j++) {
        const x = s * (width + 0.111 + ivy.rand() * 0.22);
        const z = (ivy.rand() - 0.49) * depth * 2;
        if (!winter) {
          rosette(b, x, 0.014, z, 0.193 + ivy.rand() * 0.261, j % 2 ? l.moss : l.green, 8);
          if (j % 2 === 0) flower(b, x, 0.018, z, 0.326 + ivy.rand() * 0.179, ivy, true);
        }
        if (j % 3 === 0) rock(b, x, -0.079, z, 0.152, 0.224, 0.21, ivy);
      }
    }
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
  const previous = b.finish;
  b.finish = Finish.limestone;
  // Three rings of dressed stone laid with staggered joints.
  b.rod([0, -0.28, 0], [0, 0.68, 0], 1.039, 1.06, 0x594b3d, 14, 0x18515b);
  b.rod([0, 0.672, 0], [0, 0.691, 0], 0.97, 0.97, 0x295b5d, 16, 0x267776);
  for (let row = 0; row < 3; row++) {
    const n = row === 2 ? 13 : 12,
      w = row === 2 ? 0.084 : 0;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.47 * row) * TAU) / n;
      const c = tint(choose(rockColors, l.rand), (row - 1) * 0.125);
      b.box(
        Math.sin(a) * 1.089,
        0.147 + row * 0.292,
        Math.cos(a) * 1.089,
        6.83 / n - 0.012,
        0.282,
        0.299 + w,
        c,
        a,
        l.winter && row === 2 ? 0xfbf0de : tint(c, 0.18),
        tint(c, -0.14),
      );
    }
  }
  for (const s of sides) {
    b.finish = Finish.post;
    b.box(1.082 * s, 1.187, 0, 0.218, 2.437, 0.24, 0x693418);
    b.finish = Finish.iron;
    for (const y of [0.951, 1.921]) b.box(s * 1.082, y, 0, 0.236, 0.078, 0.262, iron);
    b.finish = Finish.plank;
    b.rod([s * 1.074, 1.965, 0], [s * 0.3, 2.85, 0], 0.085, 0.081, timber, 6);
  }
  b.rod([-1.317, 1.827, 0], [1.519, 1.827, 0], 0.101, 0.103, P.wood, 9, P.cut);
  b.finish = Finish.iron;
  b.rod([1.487, 1.823, 0], [1.487, 1.376, 0], 0.051, 0.054, iron);
  b.rod([1.463, 1.376, 0], [1.81, 1.376, 0], 0.064, 0.056, P.wood);
  b.finish = Finish.plain;
  for (let i = -4; i <= 4; i++) {
    b.rod(
      [i * 0.054, 1.827, 0],
      [i * 0.054 + 0.05, 1.827, 0],
      0.156,
      0.156,
      tint(0xc6995f, Math.sin(i * 3.11) * 0.085),
      10,
    );
  }
  b.rod([0, 1.374, 0.126], [0, 1.82, 0.126], 0.026, 0.023, 0xd5aa6b, 6);
  cask(b, 0, 0.812, 0.123, 0.592, true);
  for (const s of sides) b.rod([s * 0.147, 1.219, 0.125], [0, 1.41, 0.125], 0.019, 0.018, iron, 5);
  shingles(b, l, 1.438, 0.927, 2.188, 3.291, true);
  b.finish = previous;
}

// Worn flags have angled edges and gaps of variable width. They lie below
// the character's soles and stop short of the surrounding meadow.
function apron(b: Brush, l: Land, x: number, z: number, w: number, d: number) {
  const r = seed(4819 + Math.floor(413 * w));
  const previous = b.finish;
  b.finish = Finish.limestone;
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      q = Math.sqrt(i / 22);
    const dx = x + w * q * Math.sin(a),
      dz = z + d * q * Math.cos(a);
    const size = (0.16 + 0.168 * r()) * (1.33 - q * 0.4);
    const c = tint(choose(rockColors, r), -0.17 + r() * 0.19);
    const ring = b.ring(0.046 + r() * 0.028, size, size * (0.49 + 0.43 * r()), dx, dz, r(), 6);
    const low = ring.map(([x, , z]): V => [x, -0.109, z]);
    const rim = ring.map(([x, y, z]): V => [mix(x, dx, 0.092), y + 0.021, mix(z, dz, 0.071)]);
    b.join(low, ring, tint(c, -0.31));
    b.join(ring, rim, c, tint(c, 0.26));
    b.cap(rim, l.winter ? 0xd1d5d3 : c);
  }
  b.finish = previous;
}
export function makePlot(l: Land, p: Spot, crop?: Crop) {
  const k = p.kind,
    b = new Brush(),
    r = l.rand;
  let high = 2.42,
    rx = 1.98,
    rz = 1.86;
  if (k === 'spring' || k === 'fire') apron(b, l, 0, 0, 2.217, 2.021);
  if (k === 'pen') apron(b, l, 0, 1.193, 1.6, 0.91);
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
      b.finish = Finish.limestone;
      b.rod([0, 0, 0], [0, 0.098, 0], 0.93, 0.96, 0x51332a, 12, 0x361f1a);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.399,
          x = Math.cos(a),
          z = Math.sin(a);
        b.finish = Finish.plank;
        b.rod(
          [x * 0.81, 0.214, z * 0.81],
          [-z * 0.21, 0.319 + 0.061 * Math.sin(i * 4.67), x * 0.21],
          0.142,
          0.094,
          coal,
          7,
          0x934220,
        );
        const w = 0.131 + r() * 0.094;
        const f = 0.786 + (1 - (i % 4) / 4) * r() * 0.965;
        const drift = 0.26 * Math.sin(i * 7.13);
        const q = ((i % 3) + 0.19) * 0.184;
        b.finish = Finish.embers;
        b.lathe(
          [
            [0.194, w, w, x * q, z * q],
            [0.421, w * 1.2, w, x * q * 0.97, z * q * 0.97],
            [mix(0.416, f, 0.38), w * 0.73, w * 0.91, x * q * 0.71 + drift * 0.34, z * q * 0.756],
            [mix(0.416, f, 0.74), w * 0.38, w * 0.42, x * q * 0.49 - drift * 0.28, z * q * 0.61],
            [f, 0.007, 0.007, x * q * 0.42 + drift * 0.51, z * q * 0.47],
          ],
          [0xff590c, 0xffd22f, 0xff891a, 0xff4405],
          6,
        );
      }
      b.finish = Finish.plain;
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
    const dirt = tint(color, r() * 0.16);
    if (ink.software)
      road.quad(edge(x, -0.938 - a), edge(v, -0.993 - d), edge(v, 0.983 + d), edge(x, 1.02 + a), dirt);
    for (const f of sides) {
      if (ink.software)
        road.quad(
          edge(x, f * 0.491),
          edge(v, f * 0.491),
          edge(v, f * 0.726),
          edge(x, f * 0.726),
          rgb(color, P.stone, 0.21),
        );
      for (let i = 0; i < 2; i++) {
        const p = edge(x + r() * 0.61, f * (0.361 + r() * 0.69));
        const size = 0.043 + r() * 0.126,
          tinting = tint(color, -r() * 0.34);
        if (ink.software) road.oval(p[0], p[1], p[2], size, 0.042, 0.093, tinting, 4, 2);
      }
    }
  }
  const bx = river(bridgeZ);
  bridge(b, l);
  for (const side of sides) {
    ink.ground?.pool(bx, bridgeZ + side * 1.1, 5.8, 1.07, 0.88);
    for (const dir of sides)
      ink.ground?.pool(bx + 4.266 * dir, bridgeZ + side * 1.214, 1.846, 1.742, 0.6, 0.241, 0, 1);
  }
  ink.ground?.saveValley();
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
  if (ink.software) road.mesh(ink.env, ink.mat.stone);
  b.mesh(ink.props, ink.mat.stone);
}
