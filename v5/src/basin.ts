import { fit } from '../../src/art/cover.ts';
import { crag, pine, surface, poly, oval, type Pen, flock } from '../../src/art/land.ts';
import { random, mod } from '../../src/math.ts';
import { stroke, box, ink, halo } from '../../v2/src/stone.ts';
import { banner } from '../../src/art/banner.ts';
import { tent } from '../../v2/src/terrain.ts';
import { house, fence, smoke } from '../../shared/homestead.ts';
import { meadow, palettes, horizon, boulders, tree } from '../../shared/country.ts';
import { Camera } from './camera.ts';
import { chapters, type Chapter } from './chapters.ts';
import { edge, terrain, type Run, type Point, type Stone } from './field.ts';

const left = 1700,
  top = 663,
  height = 2150;
export const floorOrigin = { x: left, y: top } as const;
function paintField(c: Pen, run: Run, level?: Chapter) {
  const p = palettes[level?.tone ?? 0],
    r = random(11425 + (run.quest?.id ?? -1) * 617);
  const obstacles = terrain(run);
  const y = -top;
  c.translate(left, top);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.save();
  c.translate(-left, -top);
  meadow(c, left * 2, 0, height, p, r, 1.4);
  c.restore();
  const trail = (points: number[]) => {
    for (const [w, color] of [
      [125, '#61422115'],
      [98, '#b2763839'],
      [72, '#e3934950'],
      [55, '#ffe0995c'],
      [40, '#e4a55644'],
    ] as [number, string][])
      stroke(c, color, w, points);
  };
  if (level) {
    for (const road of level.roads) trail(road.flatMap((v) => [v.x, v.y]));
  } else {
    trail([-1012, 580, -594, 461, -242, 302, 139, 56, 284, -167, 582, -362, 964, -624]);
    trail([-926, -370, -706, -355, -464, -203, -95, -65, 146, 33, 527, 290, 887, 370]);
    trail([-223, 269, -83, 41, 112, -365, 137, -674]);
  }
  for (let k = 0; k < 3700; k++) {
    const x = (r() - 0.5) * 2020,
      y = (r() - 0.5) * 1400,
      size = 2 + r() * 8;
    const v = r();
    if (v < 0.66) {
      poly(c, r() < 0.5 ? '#6651303b' : '#f6d97a55', [x - size, y, x + size, y - 3, x + size * 0.68, y + 2]);
    } else if (v < 0.87) {
      oval(c, '#56432844', x + 3, y + 3, size * 0.91, size * 0.55);
      crag(c, x - size * 0.6, y, size, size * 0.68, ['#675b41', '#a5894f', '#ffe196'], r);
    } else {
      const col = r() < 0.46 ? '#bd562b' : '#f9e398';
      for (let j = 0; j < 5; j++) {
        const u = x + r() * 22 - 11,
          v = y + r() * 16 - 8;
        stroke(c, '#66662a', 2, [u, v + 4, u - r() * 4, v - 5]);
        oval(c, col, u, v - 5, 1.8, 2);
      }
    }
  }
  if (level) {
    if (level.mission === 'caravan') {
      // A meltwater stream meets the road below the eastern settlement.
      const stream = [];
      for (let v = -740; v <= 744; v += 12)
        stream.push(640 + 48 * Math.sin((v + 362) / 115) - 33 * Math.sin((v + 362) / 49), v);
      for (const [index, width] of [126, 104, 89, 68, 37].entries())
        stroke(c, ['#674324', '#ad8f53', '#235759', '#268791', '#4fa1a4'][index], width, stream);
      for (let k = 2; k < stream.length; k += 2) {
        const x = stream[k] + r() * 60 - 30,
          v = stream[k + 1];
        stroke(c, '#e6f7c693', 2, [x - 8, v - 3, x, v, x + 9, v - 3]);
        if (r() < 0.55) boulders(c, stream[k] + (r() < 0.5 ? -49 : 49), v, 12 + r() * 19, p, r);
      }
      c.save();
      c.translate(637, -362);
      c.rotate(-0.115);
      box(c, '#211f21', -88, -59, 176, 119);
      for (let j = 0; j < 14; j++)
        box(c, j % 3 ? '#c38c51' : '#daab65', -86 + j * 12.5, -56 - r() * 3, 11.5, 112 + r() * 5);
      for (const y of [-49, 49]) {
        stroke(c, '#54352c', 7, [-94, y, 94, y]);
        stroke(c, '#e6ba7b', 2, [-93, y - 2, 93, y - 2]);
      }
      c.restore();
    }
    if (level.mission === 'letters' || level.mission === 'scouts') {
      for (const hut of obstacles.filter((v) => v.kind === 'hut' || v.kind === 'camp')) {
        c.save();
        c.translate(hut.x, hut.y);
        c.rotate(-0.21);
        box(c, '#5d381f44', -115, -89, 174, 133);
        for (let i = 0; i < 16; i++)
          stroke(c, i % 3 ? '#8b55285c' : '#ffe9939e', 4, [-113 + i * 5, -80, -113 + i * 5, 42]);
        c.restore();
      }
    }
    if (level.mission === 'defend' || level.mission === 'summit') {
      const place = level.exit;
      for (let i = 0; i < 5; i++) oval(c, '#b2823c22', place.x, place.y, 248 - i * 32, 222 - i * 24);
      for (let j = 0; j < 69; j++) {
        const a = j * 2.4,
          d = 163 + r() * 120;
        oval(c, '#76432641', place.x + Math.cos(a) * d, place.y + Math.sin(a) * d, 18 + r() * 6, 8);
      }
    }
  }
  for (const q of obstacles) {
    oval(c, '#602e2545', q.x + 9, q.y, q.r * 1.54, q.r * 0.94);
    for (let j = 0; j < 9; j++) {
      const a = j * 0.697,
        d = q.r + r() * 15;
      crag(c, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 5 + r() * 14, 4 + r() * 8, p.rock, r);
    }
  }
  // Strata and scrub outside the walkable floor define a continuous rim.
  for (let sign = -1; sign <= 1; sign += 2) {
    const x = sign * edge.x;
    box(c, '#292a2a', x, y, sign * 865, height);
    for (let k = 0; k < 420; k++) {
      const u = x + (r() ** 2 * 500 + 19) * sign,
        v = y + r() * height;
      if (k % 3 === 1) boulders(c, u, v, 58 + r() * 151, p, r);
      else tree(c, u, v, 71 + r() * 130, p, r, true);
    }
    for (let i = 0; i < 77; i++) {
      const v = y + i * 18;
      const size = 14 + r() * 43;
      const inner = x + sign * (r() * 19 - 8);
      oval(c, '#32291954', x, v, size * 0.62, 11);
      crag(c, sign === 1 ? inner : inner - size, v, size, size * 0.48, p.rock, r);
    }
  }
  box(c, '#323128', -left, 640, left * 2, 1200);
  for (let j = 0; j < 330; j++) {
    const x = (r() - 0.5) * 2130;
    boulders(c, x, edge.y + 88 + r() * 150, 57 + r() * 163, p, r);
  }
}
let ground: HTMLCanvasElement | undefined,
  groundKey = -2;
export class Basin extends Camera {
  c: Pen;
  ridge: HTMLCanvasElement;
  floor: HTMLCanvasElement;
  colors: (typeof palettes)[number];
  constructor(canvas: HTMLCanvasElement, w: number, h: number, run: Run) {
    super(w, h);
    this.c = fit(canvas, w, h, 1.65);
    const index = run.quest?.id ?? -1,
      level = chapters[index];
    const p = palettes[level?.tone ?? 0];
    this.colors = p;
    if (!ground || groundKey !== index) {
      const base = surface(left * 2, height);
      groundKey = index;
      paintField(base, run, level);
      ground = base.canvas;
    }
    this.floor = ground;
    const far = surface(w * 1.28, h * 0.49, 1.2);
    const line = h * 0.32;
    far.save();
    horizon(far, w * 1.28, line, p, 396 + index * 19, (level?.night ?? 0) < 0.67);
    far.restore();
    box(far, '#495c3d', 0, line, w * 1.28, h * 0.16);
    const rand = random(73134);
    for (let i = 0; i < 264; i++) {
      const x = rand() * w * 1.28,
        y = line * 1.12;
      pine(far, x, y, h * (0.15 * rand() + 0.03), '#233d31', rand, '#697339');
    }
    this.ridge = far.canvas;
  }
  ground(t: number, low: boolean) {
    const { c, w, h, colors: p } = this,
      cut = Math.max(-50, this.point(0, -top).y);
    box(c, '#252b26', 0, 0, w, h);
    if (cut > 0) {
      box(c, p.sky[0], 0, 0, w, cut);
      c.drawImage(this.ridge, -w * (0.14 + this.x * 0.00013), cut - h * 0.299, w * 1.28, h * 0.49);
      if (!low) flock(c, mod(t * 14 + w * 0.21, w + 75), cut - 37, 0.48, t, ink);
    }
    this.land(cut);
    this.fringe(t, cut);
  }
  protected land(cut: number) {
    const { c, w, h } = this;
    // Sample horizontal bands of a single painted ground texture. Project at
    // mid-height and overlap by one pixel to avoid cracks under subpixel pan.
    const strip = Math.max(7, Math.round(h / 92));
    for (let v = Math.max(0, Math.floor(cut) - 1); v < h; v += strip) {
      const a = this.pick(0, v),
        b = this.pick(w, v + strip + 1),
        l = this.pick(0, v + strip * 0.5),
        r = this.pick(w, v + strip * 0.5);
      c.drawImage(this.floor, l.x + left, Math.max(a.y + top, 0), r.x - l.x, b.y - a.y, 0, v, w, strip + 1);
    }
  }
  still(_stone: Stone, draw: (c: Pen) => void) {
    draw(this.c);
  }
  protected fringe(t: number, cut: number) {
    const { c, w, h, colors: p } = this;
    for (let i = -7; i <= 7; i++) {
      const rnd = random(i * 3246 + 21);
      for (const a of [-1, 1]) {
        const p1 = this.point(a * (edge.x + 28 + rnd() * 66), i * 105);
        const p2 = this.point(i * 150, edge.y + 36 + rnd() * 35);
        if (p1.x > -145 && p1.x < w + 140 && p1.y > 0 && p1.y < h + 170)
          tree(c, p1.x, p1.y, p1.s * (48 + rnd() * 77), p, rnd, rnd() > 0.3);
        if (i % 2 && p2.y < h + 130 && p2.y > 0) pine(c, p2.x, p2.y, 79 * p2.s, p.tree[0], rnd, p.tree[1]);
      }
    }
    if (cut > -40)
      for (let i = -7; i <= 7; i++) {
        const rnd = random(4291 + i);
        const q = this.point(i * 145 + rnd() * 21, -632 + rnd() * 15);
        if (q.x < -150 || q.x > w + 165) continue;
        c.save();
        c.translate(q.x, q.y);
        c.scale(q.s, q.s);
        settlement(c, p, i, rnd, t);
        c.restore();
      }
  }
}

// Desktop projects the same distant buildings and woods from cached drawings.
// Passing no time leaves the smoke for the live animation pass.
export function settlement(c: Pen, p: Basin['colors'], i: number, rnd: () => number, t?: number) {
  if (i === 0 || i === -4 || i === 5) {
    house(c, 'tower', 0, -2, 1.08);
    fence(c, -45, 2, 77, 0, 7, true);
  } else if (i % 3 === 1 || i === -1 || i === -6) {
    house(c, i % 2 ? 'home' : 'hut', 0, 0, 0.87);
    if (t !== undefined) smoke(c, 13, -84, 1, t + i);
    tent(c, -74, 12, 0.89);
    return true;
  } else {
    boulders(c, 12, -11, 67, p, rnd);
    for (let j = 0; j < 3; j++) tree(c, rnd() * 122 - 56, 9, 42 + rnd() * 93, p, rnd, j % 2 === 0);
  }
  return false;
}
function behind(q: Stone, hero: Point) {
  return hero.y < q.y && q.y - hero.y < 170 && Math.abs(hero.x - q.x) < 65;
}
export function scenery(b: Basin, q: Stone, t: number, hero: Point, partner?: Point) {
  const { c, colors: p } = b,
    { x, y, s } = b.locate(q);
  if (x < -100 * s || x > b.w + 100 * s || y < 0 || y > b.h + 170 * s) return;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (behind(q, hero) || (partner && behind(q, partner))) c.globalAlpha = 0.42;
  if (q.kind === 'tower') {
    house(c, 'keep', 0, 0, 1.23);
    stroke(c, ink, 3, [-7, -119, -7, -178]);
    banner(c, -7, -175, 78, 49, t);
  } else if (q.kind === 'hut' || q.kind === 'camp') {
    if (q.kind === 'hut') {
      house(c, 'home', 0, 0, 1.18);
      smoke(c, 14, -123, 1.28, t + q.x);
      b.still(q, (g) => fence(g, -93, 9, 58, -5, 7, true));
    } else {
      house(c, 'camp', 0, 0, 1.15);
    }
  } else if (q.kind === 'rock') b.still(q, (g) => boulders(g, 0, 5, q.r * 2.13, p, random(q.x)));
  else if (q.kind === 'pine') b.still(q, (g) => pine(g, 0, 4, 168, '#1b352f', random(q.y), '#637436'));
  else if (q.kind === 'post') {
    stroke(c, ink, 4, [-4, 0, -3, -133]);
    stroke(c, '#bd6f35', 1.8, [-5, 0, -4, -133]);
    banner(c, -3, -130, 83, 54, t * 1.22);
    crag(c, -13, 3, 27, 21, p.rock, random(q.x));
  } else if (q.kind === 'ruin') {
    b.still(q, (g) => {
      for (let j = 3; j >= 0; j--) fence(g, -29 + j * 3, -j * 8, 57 - j * 8, -11, 5, true);
      crag(g, -33, 3, 27, 16, p.rock, random(q.y));
    });
  } else {
    halo(c, 0, -9, 76, '#ffa91ebb');
    for (let i = 0; i < 6; i++) {
      const a = i * 1.94;
      stroke(c, '#442721', 7, [-19 * Math.cos(a), -12 * Math.sin(a), 22 * Math.cos(a), 11 * Math.sin(a)]);
      const v = mod(t * 1.6 + i / 6, 1);
      poly(c, i % 2 ? '#cd3512' : '#f28115', [-12, 0, 8 * Math.cos(t * 6 + i), -v * 36 - 11, 15, -4]);
    }
    poly(c, '#ffcc38', [-12, -6, -6, -27, 0, -14, 7, -29, 8, -19, 14, -20, 9, -5]);
    poly(c, '#fffbcb', [-6, -6, -3, -14, 1, -10, 4, -19, 8, -7]);
    for (let i = 0; i < 5; i++) {
      const u = mod(t * 0.8 + i * 0.2, 1);
      oval(c, '#ffc445', 11 * Math.sin(i * 3 + u * 3), -18 - u * 44, 1.8, 2.4);
    }
    smoke(c, 0, -28, 0.88, t, 1.4);
  }
  c.restore();
}
