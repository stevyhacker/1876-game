import { clamp, random, TAU } from '../../src/math.ts';
import {
  cottage,
  crag,
  elevation,
  oval,
  pine,
  poly,
  ridge,
  sky,
  skyline,
  sun,
  surface,
  village,
} from '../../src/art/land.ts';
import type { Pen, Point, Seed } from '../../src/art/land.ts';
import { ink, box, stroke, halo, path } from '../../v2/src/stone.ts';
import type { Route } from './courses.ts';
import { silks } from './rider.ts';

export const paints = [
  {
    sky: ['#89b9bb', '#ecd29d', '#ffe3a3', '#ffb673'],
    sun: ['#fff2be', '#ffdb7799'],
    pine: ['#193034', '#435640', '#9a8740'],
    ridges: [
      ['#aa9283', '#ddc997', '#998675', '#ffdfa0'],
      ['#70858a', '#bdb792', '#4c6b76', '#ead9ac'],
      ['#415e65', '#90926a', '#344956', '#ebc784'],
      ['#384e41', '#6e773f', '#283f3b', '#b29848'],
    ],
    field: '#948341',
    light: '#d9ad50',
    shade: '#656631',
    road: '#c6894d',
    sand: '#e6b46f',
    rut: '#9c603b',
    hot: '#ffd988',
    cold: '#754931',
    rock: ['#42393a', '#847566', '#ffd78a'],
  },
  {
    sky: ['#4a797f', '#ecb07d', '#ffcd87', '#ec6b48'],
    sun: ['#ffedac', '#ffab4eb4'],
    pine: ['#142931', '#2e4842', '#a37d46'],
    ridges: [
      ['#be7c68', '#f8b56c', '#97585b', '#f9c58e'],
      ['#815966', '#d18a5a', '#704656', '#f29e61'],
      ['#3e515b', '#907761', '#304451', '#dc9158'],
      ['#293c3f', '#566344', '#1b3336', '#b08846'],
    ],
    field: '#57613a',
    light: '#b58d42',
    shade: '#344b3e',
    road: '#a96045',
    sand: '#d88c55',
    rut: '#874732',
    hot: '#ffce76',
    cold: '#643b32',
    rock: ['#29283a', '#6e5d58', '#ffbd72'],
  },
  {
    sky: ['#08152b', '#1a3754', '#598197', '#d39375'],
    sun: ['#fff3cc', '#a5f1ff68'],
    pine: ['#0c1c2a', '#203d4b', '#628795'],
    ridges: [
      ['#4b6880', '#7799aa', '#354e6e', '#b1c7ca'],
      ['#314666', '#54728b', '#273f59', '#9cbdce'],
      ['#23364f', '#40536c', '#1d2c42', '#88abc3'],
      ['#182c3d', '#2b4950', '#152334', '#5d7e82'],
    ],
    field: '#284145',
    light: '#526765',
    shade: '#182d34',
    road: '#47505e',
    sand: '#697380',
    rut: '#363d50',
    hot: '#b9bdba',
    cold: '#232c41',
    rock: ['#162130', '#3b4a59', '#809ba5'],
  },
  {
    sky: ['#685e80', '#ed8973', '#ffcd88', '#fff0b2'],
    sun: ['#fff6ce', '#ffa859bd'],
    pine: ['#231e31', '#473644', '#c47a48'],
    ridges: [
      ['#d4775b', '#edac74', '#a65c58', '#ffe7a6'],
      ['#955060', '#d77d61', '#784455', '#ffd893'],
      ['#564356', '#ac6052', '#463149', '#ed8e55'],
      ['#45333c', '#774b43', '#321e30', '#ce7c44'],
    ],
    field: '#996137',
    light: '#e68e3e',
    shade: '#613f35',
    road: '#b66643',
    sand: '#e79957',
    rut: '#924632',
    hot: '#ffca77',
    cold: '#682f2a',
    rock: ['#432333', '#88504b', '#ffae5d'],
  },
];

export class Peaks {
  layers: HTMLCanvasElement[] = [];
  width: number;
  index: number;
  constructor(index: number, aspect: number) {
    this.index = index;
    const paint = paints[index],
      rng = random(678 + index);
    const width = (this.width = Math.ceil(Math.max(1340, aspect * 1000 + 710)));
    // Cache the inked ridges separately so they move in parallax on bends.
    const resolution = Math.min(1.25, 3840 / width);
    const top = surface(width, 480, resolution);
    sky(top, width, 480, paint.sky, 14 + index, index === 2 ? 0.12 : 0.33);
    if (index === 2)
      for (let i = 0; i < 410; i++) {
        const x = rng() * width,
          y = rng() * 303;
        top.globalAlpha = 0.25 + 0.68 * rng();
        oval(top, '#fff5d5', x, y, rng() * 1.9 + 0.41, 1.16);
        if (i % 26 === 0) {
          box(top, '#ffebc8', x - 4, y, 8, 0.86);
          box(top, '#ffebc8', x, y - 4, 0.9, 8);
        }
      }
    top.globalAlpha = 1;
    const sx = width / 2 + clamp(aspect * 164, 66, 335) * (index === 1 ? -1 : 1);
    sun(
      top,
      sx,
      [168, 203, 147, 219][index],
      index === 2 ? 36 : index === 3 ? 82 : 59,
      paint.sun[0],
      paint.sun[1],
    );
    this.layers.push(top.canvas);
    for (let layer = 0; layer < 4; layer++) {
      const c = surface(width, 480, resolution);
      const y0 = [225, 259, 300, 353][layer];
      const knots: Point[] = [];
      const pieces = Math.ceil(width / 92);
      for (let j = 0; j <= pieces; j++) {
        const x = (j * width) / pieces;
        const relief = (rng() - 0.55) * [91, 94, 56, 22][layer];
        const valley = Math.cos((x - width * 0.5) * 0.013) * [13, 26, 15, 7][layer];
        knots.push([x, y0 + relief + valley]);
      }
      const line = skyline(knots, layer < 2 ? 57 : 28, 1881 + layer + index);
      ridge(c, line, 483, paint.ridges[layer], 491 + layer + index);
      if (layer === 2) {
        for (let i = 0; i < width / 6; i++) {
          const x = rng() * width;
          pine(c, x, elevation(line, x) + 4, rng() * 14 + 4, paint.ridges[layer][2], rng, paint.ridges[layer][1]);
        }
        for (const side of [-1, 1]) {
          const x = width * 0.5 + side * clamp(aspect * 274, 171, 840);
          village(c, x, elevation(line, x) + 19, 0.48 + index * 0.017, index === 2);
        }
      }
      if (layer === 3) {
        for (let i = 0; i < width / 3; i++) {
          const x = rng() * width;
          pine(c, x, elevation(line, x) + 11, 12 + rng() * 29, paint.pine[0], rng, paint.pine[1]);
        }
      }
      this.layers.push(c.canvas);
    }
  }
  paint(c: Pen, w: number, h: number, heading: number, dy: number) {
    const scale = h / 1000;
    for (let i = 0; i < this.layers.length; i++) {
      const drift = clamp(heading, -0.81, 0.81) * (166 + i * 57);
      c.drawImage(
        this.layers[i],
        w * 0.5 - (this.width * 0.5 + drift) * scale,
        Math.min(-1, dy - 4) + i * dy * 0.14,
        this.width * scale,
        h * 0.481,
      );
    }
  }
}

type Sprite = 'rock' | 'thicket' | 'tree' | 'cottage' | 'crowd' | 'bigrock' | 'lamp' | 'flag' | 'post' | 'pine';
export type Place = { at: number; x: number; kind: Sprite; scale: number; variant: number };
const umber = '#423136';
function cheer(c: Pen, i: number, pose: number, night: boolean) {
  const pal = silks[i % 6];
  const white = night ? '#be9f7b' : '#ffe2a7';
  oval(c, '#0c14296b', 0, 0, 27, 4);
  poly(c, ink, [-12, -42, 12, -42, 12, 0, 2, 0, 0, -24, -5, 0, -16, 0, -11, -4]);
  poly(c, '#33404a', [-10, -35, 9, -36, -2, -23, 0, -30, -9, -18]);
  for (const side of [-1, 1]) {
    const raise = (i + pose + (side < 0 ? 1 : 0)) % 3 === 0;
    const ax = side * (raise ? 18 : 14),
      ay = raise ? -79 : -42;
    const arm = [9 * side, -57, 17 * side, -49 - (raise ? 11 : 0), ax, ay];
    stroke(c, ink, 9, arm);
    stroke(c, white, 5, arm);
    oval(c, '#d68a4e', ax, ay, 3.7, 5);
  }
  poly(c, ink, [-14, -60, 0, -64, 15, -61, 10, -34, -12, -34]);
  poly(c, pal[1], [-12, -58, 0, -61, 12, -59, 8, -37, -9, -37]);
  stroke(c, pal[3], 1.6, [-9, -58, -6, -39, 4, -39, 7, -58]);
  box(c, '#a62c18', -11, -40, 22, 5);
  box(c, ink, -9, -75, 18, 14);
  box(c, '#ba6133', -7, -72, 13, 10);
  poly(c, '#eea25c', [-8, -71, -2, -69, -3, -63, -7, -65]);
  box(c, ink, -10, -78, 20, 7);
  box(c, '#d9401f', -9, -78, 17, 3);
}
export class Stamps {
  ink = new Map<string, HTMLCanvasElement>();
  index: number;
  constructor(index: number) {
    this.index = index;
  }
  get(kind: Sprite, variant: number) {
    const key = kind + variant;
    const old = this.ink.get(key);
    if (old) return old;
    const r = random(variant * 14 + 155),
      paint = paints[this.index],
      night = this.index === 2;
    const c = surface(260, 260, kind === 'pine' || kind === 'cottage' ? 1.4 : 1);
    c.translate(130, 233);
    if (kind === 'pine') {
      oval(c, '#08142250', 9, 0, 91, 12);
      for (let i = 0; i < 4; i++) pine(c, (r() - 0.5) * 161, 6, 67 + r() * 92, paint.pine[0], r, paint.pine[1]);
      pine(c, 0, 5, 216, paint.pine[0], r, paint.pine[1]);
      for (let i = 0; i < 17; i++) {
        const y = -176 + r() * 128;
        poly(c, paint.pine[2], [-31 - y * 0.13, y, -42 - y * 0.14, y + 21, -12, y + 9, -22, y + 10]);
      }
    } else if (kind === 'tree') {
      oval(c, '#0b192457', 0, -1, 92, 13);
      stroke(c, ink, 19, [-3, 1, 3, -112, -24, -164]);
      stroke(c, umber, 13, [-6, 1, 1, -91, 40, -143]);
      stroke(c, paint.rock[2], 4, [-10, 1, -7, -86, -31, -143]);
      stroke(c, ink, 9, [-2, -46, -41, -96, -56, -112]);
      for (let j = 0; j < 92; j++) {
        const angle = TAU * r(),
          a = Math.sqrt(r()),
          x = Math.cos(angle) * a * 84,
          y = -141 + Math.sin(angle) * a * 55;
        const light = (x + y + 139) / 121;
        const tone = light > 0.36 ? paint.pine[0] : light > -0.09 ? paint.pine[1] : paint.shade;
        oval(c, tone, x, y, 12 + 18 * r(), 9 + 17 * r(), r() - 0.5);
        if (light < -0.13) {
          poly(c, light < -0.58 ? paint.light : paint.field, [
            x - 16,
            y,
            x - 12,
            y - 11,
            x + 1,
            y - 18,
            x + 11,
            y - 14,
            x - 2,
            y - 9,
            x + 3,
            y - 6,
          ]);
        }
      }
    } else if (kind === 'rock' || kind === 'bigrock') {
      oval(c, '#0a162451', 12, 0, 105, 12);
      for (let j = 0; j < 10; j++) {
        const x = (r() - 0.5) * 137 - 23;
        crag(c, x, 4, 31 + r() * 55, (1 - Math.abs(x) * 0.005) * r() * 90 + 24, paint.rock, r);
      }
      if (kind === 'bigrock') {
        const [shade, base, light] = paint.rock;
        path(c, 'M-112 2L-89-74-61-87-49-142-8-174 21-166 43-157 50-133 68-114 77-73 110-16 93 1Z', shade);
        path(c, 'M-111-6L-88-74-61-87-49-142-8-174 18-162 4-153-22-98-11-110-46-45-83-12-69-64Z', base);
        path(c, 'M-49-142L-8-174 21-166 43-157 22-156 1-158-35-134-50-110-42-133Z', light);
        path(c, 'M17-157L36-155 6-121 0-88-17-71 1-127-17-118Z', base);
        path(c, 'M-89-75L-56-89-41-84-62-78-78-55Z', light);
        path(c, 'M42-141L68-114 75-80 64-89 54-120 44-119 29-108Z', base);
        for (let j = 0; j < 20; j++) {
          const x = r() * 59 - 41,
            y = -130 + r() * 78;
          poly(c, j % 3 ? shade : base, [x, y, x + 5, y - 3, x - r() * 19, y + 32]);
        }
        for (let j = 0; j < 11; j++) {
          const x = -115 + r() * 183;
          crag(c, x, 6, 21 + r() * 39, 11 + r() * 47, paint.rock, r);
        }
        pine(c, 64, 7, 74 + r() * 77, paint.pine[0], r, paint.pine[1]);
      }
    } else if (kind === 'thicket') {
      oval(c, '#1e1a2144', 2, 1, 110, 10);
      for (let k = 0; k < 75; k++) {
        const x = (r() - 0.5) * 212,
          y = -(r() * 58 + 25) * (1 - Math.abs(x) * 0.0052);
        poly(c, k % 2 ? paint.shade : paint.field, [x - 12, 4, x - 17 + r() * 28, y, x + 6, 4]);
        if (k % 3 === 0) poly(c, paint.light, [x - 14, 2, x + 5, y - 9, x - 5, -7]);
        if (k % 4 === 0) oval(c, k % 12 ? '#c92e1a' : paint.hot, x, y, 5, 3.6);
      }
    } else if (kind === 'cottage') {
      oval(c, '#111d284f', 4, 3, 113, 16);
      pine(c, -71, 9, 184, paint.pine[0], r, paint.pine[1]);
      cottage(c, 6, 4, 4, night);
      for (let i = 0; i < 5; i++) crag(c, -78 + r() * 159, 6, 20 + r() * 25, 12 + r() * 13, paint.rock, r);
      if (night) halo(c, -30, -49, 68, '#ff9c4166');
    } else if (kind === 'crowd') {
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate((j - 1.5) * 57, 4 - r() * 9);
        c.scale(1.26, 1.17 + r() * 0.3);
        cheer(c, j + variant, variant, night);
        c.restore();
      }
    } else if (kind === 'lamp') {
      box(c, ink, -6, -104, 12, 108);
      box(c, '#976038', -5, -103, 3, 106);
      path(c, 'M-7-98L-17-132H17L7-98Z', ink);
      path(c, 'M-10-126Q-28-149-7-169L-4-153Q6-167 1-187Q32-157 14-126Z', '#ee581c');
      path(c, 'M-6-125Q-16-142-4-155L-1-144 7-166Q17-145 7-125Z', '#fff09c');
      halo(c, 0, -142, 114, '#ff9e3990');
    } else if (kind === 'post') {
      path(c, 'M-9 2L-12-141 0-150 9-140 11 3Z', ink);
      box(c, '#9d5932', -8, -138, 9, 139);
      box(c, paint.hot, -9, -141, 3, 141);
      box(c, '#b72517', -11, -138, 18, 33);
      box(c, cream, -11, -116, 18, 7);
    } else {
      box(c, ink, -5, -219, 10, 224);
      box(c, '#f1b665', -4, -216, 3.4, 216);
      oval(c, ink, 0, -220, 7, 7);
      oval(c, '#efb650', -1, -222, 4, 4);
      path(c, 'M5-212Q47-221 78-200L110-194 81-175 111-152Q69-163 42-155L6-152Z', '#aa231a', ink, 2.4);
      path(c, 'M6-212L43-213 16-209 13-156 6-153Z', '#f2782c');
      path(
        c,
        'M8-208L38-211 12-205 12-157 8-156ZM16-189L37-190 37-204 45-204 45-190 65-188 65-180 45-181 45-161 37-161 37-181 16-180Z',
        cream,
      );
      path(c, 'M66-202L92-193 69-194 77-164 66-166Z', '#db3f1b');
    }
    this.ink.set(key, c.canvas);
    return c.canvas;
  }
}
const cream = '#ffdf99';

export function layout(track: Route): Place[] {
  const r: Seed = random(828 + track.index);
  const list: Place[] = [];
  function add(at: number, x: number, kind: Sprite, scale: number, variant = Math.floor(r() * 3)) {
    list.push({ at, x, kind, scale, variant });
  }
  for (const side of [-1, 1]) {
    for (let at = -12; at < track.length + 133; at += 3.4) {
      if (track.bridges.some(([a, b]) => a <= at && at <= b)) continue;
      const value = r();
      if (r() < 0.78) add(at, side * (6.25 + r() * 1.55), value < 0.37 ? 'rock' : 'thicket', 0.72 + r() * 1.53);
      if (r() < 0.64)
        add(at - 1.7, side * (8.2 + r() * 3.8), value < 0.32 ? 'bigrock' : 'thicket', 1.9 + r() * 3.1);
      if (r() < (track.index === 1 ? 0.66 : 0.31))
        add(at, side * (12 + r() * 9), r() < 0.68 ? 'pine' : 'tree', 5.1 + r() * 5.25);
      if (r() < 0.37) add(at, side * (21 + r() * 22), r() < 0.55 ? 'pine' : 'bigrock', 6 + r() * 9);
      if (r() < 0.23 && at >= 27 && at < track.length - 30)
        add(
          at - 2,
          side * (8.2 + r() * 2.6),
          track.index === 1 ? 'pine' : r() < 0.25 ? 'cottage' : 'tree',
          3.7 + r() * 3.7,
        );
    }
    for (let at = -4; at < track.length + 4; at += 4) {
      const bridge = track.bridges.some(([a, b]) => a <= at && at <= b);
      if (bridge) continue;
      const party = at < 13 || Math.abs(at - track.length) < 31 || Math.abs(at - 340) < 8;
      if (party) add(at + 1, side * 8.1, 'crowd', 3.42 + r() * 0.28);
      if (at % 32 === 0 || (party && at % 12 === 0)) add(at, side * 6.24, 'flag', 3.44, 0);
      else if (track.index === 2 && at % 12 === 0) add(at, side * 6.14, 'lamp', 2.9, 0);
      else if (at % 8 === 0 || party) add(at, side * 5.8, 'post', 1.39, 0);
    }
    add(track.length + 45, side * 9.8, 'cottage', 8.82, 0);
  }
  return list.sort((a, b) => b.at - a.at);
}
