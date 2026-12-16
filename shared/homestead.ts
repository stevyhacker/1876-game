import { crag, oval, poly, type Pen, surface } from '../src/art/land.ts';
import { mod, random, TAU } from '../src/math.ts';
import { box, stroke, path, halo, masonry, ink, bone, watchtower } from '../v2/src/stone.ts';
import { tent } from '../v2/src/terrain.ts';

export type Building =
  | 'home'
  | 'keep'
  | 'pen'
  | 'pit'
  | 'saw'
  | 'fair'
  | 'camp'
  | 'mill'
  | 'barn'
  | 'hut'
  | 'den'
  | 'tower'
  | 'well';
const blocks = new Map<string, HTMLCanvasElement>();
function cottage(c: Pen, red: boolean, high: boolean, wood: boolean, snow: boolean) {
  const r = random(125);
  const h = high ? 55 : 33;
  c.save();
  c.lineJoin = 'round';
  path(c, 'M-39-20L-18-28L81-17L48 1L7 6Z', '#261f2252');
  // Front and return faces are separate projections so the masonry meets at a quoin.
  c.save();
  c.translate(-35, -8);
  c.transform(1, 0.29, 0, 1, 0, 0);
  box(c, ink, -2, -h - 2, 44, h + 4);
  if (wood) {
    for (let j = 0; j < h; j += 5) box(c, j % 2 ? '#bb7034' : '#9f5426', 0, -h + j, 40, 4.2);
  } else masonry(c, 40, h, 5.4, r);
  box(c, ink, 11, -25, 17, 25);
  box(c, '#733d21', 13, -22, 10, 22);
  box(c, '#f5c27d', 9, -27, 21, 3);
  for (let j = 0; j < 3; j++) box(c, '#412723', 15 + j * 3, -22, 1, 22);
  stroke(c, '#cc843e', 1.8, [13, -20, 23, -20, 23, -19, 13, -5, 23, -5]);
  if (high) {
    box(c, ink, 13, -48, 14, 13);
    box(c, '#ffd57a', 14, -47, 5, 7);
    box(c, bone, 10, -35, 20, 2);
  }
  c.restore();
  c.save();
  c.translate(5, 3);
  c.transform(1, -0.39, 0, 1, 0, 0);
  box(c, ink, -1, -h - 1, 37, h + 3);
  if (wood) {
    for (let j = 0; j < h; j += 5) box(c, '#553320', 0, -h + j, 34, 4);
  } else masonry(c, 34, h, 5, r, true);
  for (const j of high ? [0, 1] : [0]) {
    for (const x of [4, 21]) {
      box(c, ink, x, -23 - 22 * j, 9, 12);
      box(c, '#cc8752', x + 1, -22 - 22 * j, 3, 8);
      box(c, '#cca067', x - 2, -12 - 22 * j, 13, 1.8);
    }
  }
  box(c, '#10191f80', 0, -h, 35, 8);
  c.restore();
  c.translate(0, -h);
  path(c, 'M-38-8L-17-36L7 5Z', wood ? '#c6793d' : '#ffe1a0', ink, 2.8);
  path(c, 'M-10-12L-21-15L-21-23L-11-19Z', ink);
  path(
    c,
    'M-44-7L-18-42L18-54L46-11L5 7L-18-33L-39-4Z',
    snow ? '#fff2d6' : red ? '#bd3a1a' : '#384548',
    ink,
    3,
  );
  const roof = snow ? '#b6ced4' : red ? '#75241c' : '#12202a';
  for (let j = 0; j < 8; j++) stroke(c, roof, 1.05, [-16 + j * 4.9, -39 - j * 1.63, 6 + j * 5, 3 - j * 2.04]);
  for (let j = 0; j < 6; j++) stroke(c, roof, 1.3, [-11 + 4 * j, -30 + 6.6 * j, 26 + 3.9 * j, -43 + 6.4 * j]);
  poly(c, snow ? '#fff9ea' : red ? '#f78332' : '#748581', [-40, -9, -18, -42, 18, -54, 20, -50, -17, -36]);
  stroke(c, bone, 2, [-42, -7, -18, -40, 5, 5]);
  if (!wood) {
    path(c, 'M7-39V-59L14-62L19-59V-43Z', '#bc7244', ink, 2.2);
    box(c, bone, 8, -59, 5, 17);
    box(c, ink, 5, -63, 16, 5);
  }
  c.restore();
}
export function fence(c: Pen, x: number, y: number, w: number, h: number, n: number, stone = false) {
  c.save();
  c.lineCap = 'round';
  for (let j = 0; j < n; j++) {
    const ax = x + (j * w) / n,
      ay = y + (j * h) / n,
      bx = x + ((j + 1) * w) / n,
      by = y + ((j + 1) * h) / n;
    if (stone) {
      stroke(c, ink, 10, [ax, ay - 4, bx, by - 4]);
      stroke(c, j % 2 ? '#bf9263' : '#a28665', 7, [ax, ay - 5, bx, by - 5]);
      stroke(c, '#ffe4a6', 3, [ax, ay - 8, bx - 1, by - 8]);
    } else {
      stroke(c, ink, 4, [ax, ay - 7, bx, by - 7]);
      stroke(c, '#e7a65b', 1.8, [ax, ay - 8, bx, by - 8]);
    }
  }
  if (!stone)
    for (let j = 0; j <= n; j++) {
      const ax = x + (j * w) / n,
        ay = y + (j * h) / n;
      stroke(c, ink, 4, [ax, ay, ax - 1, ay - 11]);
      stroke(c, '#e7a65b', 1.7, [ax - 1, ay - 2, ax - 2, ay - 12]);
    }
  c.restore();
}
function paintBlock(c: Pen, type: Building, snow: boolean) {
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const r = random(918);
  oval(c, '#30211e68', 2, -2, 48, 12);
  switch (type) {
    case 'tower':
    case 'keep':
      c.save();
      c.scale(0.3, 0.3);
      watchtower(c);
      c.restore();
      if (type === 'keep') {
        c.translate(-26, 4);
        c.scale(0.71, 0.71);
        cottage(c, true, false, false, snow);
      }
      break;
    case 'pit':
      for (let j = 0; j < 7; j++)
        crag(
          c,
          -47 + r() * 54,
          -17 + j * 3,
          21 + r() * 34,
          (7 - j) * 8,
          ['#323c3c', '#838173', '#f8d399'],
          r,
        );
      for (let j = 0; j < 8; j++) {
        const x = -22 + (j % 4) * 15,
          y = -Math.floor(j / 4) * 9;
        box(c, ink, x, y - 9, 15, 10);
        box(c, '#d2a46b', x + 1, y - 8, 12, 7);
        box(c, bone, x + 1, y - 8, 12, 2);
      }
      break;
    case 'camp':
    case 'den':
      tent(c, -14, -13, 1.15, type === 'camp');
      tent(c, 19, -1, 0.92);
      tent(c, -30, 3, 0.66);
      break;
    case 'fair':
      for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(j ? 18 : -19, j ? 3 : -8);
        box(c, ink, -23, -35, 46, 33);
        box(c, '#824623', -20, -14, 40, 10);
        for (let k = 0; k < 7; k++) oval(c, k % 2 ? '#ee9a28' : '#de3c1d', k * 5 - 15, -15, 3, 3);
        for (let k = 0; k < 6; k++) {
          const x = -20 + k * 7;
          poly(c, k % 2 ? '#bd2618' : bone, [x - 2, -24, x + 5, -22, x + 11, -41, x + 4, -42]);
          oval(c, k % 2 ? '#922213' : '#eed797', x + 1.5, -23, 3.8, 3);
        }
        stroke(c, ink, 2.3, [-22, -24, -16, -42, 26, -41, 19, -23]);
        c.restore();
      }
      break;
    case 'well':
      oval(c, ink, 0, -4, 26, 11);
      box(c, '#b58555', -24, -19, 48, 14);
      oval(c, bone, 0, -19, 26, 10);
      oval(c, ink, 0, -19, 19, 6);
      stroke(c, ink, 4, [-20, -21, -20, -50, 20, -50, 20, -18]);
      path(c, 'M-29-45L-19-64L21-64L31-45Z', '#ac311c', ink, 3);
      break;
    default: {
      const pen = type === 'pen',
        saw = type === 'saw';
      c.save();
      if (pen || saw) {
        c.translate(-16, -13);
        c.scale(0.78, 0.78);
      }
      cottage(
        c,
        type !== 'hut' && type !== 'saw',
        type === 'barn' || type === 'mill',
        saw || pen || type === 'barn',
        snow,
      );
      c.restore();
      if (pen) {
        fence(c, -49, -8, 47, 17, 4);
        fence(c, 0, 9, 44, -14, 4);
      }
      if (saw)
        for (let j = 0; j < 6; j++) {
          const x = 2 + 11 * (j % 3) + Math.floor(j / 3) * 5,
            y = -3 - Math.floor(j / 3) * 9;
          stroke(c, ink, 11, [x, y, x + 25, y - 9]);
          stroke(c, '#8a3f1d', 8, [x, y, x + 25, y - 9]);
          oval(c, ink, x, y, 6, 6);
          oval(c, bone, x, y, 4.8, 4.8);
          oval(c, '#ae5225', x, y, 2, 2);
        }
      if (type === 'mill') {
        c.translate(28, -20);
        c.scale(0.75, 1);
        oval(c, ink, 0, 0, 25, 25);
        oval(c, '#bc672c', 0, 0, 23, 23);
        oval(c, ink, 0, 0, 19, 19);
        for (let i = 0; i < 12; i++) {
          c.rotate(TAU / 12);
          stroke(c, '#e49547', 3, [0, 0, 24, 0]);
        }
        oval(c, ink, 0, 0, 6, 6);
      }
    }
  }
  c.restore();
}
export function house(c: Pen, type: Building, x: number, y: number, s: number, snow = false) {
  const key = type + Number(snow);
  let pic = blocks.get(key);
  if (!pic) {
    const plate = surface(172, 151, 2);
    plate.translate(79, 132);
    paintBlock(plate, type, snow);
    pic = plate.canvas;
    blocks.set(key, pic);
  }
  c.drawImage(pic, x - 79 * s, y - 132 * s, 172 * s, 151 * s);
}
export function smoke(c: Pen, x: number, y: number, s: number, t: number, wind = 1) {
  c.save();
  const opacity = c.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const a = mod(i / 8 + t * 0.34, 1),
      k = Math.sin(i * 7 + a * 5);
    c.globalAlpha = opacity * 0.45 * (1 - a) ** 1.6;
    oval(
      c,
      '#fff5e5',
      x + (a * a * wind * 34 + a * k * 9) * s,
      y - a * 59 * s,
      (3 + 9 * a) * s,
      (5 + 6 * a) * s,
    );
  }
  c.restore();
}
export function lamp(c: Pen, x: number, y: number, r: number, t: number) {
  halo(c, x, y, r * (1 + 0.09 * Math.sin(13 * t)), '#ff9a2fc9');
  oval(c, '#fff4a4', x, y, r * 0.09, r * 0.12);
}
export function sheep(
  c: Pen,
  x: number,
  y: number,
  s: number,
  t: number,
  side = 1,
  moving = false,
  dark = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(side * s, s);
  c.lineCap = 'round';
  const step = moving ? 1 : 0,
    b = step * Math.sin(2 * t) * 0.92,
    graze = moving ? 0.05 : Math.min(1, Math.max(0, Math.sin(t * 0.45) * 2));
  oval(c, '#221d1c65', 0, 0, 16, 4);
  for (let j = 0; j < 4; j++) {
    const p = t + (j === 0 || j === 3 ? 0 : Math.PI) + 0.45 * (j % 2);
    const leg = (j < 2 ? -9 : 6) + (j % 2) * 3;
    stroke(c, ink, 2.72, [leg, -8, leg + step * Math.cos(p) * 3, -1 - step * Math.max(0, Math.sin(p)) * 3]);
  }
  c.translate(0, b - 11);
  oval(c, ink, -1, 0, 15, 10);
  oval(c, dark ? '#81614a' : '#ceaa75', -1, 0, 13.6, 8.5);
  for (let i = 0; i < 5; i++) {
    const u = i * 5 - 12,
      v = (i % 2) - 3;
    oval(c, dark ? '#ad8158' : '#fff3cf', u, v, 5.4, 5.7);
  }
  c.translate(11, -3);
  c.rotate(graze * 1.18 - 0.15);
  oval(c, ink, 5, 2, 5, 7, -0.65);
  oval(c, '#6a4a34', 6, 2, 4, 5, -0.7);
  oval(c, ink, 2, -1, 5, 2, 0.12);
  oval(c, '#fff4d5', 6, 1, 0.95, 0.95);
  oval(c, dark ? '#966443' : bone, 4, -3, 4, 2.8);
  c.restore();
}
