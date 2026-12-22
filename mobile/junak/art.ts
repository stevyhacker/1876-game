import { pose } from '../../src/game/pose.ts';
import { clamp, TAU, mod } from '../../src/math.ts';
import { poly, oval, type Pen } from '../../src/art/land.ts';
import { box, stroke, halo, path, ink } from '../../v2/src/stone.ts';
import type { Basin } from '../../v5/src/basin.ts';
import type { Run, Point, Enemy } from '../../v5/src/field.ts';
import { paint, type PaintLayers } from '../../v5/src/paint.ts';
import { bossKind, type Journey, type Zone } from './adventure.ts';
import { people } from './legacy.ts';

const gold = '#ffc760',
  ivory = '#ffecb8',
  dusk = '#202734',
  russet = '#b93116';
function ring(c: Pen, x: number, y: number, r: number, tint: string, width: number, progress = 1) {
  c.beginPath();
  c.ellipse(x, y, r, r * 0.62, 0, -TAU / 4, TAU * (progress - 0.25));
  c.strokeStyle = tint;
  c.lineWidth = width;
  c.stroke();
}
export function hero(b: Basin, run: Run) {
  const s = run as Journey,
    h = s.hero,
    { x, y, s: u } = b.locate(h);
  const t = s.now,
    c = b.c,
    id = s.kit.hero,
    tint = people[id].trim;
  const f = (id === 2 ? 0.62 : 0.57) * u;
  const p = pose({
    distance: (h.travel / f) * u,
    speed: Math.min(226, Math.hypot(h.vx, h.vy) * 1.18),
    time: t,
    lift: 0,
    vy: 0,
    slope: 0,
    landing: 0,
    dodge: 0,
    attack: (s.swing / Math.min(0.37, s.spec.period)) * 0.405,
    side: 1,
    hurt: clamp(s.hit / 0.38),
    guard: 0,
  });
  if (s.grace > 0) {
    oval(c, '#ffeca73b', x, y - 39 * u, 35 * u, 51 * u);
    c.strokeStyle = '#ffe6a8cb';
    c.lineWidth = 1.6 * u;
    c.stroke();
  }
  c.save();
  c.translate(x, y);
  c.scale(f * h.face, f);
  c.rotate(clamp(h.vx * h.face * 0.00014, -0.11, 0.11));
  if (s.hit > 0 && Math.floor(t * 17) % 2) c.globalAlpha = 0.61;
  const limb = (a: Point, m: Point, b: Point, near: boolean, leg: boolean) => {
    const end = leg ? [b.x + 8, b.y + 2] : [];
    stroke(c, ink, leg ? 16 : 13, [a.x, a.y, m.x, m.y, b.x, b.y, ...end]);
    stroke(c, near ? ivory : '#b89a74', leg ? 10 : 7, [m.x, m.y, b.x, b.y]);
    stroke(c, near ? ivory : '#937545', leg ? 17 : 9, [a.x, a.y, m.x, m.y]);
    if (leg) {
      stroke(c, russet, 5, [b.x, b.y - 6, b.x, b.y]);
      stroke(c, '#a75b28', 7, [b.x - 2, b.y + 2, ...end]);
    } else {
      stroke(c, near ? tint : '#633e38', 7, [a.x, a.y, a.x * 0.33 + m.x * 0.67, a.y * 0.33 + m.y * 0.67]);
      oval(c, '#fcc277', b.x, b.y, 4.5, 5);
    }
  };
  const wave = 5 * Math.sin(7 * t) + 2 * Math.sin(12 * t),
    tail = 18 + p.running * 28;
  poly(c, tint, [
    p.chest.x,
    p.chest.y - 7,
    p.chest.x - tail,
    p.chest.y + 8 + wave,
    p.chest.x - tail * 0.74,
    p.chest.y + 9 + wave,
    p.chest.x - tail - 14,
    p.chest.y + 17 + wave,
    p.chest.x - 6,
    p.chest.y + 14,
  ]);
  limb(p.legFar.root, p.legFar.bend, p.legFar.end, false, true);
  limb(p.armFar.root, p.armFar.bend, p.armFar.end, false, false);
  limb(p.legNear.root, p.legNear.bend, p.legNear.end, true, true);
  c.save();
  c.translate(p.hips.x, p.hips.y);
  c.rotate(p.lean);
  path(c, 'M-14 -3L-15 -27Q-18 -46 1 -45L11 -42L15 -26L12 -5L22 14L9 17L-6 19L-23 16Z', ivory, ink, 3);
  path(c, 'M-13 -39L-4 -45L6 -28L10 -43L16 -32L12 -8L-11 -6Z', tint, ink, 2);
  stroke(c, gold, 2, [-9, -39, 3, -17, 8, -30]);
  stroke(c, ink, 10, [-12, -10, 13, -10]);
  stroke(c, russet, 6, [-12, -10, 13, -10]);
  oval(c, gold, 5, -10, 4, 4);
  stroke(c, tint, 3, [-17, 11, 5, 12, 16, 9]);
  c.restore();
  c.save();
  c.translate(p.head.x, p.head.y);
  c.rotate(p.lean * 0.24);
  path(c, 'M-11 -7L6 -9L10 -4L9 -2L13 2L10 3L10 9L4 12L-8 6Z', '#ffbe6e', ink, 2.4);
  path(c, 'M-9 -1L-3 1L5 12L-7 9L-10 4Z', '#b65b2d');
  oval(c, ink, 5, -2, 1.7, 1.7);
  stroke(c, ink, 2, [2, -5, 8, -4]);
  if (id === 2) {
    path(c, 'M-12 -8L-12 -19Q-1 -24 10 -19L10 -7Z', russet, dusk, 3);
    stroke(c, ink, 4, [-11, -11, 9, -10]);
    path(c, 'M-8 1L-3 5L6 3L12 6L6 7L12 11L5 22L2 19L-3 21L-6 12L-11 9Z', '#e0c493', ink, 2);
    path(c, 'M-9 4L1 8L6 5L9 13L3 11L4 17L-4 11Z', ivory);
  } else {
    path(c, 'M10 -9Q4 -23 -12 -16L-16 -8L-15 3L-21 13L-8 10L-1 -6Z', tint, ink, 2.5);
    stroke(c, gold, 2, [8, -9, 3, -13, -6, -10, -12, -2, -14, 7]);
    stroke(c, russet, 1.3, [6, 6, 9, 5]);
    if (id === 3) path(c, 'M-4 -13Q-14 -32 -26 -27L-18 -20L-21 -20L-7 -10Z', ivory, ink, 2);
  }
  c.restore();
  limb(p.armNear.root, p.armNear.bend, p.armNear.end, true, false);
  const hand = p.armNear.end;
  c.save();
  c.translate(hand.x, hand.y);
  c.rotate(p.armNear.blade);
  path(c, 'M5 -4L35 -4Q46 -5 58 -13Q45 2 27 4L5 4Z', p.attack ? gold : ivory, ink, 2);
  stroke(c, gold, 4, [6, -9, 6, 8]);
  c.restore();
  c.restore();
  const y1 = y - u * (92 + 3 * Math.sin(t * 4));
  stroke(c, ink, 7 * u, [x - 9 * u, y1 - 5 * u, x, y1 + u, x + 9 * u, y1 - 5 * u]);
  stroke(c, gold, 4 * u, [x - 9 * u, y1 - 5 * u, x, y1 + u, x + 9 * u, y1 - 5 * u]);
}
const paintZone = (c: Pen, p: Zone, t: number, low: boolean) => {
  const water = p.kind === 'spring',
    bog = p.kind === 'bog';
  const color = water ? '#47e5e9' : bog ? '#c890f0' : '#ff9225';
  c.save();
  if (p.cool > 0) c.globalAlpha = 0.5;
  oval(c, water ? '#12455277' : bog ? '#43175647' : '#a32d1488', 0, 0, p.r, p.r * 0.62);
  ring(c, 0, 0, p.r, '#10263275', 6);
  ring(c, 0, 0, p.r, color, 2, 1 - p.cool / 22);
  if (!low) ring(c, 0, 0, p.r * 0.88, color, 1.5, 0.72 + 0.19 * Math.cos(t * 2));
  halo(c, 0, -14, 37, color + '84');
  if (bog) {
    for (let j = 0; j < 7; j++)
      stroke(c, '#633556', 3, [-51 + j * 14, -5 + (j % 3) * 13, -33 + j * 14, -11 + (j % 3) * 13]);
    path(c, 'M-12 -18L0 -7L12 -18M-12 -31L0 -20L12 -31', 'transparent', ivory, 4);
  } else if (water) {
    path(c, 'M0 -38C-40 7 30 5 0 -38Z', color, ink, 3);
    oval(c, ivory, 5, -12, 2.5, 5);
  } else {
    path(c, 'M-9 0L-16 -10L-10 -26L-6 -20L0 -40L6 -20L13 -24L15 -7L8 0Z', color, ink, 3);
    path(c, 'M-6 0L0 -18L7 -7L6 0Z', ivory);
  }
  c.restore();
};
export function ground(b: Basin, run: Run, low: boolean) {
  const s = run as Journey,
    { w, h, c } = b;
  if (s.climate === 'snow') box(c, '#c7dcff4d', 0, 0, w, h);
  if (s.climate === 'rain') box(c, '#243a6222', 0, 0, w, h);
  if (s.elite) box(c, '#4c00111a', 0, 0, w, h);
  for (const zone of s.zones) {
    const p = b.locate(zone);
    if (p.x < -190 || p.x > w + 190 || p.y < -190 || p.y > h + 190) continue;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.s, p.s);
    paintZone(c, zone, s.now, low);
    c.restore();
  }
  const { x, y, s: u } = b.locate(s.hero);
  if (s.haste) ring(c, x, y, 47 * u, gold, 4, s.haste / 7);
  if (s.slowed) ring(c, x, y, 43 * u, '#cb70ff', 4);
  if (s.blitz) halo(c, x, y, w * 0.64, '#a4dbff51');
}
const colors = ['#ff8e35', '#57ebea', '#d19df9'];
export function emblem(b: Basin, e: Enemy, s: Journey) {
  const stopped = s.blitz > 0;
  if (!stopped && e.type !== 'chief') return;
  const { x, y, s: u } = b.locate(e),
    c = b.c;
  if (x < -80 || x > b.w + 80 || y < -20 || y > b.h + 204) return;
  if (stopped) oval(c, '#83dfff7c', x, y - 22 * u, 15 * u, 28 * u);
  if (e.type !== 'chief') return;
  c.save();
  c.translate(x, y - 108 * u);
  c.scale(u, u);
  const i = bossKind(s, e);
  const sh = [
    'M-18 0L-9 -11L-4 -1L0 -14L5 -1L9 -11L18 0L8 6H-8Z',
    'M0 -17L-13 -4L-9 2L-5 -3L-6 7H6L5 -3L9 2L13 -4Z',
    'M-16 -5L-10 -12L0 1L10 -12L16 -5L11 5L0 10L-11 5Z',
  ][i];
  path(c, sh, colors[i], ink, 2.6);
  c.restore();
}
const custom: PaintLayers = { ground, hero },
  classic: PaintLayers = { ground };
export function draw(b: Basin, s: Journey, dt: number, low: boolean) {
  const overlays = s.kit.hero ? custom : classic;
  overlays.opponent = (field, m) => emblem(field, m, s);
  paint(b, s, dt, low, overlays);
  weather(b,s,low);
}
export function weather(b: Basin,s: Journey,low: boolean) {
  if (low) return;
  const { w, h, c } = b,
    t = s.now;
  if (s.climate === 'mist') {
    for (let i = 0; i < 9; i++)
      halo(c, mod(i * 374 + t * 24, w + 560) - 280, mod(w * 138 + i * 227, h), 222, '#fff4cf56');
    return;
  }
  if (s.climate === 'clear') return;
  const snow = s.climate === 'snow',
    wind = s.climate === 'wind';
  const count = wind ? 19 : 70;
  c.save();
  for (let j = 0; j < count; j++) {
    const depth = 1 + (j % 5) * 0.19;
    const x = mod(379 * j + 31 * j * j - t * (wind ? 130 : 57) * depth, w + 33) - 15;
    const y = mod(257 * j + t * depth * (wind ? 14 : snow ? 46 : 332), h + 58) - 32;
    if (snow) oval(c, '#fffaf1ce', x + Math.cos(t * 1.5 + j) * 8, y, 1.52 * depth, 1.7 * depth);
    else if (wind)
      oval(c, j % 3 ? '#e9a237d0' : '#edda7cd1', x, y + Math.sin(t * 4 + j) * 9, 4 * depth, 1.6, t * 4);
    else stroke(c, '#dbedff78', 0.85, [x, y, x - 2 * depth, y + 10 * depth]);
  }
  c.restore();
}
