import { ground } from '../game/chapters.ts';
import { WALL_HEIGHT } from '../game/simulation.ts';
import { clamp, lerp, mod, random } from '../math.ts';
import { banner } from './banner.ts';
import { Battle, distantRanks } from './battle.ts';
import {
  cottage,
  crag,
  drawRepeat,
  elevation,
  flock,
  oval,
  pine,
  poly,
  ridge,
  sky,
  skyline,
  sun,
  surface,
  village,
  wash,
} from './land.ts';
import type { Pen, Point, Seed } from './land.ts';

const ink = '#101e28';
const schemes = [
  {
    sky: ['#498495', '#fae1a9', '#ffcd85'],
    sun: '#fff5bc',
    halo: '#ffe2a2bf',
    ridges: [
      ['#9da49a', '#ffe3ab', '#7d9294', '#ffeac4'],
      ['#567881', '#bdad82', '#335967', '#f7d496'],
      ['#475e56', '#7a8058', '#2e4e4b', '#d69c55'],
      ['#263d3d', '#3d5945', '#193239', '#b48a48'],
    ],
    path: ['#ffdc90', '#cea063', '#98643e', '#6c4935'],
    rocks: ['#273239', '#694b3c', '#ae7a49'],
    grass: '#dd9638',
  },
  {
    sky: ['#263e52', '#889d9d', '#f6bd80'],
    sun: '#d1cfb1',
    halo: '#ffe6a685',
    ridges: [
      ['#87959b', '#a9b5b2', '#697d89', '#ecd4b0'],
      ['#455e69', '#748386', '#2d4a56', '#aab3a0'],
      ['#2c454c', '#465c5a', '#233b42', '#658275'],
      ['#1b3139', '#223c40', '#132931', '#63816b'],
    ],
    path: ['#debd8e', '#8e8072', '#62574d', '#403c39'],
    rocks: ['#18252d', '#384349', '#605c51'],
    grass: '#95824d',
  },
  {
    sky: ['#101a39', '#37576b', '#d2785c'],
    sun: '#fff4ce',
    halo: '#99d9ff82',
    ridges: [
      ['#66778c', '#a89891', '#4a6179', '#adaca2'],
      ['#334e66', '#667582', '#273c56', '#94acae'],
      ['#23394d', '#364859', '#1b2d40', '#6b7772'],
      ['#132330', '#162b38', '#0f1f30', '#465c63'],
    ],
    path: ['#c0b9a2', '#736862', '#575053', '#33343b'],
    rocks: ['#101b2a', '#263343', '#474550'],
    grass: '#83774b',
  },
  {
    sky: ['#9b5552', '#f8a457', '#ffd58e'],
    sun: '#fff8bf',
    halo: '#ffcf71bd',
    ridges: [
      ['#c67d55', '#ecad63', '#a16453', '#ffda87'],
      ['#855450', '#be7048', '#69464b', '#fdb758'],
      ['#483743', '#684746', '#342e38', '#d88743'],
      ['#2d2833', '#4e3739', '#222530', '#92412a'],
    ],
    path: ['#ffca72', '#cd8254', '#8d4d39', '#5f3532'],
    rocks: ['#251f2c', '#542e30', '#8d5135'],
    grass: '#cc6a25',
  },
];

function tuft(c: Pen, x: number, y: number, h: number, shade: string, r: Seed) {
  for (let i = 0; i < 7; i++) {
    const dx = h * (r() - 0.6) * 1.16;
    poly(c, shade, [x + h * 0.16, y, x + dx, y - (0.25 + r() * 0.75) * h, x - h * 0.18, y]);
  }
}

// Low scrub and outcrops on the exposed plateau east of Bileća.
function karst(c: Pen, edge: Point[], r: Seed, fill: string[]) {
  for (let i = 0; i < 225; i++) {
    const x = r() * TILE;
    const y = elevation(edge, x) + 6 + r() * 72;
    const size = 3 + 10 * r();
    if (i % 4 === 0) {
      crag(c, x, y, 14 + size * 2, size * 0.95, [fill[2], fill[1], fill[3]], r);
      continue;
    }
    const h = y - size * 0.58;
    const col = i % 5 ? fill[2] : fill[0];
    for (let j = -2; j <= 2; j++) {
      const u = x + j * size * 0.48;
      const v = h + Math.abs(j) * size * 0.16 + r() * 2;
      oval(c, col, u, v, size * (r() * 0.34 + 0.43), size * 0.56, 0.63 * r());
      if (j < 0)
        poly(c, fill[1], [
          u - size * 0.52,
          v,
          u - size * 0.39,
          v - size * 0.54,
          u + 0.7 * size,
          v - 0.33 * size,
          u,
          v - 0.23 * size,
        ]);
    }
  }
}

function bank(c: Pen, w: number, stage: number, r: Seed) {
  const colors = schemes[stage].ridges[3];
  const pts: number[] = [0, 200];
  for (let i = 0; i <= w; i += 5) pts.push(i, 56 + 16 * Math.sin((4 * Math.PI * i) / w) + 6 * r());
  pts.push(w, 200);
  poly(c, colors[0], pts);
  for (let i = 0; i < 240; i++) {
    const x = r() * w;
    const y = 66 + 16 * Math.sin((4 * Math.PI * x) / w);
    if (i % 4 === 0) crag(c, x, y - 2, 30 + r() * 55, 9 + r() * 21, [colors[2], colors[1], colors[3]], r);
    else tuft(c, x, y, 8 + r() * 21, i % 5 ? colors[2] : colors[3], r);
  }
}

const TILE = 1800;
const DEPTH = 410;
function rangeLayer(no: number, stage: number, quality: number) {
  const seed = stage * 130 + no * 46 + 15;
  const r = random(seed);
  const c = surface(TILE, DEPTH, quality);
  const colors = schemes[stage].ridges[no];
  const plateau = stage === 3;
  const h = (plateau ? [158, 211, 267, 347] : [135, 187, 252, 347])[no];
  if (no === 3) {
    c.save();
    c.translate(0, h - 57);
    bank(c, TILE, stage, r);
    c.restore();
    return c.canvas;
  }
  const count = (plateau ? [12, 10, 9] : [15, 13, 11])[no];
  const knots: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const v = i === 0 || i === count ? 0 : (r() - 0.5) * (plateau ? 62 - no * 15 : no === 2 ? 73 : 102);
    knots.push([(i * TILE) / count, h + v + (plateau ? 20 - no * 5 : 22) * Math.sin((i * Math.PI * 4) / count)]);
  }
  const shape = skyline(knots, plateau ? 28 - no * 9 : no === 2 ? 28 : 58, seed + 9);
  if (plateau && no === 2) distantRanks(c, shape, r);
  ridge(c, shape, DEPTH, colors, seed, plateau ? 0.77 : 1.18);
  if (no === 1 && stage !== 3) {
    const n = stage === 1 ? 510 : 190;
    for (let i = 0; i < n; i++) {
      const x = r() * TILE;
      pine(c, x, elevation(shape, x) + 8, 6 + r() * (stage === 1 ? 50 : 14), colors[2], r);
    }
  }
  if (no === 2) {
    if (plateau) karst(c, shape, r, colors);
    else
      for (let i = 0; i < 320; i++) {
        const x = r() * TILE,
          y = elevation(shape, x);
        const size = (stage === 1 ? 29 : 12) + r() ** 2 * [54, 123, 64, 22][stage];
        const shade = i % 5 ? colors[2] : colors[1];
        pine(c, x, y + 14, size, shade, r, i % 4 ? undefined : colors[1]);
      }
    if (stage !== 3) {
      for (const x of [158, 685, 1382]) {
        if (stage !== 1 && x === 685) village(c, x, elevation(shape, x) + 13, 0.81, stage === 2);
        else {
          cottage(c, x, elevation(shape, x) + 1, 0.69, stage !== 0);
          if (x > 200) cottage(c, x + 34, elevation(shape, x + 34) + 3, 0.89, stage !== 0);
        }
      }
    }
    for (let i = 0; i < 110; i++) {
      const x = r() * TILE;
      const y = elevation(shape, x) + 51 + r() * 55;
      if (!plateau && i % 5 === 0) pine(c, x, y, 74 + r() * 59, colors[2], r, colors[0]);
      else crag(c, x, y, 28 + r() * 81, 13 + r() * 43, [colors[2], colors[0], colors[1]], r);
    }
  }
  c.fillStyle = wash(c, h - 22, DEPTH, [colors[1] + '00', schemes[stage].sky.at(-1)! + '31']);
  c.fillRect(0, h - 22, TILE, DEPTH - h + 22);
  return c.canvas;
}

const STRIP = 720;
const TOP = 88;
function terrainTile(stage: number, i: number, scale: number) {
  const c = surface(STRIP, 440, scale);
  const r = random((i + 100) * 437 + stage * 1237);
  const { path, rocks, grass } = schemes[stage];
  const y = (x: number) => TOP - ground(i * STRIP + x, stage);
  const line = (height: number, roughness = 0) => {
    const pts: number[] = [-1, 445];
    for (let x = 0; x <= STRIP; x += 4) pts.push(x, y(x) + height + r() * roughness);
    pts.push(STRIP + 1, 445);
    return pts;
  };
  for (let j = 0; j < 135; j++) {
    const x = r() * STRIP;
    const h = 6 + 22 * r();
    if (j % 7) tuft(c, x, y(x) + 2, h, j % 2 ? grass : path[3], r);
    else crag(c, x, y(x) + 4, 15 + r() * 25, 8 + r() * 14, rocks, r);
  }
  poly(c, ink, line(0));
  for (let k = 0; k < 4; k++) {
    const base = 49 + k * 59;
    const groups = Math.round(21 - k * 3);
    for (let j = 0; j < groups; j++) {
      const x = (j * STRIP) / groups;
      const xx = x + 2 + r() * 9;
      const w = STRIP / groups + 24 * r() + 12;
      const height = 24 + r() * 64;
      crag(c, xx, y(x) + base + 58, w, height, rocks, r);
    }
  }
  const ledge = line(16, 12).slice(2, -2);
  for (let x = STRIP; x >= 0; x -= 4) ledge.push(x, y(x) + 39 + r() * 16);
  poly(c, rocks[1], ledge);
  for (let j = 0; j < 49; j++) {
    const x = r() * STRIP;
    crag(c, x, y(x) + 43 + 22 * r(), 16 + r() * 54, 11 + r() * 26, rocks, r);
  }
  for (let k = 3; k >= 0; k--) {
    const thickness = [3, 16, 22, 32][k],
      roughness = [1.8, 6, 9, 9][k];
    const pts = line(0).slice(2, -2);
    for (let x = STRIP; x >= 0; x -= 4) pts.push(x, y(x) + thickness + roughness * r());
    poly(c, path[k], pts);
  }
  for (let j = 0; j < 180; j++) {
    const x = r() * STRIP,
      pos = y(x) + 3 + r() * 18;
    const col = r() < 0.5 ? path[0] : path[3];
    if (j % 4 === 0) poly(c, col, [x, pos, x + 4 + r() * 15, pos + 1, x + 4, pos + 2.25]);
    else oval(c, col, x, pos, r() * 2.7, 0.35 + r() * 0.77, -0.11);
    if (j % 5 === 0) tuft(c, x, y(x) + 29 + r() * 27, 6 + r() * 21, r() < 0.5 ? grass : rocks[0], r);
  }
  // Fade rock detail into a quiet area for the thumb controls.
  c.fillStyle = wash(c, TOP + 30, TOP + 220, ['#0c192200', '#101a23dd', '#0c1721']);
  c.fillRect(0, TOP + 30, STRIP, 440 - TOP - 30);
  return c.canvas;
}

export function camp(c: Pen, x: number, y: number, time: number, night: boolean) {
  c.save();
  c.translate(x, y);
  const rope = night ? '#263240' : '#595041';
  const warm = night ? '#b57040' : '#f3d195';
  const dim = night ? '#4d403d' : '#ac7850';
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(i * 115, i ? -9 : 0);
    c.scale(i ? 0.84 : 1, i ? 0.84 : 1);
    poly(c, rope, [-40, 0, 4, -73, 9, -74, 45, -2, 37, -2, 6, -70]);
    poly(c, dim, [-65, 2, -39, -66, 5, -70, 42, 0]);
    poly(c, warm, [-27, 2, 6, -70, 44, 1]);
    poly(c, rope, [-8, 3, 6, -66, 24, 1]);
    poly(c, dim, [-6, 2, 6, -61, 1, -4]);
    c.restore();
  }
  c.translate(73, 0);
  const light = c.createRadialGradient(0, -10, 1, 0, -10, 80);
  light.addColorStop(0, '#ffb03cc2');
  light.addColorStop(1, '#ff8a1000');
  c.fillStyle = light;
  c.fillRect(-80, -90, 160, 160);
  for (let i = 0; i < 5; i++) {
    const u = i * 5 - 10;
    const h = 18 + 10 * Math.sin(time * 11 + i * 51);
    poly(c, '#e95224', [u - 6, 0, u - 1, -h, u + 8, 0]);
    poly(c, '#ffd468', [u - 4, 0, u + 1, -h * 0.63, u + 4, 0]);
  }
  c.restore();
}

export class Scenery {
  stage: number;
  layers: HTMLCanvasElement[];
  tiles = new Map<number, HTMLCanvasElement>();
  backdrop!: HTMLCanvasElement;
  battle?: Battle;
  quality: number;
  w = 1;
  h = 1;
  constructor(stage: number, quality: number) {
    this.stage = stage;
    if (stage === 3) this.battle = new Battle();
    this.quality = clamp(quality, 0.9, 1.6);
    this.layers = [0, 1, 2, 3].map((i) => rangeLayer(i, stage, this.quality));
  }
  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const c = surface(w, h, this.quality);
    const s = schemes[this.stage];
    const isNight = this.stage === 2;
    sky(c, w, h * 0.7, s.sky, 61 + this.stage * 51, isNight ? 0.29 : 0.42);
    if (isNight) {
      const r = random(287);
      for (let i = 0; i < 130; i++) oval(c, '#fffbd5a3', r() * w, r() * h * 0.44, r() * 1.1, 0.8);
    }
    sun(
      c,
      w * (this.stage === 1 ? 0.34 : 0.71),
      h * 0.295,
      Math.min(w, h) * (0.062 + (isNight ? 0 : 0.052)),
      s.sun,
      s.halo,
    );
    this.backdrop = c.canvas;
  }
  vista(c: Pen, offset: number, baseline: number, time: number) {
    const { w, h, stage } = this;
    c.drawImage(this.backdrop, 0, 0, w, h);
    const k = clamp(h / 540, 0.82, 1.72);
    const noon = stage === 0;
    const distant = h * (w < h ? 0.64 : 0.69);
    if (noon || stage === 3)
      flock(c, w + 100 - mod(time * 16 + offset * 0.04 + 134, w + 190), h * 0.32, 0.53, time, '#33474c');
    for (let i = 0; i < 4; i++) {
      const parallax = [0.055, 0.13, 0.295, 0.58][i];
      const line = lerp(distant, baseline, parallax * 0.98);
      const y = line - k * 357 + (i < 2 ? -10 : 0);
      drawRepeat(c, this.layers[i], offset * parallax, y, TILE * k, DEPTH * k, w);
      if (i === 1) this.battle?.smoke(c, w, offset, line, k, time);
      if (i === 2) {
        this.battle?.company(c, w, offset, line, k, time);
        const spacing = stage === 2 ? 560 : 1230;
        for (let j = Math.floor((offset * 0.46 - 255) / spacing); j * spacing < offset * 0.46 + w + 100; j++) {
          const x = j * spacing - offset * 0.46 + 140;
          if (stage === 2 || (stage === 0 && j % 2 === 1)) camp(c, x, line - 16, time, stage === 2);
          else if (stage === 1) {
            const r = random(j + 9043);
            for (let n = 0; n < 4; n++) pine(c, x + n * 56, line + 12, 156 + r() * 175, '#1e343b', r, '#374d4c');
          }
        }
      }
    }
  }
  ground(c: Pen, offset: number, baseline: number) {
    const n = Math.floor(offset / STRIP);
    const last = Math.ceil((offset + this.w) / STRIP);
    for (let i = n; i <= last; i++) {
      if (!this.tiles.has(i)) this.tiles.set(i, terrainTile(this.stage, i, this.quality));
      c.drawImage(this.tiles.get(i)!, i * STRIP - offset, baseline - TOP, STRIP + 0.55, 440);
    }
    for (const key of this.tiles.keys()) if (key < n - 1 || key > last + 1) this.tiles.delete(key);
  }
  foreground(c: Pen, offset: number, baseline: number) {
    const factor = offset * 1.34;
    for (let j = Math.floor(factor / 310); j <= (factor + this.w + 180) / 310; j++) {
      const r = random(j * 2905);
      const x = j * 310 - factor + 44;
      const y = baseline + 141 + 15 * r();
      for (let i = 0; i < 8; i++) {
        const px = x - r() * 121;
        const size = 25 + r() * 88;
        tuft(c, px, y, size, '#0d1b23', r);
        if (i % 3 === 0) {
          c.lineWidth = 1.6;
          poly(c, '#16262b', [px, y, px + 6, y - 29, px + 3, y - size - 18], false);
          oval(c, '#19282b', px + 3, y - size - 15, 2.3, 10);
        }
      }
    }
  }
  flag(c: Pen, x: number, y: number, time: number, lift: number) {
    c.save();
    c.translate(x, y);
    const r = random(492);
    c.save();
    c.translate(0, -lift * 23);
    c.fillStyle = '#402a23';
    c.fillRect(-3, -208, 7, 215);
    c.fillStyle = '#efa84a';
    c.fillRect(-2, -208, 2, 210);
    poly(c, '#ffcf6e', [-6, -208, 0, -221, 6, -208, 0, -200]);
    banner(c, 0, -199, 106, 75, time);
    c.restore();
    for (let i = 0; i < 7; i++)
      crag(c, -32 + r() * 52, 1 + r() * 6, 10 + r() * 18, 8 + r() * 18, schemes[this.stage].rocks, r);
    c.restore();
  }
}

export function dryWall(c: Pen, x: number, y: number, stage: number) {
  const r = random(109);
  c.save();
  c.translate(x, y);
  c.scale(1, WALL_HEIGHT / 54);
  const rock = stage === 2 ? '#6a7176' : '#b88756';
  const shine = stage === 2 ? '#f0c984' : '#ffe19a';
  poly(c, '#17222a', [-39, 8, -32, -52, 28, -55, 35, -29, 41, 9]);
  for (let i = 0; i < 4; i++) {
    const width = 76 - i * 4;
    const pieces = i % 2 ? 3 : 4;
    const step = width / pieces;
    for (let j = 0; j < pieces; j++) {
      const a = -width * 0.5 + j * step,
        b = a + step - 1;
      const bottom = 3 - i * 14;
      poly(c, rock, [
        a,
        bottom,
        b - 3,
        bottom - 0.5,
        b,
        bottom - 9,
        b - 4,
        bottom - 14,
        a + 3,
        bottom - 13,
        a - 1,
        bottom - 6,
      ]);
      poly(c, '#59453c', [a, bottom, b - 2, bottom, b - 5, bottom - 6, a + 1, bottom - 4]);
      poly(c, shine, [
        a + 1,
        bottom - 9,
        a + 4,
        bottom - 13,
        b - 2,
        bottom - 14,
        b,
        bottom - 11,
        b - 11,
        bottom - 11,
        a + 5,
        bottom - 7,
      ]);
      oval(c, '#66412b', a + 5 + r() * 7, bottom - 6, 1.8, 1);
    }
  }
  poly(c, '#7a1f16', [-27, -54, 0, -55, -5, -20, -11, -14, -13, -22, -24, -13, -21, -44]);
  poly(c, '#f2451a', [-26, -55, -2, -56, -10, -51, -13, -29, -15, -43, -21, -33]);
  c.restore();
}
