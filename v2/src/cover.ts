import { fit } from '../../src/art/cover.ts';
import { banner } from '../../src/art/banner.ts';
import { figure } from '../../src/art/figure.ts';
import { icon, primary, tool } from '../../src/art/icons.ts';
import {
  crag,
  elevation,
  flock,
  oval,
  pine,
  poly,
  ridge,
  sky,
  skyline,
  sun,
  village,
  wash,
} from '../../src/art/land.ts';
import type { Pen, Point as Pair } from '../../src/art/land.ts';
import { random, clamp } from '../../src/math.ts';
import eagle from '../../src/art/eagle.svg?raw';
import title from './odbrana.svg?raw';
import { ink, watchtower, stroke } from './stone.ts';

export const cover = () => `
    <canvas class="panorama" aria-hidden="true"></canvas>
    <canvas class="wind" aria-hidden="true"></canvas>
    <div class="footshade"></div>
    <div class="mast">
      <div class="crest">${eagle}</div>
      <h1 aria-label="Odbrana · Vučji do 1876">${title}<span class="date">VUČJI DO <b>✦</b> 1876</span></h1>
    </div>
    <div class="start">${primary('play', 'Igraj')}</div>
    <nav aria-label="Glavni meni">
      <button data-action="campaign">${icon('map')}<span>Pohod</span></button><i></i>
      <button data-action="help">${icon('gamepad')}<span>Kako igrati</span></button><i></i>
      <button data-action="history">${icon('book')}<span>Zapisi</span></button>
    </nav>
    <div class="tools">${tool('sound', 'Zvuk', 'sound')}${tool('screen', 'Cijeli ekran', 'fullscreen')}</div>
    <div class="motes"></div>`;

function valley(c: Pen, w: number, h: number, small: boolean) {
  const r = random(1101);
  const s = Math.max(w / 1600, h / 1110);
  const top = small ? 0.456 : 0.554;
  const cut = small ? 160 : 0;
  c.save();
  c.translate(-cut * s, top * h);
  c.scale(s, h / 900);
  const pigments = [
    ['#bba298', '#edc88d', '#9b8777', '#fff0ba'],
    ['#778c91', '#c8b18d', '#74777b', '#ffe0a4'],
    ['#536e73', '#a9a283', '#395767', '#eed39e'],
    ['#435756', '#727454', '#304752', '#e6b06b'],
    ['#20363d', '#374843', '#1c3037', '#787b56'],
  ];
  const ranges = [
    [-8, 44, 72, 61, 81, 54, 32, -26, 21, 11, -2, 101, 46, 74, 36, -2, 80],
    [35, 79, 103, 99, 71, 104, 128, 48, 80, 40, 78, 100, 98, 61, -1, 57, 93],
    [71, 99, 133, 150, 136, 164, 98, 156, 128, 97, 136, 113, 119, 98, 130, 124, 49],
    [146, 153, 170, 157, 180, 209, 205, 175, 158, 203, 211, 160, 165, 201, 154, 137, 121],
    [178, 214, 230, 244, 217, 261, 251, 201, 188, 167, 174, 194, 171, 147, 135, 141, 136],
  ];
  for (const [j, profile] of ranges.entries()) {
    const line = skyline(
      profile.map((y, i): Pair => [i * 100, y]),
      j < 3 ? 53 : 33,
      431 + j,
    );
    ridge(c, line, 640, pigments[j], 221 + j);
    if (j >= 2) {
      for (let i = 0; i < 135; i++) {
        const x = r() * 1600;
        pine(c, x, elevation(line, x) + 7, 7 + r() * j * j, pigments[j][2], r);
      }
    }
    if (j === 3) {
      const x = small ? cut + (w * 0.15) / s : 221;
      c.save();
      c.translate(x, elevation(line, x));
      c.scale(1, s / (h / 900));
      village(c, 0, 5, small ? 0.66 : 0.95, false);
      c.restore();
    }
  }
  c.restore();
  for (let i = 0; i < 27; i++) {
    const x = r() * w * 0.16;
    pine(c, x, h * (0.93 + r() * 0.06), (0.24 - x / w) * h * (0.64 + r() * 0.47), '#142833', r, '#3e4e44');
  }
  c.fillStyle = wash(c, h * 0.75, h, ['#11203000', '#111f29e8', '#101a23']);
  c.fillRect(0, h * 0.75, w, h * 0.25);
}
function outcrop(c: Pen, w: number) {
  const r = random(1776);
  for (let j = 0; j < 18; j++) {
    const x = 102 + r() * Math.max(300, w - 102);
    pine(c, x, 30 + r() * 120, 105 + r() * 225, '#1e323a', r, '#576044');
  }
  const stone = ['#1a2931', '#4d4b3d', '#ffc068'];
  for (let i = 0; i < 24; i++)
    crag(c, -124 + r() * Math.max(460, w), 28 + r() * 38, 42 + r() * 95, 26 + r() * 68, stone, r);
  poly(c, '#111f29', [
    -380,
    257,
    -342,
    189,
    -280,
    145,
    -300,
    110,
    -222,
    83,
    -242,
    55,
    -179,
    36,
    -139,
    38,
    -61,
    6,
    3,
    -10,
    54,
    -20,
    152,
    8,
    212,
    45,
    w,
    120,
    w,
    580,
    -422,
    580,
  ]);
  for (let i = 0; i < 32; i++) {
    const x = -211 + r() * (w + 220),
      y = Math.min(139, Math.abs(x - 30) * 0.25);
    crag(c, x, y + r() * 106 + 56, 52 + r() * 159, 31 + r() * 88, ['#0e1b26', '#25343a', '#806543'], r);
  }
  poly(c, ink, [-249, 55, -192, 26, -139, 31, -98, 21, -34, 40, -84, 85, -150, 109, -232, 153, -205, 112]);
  poly(
    c,
    '#725238',
    [-249, 55, -210, 34, -139, 31, -98, 21, -34, 40, -113, 44, -134, 54, -203, 54, -173, 72, -214, 67, -240, 85],
  );
  poly(c, '#ffc673', [-252, 53, -207, 31, -164, 35, -86, 24, -39, 36, -112, 35, -140, 43, -218, 41]);
  poly(c, '#c17d3d', [-252, 53, -193, 43, -232, 54, -249, 68]);
  for (let i = 0; i < 88; i++) {
    const x = -226 + r() * 116,
      y = 41 + (i % 3) * 3;
    poly(c, i % 3 ? '#72432a' : '#d18839', [x, y, x + 1 + r() * 4, y - r() * 16, x + 2, y]);
  }
  for (let i = 0; i < 24; i++) {
    const x = 62 + r() * Math.max(220, w - 75);
    pine(c, x, 105 + r() * 141, 70 + r() * 210, '#101f29', r, i % 3 ? '#384237' : '#75572e');
  }
}
export class Frontispiece {
  el: HTMLElement;
  wind!: Pen;
  w = 0;
  h = 0;
  cx = 0;
  cy = 0;
  s = 0;
  small = false;
  constructor(el: HTMLElement) {
    this.el = el;
    const r = random(88);
    this.el.querySelector('.motes')!.innerHTML = Array.from(
      { length: 32 },
      () =>
        `<i style="left:${r() * 101}%;--n:${2 + r() * 4}px;animation-delay:-${r() * 9}s;animation-duration:${6 + r() * 6}s"></i>`,
    ).join('');
  }
  resize(w: number, h: number, subjectX?: number) {
    this.w = w;
    this.h = h;
    const small = (this.small = w / h <= 1.03);
    const cx = (this.cx = w * (subjectX ?? (small ? 0.605 : 0.765))),
      cy = (this.cy = h * (small ? 0.703 : 0.788));
    const s = (this.s = small ? Math.min((h * 0.412) / 449, w / 425) : Math.min(h / 630, w / 972));
    const c = fit(this.el.querySelector('.panorama')!, w, h);
    this.wind = fit(this.el.querySelector('.wind')!, w, h, 1.7);
    sky(c, w, h, ['#e5b676', '#f8e0af', '#ffe4af', '#ec9754'], 194, 0.42);
    sun(c, cx - 43 * s, cy - 226 * s, s * 182, '#fff0bd', '#ffcd6377');
    valley(c, w, h, small);
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    stroke(c, ink, 6, [0, -307, 0, -451]);
    stroke(c, '#b97535', 2, [-2, -316, -2, -452]);
    oval(c, ink, 0.1, -451, 5, 5);
    oval(c, '#ef9627', -1, -452, 2, 2);
    watchtower(c);
    outcrop(c, (w - cx) / s + 10);
    c.restore();
    this.paint(0);
  }
  paint(time: number) {
    const { wind: c, w, h, s, cx, cy, small } = this;
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    banner(c, 3, -444, small ? 156 : 203, 113, time);
    c.save();
    c.translate(-153, 38);
    c.scale(-1.61, 1.61);
    figure(
      c,
      {
        time,
        distance: 0,
        speed: 0,
        lift: 0,
        vy: 0,
        slope: 0,
        landing: 0,
        dodge: 0,
        attack: 0,
        side: 1,
        hurt: 0,
        guard: 0.05,
      },
      'hero',
    );
    c.restore();
    c.restore();
    const dx = ((time * 15 + 0.208 * w) % (w * 0.7 + 175)) - 23;
    flock(
      c,
      dx,
      (small ? 0.406 : 0.52) * h - 4 * Math.sin(time * 0.3),
      clamp(h / 1250, 0.36, 0.92),
      time,
      '#29333b',
    );
  }
}
