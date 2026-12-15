import { clamp, lerp, mod, random, TAU } from '../math.ts';

export type Pen = CanvasRenderingContext2D;
export type Seed = () => number;
export type Point = [number, number];

export function surface(width: number, height: number, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  return c;
}

export function poly(c: Pen, color: string, points: number[], fill = true) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.stroke();
  }
}

export function oval(c: Pen, color: string, x: number, y: number, rx: number, ry: number, a = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU);
  c.fill();
}

export function wash(c: Pen, top: number, bottom: number, colors: string[]) {
  const grd = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((col, i) => grd.addColorStop(i / (colors.length - 1), col));
  return grd;
}

export function sky(c: Pen, w: number, h: number, colors: string[], seed: number, strength = 0.3) {
  const rand = random(seed);
  c.fillStyle = wash(c, 0, h, colors);
  c.fillRect(0, 0, w, h);
  c.save();
  // Broken horizontal clouds, with a fine drag of pigment on their lower edges.
  for (let i = 0; i < 25; i++) {
    const x = (rand() * 1.2 - 0.1) * w;
    const y = (rand() * 0.64 - 0.04) * h;
    const r = (0.08 + rand() * 0.24) * w,
      tall = r * (0.025 + 0.13 * rand());
    const tint = rand() < 0.35 ? '#9c6951' : '#fff6d0';
    for (let j = 0; j < 22; j++) {
      const v = rand() * 2 - 1;
      const xx = x + v * r,
        yy = y - tall * (1 - v * v) * rand() - 6 * v;
      const len = (0.15 + rand() * 0.8) * r;
      c.globalAlpha = strength * (0.02 + 0.21 * rand());
      poly(c, tint, [
        xx - len,
        yy + 6,
        xx - len * 0.45,
        yy,
        xx,
        yy - rand() * tall * 0.7,
        xx + len,
        yy - 4,
        xx + len * 0.1,
        yy + rand() * 5,
      ]);
    }
  }
  c.restore();
}

export function sun(c: Pen, x: number, y: number, r: number, color: string, veil: string) {
  const glow = c.createRadialGradient(x, y, 0, x, y, 2.25 * r);
  glow.addColorStop(0, veil);
  glow.addColorStop(1, veil.slice(0, 7) + '00');
  c.fillStyle = glow;
  c.fillRect(x - 2.25 * r, y - 2.25 * r, r * 4.5, r * 4.5);
  oval(c, color, x, y, r, r);
}

export function pine(c: Pen, x: number, y: number, h: number, shade: string, r: Seed, lit?: string) {
  const tilt = h * (r() - 0.5) * 0.17;
  poly(c, shade, [x - 0.024 * h, y, x + tilt, y - h, x + 0.03 * h, y]);
  for (let j = 0; j < 8; j++) {
    const k = j / 10,
      u = x + tilt * (1 - k),
      v = y - h + h * k;
    const a = (0.07 + 0.23 * k) * h * (0.66 + r() * 0.45);
    const b = a * (0.69 + 0.52 * r());
    poly(c, shade, [
      u,
      v,
      u - a * 0.65,
      v + h * 0.14,
      u - a * 0.46,
      v + h * 0.13,
      u - a,
      v + h * 0.2,
      u - a * 0.45,
      v + h * 0.18,
      u - a * 0.64,
      v + h * 0.23,
      u,
      v + h * 0.19,
      u + b,
      v + h * 0.215,
      u + b * 0.75,
      v + h * 0.156,
      u + b * 0.88,
      v + h * 0.174,
    ]);
    if (lit)
      poly(c, lit, [
        u,
        v + 0.025 * h,
        u - a,
        v + 0.2 * h,
        u - a * 0.4,
        v + 0.14 * h,
        u - a * 0.5,
        v + 0.174 * h,
        u - a * 0.02,
        v + 0.136 * h,
      ]);
  }
}

export function crag(c: Pen, x: number, y: number, w: number, h: number, colors: string[], r: Seed) {
  const lip = x + w * (0.12 + r() * 0.3),
    top = x + w * (0.46 + r() * 0.35);
  poly(c, colors[0], [
    x,
    y,
    lip,
    y - h * 0.86,
    top,
    y - h,
    x + w * 0.93,
    y - h * 0.61,
    x + w,
    y,
    x + w * 0.52,
    y + h * 0.1,
  ]);
  poly(c, colors[1], [
    x,
    y,
    lip,
    y - h * 0.87,
    top,
    y - h,
    x + w * 0.35,
    y - h * 0.4,
    x + w * 0.4,
    y - h * 0.42,
    x + w * 0.24,
    y - h * 0.15,
    x + w * 0.13,
    y - h * 0.19,
  ]);
  poly(c, colors[2], [
    lip,
    y - h * 0.86,
    top,
    y - h,
    x + w * 0.93,
    y - h * 0.61,
    top - w * 0.07,
    y - h * 0.76,
    x + w * 0.27,
    y - h * 0.65,
  ]);
  poly(c, colors[2], [x + w * 0.39, y - h * 0.19, top, y - h * 0.72, x + w * 0.51, y - h * 0.38]);
}

// Recursively break a continuous profile into limestone peaks. Matching endpoints
// make a repeatable panorama, while the intermediate planes follow the skyline.
export function skyline(knots: Point[], amplitude: number, seed: number) {
  const r = random(seed);
  const profile: Point[] = [knots[0]];
  const roughen = ([x, y]: Point, [bx, by]: Point, a: number) => {
    if (bx - x < 4) {
      profile.push([bx, by]);
      return;
    }
    const t = 0.4 + r() * 0.2;
    const mid: Point = [lerp(x, bx, t), lerp(y, by, t) + (r() - 0.5) * a];
    roughen([x, y], mid, a * 0.61);
    roughen(mid, [bx, by], a * 0.61);
  };
  for (let i = 1; i < knots.length; i++) roughen(knots[i - 1], knots[i], amplitude);
  return profile;
}

export function elevation(points: Point[], x: number) {
  let left = 0,
    right = points.length - 1;
  while (right - left > 1) {
    const mid = (left + right) >> 1;
    if (points[mid][0] <= x) left = mid;
    else right = mid;
  }
  const [a, b] = points[left],
    [u, v] = points[right];
  return lerp(b, v, clamp((x - a) / (u - a)));
}

export function ridge(c: Pen, points: Point[], floor: number, colors: string[], seed: number, detail = 1) {
  const [base, light, shade, chalk] = colors;
  const r = random(seed);
  const w = points.at(-1)![0];
  c.save();
  c.beginPath();
  c.moveTo(points[0][0], floor);
  for (const [x, y] of points) c.lineTo(x, y);
  c.lineTo(w, floor);
  c.closePath();
  c.fillStyle = base;
  c.fill();
  c.clip();
  for (let j = 0; j < points.length - 2; j += 3) {
    const [x, y] = points[j];
    const end = Math.min(points.length - 1, j + 3 + ((r() * 22) | 0));
    const reach = (points[end][0] - x) * (0.68 + r() * 2) * detail;
    const d = points[end][1] > y ? 1 : -1;
    const ax = x + reach * d;
    const cuts = points.slice(j, end + 1).flat();
    const tail = [
      ax + 6,
      y + reach * 0.51,
      ax + reach * 0.25,
      y + reach * 0.81,
      ax,
      y + reach,
      x + reach * d * 0.48,
      y + reach * 0.5,
      x + reach * d * 0.32,
      y + reach * 0.45,
    ];
    c.globalAlpha = 0.17 + r() * 0.58;
    poly(c, d > 0 ? shade : light, [...cuts, ...tail]);
    const key = d > 0 && r() < 0.78 ? base : chalk;
    for (let k = 0; k < 5; k++) {
      const xx = lerp(x, points[end][0], r()),
        yy = elevation(points, xx) + r() * reach * 0.33;
      const l = reach * (0.15 + r() * 0.49);
      const a = l * (d * 0.68 + (r() - 0.5) * 0.82);
      poly(c, key, [
        xx,
        yy,
        xx + 1.6 + r() * l * 0.18,
        yy + l * 0.1,
        xx + a * 0.48,
        yy + l * 0.54,
        xx + a * 0.6,
        yy + l * 0.56,
        xx + a,
        yy + l,
        xx + a * 0.22,
        yy + l * 0.42,
        xx + a * 0.27,
        yy + l * 0.39,
      ]);
    }
  }
  // A thinner, broken band of light along the ridge.
  c.globalAlpha = 0.7;
  for (let i = 1; i < points.length; i += 2) {
    const [x, y] = points[i],
      [u, v] = points[i - 1];
    if (v > y) poly(c, chalk, [u, v, x, y, x - 2, y + 2, x - 2 - r() * 8, y + r() * 9]);
  }
  c.restore();
}

export function cottage(c: Pen, x: number, y: number, size: number, dark: boolean) {
  const wall = dark ? '#75645b' : '#ffe1aa',
    shadow = dark ? '#323941' : '#ac7962';
  const roof = dark ? '#4a363c' : '#a14228',
    ink = dark ? '#15202c' : '#343944';
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const h = 27;
  poly(c, shadow, [0, 0, 0, -h, 22, -h + 1, 22, 0]);
  poly(c, wall, [-20, -1, -20, -h, -10, -h - 14, 1, -h, 1, 0]);
  poly(c, roof, [-11, -h - 15, 12, -h - 14, 26, -h + 2, 2, -h + 2]);
  poly(c, ink, [
    -23,
    -h + 3,
    -11,
    -h - 16,
    3,
    -h + 2,
    25,
    -h + 2,
    22,
    -h + 4,
    1,
    -h + 3,
    -11,
    -h - 11,
    -20,
    -h + 3,
  ]);
  c.fillStyle = ink;
  c.fillRect(-14, -14, 7, 14);
  c.fillRect(-13, -h + 3, 5, 6);
  c.fillRect(5, -h + 6, 4, 7);
  c.fillRect(14, -h + 6, 4, 7);
  if (dark) {
    c.fillStyle = '#ffae4d';
    c.fillRect(5, -h + 6, 3, 5);
    c.fillRect(-12, -h + 4, 3, 4);
  }
  c.restore();
}

// Single-bay stone bell gable, semicircular apse and the blind rose
// of the 1864 church on Grahovac. A small silhouette, not a scale model.
export function chapel(c: Pen, x: number, y: number) {
  const wall = '#ffdfa3',
    side = '#be885a';
  const ink = '#493a38',
    trim = '#e7b778';
  c.save();
  c.translate(x, y);
  oval(c, side, 49, -12, 11, 15);
  poly(c, ink, [40, -20, 51, -29, 61, -20]);
  poly(c, side, [0, 0, 0, -33, 48, -36, 49, -6]);
  poly(c, wall, [-33, 0, -33, -34, -16, -51, 2, -34, 2, 0]);
  poly(c, ink, [-36, -31, -16, -55, 35, -54, 52, -34, 1, -32, -16, -49]);
  poly(c, '#9c4931', [-13, -52, 34, -53, 50, -35, 3, -35]);
  poly(c, wall, [-25, -46, -25, -66, -16, -75, -7, -66, -7, -46]);
  poly(c, ink, [-28, -65, -16, -78, -4, -65, -9, -65, -16, -73, -24, -65]);
  c.fillStyle = ink;
  c.fillRect(-17, -85, 2, 10);
  c.fillRect(-20, -82, 8, 1.7);
  c.fillRect(-21, -61, 10, 11);
  oval(c, ink, -16, -61, 5, 6);
  poly(c, trim, [-20, -52, -18, -60, -14, -60, -12, -52]);
  c.fillStyle = side;
  c.fillRect(-27, -48, 22, 2);
  c.fillStyle = ink;
  c.fillRect(-21, -14, 10, 14);
  c.fillRect(20, -28, 3.5, 13);
  c.fillRect(53, -17, 2, 6);
  oval(c, side, -16, -32, 5.8, 5.8);
  oval(c, wall, -16, -32, 3.9, 3.9);
  oval(c, side, -16, -32, 2.5, 2.5);
  c.fillStyle = trim;
  for (let i = 0; i < 6; i++) c.fillRect(i % 2 === 0 ? -33 : -5, -8 - i * 4, 6, 1.6);
  c.restore();
}

export function village(c: Pen, x: number, y: number, size: number, dark: boolean) {
  const r = random(424);
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const green = dark ? '#1a2a33' : '#364541';
  const light = dark ? '#2a3b43' : '#757047';
  for (let i = 0; i < 16; i++) {
    const tx = r() * 262 - 131;
    pine(c, tx, 0.28 * Math.abs(tx), 28 + r() * 38, green, r, light);
  }
  if (!dark) chapel(c, 23, -11);
  else cottage(c, 20, -17, 1.12, true);
  for (let i = 0; i < 8; i++) {
    const dx = i * 29 - 93;
    cottage(c, dx, Math.abs(dx) * 0.27 + 3, 0.57 + r() * 0.35, dark);
  }
  for (let i = 0; i < 44; i++) {
    const dx = r() * 255 - 122;
    oval(c, green, dx, Math.abs(dx) * 0.22 + 10, 8 + r() * 17, 4 + r() * 13);
  }
  for (let i = 0; i < 6; i++) {
    const dx = i * 39 - 134;
    cottage(c, dx, Math.abs(dx) * 0.16 + 31, 0.66 + r() * 0.38, dark);
  }
  for (let i = 0; i < 38; i++) {
    const dx = r() * 288 - 133;
    oval(c, green, dx, Math.abs(dx) * 0.14 + 29, 9 + r() * 17, 5 + r() * 12);
  }
  c.restore();
}

export function flock(c: Pen, x: number, y: number, size: number, t: number, color: string) {
  const r = random(55);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.14,
      phase = t * (1.5 + r() * 0.85) + i * 3.1;
    const v = Math.sin(phase) * 0.48 - 0.22;
    c.save();
    c.translate(x - a * size * 145, y + size * (a * 40 + r() * 18 + 3 * Math.sin(phase * 0.61)));
    c.scale(size * (1 - a * 0.42), size * (1 - a * 0.42));
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-12, 6 * v);
    c.quadraticCurveTo(-4, 8 * v - 3, 0, 0);
    c.quadraticCurveTo(4, 8 * v - 4, 13, 8 * v - 1);
    c.quadraticCurveTo(5, 7 * v - 1, 0, 3);
    c.quadraticCurveTo(-5, 7 * v, -12, 6 * v);
    c.fill();
    c.restore();
  }
}

export function drawRepeat(
  c: Pen,
  img: HTMLCanvasElement,
  offset: number,
  y: number,
  w: number,
  h: number,
  view: number,
) {
  const x = -mod(offset, w);
  for (let j = x; j < view; j += w) c.drawImage(img, j, y, w + 0.6, h);
}
