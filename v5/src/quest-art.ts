import { clamp, mod, TAU } from '../../src/math.ts';
import { banner } from '../../src/art/banner.ts';
import { oval, poly, type Pen } from '../../src/art/land.ts';
import { path, ink, stroke, halo, box } from '../../v2/src/stone.ts';
import { house, smoke } from '../../shared/homestead.ts';
import { wagon } from '../../shared/wagon.ts';
import { person } from '../../shared/people.ts';
import { chapters } from './chapters.ts';
import { current, markers, type Marker } from './mission.ts';
import type { Basin } from './basin.ts';
import { dist2, type Run } from './field.ts';
const gold = '#fabc37',
  ivory = '#fff0b7';
function ring(
  c: Pen,
  x: number,
  y: number,
  u: number,
  size: number,
  portion: number,
  color: string,
  w: number,
) {
  c.beginPath();
  c.ellipse(x, y, u * size, u * size * 0.67, 0, -Math.PI / 2, -Math.PI / 2 + clamp(portion) * TAU);
  c.strokeStyle = color;
  c.lineWidth = w * u;
  c.stroke();
}
export function trail(b: Basin, s: Run, items: Marker[]) {
  const q = s.quest!,
    c = b.c;
  const travel = q.path.length > 0;
  if (travel) {
    c.save();
    c.lineCap = 'round';
    const pts = [s.hero, ...q.path].flatMap((v) => {
      const p = b.locate(v);
      return [p.x, p.y];
    });
    c.setLineDash([2, 13]);
    c.lineDashOffset = -s.now * 25;
    stroke(c, '#46301aab', 7, pts);
    stroke(c, '#ffe08a', 4, pts);
    const last = b.locate(q.path[q.path.length - 1]);
    ring(c, last.x, last.y, last.s, 19 + Math.sin(s.now * 5) * 3, 1, ivory, 3);
    c.restore();
  }
  for (const p of items) {
    if (p.lit && p.kind !== 'home') continue;
    const { x, y, s: u } = b.locate(p);
    const sz =
      p.kind === 'cart'
        ? 190
        : p.kind === 'fire'
          ? 99
          : p.kind === 'flag'
            ? 103
            : p.kind === 'home'
              ? 85
              : p.kind === 'scout'
                ? 93
                : p.kind === 'letter'
                  ? 59
                  : p.kind === 'seal'
                    ? 39
                    : 62;
    const color =
      p.kind === 'seal'
        ? '#76ffee'
        : p.kind === 'chief'
          ? '#ff9d66'
          : p.kind === 'flag' || p.kind === 'cart'
            ? '#7bdef9'
            : '#ffdf72';
    const close = dist2(s.hero, p) < sz * sz;
    oval(c, color + (close ? '35' : '16'), x, y, u * sz, u * sz * 0.67);
    ring(c, x, y, u, sz, 1, '#35220a70', 4.8);
    ring(c, x, y, u, sz, 1, color, 2.2);
    if (p.progress && ['fire', 'home'].includes(p.kind)) ring(c, x, y, u, sz - 6, p.progress, '#fff4ce', 7);
  }
}
function letter(c: Pen) {
  path(c, 'M-21-13H21V13H-21Z', '#fff0ae', '#452816', 3);
  path(c, 'M-21-12L0 4L21-12M-21 13L-4 0M21 13L4 0', '#0000', '#a36732', 2);
  oval(c, '#85291a', 0, 2, 6, 6);
  oval(c, '#e34823', 0, 1, 4, 4);
}
function sigil(c: Pen) {
  oval(c, '#202021', 0, 0, 20, 20);
  oval(c, '#f6af30', 0, 0, 17, 17);
  oval(c, '#761918', 0, 0, 14, 14);
  oval(c, '#bd3020', 0, 0, 12, 12);
  path(c, 'M-4-10H4L2-2L10-4V4L2 2L4 10H-4L-2 2L-10 4V-4L-2-2Z', ivory);
}
function beacon(c: Pen, t: number, burn: number) {
  for (let i = 0; i < 3; i++) {
    const w = 30 - i * 3,
      y = -3 - i * 7;
    stroke(c, ink, 10, [-w, y, w, y - 4]);
    stroke(c, '#af6134', 6, [-w, y, w, y - 4]);
    oval(c, '#edb567', i % 2 ? -w : w, y - 4, 3, 3);
  }
  if (burn <= 0) return;
  halo(c, 0, -42, 92 + burn * 72, '#ffbf328b');
  c.save();
  c.translate(0, -16);
  c.scale(0.62 + burn * 0.55, 0.42 + burn * 0.81);
  for (let j = 0; j < 12; j++) {
    const v = mod(t * 1.7 + j / 12, 1),
      x = Math.sin(16 * j) * 15;
    poly(c, j % 2 ? '#fd5b13' : '#ff9c1a', [x - 9, -1, x + 8, -1, Math.sin(t * 9 + j) * 12, -v * 53 - 2]);
    oval(c, ivory, 13 * Math.sin(j + v * 5), -v * 104, 1.6, 2);
  }
  poly(c, '#fff295', [-16, -2, -10, -24, -1, -9, 5, -31, 16, -4]);
  c.restore();
  smoke(c, 0, -85, 0.88, t + burn, 1.52);
}
function standard(c: Pen, t: number, enemy: boolean, progress = 1) {
  stroke(c, ink, 6, [0, 0, 0, -135]);
  stroke(c, '#dc9e4b', 2, [-1, 0, -1, -135]);
  oval(c, ink, 0, -135, 5, 5);
  oval(c, gold, 0, -136, 3, 3);
  if (!enemy) banner(c, 1, -51 - 79 * progress, 85, 49, t * 1.2);
  else {
    const y = 5 * Math.sin(t * 3);
    poly(c, ink, [0, -132, 80, -134 + y, 80, -81 + y, 0, -78]);
    poly(c, '#9a1919', [2, -130, 78, -132 + y, 78, -83 + y, 2, -81]);
    oval(c, ivory, 36, -106, 16, 16);
    oval(c, '#9a1919', 41, -109, 15, 15);
    poly(
      c,
      ivory,
      [55, -116, 57, -111, 63, -111, 58, -107, 59, -101, 55, -104, 50, -101, 52, -107, 47, -111, 53, -111],
    );
  }
}
export function landmark(b: Basin, s: Run, p: Marker) {
  const c = b.c,
    q = s.quest!,
    t = s.now;
  const { x, y, s: u } = b.locate(p);
  if (x < -165 * u || x > b.w + 165 * u || y < -15 || y > b.h + 180 * u) return;
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  if (p.kind === 'seal' || p.kind === 'letter') {
    const gold = p.kind === 'letter';
    oval(c, '#29161557', 0, 0, 23, 8);
    c.translate(0, -31 - 5 * Math.sin(t * 3));
    halo(c, 0, 0, 60, gold ? '#ffce33ee' : '#78ffeaaa');
    c.rotate(0.073 * Math.sin(3 * t));
    if (gold) letter(c);
    else sigil(c);
  } else if (p.kind === 'fire') beacon(c, t, p.lit ? 1 : p.progress);
  else if (p.kind === 'scout') {
    halo(c, 0, -24, 56, '#ffe4899c');
    person(c, 'hero', 0, 0, 63, -1, 'stun', 0.12);
    stroke(c, '#4a2617', 5, [-10, -28, 11, -28]);
    stroke(c, '#e9ae63', 3, [-11, -29, 11, -29]);
  } else if (p.kind === 'chief') {
    if (!(q.awake & (1 << p.index))) standard(c, t, true);
  } else if (p.kind === 'flag') standard(c, t, false);
  else if (p.kind === 'cart')
    wagon(
      c,
      q.distance,
      t,
      dist2(s.hero, p) < 192 ** 2 && q.leg < 7 && !s.enemies.some((m) => m.goal && dist2(m, p) < 8100),
    );
  else if (p.kind === 'home') {
    if (chapters[q.id].mission === 'scouts') {
      for (const side of [-1, 1]) house(c, 'tower', side * 92, 0, 0.9);
    }
    standard(c, t, false, q.phase === 3 ? q.fills[2] : 1);
  }
  if (p.kind === 'cart' || p.kind === 'flag') {
    const y = p.kind === 'cart' ? -92 : -155;
    box(c, ink, -47, y, 94, 10);
    box(c, q.protect < 35 ? '#fd482c' : '#57dfee', -45, y + 2, 0.9 * q.protect, 6);
  }
  c.restore();
}
export function guideArrow(b: Basin, s: Run, pins: Marker[]) {
  const q = s.quest!,
    a = chapters[q.id];
  const pin = current(s);
  if (!pin || s.end) return;
  const { c, w, h } = b;
  for (const p of pins) {
    if (p.lit || p.kind === 'seal') continue;
    const at = b.locate(p);
    const focus = p.index === pin.index;
    const off =
      p.kind === 'home' || p.kind === 'flag'
        ? 151
        : p.kind === 'chief'
          ? 127
          : p.kind === 'cart'
            ? 103
            : p.kind === 'scout'
              ? 85
              : 71;
    const u = clamp(at.s, 0.83, 1.3);
    const middle = w * 0.5,
      middleY = h * 0.51;
    let x = at.x,
      y = at.y - off * at.s - 6 * Math.sin(s.now * 4);
    const ceiling = h < 450 ? 96 : 149,
      floor = h - (h < 450 ? 90 : 160);
    const below = y > floor,
      above = y < ceiling;
    const clipped = x < 23 || x > w - 23 || below || above;
    if (clipped && !focus) continue;
    const dx = x - middle,
      dy = y - middleY;
    if (clipped) {
      const f = Math.max(
        1,
        Math.abs(dx) / (middle - 23),
        dy > 0 ? dy / (floor - middleY) : -dy / (middleY - ceiling),
      );
      x = clamp(middle + dx / f, 22, w - 22);
      y = clamp(middleY + dy / f, ceiling, floor);
    }
    if (focus && a.mission === 'caravan' && dist2(p, s.hero) < 124 ** 2) continue;
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    if (clipped) c.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    const color = p.kind === 'chief' ? '#ff8951' : focus ? '#ffcf43' : '#fff3b8';
    path(c, 'M-13-5L0 0L13-5L0 13Z', color, ink, 2.6);
    path(c, 'M-10-12L0-8L10-12', '#0000', '#222322', 5);
    path(c, 'M-10-12L0-8L10-12', '#0000', color, 2);
    c.restore();
  }
}
export { markers };
