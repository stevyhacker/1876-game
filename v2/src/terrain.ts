import { clamp, random, TAU } from '../../src/math.ts';
import {
  chapel,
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
  wash,
} from '../../src/art/land.ts';
import type { Pen, Seed } from '../../src/art/land.ts';
import { distance, fields, mix, pt } from './field.ts';
import type { Pair, Point } from './field.ts';
import type { Atlas } from './map.ts';
import { box, halo, ink, path, stroke } from './stone.ts';

export interface Palette {
  sky: string[];
  peak: string[];
  field: string[];
  pines: string[];
  earth: string[];
  rock: string[];
  grass: string[];
}
type Clearance = (spot: Point, radius: number, height: number) => boolean;
export interface TerrainStyle {
  palette: Palette;
  paint: (c: Pen, a: Atlas) => Clearance | undefined;
}
const colors: Palette[] = [
  {
    sky: ['#e6a45c', '#ffdf90', '#ebad57'],
    peak: ['#536c71', '#b7a17b', '#344f5d', '#ffdb91'],
    field: ['#758148', '#a8994d', '#bd9d52', '#908845', '#506440'],
    pines: ['#142f31', '#274333', '#4b6236', '#9b9c43'],
    earth: ['#6f4b30', '#ae693d', '#dab063', '#eed18c', '#ffe9a3'],
    rock: ['#3e473d', '#897860', '#ebc07e'],
    grass: ['#8a7135', '#e6c354', '#ffe797', '#5a6735', '#414c2e'],
  },
  {
    sky: ['#72a0ab', '#cee1c9', '#a0baba'],
    peak: ['#3d5b65', '#779991', '#314c5e', '#c6d2b8'],
    field: ['#385956', '#627f60', '#80955f', '#57765a', '#254848'],
    pines: ['#102c33', '#143d3d', '#296149', '#809356'],
    earth: ['#483e2c', '#92623a', '#c29155', '#e2bd75', '#f6df9a'],
    rock: ['#2c4441', '#68796a', '#c6c598'],
    grass: ['#506138', '#afb34e', '#dfe58a', '#60804a', '#2d4e42'],
  },
  {
    sky: ['#162037', '#364369', '#c07a56'],
    peak: ['#2a3b50', '#5c5c6d', '#142939', '#b28e77'],
    field: ['#29454a', '#39545a', '#4d5c59', '#32464b', '#1b3040'],
    pines: ['#0a1a2c', '#112939', '#183a46', '#486064'],
    earth: ['#1c2835', '#685045', '#84715f', '#b68e61', '#ffce78'],
    rock: ['#102332', '#334650', '#768585'],
    grass: ['#4a544a', '#728164', '#d1b06c', '#354f4d', '#23373c'],
  },
  {
    sky: ['#99352b', '#ed7841', '#ffd26e'],
    peak: ['#824539', '#c26635', '#483333', '#ffb551'],
    field: ['#784831', '#9f5831', '#b3713c', '#956033', '#493734'],
    pines: ['#1b2529', '#373831', '#584d2a', '#a27c38'],
    earth: ['#583222', '#934725', '#cf884c', '#efb76a', '#ffdb8b'],
    rock: ['#363237', '#715346', '#e59d5a'],
    grass: ['#9c4f20', '#d9792b', '#ffcb61', '#77532a', '#4b4130'],
  },
];

// Keep the same ink, landmarks and time-of-day effects while giving each side road
// a distinct palette. Only the static background uses these colours.
export function ambushStyle(biome: number): TerrainStyle {
  const palette = { ...colors[biome] };
  if (biome === 0) {
    palette.sky = ['#618491', '#f7dfa7', '#e7a46a'];
    palette.field = ['#446d52', '#739c59', '#96a855', '#8d984c', '#416543'];
    palette.rock = ['#464040', '#8e7d69', '#f3ce99'];
  } else if (biome === 2) {
    palette.sky = ['#101e41', '#2b4d72', '#899db1'];
    palette.field = ['#223953', '#365367', '#48677a', '#294a64', '#1b324c'];
    palette.pines = ['#0c1c2b', '#103640', '#1e4951', '#618782'];
  } else {
    palette.sky = ['#802747', '#ea6151', '#ffbd78'];
    palette.field = ['#644245', '#9c5550', '#c37749', '#a55b42', '#583437'];
    palette.rock = ['#302637', '#7a4a54', '#e69f67'];
  }
  return { palette, paint: () => undefined };
}

export interface Landmark extends Point {
  kind: 'flame' | 'smoke' | 'mist';
  size: number;
}
export function shadow(c: Pen, x: number, y: number, w: number, h: number) {
  oval(c, '#0a1a2388', x, y, w, h);
  oval(c, '#111d2345', x + w * 0.14, y, w * 1.2, h * 1.2);
}
function background(c: Pen, a: Atlas, p: Palette, r: Seed, stage: number) {
  const { width: w, height: h, u } = a;
  const horizon = a.top + (a.portrait ? -12 : 53) * u;
  const skyH = horizon + 44 * u;
  sky(c, w, skyH, p.sky, 457 + stage, 0.39);
  if (stage !== 1)
    sun(
      c,
      w * 0.72,
      horizon - 39 * u,
      u * (stage === 2 ? 20 : 35),
      stage === 2 ? '#ffefd0' : '#ffe8a1',
      '#fee7a155',
    );
  if (stage === 2) for (let i = 0; i < 44; i++) oval(c, '#fffadc', w * r(), horizon * r(), u, 1);
  for (let j = 0; j < 2; j++) {
    const line = skyline(
      Array.from({ length: 17 }, (_, i): Pair => [(i * w) / 16, horizon + u * ((j - 1) * 17 - 12 - r() * 31)]),
      u * 27,
      stage * 20 + j,
    );
    c.save();
    c.globalAlpha = 0.65 + j * 0.35;
    ridge(c, line, skyH, p.peak, 67 + j);
    c.restore();
    if (j)
      for (let i = 0; i < 150; i++) {
        const x = r() * w;
        pine(c, x, elevation(line, x) + u * 34, u * (15 + r() * 32), p.pines[i % 2], r);
      }
  }
  const line = skyline(
    Array.from({ length: 15 }, (_, i): Pair => [(w * i) / 14, horizon + u * (r() * 21 - 11)]),
    u * 11,
    53,
  );
  c.beginPath();
  c.moveTo(0, h);
  for (const [x, y] of line) c.lineTo(x, y);
  c.lineTo(w, h);
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle = wash(c, horizon, h, p.field);
  c.fillRect(0, 0, w, h);
  // Streaks of sun on uneven grass. A second pass cuts short blades into the washes.
  for (let i = 0; i < 1000; i++) {
    const x = r() * w,
      y = r() * h,
      s = (6 + 85 * r() ** 2) * u;
    const col = i % 2 ? p.grass[i % 4] + '32' : p.field[i % 5] + '50';
    poly(c, col, [
      x - s,
      y,
      x - s * 0.4,
      y - s * 0.2,
      x,
      y - s * 0.13,
      x + s * r(),
      y - s * 0.32,
      x + s,
      y - s * 0.11,
      x + s * 0.25,
      y + s * 0.12,
      x - s * 0.3,
      y + s * 0.06,
    ]);
  }
  for (let i = 0; i < 4500; i++) {
    const x = r() * w,
      y = h * r(),
      s = (0.7 + 4 * r() ** 2) * u;
    poly(c, p.grass[i % 5] + '77', [x, y, x + s * 1.7, y - s * 0.14, x + s * 0.8, y + s * 0.38]);
    if (i % 4) continue;
    for (let j = 0; j < 4; j++) {
      const dx = x + j * 1.6 * u;
      poly(c, p.grass[(j + i) % 5] + 'aa', [
        dx,
        y,
        dx + u * (j - 1.3) * 2,
        y - (2 + r() * 5) * u,
        dx + 1.35 * u,
        y,
      ]);
    }
  }
  c.restore();
}

function river(c: Pen, a: Atlas, p: Palette, r: Seed) {
  const { u } = a;
  const mid = (t: number) => 527 + Math.sin((t - 313) * 0.021) * 15 + Math.sin((t - 313) * 0.035) * 8;
  const water = (t: number, o = 0) => a.screen(pt(mid(t) + o, t));
  // Draw the stream before the track. The bridge restores the path above the water.
  c.save();
  c.lineJoin = 'round';
  for (const [width, color] of [
    [99, '#283e36'],
    [91, p.rock[1]],
    [78, '#144953'],
    [70, '#14666c'],
    [51, '#20878a'],
    [32, '#43a19a'],
  ] as const) {
    const pts: number[] = [];
    for (let k = a.portrait ? -240 : 46; k <= 900; k += 7) {
      const m = water(k, r() * 3 - 1.5);
      pts.push(m.x, m.y);
    }
    stroke(c, color, width * (a.portrait ? a.sy : a.sx), pts);
  }
  for (let i = 0; i < 260; i++) {
    const y = r() * 885 - 90;
    const o = (r() - 0.5) * 66;
    if (!a.portrait && y < 48) continue;
    const x = water(y, o),
      end = water(y + r() * 21, o);
    if (i % 4) stroke(c, i % 3 ? '#acf1d9a3' : '#12656adf', u * (1 + r() * 2), [x.x, x.y, end.x, end.y]);
    else {
      const b = water(y, (i % 8 === 0 ? 1 : -1) * (34 + r() * 15));
      crag(c, b.x, b.y, (4 + r() * 17) * u, (3 + r() * 11) * u, p.rock, r);
    }
  }
  c.restore();
}
function bridge(c: Pen, a: Atlas) {
  const m = a.screen(pt(527, 318));
  c.save();
  c.translate(m.x, m.y);
  if (a.portrait) {
    c.rotate(Math.PI * 0.5);
    c.scale(a.sy, a.sx);
  } else c.scale(a.sx, a.sy);
  box(c, ink, -63, -36, 126, 81);
  for (let i = -5; i <= 5; i++) {
    const x = i * 11;
    box(c, i % 2 ? '#b66a33' : '#cd8642', x - 5, -34, 10, 69);
    poly(c, '#ffcc6e', [x - 5, 30, x - 5, -36, x - 2, -28]);
    poly(c, '#754531', [x + 3, -30, x + 4, 34, x + 1, 26]);
  }
  for (const side of [-1, 1]) {
    const y = side * 35;
    box(c, ink, -64, y - 4, 128, 8);
    box(c, '#e6a651', -64, y - 4, 128, 3);
    for (let x = -60; x <= 60; x += 30) {
      box(c, ink, x - 5, y - 8, 10, 13);
      box(c, '#a0592d', x - 4, y - 7, 7, 8);
      box(c, '#efbc6b', x - 4, y - 7, 7, 3);
    }
  }
  c.restore();
}

function roads(c: Pen, a: Atlas, p: Palette, r: Seed, stage: number, routes: (typeof fields)[number]['roads']) {
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const width = clamp(58 * a.u, 29, 133);
  const lines = routes.map((route) => {
    const samples: number[] = [];
    const start = a.screen(route.at(0));
    if (!a.portrait) samples.push(-25, start.y);
    for (let d = 0; d < route.length + 8; d += 7) {
      const spot = a.screen(route.at(d));
      samples.push(spot.x + r() * a.u, spot.y + r() * a.u);
    }
    const last = a.screen(route.at(route.length));
    if (!a.portrait) samples.push(a.width + 20, last.y);
    return samples;
  });
  for (const [i, factor] of [1.23, 1.16, 1.1, 1, 0.91].entries()) {
    const color = [p.earth[0] + '66', p.earth[0], p.earth[1], p.earth[2], p.earth[3]][i];
    for (const line of lines) stroke(c, color, width * factor, line);
  }
  for (const route of routes) {
    for (let d = 0; d < route.length; d += 1 + r() * 2.5) {
      const m = a.screen(route.at(d));
      const n = a.screen(route.at(Math.min(route.length, d + 3)));
      const len = distance(m, n) || 1;
      const dx = (n.x - m.x) / len,
        dy = (n.y - m.y) / len;
      const q = r();
      const flank = r() < 0.5 ? -1 : 1;
      const off = (q < 0.36 ? 0.38 + r() * 0.21 : r() * 0.4) * width * flank;
      const x = m.x + dy * off,
        y = m.y - dx * off;
      const w = (0.5 + 6 * r() ** 2) * a.u;
      if (q < 0.08) {
        oval(c, p.earth[0] + '9a', x, y, w * 0.87, w * 0.45);
        oval(c, p.earth[4] + 'b6', x - w * 0.19, y - w * 0.27, w * 0.56, w * 0.21);
      } else
        poly(c, (q < 0.36 ? p.earth[1] : q < 0.7 ? p.earth[2] : p.earth[4]) + 'ad', [
          x - dx * w,
          y - dy * w,
          x + dx * w * 1.4,
          y + dy * w * 1.4,
          x + dy * 1.9 * a.u,
          y - dx * 1.9 * a.u,
        ]);
    }
    for (let d = 0; d < route.length; d += 9 + r() * 32) {
      const x = a.screen(route.at(d, 9)),
        y = a.screen(route.at(d + 11, 9));
      stroke(c, p.earth[1] + '45', a.u, [x.x, x.y, y.x, y.y]);
    }
  }
  c.restore();
  if (stage === 1) bridge(c, a);
}

export function tent(c: Pen, x: number, y: number, s: number, red = false) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  shadow(c, 0, -1, 29, 7);
  path(c, 'M-29 0L-10-36L13-37L30-6L6 2Z', red ? '#ad311c' : '#c7a475', ink, 2);
  poly(c, red ? '#e85a22' : '#ffe1a0', [-27, -1, -10, -34, 6, 0]);
  poly(c, '#563429', [-7, -34, 12, -35, 28, -6, 19, -5]);
  poly(c, ink, [-20, -1, -10, -23, -4, 1]);
  stroke(c, ink, 1.4, [-35, 2, -8, -37, 14, -37, 36, -2]);
  poly(c, '#fff9d1', [-26, -1, -12, -32, -20, -2, -10, -22, -19, 0]);
  if (red) {
    stroke(c, '#fee390', 2, [-3, -27, 17, -29]);
    stroke(c, '#fee390', 2, [3, -31, 14, -7]);
  }
  c.restore();
}

function firewood(c: Pen, x: number, y: number, u: number, r: Seed) {
  halo(c, x, y, 79 * u, '#ff932783');
  halo(c, x, y, 26 * u, '#ffe1878c');
  shadow(c, x, y, 13 * u, 6 * u);
  for (let i = 0; i < 8; i++) {
    const t = (TAU * i) / 8;
    crag(
      c,
      x + Math.cos(t) * 13 * u - 3 * u,
      y + Math.sin(t) * 6 * u,
      8 * u,
      5 * u,
      ['#432e28', '#9b5738', '#ffa957'],
      r,
    );
  }
  stroke(c, ink, 4 * u, [x - 9 * u, y + 2 * u, x + 9 * u, y - 4 * u]);
  stroke(c, '#562825', 3 * u, [x - 9 * u, y - 4 * u, x + 9 * u, y + 3 * u]);
}
function fence(c: Pen, x: number, y: number, u: number, p: Palette, r: Seed) {
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  c.rotate(0.33 - r() * 0.66);
  for (let i = 0; i < 3; i++) {
    for (let j = -4; j < 4; j++) {
      const sx = j * 8 + (i % 2) * 4,
        sy = -i * 4;
      box(c, ink, sx, sy, 8, 5);
      box(c, p.rock[1], sx, sy, 7, 4);
      if (i === 2) box(c, p.rock[2], sx, sy, 8, 1.5);
    }
  }
  c.restore();
}
function ruins(c: Pen, x: number, y: number, u: number, p: Palette, r: Seed) {
  const s = u * (0.6 + 0.55 * r());
  for (let j = 0; j < 6; j++) {
    const dx = x + (r() - 0.6) * 36 * s,
      dy = y + (r() - 0.5) * 9 * s;
    stroke(c, p.pines[0], 3 * s, [dx, dy, dx + 2 * s, dy - s * 18, dx - 4 * s, dy - 29 * s]);
    stroke(c, p.pines[0], 2 * s, [dx, dy - 13 * s, dx + 8 * s, dy - 23 * s]);
  }
  for (let j = 0; j < 4; j++) crag(c, x - s * 27 + r() * 31 * s, y, 17 * s, 13 * s, p.rock, r);
}
interface Prop extends Point {
  h: number;
  type: 'trees' | 'cliff' | 'camp' | 'village' | 'wall' | 'ruins' | 'church' | 'cedar';
}
const villages: Pair[][] = [
  [
    [105, 155],
    [860, 492],
    [528, 274],
  ],
  [
    [686, 149],
    [103, 348],
    [939, 424],
  ],
  [
    [185, 239],
    [481, 540],
    [871, 419],
  ],
  [
    [408, 364],
    [698, 90],
    [941, 457],
  ],
];
function decorate(c: Pen, a: Atlas, p: Palette, r: Seed, stage: number, marks: Landmark[], f: (typeof fields)[number], allowed?: Clearance) {
  const { width: w, height: h, u } = a;
  const props: Prop[] = [];
  const sites = f.sites.map((b) => a.screen(b));
  const track = f.roads.flatMap((route) =>
    Array.from({ length: Math.ceil(route.length / 17) + 1 }, (_, i) => a.screen(route.at(i * 17))),
  );
  const dry = (v: Point) => {
    if (stage !== 1) return true;
    const { x, y } = a.world(v);
    return Math.abs(x - 527 - Math.sin((y - 313) * 0.021) * 15 - Math.sin((y - 313) * 0.035) * 8) > 57;
  };
  // Reserve clearance in screen space so a tree never hides a bend after rotation.
  const clear = (v: Point, radius: number, tall: number) => {
    const far = (q: Point, gap: number) =>
      (v.x - q.x) ** 2 + (v.y - clamp(v.y, q.y, q.y + tall * u)) ** 2 > (gap * u) ** 2;
    return (
      dry(v) &&
      (!allowed || allowed(v, radius, tall)) &&
      sites.every((q) => far(q, radius + 42)) &&
      track.every((q) => far(q, radius + 35)) &&
      props.every((q) => far(q, radius + q.h * 0.25))
    );
  };
  const row = villages[stage];
  for (const [idx, [x, y]] of row.entries()) {
    const v = a.screen(pt(x, y));
    for (let j = 0; j < 20; j++) {
      const spot = pt(v.x + (r() - 0.5) * u * j * 6, v.y + (r() - 0.38) * u * j * 5);
      if (clear(spot, 25, 37)) {
        props.push({
          ...spot,
          type: stage === 2 ? 'camp' : stage === 3 ? 'ruins' : !stage && !idx ? 'church' : 'village',
          h: 52,
        });
        break;
      }
    }
  }
  for (let i = 0; i < 940; i++) {
    const v = pt(r() * w, r() * h);
    if (v.y < a.top + (a.portrait ? -5 : 50) * u) continue;
    const edge = Math.min(v.x, w - v.x, h - v.y) / u;
    const size = clamp((edge < 82 ? 33 : 17) + r() ** 2 * (edge < 76 ? 73 : 47), 15, 103);
    const dice = r();
    const type: Prop['type'] =
      dice < 0.053 ? 'wall' : dice < (stage === 3 ? 0.59 : 0.25) ? 'cliff' : dice < 0.63 ? 'cedar' : 'trees';
    const height = type === 'cliff' ? size * 0.48 : type === 'wall' ? 16 : size;
    if (clear(v, type === 'wall' ? 29 : Math.min(21, height * 0.29), height * 0.82))
      props.push({ ...v, type, h: height });
  }
  props.sort((b, d) => b.y - d.y);
  for (const { x, y, type, h: size } of props) {
    const s = size * u;
    if (type === 'trees' || type === 'cedar') {
      shadow(c, x, y, 0.27 * s, 0.072 * s);
      if (type === 'trees') {
        for (let j = 0; j < 3; j++) {
          const px = x + (j - 1) * 0.18 * s;
          pine(
            c,
            px,
            y - 2 * u,
            j === 1 ? s * 0.93 : s * (r() * 0.35 + 0.41),
            p.pines[j % 2],
            r,
            p.pines[(j % 2) + 2],
          );
        }
      } else pine(c, x, y, s, p.pines[0], r, p.pines[2]);
    } else if (type === 'cliff') {
      shadow(c, x, y, 0.73 * s, 0.25 * s);
      crag(c, x - s * 0.76, y, 1.55 * s, s, p.rock, r);
      crag(c, x - s * 0.83, y + s * 0.18, 0.72 * s, s * 0.36, p.rock, r);
    } else if (type === 'wall') fence(c, x, y, u, p, r);
    else if (type === 'ruins') {
      ruins(c, x, y, u, p, r);
      marks.push({ x, y: y - 6 * u, kind: 'smoke', size: 1.1 });
    } else if (type === 'camp') {
      tent(c, x - 14 * u, y - 8 * u, u * 0.68);
      tent(c, x + 19 * u, y - 9 * u, u * 0.58);
      firewood(c, x, y + 8 * u, u, r);
      marks.push({ x, y: y + 8 * u, kind: 'flame', size: 1 });
    } else {
      shadow(c, x, y, u * 36, u * 8);
      if (type === 'church') {
        c.save();
        c.translate(x - 3 * u, y - 3 * u);
        c.scale(0.74 * u, 0.74 * u);
        chapel(c, 0, 0);
        c.restore();
      } else {
        cottage(c, x - 13 * u, y - 4 * u, u * 0.95, false);
        marks.push({ x: x - 13 * u, y: y - u * 39, kind: 'smoke', size: 0.68 });
      }
      cottage(c, x + 19 * u, y + 4 * u, u * 0.68, false);
      cottage(c, x - 15 * u, y + 8 * u, u * 0.56, false);
    }
  }
  if (stage === 1)
    for (let i = a.portrait ? 0 : 1; i < 11; i++)
      marks.push({ ...a.screen(pt(530, 28 + 49 * i)), kind: 'mist', size: r() });
}

// Painted once per map or orientation change. The interactive layer then moves
// just cloth, units, smoke, water glints, light and the player's orders.
export function terrain(c: Pen, a: Atlas, stage: number, field = fields[stage], seed = stage, style?: TerrainStyle) {
  const p = style?.palette ?? colors[stage],
    r = random(480 + seed);
  const marks: Landmark[] = [];
  background(c, a, p, r, stage);
  const allowed = style?.paint(c, a);
  if (stage === 1) river(c, a, p, r);
  roads(c, a, p, r, stage, field.roads);
  decorate(c, a, p, r, stage, marks, field, allowed);
  const { width: w, height: h, u } = a;
  const gradient = c.createRadialGradient(
    w * 0.5,
    h * 0.45,
    Math.min(w, h) * 0.15,
    w * 0.5,
    h * 0.45,
    Math.hypot(w, h) * 0.55,
  );
  gradient.addColorStop(0, '#101c2300');
  gradient.addColorStop(0.54, '#101c2300');
  gradient.addColorStop(1, '#0a16228b');
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  c.fillStyle = wash(c, 0, a.top + 26 * u, ['#101827ad', '#10182700']);
  c.fillRect(0, 0, w, a.top + 26 * u);
  return marks;
}

export function weather(c: Pen, a: Atlas, stage: number, t: number, marks: Landmark[]) {
  const { u, width: w, height: h } = a;
  for (const [idx, m] of marks.entries()) {
    const { x, y, kind, size } = m;
    if (kind === 'mist') {
      if (idx === 0 || Math.abs(a.world(m).y - 317) < 46) continue;
      const world = a.world(m);
      const dot = a.screen(pt(world.x + 16 * Math.cos(t + idx), world.y + 9 * Math.sin(t + idx)));
      const q = mix(dot, a.screen(pt(world.x + 12, world.y + 30)), 0.4);
      stroke(c, '#bcf3e5aa', u, [dot.x, dot.y, q.x, q.y]);
      continue;
    }
    if (kind === 'flame') {
      const d = Math.sin(t * 17 + idx) + Math.cos(t * 23);
      halo(c, x, y - 9 * u, u * (29 + 2 * d), '#ff8f1593');
      for (let k = 0; k < 3; k++) {
        const sx = x + u * 5 * (k - 1),
          len = 12 + 5 * Math.sin(k * 53 + 13 * t);
        poly(c, k === 1 ? '#ffe958' : '#fc6f11', [
          sx - 6 * u,
          y,
          sx - u * d,
          y - len * u,
          sx + 5 * u,
          y,
          sx + u,
          y + 2 * u,
        ]);
      }
    }
    for (let i = 0; i < 6; i++) {
      const n = (i / 6 + 0.31 * t + 0.2 * idx) % 1;
      const s = (3 + n * 7) * size * u;
      const dx = x + (n * 17 + Math.sin(t + idx + n * 5) * 4) * u;
      const dy = y - (n * 54 + (kind === 'flame' ? 9 : 0)) * u;
      c.globalAlpha = (1 - n) * 0.32;
      oval(c, stage === 3 ? '#251c26' : '#fff5dc', dx, dy, s * 1.39, s);
      c.globalAlpha = 1;
    }
  }
  if (stage === 2 || stage === 3) {
    for (let i = 0; i < 26; i++) {
      const x = (((i * 53.71 + 0.95 * t) % 26) * w) / 26,
        y = (1 - ((0.073 * t + i * 9.77) % 1)) * h;
      const s = u * (1.1 + Math.sin(t * 3 + i));
      oval(c, stage === 2 ? '#ffe483' : '#ffc45b', x, y, s, s * 0.72);
    }
  }
}
