import {
  poly,
  oval,
  sky,
  sun,
  ridge,
  skyline,
  elevation,
  pine,
  crag,
  wash,
  type Pen,
  type Point,
  type Seed,
} from '../src/art/land.ts';
import { clamp, random } from '../src/math.ts';
import { stroke } from '../v2/src/stone.ts';

export const palettes = [
  {
    sky: ['#e5a95b', '#ffde92', '#ffe7b0'],
    peak: ['#546973', '#c8ab7b', '#334d58', '#ffecbf'],
    field: ['#687b4a', '#bec162', '#d7b259', '#b29643', '#6b743a'],
    tree: ['#112e30', '#264633', '#597039', '#a59e41'],
    rock: ['#353e38', '#86745a', '#f4c377'],
    grass: ['#fdec85', '#fff2aa', '#84532b', '#5e6d31', '#393f2a'],
  },
  {
    sky: ['#508ba1', '#b8dbcc', '#f6d189'],
    peak: ['#37636c', '#92a48c', '#284956', '#d5dbb9'],
    field: ['#3d634f', '#829954', '#91a660', '#7a9050', '#34624a'],
    tree: ['#102a2d', '#104335', '#246c44', '#809d50'],
    rock: ['#263f41', '#737960', '#c1d092'],
    grass: ['#bbd576', '#f7e689', '#716134', '#286343', '#203c31'],
  },
  {
    sky: ['#475276', '#d68958', '#ffc174'],
    peak: ['#454966', '#a97360', '#2a384d', '#edaf83'],
    field: ['#394c4c', '#718450', '#a49c52', '#957037', '#474f38'],
    tree: ['#162431', '#213832', '#4e573a', '#a3753a'],
    rock: ['#303344', '#756050', '#ee9a61'],
    grass: ['#eca54f', '#ffc777', '#7f442a', '#535533', '#242f2e'],
  },
  {
    sky: ['#ad5c41', '#f5ad50', '#ffdf91'],
    peak: ['#50444d', '#b66d44', '#332f3e', '#ffbe61'],
    field: ['#674937', '#b58039', '#cb9944', '#a47232', '#504432'],
    tree: ['#192329', '#463429', '#804321', '#da7631'],
    rock: ['#393139', '#86563b', '#ffad5a'],
    grass: ['#f6b33a', '#ffd47a', '#8e4b2c', '#686037', '#362b27'],
  },
  {
    sky: ['#86adbd', '#d8e6dc', '#fff4c6'],
    peak: ['#78939f', '#deeaeb', '#48687b', '#fff7de'],
    field: ['#87a6b1', '#d0dddb', '#ffefd2', '#dde9eb', '#90b1bf'],
    tree: ['#162e39', '#24444d', '#638484', '#ecf6ed'],
    rock: ['#44515e', '#90b0bc', '#fffcec'],
    grass: ['#ffffff', '#ffeddb', '#92a9b6', '#838f90', '#5a7583'],
  },
];
export type Palette = (typeof palettes)[number];

export function horizon(c: Pen, w: number, y: number, p: Palette, seed: number, sunny = true) {
  const r = random(seed);
  sky(c, w, y + 1, p.sky, seed, 0.4);
  if (sunny) sun(c, w * 0.716, y * 0.47, Math.min(w * 0.075, y * 0.27), '#fff6be', '#ffcc7b94');
  const n = Math.max(6, Math.ceil((w / y) * 1.6));
  for (let k = 0; k < 3; k++) {
    const knots: Point[] = Array.from({ length: n + 1 }, (_, i) => [
      (w * i) / n,
      (0.36 + k * 0.158 + r() * 0.34) * y,
    ]);
    const line = skyline(knots, y * 0.27, seed + k);
    ridge(
      c,
      line,
      y + 4,
      k === 0
        ? [p.peak[1], p.peak[3], p.peak[0], p.peak[3]]
        : k === 1
          ? p.peak
          : [p.peak[2], p.peak[0], p.tree[0], p.peak[1]],
      seed + 230 + k,
      y / 146,
    );
  }
  for (let j = 0; j < 3; j++) {
    const knots: Point[] = Array.from({ length: n + 1 }, (_, i) => [
      (w * i) / n,
      (0.74 + j * 0.08 + r() * 0.16) * y,
    ]);
    const line = skyline(knots, y * 0.087, seed + j);
    poly(c, p.tree[j], [-1, y + 3, ...line.flat(), w + 1, y + 3]);
    for (let i = 0; i < w; i += 1 + r() * 3)
      pine(c, i, elevation(line, i) + 2, y * (0.02 + r() * 0.117), p.tree[j], r);
  }
}

// Breaking up bands of color with wedges, sunlit edges and tufts keeps the
// texture legible on small screens without placing detail behind the HUD.
export function meadow(c: Pen, w: number, top: number, h: number, p: Palette, r: Seed, scale = 1) {
  c.save();
  c.fillStyle = wash(c, top, h, p.field);
  c.fillRect(0, top, w, h - top);
  c.beginPath();
  c.rect(0, top, w, h - top);
  c.clip();
  const area = (w * (h - top)) / scale ** 2;
  for (let j = 0; j < clamp(area / 1600, 220, 1350); j++) {
    const x = r() * w,
      y = top + r() * (h - top),
      s = (15 + 100 * r() ** 2) * scale,
      dh = (r() - 0.54) * s * 0.61,
      m = s * (0.08 + r() * 0.35);
    c.globalAlpha = 0.02 + r() * 0.125;
    poly(c, p.grass[Math.floor(r() * 5)], [
      x - s,
      y + dh,
      x - 0.3 * s,
      y - m,
      x + 0.6 * s,
      y - m * 0.42,
      x + s,
      y - dh,
      x + 0.34 * s,
      y + m * 0.45,
      x - s * 0.5,
      y + m,
    ]);
  }
  for (let j = 0; j < clamp(area / 185, 950, 14000); j++) {
    const x = r() * w,
      y = top + r() * (h - top),
      s = scale * (0.3 + r() * 0.83),
      v = r(),
      col = p.grass[Math.floor(r() * 5)];
    c.globalAlpha = 0.18 + r() * 0.55;
    if (v < 0.25)
      poly(c, col, [
        x - 3 * s,
        y,
        x - 7 * s,
        y - 6 * s,
        x - 2 * s,
        y - 2 * s,
        x,
        y - 8 * s,
        x + 1 * s,
        y - 3 * s,
        x + 5 * s,
        y - 5 * s,
        x + 2 * s,
        y,
      ]);
    else if (v < 0.94) poly(c, col, [x - 5 * s, y, x + 8 * s, y - 1.8 * s, x + 2 * s, y + 0.4 * s]);
    else {
      oval(c, p.grass[4], x, y, 2.6 * s, 0.95 * s);
      oval(c, p.grass[1], x - s, y - 0.95 * s, 1.8 * s, 1.1 * s);
    }
  }
  c.restore();
}
export function tree(c: Pen, x: number, y: number, h: number, p: Palette, r: Seed, conifer = false) {
  oval(c, '#14282536', x + h * 0.19, y, h * 0.45, h * 0.104, -0.16);
  if (conifer) {
    pine(c, x, y, h, p.tree[r() > 0.6 ? 1 : 0], r, p === palettes[4] ? p.tree[3] : p.tree[2]);
    return;
  }
  stroke(c, p.tree[0], 0.082 * h, [x - 1, y, x + 1, y - h * 0.74]);
  stroke(c, '#be7837', 0.028 * h, [x - 1 - h * 0.016, y, x - h * 0.03, y - h * 0.54]);
  const radius = 0.35 * h;
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      dx = Math.sin(a) * radius * 0.69,
      dy = Math.cos(a) * radius * 0.71;
    const u = x + dx,
      v = y - 0.65 * h + dy,
      rad = (0.43 + r() * 0.26) * radius;
    oval(c, p.tree[0], u, v, rad, rad * 0.96);
    oval(c, p.tree[1], u - rad * 0.22, v - rad * 0.26, rad * 0.86, rad * 0.83);
  }
  for (let j = 0; j < 22; j++) {
    const a = r() * 6,
      b = r() * 0.97,
      dx = (Math.sin(a) * b - 0.19) * radius,
      dy = (Math.cos(a) * b - 0.31) * radius;
    const u = x + dx,
      v = y - 0.65 * h + dy,
      rad = (0.12 + r() * 0.29) * radius;
    oval(c, p.tree[j < 17 ? 2 : 3], u, v, rad, rad * 0.75);
    poly(c, p.tree[3], [
      u - rad,
      v,
      u - rad * 0.2,
      v - rad * 0.86,
      u + rad * 0.32,
      v - rad * 0.69,
      u - rad * 0.25,
      v - rad * 0.33,
    ]);
  }
}
export function boulders(c: Pen, x: number, y: number, w: number, p: Palette, r: Seed) {
  oval(c, '#22282643', x + w * 0.21, y, w * 0.58, w * 0.13);
  crag(c, x - w * 0.5, y, w, w * (0.42 + 0.53 * r()), p.rock, r);
  for (let j = 0; j < 5; j++)
    crag(
      c,
      x + w * (r() - 0.63),
      y + w * r() * 0.15,
      w * (0.15 + r() * 0.3),
      w * (0.08 + r() * 0.23),
      p.rock,
      r,
    );
}
export function shower(c: Pen, w: number, h: number, t: number, snow: boolean) {
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = snow ? '#ffffffcc' : '#def7ff73';
  const count = clamp(Math.floor((w * h) / 3700), 84, 430);
  const r = random(879);
  for (let i = 0; i < count; i++) {
    const speed = r() + 0.7;
    const x = ((((r() * w + w * 2 - t * (snow ? 29 : 155) * speed) % (w + 30)) + (w + 30)) % (w + 30)) - 15;
    const y = ((r() * h + t * (snow ? 63 : 525) * speed) % (h + 30)) - 15;
    if (snow) oval(c, '#ffffffcd', x + Math.sin(t * 2 + i) * 7, y, 1.25 * speed, 1.4 * speed);
    else stroke(c, '#bce6ee6b', 0.8 * speed, [x, y, x - 3 * speed, y + 10 * speed]);
  }
  c.restore();
}
