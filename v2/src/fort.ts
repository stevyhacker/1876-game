import { oval, poly, surface } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { random, TAU } from '../../src/math.ts';
import { box, ink, masonry, path, stroke } from './stone.ts';
import { shadow, tent } from './terrain.ts';
import type { Post } from './battle.ts';

const gold = '#ffce65',
  cream = '#fff1b8',
  orange = '#bf3c1b';

export function foundation(c: Pen, built: boolean) {
  shadow(c, 3, 5, 34, 12);
  oval(c, ink, 0, 0, 34, 19);
  oval(c, built ? '#a57548' : '#d99947', 0, -2, 33, 18);
  const r = random(36);
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      b = a + 0.413;
    const spot = (t: number, d: number) => [Math.cos(t) * d, Math.sin(t) * d * 0.54 - 3];
    poly(c, built ? (i % 2 ? '#735343' : '#594939') : i % 2 ? '#ffe196' : '#f2c16e', [
      ...spot(a, 26),
      ...spot(a, 33),
      ...spot(b, 33),
      ...spot(b, 26),
    ]);
    stroke(c, '#523628', 1, [...spot(a, 26), ...spot(a, 33)]);
    const x = (r() - 0.5) * 65,
      y = 4 + 11 * r();
    oval(c, '#77451f', x, y, 2, 1);
  }
  oval(c, built ? '#553922' : '#463426', 0, -3, 27, 14);
  oval(c, built ? '#835234' : '#9b5b2c', 0, -2, 25, 12);
  if (!built) {
    oval(c, '#dda14e', 0, -1, 22, 10);
    path(c, 'M-5-24H5V-14H15V-4H5V6H-5V-4H-15V-14H-5Z', cream, ink, 3.5);
    poly(c, '#ffbd45', [-3, -5, 4, -5, 4, 5, -4, 5, -4, 1, 10, -9, 14, -10, 14, -5]);
  }
}
function hip(c: Pen, x: number, y: number, w: number, h: number, blue = false) {
  c.save();
  c.translate(x, y);
  c.scale(w / 54, h / 22);
  poly(c, ink, [-29, 0, -3, -22, 4, -22, 29, -1, 26, 3, 6, 0, -25, 4]);
  poly(c, blue ? '#1e7581' : orange, [-26, -1, -2, -20, 2, -20, 6, -4]);
  poly(c, blue ? '#134152' : '#741e21', [5, -3, 2, -20, 25, -1]);
  for (let i = -2; i <= 2; i++)
    stroke(c, blue ? '#359391' : '#ff7130', 0.93, [-1, -19, i * 6 - 9, -4.5 + i * -0.49]);
  stroke(c, cream, 1.5, [-26, -1, -2, -20, 2, -20, 6, -4, -25, 0]);
  stroke(c, blue ? '#53beb6' : '#ff7024', 1.1, [5, -4, 25, -1]);
  c.restore();
}
function pennant(c: Pen, x: number, y: number, blue = false) {
  stroke(c, ink, 2, [x, y, x, y - 21]);
  poly(c, ink, [x - 1, y - 22, x + 22, y - 23, x + 16, y - 16, x + 23, y - 11, x - 1, y - 9]);
  poly(c, blue ? '#228f8c' : '#d52415', [
    x + 1,
    y - 20,
    x + 17,
    y - 21,
    x + 13,
    y - 16,
    x + 17,
    y - 13,
    x + 1,
    y - 11,
  ]);
  stroke(c, cream, 1.5, [x + 2, y - 16, x + 12, y - 17]);
  stroke(c, cream, 1.5, [x + 6, y - 20, x + 6, y - 12]);
  oval(c, gold, x, y - 23, 2, 2);
}
function walls(c: Pen, width: number, h: number, seed: number) {
  const w = width * 0.5;
  const r = random(seed);
  poly(c, ink, [-w - 2, 0, -w - 2, -h, 6, -h - 5, w + 2, -h, w + 2, 0, 6, 5]);
  c.save();
  c.transform(1, -0.125, 0, 1, -w, 2);
  masonry(c, w + 6, h + 1, 5, r);
  c.restore();
  c.save();
  c.transform(1, 0.19, 0, 1, 6, -1);
  masonry(c, w - 6, h, 4, r, true);
  c.restore();
  stroke(c, ink, 1.6, [-w, 1, 6, -2, w, 1]);
}
function tower(c: Pen, n: number) {
  const h = 39 + 6 * n,
    w = n === 3 ? 50 : 42;
  walls(c, w, h, 48 + n);
  path(c, 'M-13 1V-12Q-8-21-3-12V0Z', ink, '#8f5737');
  stroke(c, '#e37629', 2, [-10, -9, -10, -1]);
  box(c, ink, 11, -18, 4, 10);
  if (n > 1) {
    box(c, ink, -w / 2 - 2, -25, w + 4, 5);
    box(c, gold, -w / 2 - 1, -24, w + 2, 2);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * (w / 2 - 1), 4);
      walls(c, 15, 18, 881);
      hip(c, 0, -14, 22, 12);
      box(c, ink, -4, -12, 4, 7);
      c.restore();
    }
  }
  c.save();
  c.translate(0, -h);
  poly(c, ink, [-w * 0.5 - 3, -3, w * 0.5 + 3, -3, w * 0.5 + 3, 15, 6, 13, -w * 0.5 - 3, 16]);
  for (const x of [-16, -6, 4, 14]) {
    box(c, x > 5 ? '#935b35' : '#ffe298', x - 1, 1, 4, 13);
    box(c, gold, x, 1, 2, 7);
  }
  stroke(c, gold, 2.5, [-w * 0.5 - 3, 14, 6, 11, w * 0.5 + 3, 14]);
  if (n === 3) pennant(c, 0, -14);
  hip(c, 0, -1, w + 15, n === 3 ? 23 : 19);
  c.restore();
}
function company(c: Pen, n: number) {
  c.save();
  c.translate(0, -5);
  if (n >= 2) tent(c, 15, -8, 0.87, false);
  pennant(c, -3, -30);
  tent(c, n > 1 ? -10 : 0, 1, 1.1, true);
  if (n >= 3) {
    tent(c, 17, 4, 0.88, true);
    stroke(c, ink, 2, [-34, 7, -34, -29]);
    pennant(c, -34, -26);
  }
  for (let j = 0; j < (n === 3 ? 5 : 3); j++) {
    const x = 24 - j * 5,
      y = 9 - j * 0.68;
    path(c, `M${x} ${y}v-10l2 -4 3 4v10Z`, '#ad5e2b', ink, 1.3);
    stroke(c, gold, 1, [x + 1, y - 9, x + 1, y - 2]);
  }
  c.restore();
}
function keep(c: Pen, n: number) {
  const y = -26 - n * 5;
  c.save();
  c.translate(0, y);
  path(c, `M-28 0H28L32 ${-y}Q3 ${-y + 12} -32 ${-y}Z`, '#785d4a', ink, 3);
  c.save();
  c.clip(new Path2D(`M-28 0H28L31 ${-y}Q3 ${-y + 11} -31 ${-y}Z`));
  c.translate(-34, -y + 6);
  masonry(c, 68, -y + 5, 6, random(28), true);
  c.translate(0, 1);
  masonry(c, 29, -y + 6, 7, random(81));
  c.restore();
  for (const x of [-19, 0, 19]) {
    box(c, ink, x - 3, 12, 5, 11);
    box(c, '#ffad3a', x - 2, 17, 2, 5);
  }
  oval(c, ink, 0, 2, 32, 12);
  oval(c, '#ba8052', 0, 0, 30, 10);
  oval(c, ink, 0, -1, 22, 7);
  for (let k = 0; k < 9; k++) {
    const x = Math.cos((k * TAU) / 9) * 27,
      t = Math.sin((k * TAU) / 9) * 7;
    path(c, `M${x - 5} ${t}v-10h10v10Z`, x < 3 ? '#c48b5b' : '#755747', ink, 1.6);
    box(c, '#ffda8f', x - 5, t - 10, 10, 3);
  }
  if (n > 1) pennant(c, -20, -10);
  for (let i = 0; i < n + 2; i++) {
    const x = ((i % 3) - 1) * 11,
      y = -9 - 9 * Math.floor(i / 3);
    oval(c, ink, x, y, 8, 8);
    poly(c, '#667478', [x - 6, y - 1, x - 2, y - 6, x + 4, y - 5, x + 1, y - 3, x - 4, y + 2]);
    stroke(c, cream, 1, [x - 5, y - 3, x - 2, y - 6, x + 2, y - 6]);
  }
  if (n === 3) stroke(c, gold, 2, [-31, 27, 0, 30, 31, 27]);
  c.restore();
}
function bell(c: Pen, n: number) {
  const h = 39 + n * 5;
  walls(c, 36, h, 80);
  path(c, `M-15 -16V${-h + 14}q13 -20 26 0V-16Z`, ink, '#b07442', 1.5);
  c.save();
  c.translate(-2, -h * 0.5 - 1);
  box(c, '#e18c2a', -1, -24, 2, 15);
  oval(c, gold, 0, 10, 3.2, 3.2);
  path(c, 'M-11 9L-7 4L-6-6Q0-14 6-6L8 4L11 9Z', '#dd771c', ink, 1.7);
  path(c, 'M-9 7L-6 3L-5-5Q-2-9 3-7L0 3L5 7Z', gold);
  stroke(c, cream, 1.4, [-6, 5, -3, -5, 0, -7]);
  stroke(c, gold, 2, [-11, 8, 11, 8]);
  c.restore();
  if (n > 1) {
    for (const s of [-1, 1]) {
      box(c, ink, s * 20 - 4, -33, 9, 33);
      box(c, '#d69c58', s * 20 - 3, -32, 5, 29);
      hip(c, s * 20, -30, 15, 11, true);
    }
  }
  if (n === 3) pennant(c, 0, -h - 17, true);
  hip(c, 0, -h, 48, 20, true);
  stroke(c, gold, 3, [-20, -h + 4, 18, -h + 4]);
}

let pad: HTMLCanvasElement | undefined;
export function buildSite(c: Pen) {
  if (!pad) {
    const tile = surface(92, 68, 2);
    tile.translate(46, 35);
    foundation(tile, false);
    pad = tile.canvas;
  }
  c.drawImage(pad, -46, -35, 92, 68);
}
const cache = new Map<string, HTMLCanvasElement>();
// A WebView can discard the offscreen sprites together with the visible board.
export function clearFortArt() {
  pad = undefined;
  cache.clear();
}
// All resolutions and all four menus use the same set of 12 hand-drawn buildings.
export function logo(kind: Post, n: number) {
  const id = kind + n;
  let canvas = cache.get(id);
  if (!canvas) {
    const c = surface(100, 132, 2);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.translate(50, 112);
    foundation(c, true);
    ({ tower, company, keep, bell })[kind](c, n);
    canvas = c.canvas;
    cache.set(id, canvas);
  }
  return canvas;
}
export function medallion(canvas: HTMLCanvasElement, kind: Post, n = 1) {
  const c = canvas.getContext('2d')!;
  c.clearRect(0, 0, canvas.width, canvas.height);
  const size = n === 3 ? 0.97 : 1.15;
  c.save();
  c.translate(canvas.width * 0.5, canvas.height * 0.805);
  c.scale((size * canvas.height) / 100, (size * canvas.height) / 100);
  c.drawImage(logo(kind, n), -50, -112, 100, 132);
  c.restore();
}
