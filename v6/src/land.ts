import { fit } from '../../src/art/cover.ts';
import { pine, poly, oval, surface, village, flock, type Pen } from '../../src/art/land.ts';
import { random, clamp, TAU, mod } from '../../src/math.ts';
import { stroke, box } from '../../v2/src/stone.ts';
import { horizon, palettes, tree, boulders, meadow, shower, type Palette } from '../../shared/country.ts';
import { house, fence } from '../../shared/homestead.ts';
import { board, siteAt, wild, type Year, type Point } from './year.ts';

const spring: Palette = {
  sky: ['#81b7bb', '#f5d895', '#ffe4a6'],
  peak: ['#536a76', '#cfc4a0', '#324d62', '#fff4d6'],
  tree: ['#122e32', '#26563b', '#5f8638', '#a6b84a'],
  rock: ['#33453d', '#85855d', '#f5d28c'],
  grass: ['#bddd63', '#fff9a4', '#797333', '#426631', '#344e28'],
  field: ['#729347', '#98b54d', '#abc75d', '#98ad47', '#476539'],
};
const tones = [spring, palettes[0], palettes[3], palettes[4]];
export class Meadow {
  w: number;
  h: number;
  left: number;
  span: number;
  top: number;
  floor: number;
  sky: number;
  scale: number;
  small: boolean;
  c: Pen;
  surface: HTMLCanvasElement;
  p: Palette;
  sites: Point[];
  private paths: number[] = [];
  constructor(
    canvas: HTMLCanvasElement,
    w: number,
    h: number,
    s: Year,
    pad: { top: number; bottom: number; left: number; right: number },
  ) {
    this.w = w;
    this.h = h;
    this.left = pad.left;
    this.span = w - pad.left - pad.right;
    this.small = w / h <= 1.03;
    this.top = pad.top + (h - pad.top - pad.bottom) * (this.small ? 0.136 : 0.198);
    this.sky = this.top - (this.small ? 0.014 : 0.029) * h;
    this.floor = h - pad.bottom;
    this.scale = clamp(
      Math.min(this.span / (this.small ? 530 : 920), (this.floor - this.top) / (this.small ? 717 : 471)),
      0.39,
      1.48,
    );
    if (s.layout) {
      this.small = false;
      this.scale = Math.min((this.span * .856) / 1000, ((this.floor - this.top) * .98) / 640) * .79;
    }
    this.c = fit(canvas, w, h);
    this.p = tones[s.season];
    this.sites = board(s).map((_, i) => this.map(siteAt(s, i)));
    if (s.layout) this.paths = this.sites.map((site, i) => {
      // Follow the closest established house or workshop, regardless of slot.
      let dist = 331 * this.scale, parent = -1;
      for (let j = 0; j < i; j++) {
        const earlier = board(s)[j];
        if (!earlier || wild(earlier.kind) || ['pine','wall','garden'].includes(earlier.kind)) continue;
        const r = this.sites[j], d = Math.hypot(site.x - r.x, site.y - r.y);
        if (d < dist) { parent = j; dist = d; }
      }
      return parent;
    });
    const plate = surface(w, h, Math.min(this.c.canvas.width / w, 1.7));
    this.surface = plate.canvas;
    this.render(plate, s);
  }
  map(q: Point) {
    const x = this.small ? q.y / 640 : q.x / 1000,
      y = this.small ? q.x / 1000 : q.y / 640;
    return {
      x: this.left + this.span * (0.042 + x * 0.856),
      y: this.top + (this.floor - this.top) * (0.009 + 0.98 * y),
    };
  }
  brook(y: number) {
    const k = (y - this.sky) / this.scale;
    return this.left + this.span * (0.945 + 0.026 * Math.sin(k * 0.016) - 0.019 * Math.cos(0.026 * k));
  }
  river(c: Pen, snow: boolean) {
    const { scale: u, h, sky: y0, p } = this;
    const path: number[] = [];
    const rng = random(212);
    for (let y = y0; y < h + 10; y += 3) path.push(this.brook(y), y);
    c.save();
    c.beginPath();
    c.rect(0, y0, this.w, h - y0);
    c.clip();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const water = snow
      ? ['#799499', '#b2d2d4', '#afdbec', '#cae4ec', '#ebf8ff']
      : ['#594b33', '#c29756', '#1a5868', '#258595', '#51aea4'];
    for (let i = 0; i < water.length; i++) stroke(c, water[i], u * (59 - i * 8), path);
    for (let y = y0; y < h + 12; y += rng() * 5 + 1) {
      const x = this.brook(y);
      if (rng() < 0.28) {
        const left = rng() < 0.55 ? -1 : 1;
        boulders(c, x + left * u * (25 + rng() * 8), y, u * (6 + 16 * rng()), p, rng);
      } else {
        const a = x + (rng() - 0.5) * 27 * u;
        stroke(c, snow ? '#ffffffab' : '#adf3e696', 1.5 * u, [
          a - 4 * u,
          y,
          a + 3 * u,
          y + 2 * u,
          a + 6 * u,
          y,
        ]);
      }
    }
    c.restore();
    c.save();
    const y = this.sky + (this.floor - this.sky) * 0.58;
    c.translate(this.brook(y), y);
    c.scale(u, u);
    c.rotate(-0.26);
    box(c, '#28302b82', -50, -13, 109, 53);
    for (let i = -50; i < 49; i += 9) {
      box(c, '#452a1a', i, -20, 10, 42);
      box(c, snow ? '#e0e8e5' : i % 2 ? '#c67b36' : '#df9847', i + 1, -20, 7.6, 41);
    }
    for (const j of [-1, 1]) fence(c, -49, 22 * j, 99, 0, 5);
    c.restore();
  }
  render(c: Pen, s: Year) {
    const { p, w, h, scale: u, sky: y0, sites } = this;
    const r = random(19297 + (s.season === 1 ? 144 : 0)),
      snow = s.season === 3;
    horizon(c, w, y0, p, s.season === 1 ? 944 : 211, true);
    meadow(c, w, y0, h, p, r, u);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const lane = (points: number[], width: number) => {
      stroke(c, snow ? '#537b9170' : '#81512850', width * u, points);
      stroke(c, snow ? '#acc6cc' : '#c48e48a1', width * u * 0.86, points);
      stroke(c, snow ? '#d2e2e4' : '#eece7ec4', width * u * 0.61, points);
    };
    const pathY = this.sky + (this.floor - this.sky) * 0.58;
    const ax = this.brook(pathY);
    const a = sites[8],
      b = sites[14];
    const road = [
      -11,
      this.floor - 20 * u,
      b.x - 65 * u,
      b.y + 65 * u,
      b.x,
      b.y + 46 * u,
      a.x,
      a.y + 37 * u,
      w * 0.63,
      pathY + 22 * u,
      ax + 36 * u,
      pathY,
    ];
    lane(road, 23);
    for (const i of [0, 5, 13, 16]) {
      const p1 = sites[i];
      if (s.season !== 1 || i !== 0)
        lane([a.x, a.y + 28 * u, (p1.x + a.x) * 0.5 + 36 * u, (p1.y + a.y) * 0.5 + 20 * u, p1.x, p1.y], 11);
    }
    // Wild flowers and light falling across the unbuilt terraces.
    for (let i = 0; i < 76; i++) {
      const x = r() * w,
        y = y0 + r() * (h - y0);
      const z = u * (13 + 51 * r());
      poly(c, snow ? '#ffffff4a' : '#f1cd631e', [
        x - z,
        y,
        x - z * 0.38,
        y - z * 0.41,
        x + z * 0.71,
        y - z * 0.19,
        x + z,
        y + z * 0.25,
        x,
        y + z * 0.34,
      ]);
    }
    for (const [i, t] of sites.entries()) {
      if ((s.layout && i >= 24) || board(s)[i] || i % 3 !== 1) continue;
      c.save();
      c.translate(t.x, t.y);
      c.scale(u, u);
      c.rotate(-0.22);
      for (let j = 0; j < 12; j++)
        stroke(c, snow ? '#7098b338' : '#79602e3d', 2.8, [-52 + j * 6, -19, -30 + j * 6, 22]);
      c.restore();
    }
    for (let j = 0; j < 420; j++) {
      const x = r() * w,
        y = y0 + r() * (h - y0);
      if (snow) continue;
      const col = s.season === 2 ? '#ffb340' : r() < 0.5 ? '#ffefac' : r() < 0.55 ? '#ffe43e' : '#cb6a3e';
      for (let k = 0; k < 5; k++) {
        const x1 = x + u * (r() - 0.5) * 27,
          y1 = y + u * (r() - 0.5) * 18;
        stroke(c, '#52642e', 0.9 * u, [x1, y1, x1 + u, y1 - 4 * u]);
        oval(c, col, x1 + u, y1 - 5 * u, (1 + r()) * u, u * 1.4);
      }
    }
    this.river(c, snow);
    const sx = this.brook(y0);
    for (let j = 0; j < 8; j++)
      boulders(c, sx + (r() - 0.5) * 95 * u, y0 + (r() - 0.28) * 24 * u, (26 + r() * 40) * u, p, r);
    for (let j = 0; j < 9; j++) {
      const dx = sx + (j - 4) * u * 2,
        sy = y0 + (j % 3) * 5 * u;
      stroke(c, snow ? '#e7f5ff' : '#5ab2b2', 5 * u, [
        dx + 2 * u,
        sy - u * 6,
        dx,
        sy + 6 * u,
        dx + 4 * u,
        sy + 21 * u,
      ]);
      oval(c, '#f2fffea9', dx + 5 * u, sy + 22 * u, u * (3 + r() * 4), u * (1 + r() * 2));
    }
    // Scale the distant architecture separately from the habitable valley.
    if (!snow && s.season !== 1) village(c, w * 0.238, y0 + u * 10, Math.min(w / 1710, u * 0.67), false);
    else
      for (let i = 0; i < 4; i++)
        house(
          c,
          i % 2 ? 'hut' : 'home',
          w * (0.15 + 0.04 * i),
          y0 + u * (7 + r() * 7),
          u * (0.23 + 0.14 * r()),
          snow,
        );
    for (let i = 0; i < 83; i++) {
      const x = r() * w;
      if ((x > w * 0.13 && x < w * 0.355) || Math.abs(x - this.brook(y0)) < 28 * u) continue;
      pine(
        c,
        x,
        y0 + u * (3 + r() * 12),
        u * (11 + r() * 49),
        p.tree[r() < 0.6 ? 0 : 1],
        r,
        snow ? p.tree[3] : p.tree[2],
      );
    }
    for (let i = 0; i < 148; i++) {
      const side = i % 2,
        y = y0 + r() * (h - y0);
      const x = side ? w - 9 * u + r() * 54 * u : (r() * 60 - 29) * u;
      if (r() < 0.27) boulders(c, x, y, (24 + r() * 37) * u, p, r);
      else tree(c, x, y, (34 + r() * 82) * u, p, r, r() < 0.65);
    }
    for (let i = 0; i < 80; i++) {
      const x = r() * w,
        y = this.floor + u * (24 + r() * 45);
      if (r() < 0.34) boulders(c, x, y, u * (24 + 75 * r()), p, r);
      else tree(c, x, y, u * (42 + r() * 39), p, r, true);
    }
    c.restore();
  }
  paint(s: Year, t: number, low: boolean) {
    const { w, h, c, sky: y0, scale: u } = this;
    c.drawImage(this.surface, 0, 0, w, h);
    const cells = board(s);
    for (let i = 0; i < cells.length; i++) {
      const p = cells[i];
      if (!p || wild(p.kind) || p.build > 0 || p.kind === 'garden' || p.kind === 'pine') continue;
      const q = this.sites[i];
      // A worn spur grows with each new homestead.
      const parent = s.layout ? this.paths[i] : i - 6;
      if (parent >= 0 && cells[parent]) {
        const n = this.sites[parent];
        stroke(c, s.season === 3 ? '#acc5c978' : '#d99c50aa', u * 11, [q.x, q.y, n.x, n.y]);
        stroke(c, s.season === 3 ? '#e1f5ff94' : '#edd8a48a', u * 7, [q.x, q.y, n.x, n.y]);
      }
    }
    if (!low) {
      flock(c, mod(t * 12 + w * 0.19, w + 150) - 24, y0 * 0.63, 0.58 * u, t, '#223840');
      if (s.season !== 3)
        for (let i = 0; i < 36; i++) {
          const y = y0 + mod(49 * i + 47 * t, h - y0),
            x = this.brook(y) + (Math.sin(i * 12) * 14 + Math.cos(y * 0.1) * 3) * u;
          stroke(c, '#f1ffe3ac', u * 1.37, [x - 3 * u, y, x + 4 * u, y + u]);
        }
    }
  }
  shade(s: Year, low: boolean) {
    const { w, h, c } = this,
      t = s.time;
    const night = clamp((Math.sin(t / 14 - 1.9) - 0.15) * 1.19);
    if (night > 0.03) box(c, 'rgba(26,40,83,' + night * 0.414 + ')', 0, 0, w, h);
    if (!low && s.season === 3) shower(c, w, h, t, true);
    if (!low && s.season !== 3)
      for (let i = 0; i < (s.season === 2 ? 41 : 17); i++) {
        const autumn = s.season === 2;
        const x = mod(i * 711 + (autumn ? 37 : 19) * t, w),
          y = mod(i * 287 + (autumn ? 59 : 6) * t, h) + 9 * Math.sin(i * t * 0.061);
        oval(
          c,
          autumn ? '#ff9a35c5' : night > 0.2 ? '#ffef7eda' : '#fff68d7f',
          x,
          y,
          autumn ? 4 : 2,
          1.9,
          t * 2 + (i * TAU) / 9,
        );
      }
    return night;
  }
}
