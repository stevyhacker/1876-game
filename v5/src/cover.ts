import { Cover, fit } from '../../src/art/cover.ts';
import {
  sky,
  sun,
  flock,
  skyline,
  ridge,
  crag,
  pine,
  poly,
  oval,
  type Pen,
  type Point,
} from '../../src/art/land.ts';
import { figure } from '../../src/art/figure.ts';
import { banner } from '../../src/art/banner.ts';
import { random, clamp } from '../../src/math.ts';
import { ink, stroke, halo } from '../../v2/src/stone.ts';
import { badge } from '../../v2/src/actors.ts';
import { poster } from '../../shared/stage.ts';
import top from './first.svg?raw';
import bottom from './last.svg?raw';

export const menu = poster('Posljednji junak', top + bottom, '', [
  ['campaign', 'Pohod', 'map'],
  ['modes', 'Izazovi', 'flag'],
  ['help', 'Kako igrati', 'gamepad'],
]);
function crowd(c: Pen, w: number, h: number, small: boolean) {
  const r = random(216);
  const crest = (x: number) => h * ((small ? 0.695 : 0.736) + Math.sin((x / w) * 6 - 0.85) * 0.038);
  for (let j = 0; j < 4; j++) {
    const col = ['#96341f', '#612329', '#35202a', '#141e29'][j];
    for (let x = -20; x < w + 30; x += h * (0.008 + r() * 0.013)) {
      const y = crest(x) + h * (r() * 0.044 + 0.062 * j),
        s = h * (0.00074 + j * 0.00026);
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      if (r() < 0.13) {
        const d = 45 + r() * 70;
        stroke(c, col, 3, [2, 46, -7, -d]);
        poly(c, j === 3 ? '#301b22' : col, [-7, -d, -60, -d - 7, -79, -d + 20, -49, -d + 19, -3, -d + 28]);
        if (r() > 0.28) badge(c, -32, -d + 11, 9, 0, '#d06b32');
      }
      if (r() < 0.44) stroke(c, col, 1.6, [0, 38, -r() * 31, -23 - r() * 42]);
      oval(c, col, 0, 5, 9, 12);
      poly(c, col, [-11, 2, -8, -10, 6, -9, 11, 3]);
      poly(c, col, [-25, 126, -18, 25, -10, 16, 0, 11, 14, 19, 23, 36, 28, 150]);
      c.restore();
    }
  }
}
export class Dusk extends Cover {
  resize(w: number, h: number, subjectX?: number) {
    this.width = w;
    this.height = h;
    const small = (this.small = w / h < 1.04),
      r = random(146);
    const hh = (this.hh = small ? Math.min(w * 0.91, h * 0.412) : clamp(w * 0.328, h * 0.49, h * 0.685));
    const x = (this.hx = w * (subjectX ?? (small ? 0.574 : 0.744))),
      y = (this.hy = small ? h * 0.706 : Math.min(h * 0.81, h * 0.18 + hh));
    const c = fit(this.el.querySelector('.panorama')!, w, h, 1.8);
    this.wind = fit(this.el.querySelector('.wind')!, w, h, 1.65);
    sky(c, w, h, ['#e89b5e', '#ffdb91', '#fd8a3e', '#d24622', '#341c2c', '#121b26'], 515, 0.54);
    sun(c, x - hh * 0.051, y - hh * 0.592, hh * 0.607, '#ffefa7', '#ffc552cb');
    halo(c, x, y - 0.62 * hh, hh * 0.85, '#fff4aa59');
    const colors = [
      ['#cf572b', '#f29449', '#a34233', '#ffda7a'],
      ['#83332b', '#e75f22', '#5b2833', '#ffae46'],
      ['#312739', '#9e3e26', '#251f30', '#fe7527'],
    ];
    for (let j = 0; j < 3; j++) {
      const knots: Point[] = Array.from({ length: 17 }, (_, i) => [
        (i * w) / 16,
        h * (0.502 + j * 0.087 + 0.156 * r() + 0.044 * Math.sin(i * 0.68)),
      ]);
      const range = skyline(knots, h * 0.138, 916 + j);
      ridge(c, range, h, colors[j], 62 + j, 1.13);
    }
    c.fillStyle = '#121b27';
    c.fillRect(0, h * 0.893, w, h * 0.107);
    crowd(c, w, h, small);
    for (let i = 0; i < 62; i++) {
      const u = r() < 0.5 ? r() * w * 0.12 : w * (0.93 + r() * 0.1);
      pine(c, u, h, h * (0.22 + r() * 0.3), '#111b25', r, '#522727');
    }
    c.save();
    c.translate(x, y);
    c.scale(hh / 400, hh / 400);
    const cliff = ['#101a24', '#4d3030', '#f78331'];
    poly(c, ink, [-300, 410, -117, 19, -33, -9, 139, 5, 488, 105, 526, 495]);
    crag(c, -148, 97, 342, 107, cliff, r);
    for (let i = 0; i < 55; i++) {
      const u = r() * 545 - 198;
      crag(c, u, 118 + r() * 190, 23 + r() * 190, 48 + r() * 61, cliff, r);
    }
    poly(c, '#141d24', [-129, 26, -85, 4, -4, -7, 77, 3, 119, 15, 156, 67, 37, 51, -38, 88]);
    poly(c, '#ff9e39', [-128, 26, -85, 3, -1, -7, 72, 2, 16, 4, 3, -1, -81, 13]);
    poly(c, '#91331d', [-85, 18, -23, 2, 32, 7, -4, 14, -52, 26, -35, 20]);
    c.restore();
    this.paint(0);
  }
  paint(t: number) {
    const { wind: c, width: w, height: h, hx: x, hy: y, hh, small } = this;
    c.clearRect(0, 0, w, h);
    flock(c, (t * 14 + w * 0.13) % (w * 0.57), h * 0.51, (0.68 * h) / 760, t, '#6e2a1e');
    c.save();
    c.translate(x, y);
    const s = hh / 400;
    c.scale(s, s);
    const mast = small ? -350 : -419;
    stroke(c, ink, 8, [78, -5, 114, mast]);
    stroke(c, '#ea8c36', 2, [75, -12, 111, mast]);
    oval(c, ink, 114, mast - 5, 7, 8);
    oval(c, '#ffd375', 112, mast - 6, 3, 4);
    banner(c, 111, mast + 8, small ? 263 : 338, small ? 156 : 224, t, true);
    const k = Math.sin(t * 4) * 9;
    poly(c, '#701e21', [
      31,
      -288,
      111,
      -260,
      142,
      -182,
      207,
      -145 + k,
      154,
      -139 + k,
      166,
      -123 + k,
      88,
      -158,
      21,
      -213,
    ]);
    poly(c, '#bd2817', [24, -283, 104, -256, 153, -179 + k, 188, -157 + k, 108, -177, 50, -220]);
    poly(c, '#f85619', [27, -287, 106, -264, 150, -187 + k, 95, -251]);
    c.scale(-2.96, 2.96);
    figure(
      c,
      {
        time: t * 0.45,
        distance: 0,
        speed: 0,
        lift: 0,
        vy: 0,
        slope: -0.02,
        landing: 0,
        dodge: 0,
        attack: 0,
        guard: 0.12,
        side: 1,
        hurt: 0,
      },
      'hero',
    );
    c.restore();
  }
}
