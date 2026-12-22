import { Cover, fit } from '../../src/art/cover.ts';
import {
  poly,
  sky,
  sun,
  flock,
  pine,
  oval,
  skyline,
  ridge,
  crag,
  village,
  wash,
  type Pen,
  type Point,
} from '../../src/art/land.ts';
import { box, masonry, ink, stroke, path } from '../../v2/src/stone.ts';
import { random, clamp, mod, TAU } from '../../src/math.ts';
import { poster } from '../../shared/stage.ts';
import { smoke, sheep, fence } from '../../shared/homestead.ts';
import lady from './planinka.svg?raw';
import title from './title.svg?raw';
export const menu = poster('Katun', title, lady, [
  ['creative', 'Po volji', 'leaf'],
  ['journal', 'Zapisi', 'book'],
  ['help', 'Kako igrati', 'gamepad'],
]);

// Low limestone walls and overlapping timber boards on a steep gabled roof.
export function koliba(c: Pen, x: number, y: number, s: number, snow = false) {
  const r = random(1885);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(c, '#34241751', 26, 0, 181, 27);
  c.save();
  c.translate(-115, -14);
  c.transform(1, 0.235, 0, 1, 0, 0);
  box(c, ink, -5, -90, 119, 95);
  masonry(c, 109, 88, 11, r, false, true);
  path(c, 'M28 0V-70H80V0Z', '#543322', ink, 4);
  for (let i = 0; i < 6; i++) box(c, i === 0 ? '#a86938' : '#734527', 32 + i * 7.6, -67, 6, 65);
  stroke(c, ink, 6, [31, -58, 76, -58, 33, -11, 76, -11]);
  box(c, ink, 18, -79, 71, 11);
  box(c, '#ffe29d', 18, -81, 70, 4);
  c.restore();
  c.save();
  c.translate(-4, 12);
  c.transform(1, -0.195, 0, 1, 0, 0);
  box(c, ink, -3, -94, 161, 99);
  masonry(c, 154, 89, 11, r, true);
  box(c, '#0f1b2796', 0, -91, 155, 29);
  for (const x of [22, 83]) {
    box(c, ink, x, -55, 35, 31);
    box(c, '#c37837', x + 7, -50, 9, 20);
    box(c, '#fee3a0', x - 5, -24, 43, 4);
  }
  c.restore();
  path(c, 'M-118-98L-76-212L-1-75Z', '#ffe0a8', ink, 5);
  for (let i = 0; i < 7; i++) {
    const s = i * 5.6;
    stroke(c, '#ba8045', 1.9, [-111 + s, -105 - i * 12, -22 - 7 * i, -83 - i * 14]);
  }
  path(c, 'M-87-126L-87-148L-66-144L-66-122Z', ink);
  path(c, 'M-139-94L-82-233L78-252L173-110L-2-65L-78-203L-127-92Z', ink);
  for (let i = 0; i < 17; i++) {
    const a = i / 17,
      b = a + 1 / 17;
    const pts = [
      -79 + a * 153,
      -225 - a * 19,
      -79 + b * 153,
      -225 - b * 19,
      -3 + b * 165,
      -78 - b * 35,
      -3 + a * 165,
      -74 - a * 35,
    ];
    poly(
      c,
      snow ? ['#fffef6', '#efede0', '#cae0e2'][i % 3] : ['#824128', '#b5672e', '#86412b', '#5c3324'][i % 4],
      pts,
    );
    stroke(c, snow ? '#aac1c6' : '#281e21', 1.3, pts.slice(0, 6));
    if (i % 2 === 0)
      stroke(c, snow ? '#e8f4ef' : '#e89644', 1.4, [pts[0] + 6, pts[1] + 8, pts[6] - 7, pts[7] - 18]);
  }
  for (let j = 0; j < 3; j++) {
    const t = j * 40;
    stroke(c, ink, 6, [-65 + t * 0.56, -188 + t, 104 + t * 0.62, -214 + t * 0.87]);
    stroke(c, snow ? '#e5eff0' : '#f79b49', 2.6, [-66 + t * 0.56, -191 + t, 104 + t * 0.62, -217 + t * 0.87]);
  }
  stroke(c, snow ? '#fffae4' : '#dda65e', 7, [-139, -101, -81, -231, 81, -250]);
  stroke(c, ink, 2.4, [-132, -101, -78, -221, -5, -75]);
  path(c, 'M30-195V-263L59-269L76-262V-208L58-199Z', '#c58651', ink, 4);
  poly(c, '#554740', [58, -263, 74, -260, 74, -211, 55, -201]);
  box(c, ink, 26, -268, 54, 10);
  box(c, '#ffdc94', 27, -271, 53, 4);
  stroke(c, '#f5b866', 5, [-117, -90, -78, -200, -7, -71]);
  c.restore();
}
function ewe(c: Pen, x: number, y: number, s: number, t: number, dir: number) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  c.lineJoin = 'round';
  oval(c, '#1e211ad9', 12, 0, 115, 15);
  for (const x of [-48, 57]) {
    path(c, 'M' + x + '-62l16 4 -4 40 4 8 1 8h-18l5-9-2-17-6-15Z', '#623c2a', ink, 4);
  }
  for (const x of [-75, 32]) {
    path(c, 'M' + x + '-64l28 4 -8 50 6 12 -25 1 5-15-4-27Z', '#f3bd74', ink, 4);
    poly(c, ink, [
      x + 8,
      -45,
      x + 23,
      -47,
      x + 13,
      -21,
      x + 19,
      -26,
      x + 18,
      -10,
      x + 24,
      4,
      x + 1,
      4,
      x + 6,
      -3,
      x + 8,
      -15,
    ]);
  }
  path(
    c,
    'M-92-57Q-115-71-99-92Q-94-125-55-123Q-26-144 13-130Q43-143 68-119Q92-122 94-90Q100-56 79-48Q63-28 34-38Q5-27-16-40Q-43-31-52-44Q-84-30-92-57Z',
    '#cd8953',
    ink,
    6,
  );
  const r = random(15);
  for (let j = 0; j < 26; j++) {
    const angle = (TAU * j) / 26;
    oval(
      c,
      j < 14 ? '#e7b66e' : '#fff0bc',
      Math.cos(angle) * 76,
      -87 + 26 * Math.sin(angle),
      16 + r() * 6,
      15 + r() * 8,
    );
  }
  oval(c, '#fff2c7', -9, -96, 80, 30);
  path(
    c,
    'M-97-77Q-68-50-48-66Q-33-47-20-65Q-1-52 17-66Q47-54 55-83L63-53L41-42L15-42L-15-51L-36-44L-61-56L-77-47Z',
    '#d49a5c',
  );
  path(
    c,
    'M-97-78L-80-68L-90-68L-73-58L-86-60L-76-49M-63-60L-46-51L-42-61L-39-50L-30-48L-41-45M-27-52Q-11-49-6-55Q6-42 19-48L9-44L18-40L-3-44L-16-51Z',
    '#8e5132',
  );
  for (let j = 0; j < 15; j++) {
    const x = r() * 112 - 71,
      y = -r() * 41 - 73;
    poly(c, j % 2 ? '#f5d08e' : '#fffae8', [
      x - 6,
      y,
      x + 4,
      y - 5,
      x + 10,
      y - 3,
      x + 3,
      y - 2,
      x + 7,
      y + 3,
    ]);
  }
  c.save();
  c.translate(61, -102);
  c.rotate(0.15 + 0.41 * Math.sin(t * 0.61));
  path(c, 'M-11 5L-19 26L7 45L19 42L35 24L54 18L49-14L29-32L6-29L-13-17Z', '#ffe2a2', ink, 4);
  path(c, 'M12-23L24 9L26 37L66 62Q88 56 81 34L58-5L42-26Z', '#332b2b', ink, 5);
  path(c, 'M51-4L76 32L66 40L55 21L46 19L34 2Z', '#a56942');
  path(c, 'M8-11L-15-4L-28 10L-7 9L25-4Z', '#72432c', ink, 4);
  path(c, 'M4-20Q-6-37 16-38Q37-51 49-33Q70-31 60-11L43-4L25-9L11-5Z', '#ffefbe', ink, 4);
  path(c, 'M6-22L18-16L22-22L30-13L46-14L54-20L59-13L47-8L24-12L11-8Z', '#d8a05f');
  oval(c, ink, 46, 11, 8, 6);
  oval(c, '#ffedb9', 49, 9, 2, 2);
  path(c, 'M71 31L85 33L82 47L75 51L63 42Z', ink);
  stroke(c, '#da995e', 2, [56, 43, 70, 49, 74, 46]);
  c.restore();
  c.restore();
}
export class Pasture extends Cover {
  resize(w: number, h: number, subjectX?: number) {
    this.width = w;
    this.height = h;
    const small = (this.small = w / h <= 1.03);
    const hh = (this.hh = small ? Math.min(0.438 * h, 0.94 * w) : Math.min(0.72 * h, 0.526 * w));
    const y = (this.hy = h * (small ? 0.684 : 0.826)),
      x = (this.hx = w * (subjectX ?? (small ? 0.59 : 0.676)));
    this.el.querySelector<HTMLElement>('.portrait')!.style.cssText =
      'width:' +
      (hh * 327) / 590 +
      'px;height:' +
      hh +
      'px;left:' +
      (x - hh * 0.294) +
      'px;top:' +
      (y - hh) +
      'px';
    const c = fit(this.el.querySelector('.panorama')!, w, h);
    this.wind = fit(this.el.querySelector('.wind')!, w, h, 1.55);
    const r = random(879);
    sky(c, w, h, ['#e6b371', '#ffe4a5', '#ffeab7', '#d6ae69'], 330, 0.38);
    sun(c, x + hh * 0.07, y - hh * 0.715, hh * 0.413, '#fff7cd', '#ffd476bb');
    const inks = [
      ['#988477', '#efe5bb', '#937b6c', '#fff1d2'],
      ['#586f76', '#b9ac82', '#3e5564', '#ffe8ba'],
      ['#2a4854', '#92a381', '#162f3b', '#d3cd8e'],
    ];
    for (let j = 0; j < 3; j++) {
      const heights = [
        0.49, 0.57, 0.51, 0.57, 0.63, 0.55, 0.57, 0.42, 0.36, 0.49, 0.42, 0.29, 0.39, 0.36, 0.52, 0.34, 0.43,
        0.4,
      ];
      const peaks = small ? [0.54, 0.49, 0.4, 0.52, 0.48, 0.54, 0.41, 0.48, 0.39, 0.46, 0.52] : heights;
      const pts: Point[] = peaks.map((q, i) => [
        (w * i) / (peaks.length - 1),
        h * (q + j * 0.061 + r() * 0.069),
      ]);
      ridge(c, skyline(pts, 0.11 * h, 263 + j), h, inks[j], 17 + j, h / 759);
    }
    c.save();
    const sy = y - hh * 0.21;
    const land = [
      -10,
      h,
      -10,
      h * 0.7,
      w * 0.26,
      h * 0.734,
      w * 0.52,
      sy,
      w * 0.73,
      sy + hh * 0.07,
      w * 1.01,
      sy - hh * 0.17,
      w + 10,
      h,
    ];
    c.beginPath();
    for (let i = 0; i < land.length; i += 2) c.lineTo(land[i], land[i + 1]);
    c.closePath();
    c.fillStyle = wash(c, sy - hh * 0.12, h, ['#a8ad54', '#dfbe50', '#70903b', '#1f4332', '#121f29']);
    c.fill();
    c.clip();
    for (let j = 0; j < 1800; j++) {
      const u = r() * w,
        v = r() * h,
        k = hh * 0.011;
      poly(c, r() > 0.43 ? '#ffe67b8c' : '#283f2857', [
        u - k * 4,
        v,
        u + k,
        v - k * 0.35,
        u + k * 5,
        v - k,
        u + k * 3,
        v,
      ]);
    }
    c.restore();
    for (let i = 0; i < 88; i++) {
      const u = r() * w,
        v = h * (0.73 - (0.13 * u) / w);
      if (u > w * 0.5) pine(c, u, v, (r() * 0.19 + 0.02) * h, '#233c32', r, '#5c712e');
      else pine(c, u, v, hh * r() * 0.2, '#1b3540', r, '#485938');
    }
    village(c, w * 0.218, h * 0.76, clamp(w / 1460, 0.34, 1.23), false);
    if (!small)
      for (let i = 0; i < 11; i++)
        sheep(c, w * 0.37 + hh * r() * 0.41, y + hh * (r() * 0.05 - 0.11), hh / 1130, r() * 6, 1);
    koliba(c, x + hh * (small ? 0.389 : 0.437), y - hh * 0.111, hh * 0.00182);
    c.save();
    c.translate(x + hh * 0.4, y - hh * 0.053);
    c.scale(hh / 390, hh / 390);
    fence(c, -48, 0, 172, -30, 9, true);
    c.restore();
    for (let i = 0; i < 28; i++)
      pine(c, r() * w * 0.114, h, h * (0.16 + r() * 0.33), '#152b33', r, '#294637');
    for (let i = 0; i < 124; i++) {
      const u = r() * w,
        v = h * (0.88 + r() * 0.15);
      crag(c, u, v, hh * (0.04 + r() * 0.23), hh * r() * 0.113, ['#101f27', '#273935', '#6f6d3b'], r);
    }
    const grassH = h * (small ? 0.85 : 0.929);
    for (let j = 0; j < 690; j++) {
      const u = r() * w,
        v = grassH + (r() - 0.15) * hh * 0.275;
      const k = hh * (0.013 + r() * 0.069);
      const tint = r() > 0.48 ? '#324427' : '#1f342a';
      poly(c, tint, [
        u - k * 0.4,
        v,
        u - k * 0.68,
        v - k,
        u - k * 0.23,
        v - k * 0.37,
        u + k * 0.4,
        v - k * 1.4,
        u + k * 0.19,
        v,
      ]);
      if (r() < 0.26) oval(c, j % 2 ? '#f4b838' : '#fbddb0', u - k * 0.6, v - k, k * 0.16, k * 0.15);
    }
    this.paint(0);
  }
  paint(t: number) {
    const { width: w, height: h, wind: c, hx: x, hy: y, hh, small } = this;
    c.clearRect(0, 0, w, h);
    flock(c, mod(w * 0.16 + t * 16, w + 140) - 41, h * (small ? 0.347 : 0.526), hh / 625, t, '#47372a');
    smoke(c, x + hh * (small ? 0.48 : 0.52), y - hh * 0.6, hh / 420, t, 1.3);
    ewe(c, x - hh * 0.354, y - hh * 0.014, hh * 0.00213, t * 0.64 + 0.86, -1);
    ewe(c, x + hh * 0.259, y + hh * 0.068, hh * 0.00198, t * 0.67 - 0.5, 1);
    ewe(c, x + hh * 0.429, y + hh * 0.138, hh * 0.00129, t * 0.46 + 2, -1);
  }
}
