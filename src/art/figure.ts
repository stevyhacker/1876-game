import { clamp, smooth } from '../math.ts';
import { pose } from '../game/pose.ts';
import { SWING } from '../game/simulation.ts';
import type { Motion, Vec } from '../game/pose.ts';
import { oval, poly } from './land.ts';
import type { Pen } from './land.ts';

const dark = '#101c25',
  gold = '#ffcd67',
  ivory = '#fff2c2',
  red = '#e43019';
const paths = new Map<string, Path2D>();
const get = (key: string) => {
  if (!paths.has(key)) paths.set(key, new Path2D(key));
  return paths.get(key)!;
};
function shape(c: Pen, d: string, fill: string, line?: string, width = 1.65) {
  const p = get(d);
  c.fillStyle = fill;
  c.fill(p);
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function bone(c: Pen, a: Vec, b: Vec, length: number) {
  c.translate(a.x, a.y);
  c.rotate(Math.atan2(a.x - b.x, b.y - a.y));
  c.scale(1, Math.hypot(a.x - b.x, a.y - b.y) / length);
}

type Skeleton = ReturnType<typeof pose>;
export type Costume = 'hero' | 'guard' | 'officer' | 'sentinel';
function boot(c: Pen, end: Vec, roll: number, local: boolean, near: boolean) {
  c.save();
  c.translate(end.x, end.y);
  c.rotate(roll);
  shape(
    c,
    'M-5-6L4-5L6-2L13 1Q16 1 15 4L13 6L-5 6L-6 3Z',
    local ? (near ? '#b75d2e' : '#78422f') : '#392d2b',
    dark,
  );
  shape(c, 'M-5 2L2 4L15 2L13 6L-5 6Z', dark);
  if (local) {
    shape(c, 'M-3-3L0-3L4 3H1ZM2-4L5-3L8 2L6 2ZM11 0L14 0L12 2L9 2Z', near ? '#ffd086' : '#b87f47');
  } else shape(c, 'M-2-3L5-2L9 1L1 1Z', '#866048');
  c.restore();
}
function leg(c: Pen, l: Skeleton['legNear'], local: boolean, near: boolean) {
  c.save();
  bone(c, l.bend, l.end, 32);
  if (local) {
    shape(c, 'M-6-3L6-2L7 8L4 31L-4 31L-7 13Z', near ? ivory : '#bb956c', dark);
    shape(c, 'M-6 2L5 3L4 7L-2 8L-1 15L-3 17L1 16L-2 24L3 22L-4 28L-6 14Z', near ? '#b67a4d' : '#644533');
    shape(c, 'M-6 7L6 6L6 9L-6 10ZM-5 25L5 24L5 27L-5 28Z', '#81281c');
    shape(c, 'M3 10L6 8L3 22L1 25Z', '#ffcf82');
  } else {
    shape(c, 'M-6-4L7-3L6 9L4 30L-5 30L-7 11Z', near ? '#31435b' : '#212f45', dark);
    shape(c, 'M-7 10L6 10L5 31L-6 32Z', '#312729', dark);
    shape(c, 'M-6 11L6 10L6 13L-6 14ZM2 15L4 14L3 26L0 29Z', '#76503a');
  }
  c.restore();
  boot(c, l.end, l.roll, local, near);
  c.save();
  bone(c, l.root, l.bend, 33);
  if (local) {
    shape(
      c,
      'M-11-4Q-2-12 10-5L13 8L12 20L8 30Q10 38 0 38L-9 35L-8 31L-13 22L-14 8Z',
      near ? '#344a62' : '#1d3043',
      dark,
      2,
    );
    shape(c, 'M-12 0L1 1L-4 9L9 5L-3 16L-1 25L5 28L-4 31L4 37L-8 34L-7 30L-12 21Z', '#162536');
    shape(c, 'M0 0L9-3L11 9L7 14L10 13L5 26L4 30L0 18L5 12L0 14L6 6L-2 8Z', near ? '#557188' : '#364b5e');
    shape(c, 'M7-1L10 1L11 8L8 17L9 7L7 9L10 4Z', near ? '#b7b39b' : '#6b7b80');
  } else {
    shape(c, 'M-10-4Q-1-10 9-6L10 12L8 23L8 32L5 37L-6 37L-8 31L-10 16Z', near ? '#2b4967' : '#1a3048', dark);
    shape(c, 'M-9 0L4 4L-4 9L7 7L-4 19L2 27L-2 30L6 35L-6 36L-8 25Z', '#162438');
    shape(c, 'M7 4L8 3L6 28L4 32L4 20Z', near ? '#ce4e30' : '#70332e');
  }
  c.restore();
}

function head(c: Pen, p: Skeleton, uniform: Costume, m: Motion) {
  c.save();
  c.translate(p.head.x, p.head.y);
  c.rotate(0.13 * p.lean - 0.18 * m.hurt + p.running * 0.04 * Math.sin(p.phase * 12.56) - p.victory * 0.16);
  // Neck, ear, jaw and brow all stay readable at phone scale.
  shape(c, 'M-7-3L1-6L6 13L-7 17L-9 9Z', '#b76538', dark);
  shape(c, 'M-8-8L1-13L8-9L9-5L8-2L12 2L9 3L9 8L7 11L0 10L-5 6L-8 3Z', '#efa358', dark);
  shape(c, 'M-1-8L5-8L7-4L4-4L8 1L6 3L3 1L-2 4L0 8L6 10L-1 10L-5 6L-6-5Z', '#b95b32');
  shape(c, 'M7-7L8-3L6-2L10 1L7 1L4-1L0 2L2-4ZM8 6L8 9L4 9Z', '#ffda81');
  shape(c, 'M-9-8L7-10L8-7L0-7L-2-4L-3 3L-6-1L-7 6L-12 8L-10 4L-14 4L-10-1L-12-4Z', dark);
  shape(c, 'M-5-1L-3-2L-3 2L-5 2Z', '#efa051');
  shape(c, 'M9-4L8-2L4-3L1-5L4-5ZM9 2Q5 1 1 4L-2 4L1 6L6 4L11 6L13 4L10 4Z', dark);
  oval(c, dark, 6.6, -1.8, 1.2, 1.2);
  if (uniform === 'hero') {
    shape(c, 'M-12 0L-8 4L-10 8L-17 11L-13 6L-20 6L-14 4L-19 1L-12 2Z', dark);
    shape(c, 'M-13 3L-8 3L-11 5L-16 5Z', '#534035');
    shape(c, 'M-12-6L-11-14Q-3-18 8-14L10-8Q1-10-12-6Z', red, dark, 1.7);
    shape(c, 'M-12-6L-12-11L8-13L10-7L4-7Z', dark);
    shape(c, 'M-10-13L-2-15L7-14L-4-13Z', gold);
    shape(c, 'M1-12L4-12L4-10L2-9Z', gold);
  } else {
    shape(c, 'M-12-7L-8-19L6-18L9-6Z', uniform === 'officer' ? '#a21618' : '#cb261e', dark);
    shape(c, 'M-9-15L-7-18L6-17L7-15L-4-15L-5-8L-11-7Z', '#ff5d31');
    shape(c, 'M-11-7L-8-17L-2-18L-5-11L-4-7Z', '#872126');
    if (uniform === 'officer') shape(c, 'M-11-10L8-9L8-7L-12-7Z', gold);
    c.lineWidth = 2.5;
    poly(c, dark, [-1, -19, -11, -18, -16, -9 + Math.sin(m.time * 10) * 2], false);
    shape(c, 'M-2 5L1 9L8 10L6 14L0 12L-3 9Z', dark);
  }
  c.restore();
}

function coat(c: Pen, p: Skeleton, uniform: Costume) {
  c.save();
  c.translate(p.hips.x, p.hips.y);
  c.rotate(p.lean);
  if (uniform === 'hero') {
    shape(c, 'M-14-3L-15-24Q-17-39-7-43L6-44L14-34L15-26L11-17L13-4L8 5L-13 4Z', red, dark, 2.2);
    shape(c, 'M-13-2L-14-30L-8-41L-4-34L-1-16L11-20L2-11L12-8L10 1Z', '#8b1e1a');
    shape(c, 'M-6-42L6-45L12-39L11-26L8-31L4-30Z', ivory, dark, 1);
    shape(c, 'M-5-42L6-31L8-14L6-11L4-29Z', gold);
    shape(c, 'M12-35L16-28L13-17L11-16Z', '#ff9a46');
    shape(c, 'M-15-36L-11-39L-8-30L-8-13L-11-14Z', gold);
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = -31 + i * 4.4;
      poly(c, gold, [-2, y + 2, 5, y, 11, y - 0.6], false);
      oval(c, gold, -2, y + 1, 1.5, 1.4);
    }
    shape(c, 'M-15-11Q-2-9 13-13L15-4L-16-1Z', '#b46531', dark);
    shape(c, 'M-13-8L13-11L14-9L-14-6Z', '#ffc565');
    shape(c, 'M3-10L10-11L11-5L4-4Z', gold, dark, 1);
    shape(c, 'M-14-2L14-5L12 1L-12 4Z', '#bc231a', dark, 1);
  } else {
    const officer = uniform === 'officer';
    shape(c, 'M-15-37L-6-44L10-42L16-29L12-6L17 10L-20 8L-14-12Z', officer ? '#18354f' : '#2e5072', dark, 2.2);
    shape(c, 'M-14-36L-8-38L-3-24L-4-19L9-17L-5-9L0 6L-18 7L-12-14Z', '#172b42');
    shape(c, 'M-8-44H9L11-39L-6-37Z', '#c83122', dark, 1);
    shape(c, 'M9-39L12-37L8 5L6 4Z', officer ? gold : '#bf4531');
    shape(c, 'M-10-42L-4-43L14-17L12-10Z', officer ? '#c83a1e' : '#ffe1a8', dark, 1.2);
    shape(c, 'M-15-12L14-14L14-8L-15-6Z', officer ? '#d04320' : '#714632', dark);
    shape(c, 'M4-13L11-14L11-8L5-8Z', gold, dark, 0.8);
    for (let j = 0; j < 4; j++) oval(c, gold, 7, -34 + j * 5.3, 1.15, 1.15);
    if (officer) {
      shape(c, 'M-17-37L-13-42L1-40L3-34L-12-32L-15-27Z', gold, dark, 1.1);
      shape(c, 'M-20 6L14 8L16 10L-19 9Z', gold);
    }
  }
  c.restore();
}

function arm(c: Pen, a: Skeleton['armNear'], uniform: Costume, near: boolean) {
  const local = uniform === 'hero';
  const sleeve = local ? (near ? ivory : '#d6975b') : near ? '#375b77' : '#253e55';
  const shadow = local ? (near ? '#bd7744' : '#884832') : '#192e46';
  c.save();
  bone(c, a.root, a.bend, 24);
  shape(c, 'M-8-2Q-4-11 5-6L9-1L8 10L9 14L6 18L7 23Q3 31-6 26L-8 19L-7 16L-10 9Z', sleeve, dark, 1.9);
  shape(c, 'M-8-1L-4-5L-4 5L-2 10L5 4L0 13L4 11L-4 19L5 16L1 24L-6 25L-7 20L-4 16L-8 10Z', shadow);
  if (local) {
    shape(c, 'M-7-2L-2-6L5-5L1 0L-2 1L0 6L-4 7Z', '#fff8d2');
    shape(c, 'M-7 18L6 14L8 20L-6 24Z', sleeve, dark, 1.1);
  } else {
    shape(c, 'M-7-4L4-7L7-4L-5 0L-8 3Z', uniform === 'officer' ? gold : '#d0a263', dark, 1);
    if (uniform === 'officer') shape(c, 'M-7 3L7-1L8 5L-7 8Z', '#ecb751');
  }
  c.restore();
  c.save();
  bone(c, a.bend, a.end, 24);
  shape(c, 'M-6-1L-1-5L6-3L6 5L4 21L-4 22L-7 7Z', local ? '#d9813d' : sleeve, dark);
  shape(c, 'M-6 1L-1 1L1 9L5 8L1 11L0 21L-4 20Z', local ? '#9d4628' : shadow);
  if (local) shape(c, 'M3-2L6 1L3 18L2 7Z', '#ffce78');
  else {
    shape(c, 'M-6 13L5 11L5 19L-5 20Z', '#c83c26', dark, 1);
    if (uniform === 'officer') shape(c, 'M-6 11L6 10L5 13L-6 15Z', gold);
  }
  c.restore();

  c.save();
  c.translate(a.end.x, a.end.y);
  if (near && uniform !== 'sentinel') {
    c.rotate(a.blade);
    shape(c, 'M-10-2L0-2L3-6L9-6L8-2Q34 3 55-4Q42 6 8 5L9 8L4 8L2 2L-10 2Z', dark, dark);
    shape(c, 'M9-1Q35 3 53-3Q39 5 9 4Z', '#fff4cf');
    shape(c, 'M9-1L32 1L11 2Z', '#9ba8a2');
    shape(c, 'M4-6H7V7H4ZM-10-2H-6V2H-10Z', gold);
  } else if (near) {
    shape(c, 'M-26 1L-19-4L52-5L53-1L-9 2L-23 9Z', '#835032', dark, 2);
    shape(c, 'M0-5L57-6V-3L3-2Z', '#525864', dark, 1);
  }
  shape(c, 'M-5-3L0-6L5-3L6 2L1 6L-4 4Z', '#d67c3c', dark, 1.55);
  shape(c, 'M-4-3L0-5L4-2L0-2L-1 2Z', '#ffc46f');
  c.restore();
}

function trailingCloth(c: Pen, p: Skeleton, m: Motion) {
  const x = p.hips.x - 10,
    y = p.hips.y - 4;
  const f = m.time * 16;
  const length = 24 + 33 * clamp(m.speed / 345);
  const height = 12 - 12 * p.running + 7 * Math.sin(f) + m.vy * 0.034;
  const tip = y + height - 2;
  c.beginPath();
  c.moveTo(x + 7, y - 5);
  c.bezierCurveTo(x - 18, y + 12 * Math.cos(f - 0.8), x - length * 0.61, tip - 18, x - length, tip);
  c.lineTo(x - length + 12, tip + 1);
  c.lineTo(x - length + 6, tip + 8);
  c.bezierCurveTo(x - length * 0.7, tip - 7, x - 15, y + 7 + 10 * Math.cos(f - 0.8), x + 6, y + 3);
  c.fillStyle = '#d52615';
  c.fill();
  c.lineWidth = 1.7;
  c.strokeStyle = '#4e1c19';
  c.stroke();
  poly(c, '#ff8c33', [
    x,
    y - 3,
    x - 19,
    y + 7 * Math.cos(f - 0.8),
    x - length + 14,
    tip - 3,
    x - length * 0.58,
    tip - 2,
  ]);
}

// A ribbon sampled from the actual hand and blade poses. Old points also
// follow the runner's displacement, keeping the trail in world space.
function sweep(c: Pen, p: Skeleton, m: Motion, local: boolean) {
  const elapsed = SWING - m.attack;
  if (elapsed < 0.075 || elapsed > 0.319) return;
  const edge: number[] = [],
    inner: number[] = [];
  const span = Math.min(0.11, elapsed - 0.051);
  for (let i = 0; i <= 7; i++) {
    const dt = (span * i) / 7;
    const arm =
      i === 0
        ? p.armNear
        : pose({ ...m, attack: m.attack + dt, distance: m.distance - m.speed * dt, time: m.time - dt }).armNear;
    const dx = Math.cos(arm.blade),
      dy = Math.sin(arm.blade);
    const x = arm.end.x - dt * m.speed + 3 * dy;
    const y = arm.end.y + dt * m.vy - 3 * dx;
    const t = 55 - 14 * Math.sin((Math.PI * i) / 7);
    edge.push(x + 55 * dx, y + 55 * dy);
    inner.unshift(x + t * dx, y + t * dy);
  }
  c.save();
  c.globalAlpha *= smooth((0.32 - elapsed) / 0.067) * smooth((elapsed - 0.075) / 0.06);
  poly(c, local ? '#ffca5e8a' : '#ff6e4357', [...edge, ...inner]);
  c.lineWidth = 3.3;
  poly(c, local ? '#fff8cb' : '#ff995e', edge, false);
  c.lineWidth = 1.1;
  poly(c, local ? '#ffefaa' : '#ff9153', inner, false);
  c.restore();
}

export function figure(c: Pen, m: Motion, uniform: Costume) {
  const p = pose(m);
  const local = uniform === 'hero';
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (local) trailingCloth(c, p, m);
  arm(c, p.armFar, uniform, false);
  leg(c, p.legFar, local, false);
  leg(c, p.legNear, local, true);
  coat(c, p, uniform);
  head(c, p, uniform, m);
  if (p.attack && m.duelMove !== 'attack') sweep(c, p, m, local);
  arm(c, p.armNear, uniform, true);
}
