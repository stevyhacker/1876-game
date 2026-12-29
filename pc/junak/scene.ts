import { clamp, TAU } from '../../src/math.ts';
import { oval, type Pen } from '../../src/art/land.ts';
import { box, path, stroke, halo, ink } from '../../v2/src/stone.ts';
import type { Basin } from '../../v5/src/basin.ts';
import { Hillside } from './hillside.ts';
import { dist2, stats, type Run } from '../../v5/src/field.ts';
import { paint, vuk } from '../../v5/src/paint.ts';
import { emblem, ground, hero, weather } from '../../mobile/junak/art.ts';
import { classes, supportRadius, supportTime, type Party, type Raider, type Gunner, type Aim } from './arms.ts';
import { aidSeconds, aidRadius } from './party.ts';

const amber = '#ffd368',
  aqua = '#87eeff';
const tint = (p: Gunner) => (p.number === 1 ? amber : aqua);
function ellipse(c: Pen, x: number, y: number, r: number, t: string, n: number, f = 1) {
  c.beginPath();
  c.ellipse(x, y, r, r * 0.62, 0, -Math.PI / 2, -Math.PI / 2 + TAU * f);
  c.strokeStyle = t;
  c.lineWidth = n;
  c.stroke();
}
export class Stage extends Hillside {
  zoom = 1;
  override follow(run: Run, dt: number, low: boolean) {
    const s = run as Party,
      a = s.hero,
      b = s.ally?.hero;
    const smooth = dt > 0 ? 1 - Math.exp(-dt * 9) : 1;
    const w = this.w,
      h = this.h;
    const shot = clamp(Math.min(w / 874, h / 546) * this.zoom, h / 751, Math.max(w / 871, h / 463));
    const desired = b
      ? Math.min(shot, w / (Math.abs(b.x - a.x) + 480), h / (Math.abs(b.y - a.y) * 1.12 + 432))
      : shot;
    this.scale += (Math.max(w / 1750, h / 1015, desired) - this.scale) * Math.min(1, smooth * 1.35);
    this.focus = h * (b ? 0.529 : 0.556);
    this.depth = h * 1.42;
    const sw = w / this.scale,
      sh = h / this.scale;
    const xbound = Math.min(915, Math.max(590, 1595 - sw * 0.764));
    const x = (b ? (a.x + b.x) / 2 : a.x) + clamp((b ? (a.vx + b.vx) / 2 : a.vx) * 0.14, -44, 44);
    const y = (b ? (a.y + b.y) / 2 : a.y) + clamp((b ? (a.vy + b.vy) / 2 : a.vy) * 0.13, -36, 36);
    this.x += (clamp(x, -xbound, xbound) - this.x) * smooth;
    this.y += (clamp(y, -640 + sh * 0.29, 640 - sh * 0.245) - this.y) * smooth;
    const shake = low ? 0 : Math.max(0, s.hit - 0.15, (s.ally?.hit ?? 0) - 0.15) * 21;
    this.shakeX = shake * Math.sin(s.now * 88);
    this.shakeY = shake * Math.cos(s.now * 74);
  }
}

function foes(b: Basin, m: Raider, s: Party) {
  emblem(b, m, s);
  if (!m.role || m.hp <= 0) return;
  const q = b.locate(m),
    c = b.c,
    u = q.s;
  if (q.x < -110 || q.y < -44 || q.x > b.w + 110 || q.y > b.h + 151) return;
  const color = classes[m.role].color;
  c.save();
  c.translate(q.x, q.y);
  c.scale(u * m.face, u);
  const y = -stats[m.type].h * 0.47;
  c.translate(0, y);
  const k = Math.sin(s.now * 12);
  switch (m.role) {
    case 'shield': {
      // A round boss and a metal rim on the arm that can block a shot.
      const a = m.brace ?? 0;
      c.translate(Math.cos(a) * 12 * m.face, Math.sin(a) * 8 + 3);
      oval(c, ink, 0, 0, 14.4, 17.3);
      oval(c, '#e5bd71', 0, 0, 12.5, 15.1);
      oval(c, '#314e5d', 0, 0, 10.8, 13.2);
      path(c, 'M-7 0L-2 -3L0 -10L2 -3L7 0L2 3L0 10L-2 3Z', color, ink, 1);
      oval(c, '#ffd480', 0, 0, 3.4, 3.8);
      break;
    }
    case 'doctor':
      stroke(c, '#f3d794', 3, [-5, -14, 8, 11]);
      path(c, 'M-3 1L15 -1L17 13L-2 15Z', '#267157', ink, 2.1);
      stroke(c, '#fff6d6', 2.7, [7, 3, 7, 11]);
      stroke(c, '#fff6d6', 2.7, [3, 7, 11, 7]);
      break;
    case 'sapper':
      stroke(c, '#d6a578', 2, [5, -11, -9, 9]);
      oval(c, ink, -10, 4, 9, 10);
      oval(c, '#627180', -14, 0, 2.4, 3.5);
      stroke(c, '#ffab67', 2, [-12, -6, -10, -12, -6, -14]);
      oval(c, '#ffe486', -6, -14, 2 + k, 2 + k);
      break;
    case 'flanker':
      path(c, 'M-6 -20L-20 -24L-22 -16L-36 -22L-23 -8L0 -15Z', '#ce9df0', ink, 1.4);
      stroke(c, ink, 3, [-3, 9, 29, -28]);
      path(c, 'M26 -26L38 -39L31 -20Z', '#ffdda6', ink, 1.3);
      break;
    case 'drummer':
      c.translate(11, 5);
      box(c, ink, -11, -8, 24, 19);
      box(c, '#b83d25', -9, -5, 20, 14);
      stroke(c, '#ffe7a6', 2, [-8, -6, -4, 7, 1, -6, 5, 7, 10, -5]);
      oval(c, '#fff3bf', 1, -7, 12, 4);
      stroke(c, ink, 2.4, [-19, -14, -2, -10 + k * 4]);
      stroke(c, '#e1b679', 1.3, [-19, -15, -2, -11 + k * 4]);
      break;
    case 'marksman':
      if (m.prepare) c.rotate(Math.sin(m.direction!) * 0.31);
      stroke(c, ink, 6, [-7, 2, 27, m.prepare ? 0 : -22]);
      stroke(c, '#e9c088', 2.8, [-7, 2, 26, m.prepare ? 0 : -22]);
      stroke(c, ink, 7, [-9, 4, 6, m.prepare ? 1 : -8]);
      stroke(c, '#975238', 4, [-9, 4, 6, m.prepare ? 1 : -8]);
      break;
  }
  c.restore();
  c.save();
  c.translate(q.x, q.y - (stats[m.type].h + 10) * u);
  c.scale(u, u);
  path(c, 'M-5 -2L0 -8L5 -2L0 3Z', color, ink, 1.9);
  c.restore();
}
function warnings(b: Basin, s: Party) {
  const { c } = b;
  for (const v of s.enemies as Raider[]) {
    if (v.channel && v.role) {
      const q = b.locate(v),
        color = classes[v.role].color;
      ellipse(c, q.x, q.y, supportRadius * q.s, color + '9e', 1.7 * q.s);
      ellipse(c, q.x, q.y, supportRadius * q.s, color, 3 * q.s, 1 - v.channel / supportTime);
    }
    if (!v.prepare) continue;
    const q = b.locate(v),
      a = v.direction!;
    const o = b.point(v.x + Math.cos(a) * 488, v.y + Math.sin(a) * 488);
    const d = [q.x, q.y, o.x, o.y];
    stroke(c, '#6b1616aa', 12 * q.s, d);
    stroke(c, '#f25932b8', 5 * q.s, d);
    c.setLineDash([7, 3]);
    stroke(c, '#ffefc5', 1.4 * q.s, d);
    c.setLineDash([]);
    halo(c, q.x, q.y - 23 * q.s, 32 * q.s, '#ffae60c2');
  }
  for (const g of s.powder) {
    const q = b.locate(g),
      z = clamp((1.96 - g.left) * 1.43);
    oval(c, '#9b1a0a82', q.x, q.y, q.s * 79, q.s * 47);
    ellipse(c, q.x, q.y, 79 * q.s, '#ffbb58', 3 * q.s);
    ellipse(c, q.x, q.y, 73 * q.s, '#ffefe1', 4 * q.s, 1 - g.left / 1.96);
    const r = b.point(g.from.x + (g.x - g.from.x) * z, g.from.y + (g.y - g.from.y) * z);
    const y = r.y - (Math.sin(Math.PI * z) * 104 + (1 - z) * 34 + 7) * r.s;
    oval(c, ink, r.x, y, 8 * r.s, 8 * r.s);
    stroke(c, amber, 1.7 * r.s, [r.x, y - 7 * r.s, r.x + 2 * r.s, y - 12 * r.s, r.x + 7 * r.s, y - 14 * r.s]);
    halo(c, r.x + 7 * r.s, y - 14 * r.s, 16 * r.s, '#ff8821f3');
  }
}
function ordnance(b: Basin, s: Party) {
  const { c } = b;
  for (const v of s.rounds) {
    const a = b.locate(v),
      z = b.point(v.x - v.vx * 0.04, v.y - v.vy * 0.04);
    const d = [a.x, a.y - 12 * a.s, z.x, z.y - 12 * z.s];
    stroke(c, v.caster ? '#83611d88' : '#a32017cc', 6 * a.s, d);
    stroke(c, v.caster === 2 ? aqua : v.caster ? amber : '#ff6538', 3.4 * a.s, d);
    oval(c, '#fff6cb', d[0], d[1], 3.4 * a.s, 3.4 * a.s);
  }
}
function equipped(b: Basin, p: Gunner, pair: boolean) {
  const { x, y, s: u } = b.locate(p.hero),
    c = b.c;
  const color = tint(p);
  if (!p.hp) {
    oval(c, '#65140bae', x, y, 39 * u, 22 * u);
    ellipse(c, x, y, aidRadius * u, '#ffada391', 2 * u);
    ellipse(c, x, y, 39 * u, color, 5 * u, p.aid / aidSeconds);
    c.save();
    c.translate(x, y - 15 * u);
    c.scale(u, u);
    c.rotate(-1.3);
    path(c, 'M-15 10L-4 -24L-1 -34L10 -33L13 6Z', '#cc6643', ink, 3);
    stroke(c, '#ffeeae', 6, [-7, -18, 6, -18]);
    stroke(c, '#ffeeae', 6, [0, -25, 0, -11]);
    c.restore();
    box(c, '#fff7e2', x - 11 * u, y - 57 * u, 22 * u, 6 * u);
    box(c, '#fff7e2', x - 3 * u, y - 65 * u, 6 * u, 22 * u);
    return;
  }
  if (p.number === 2) {
    oval(c, '#104f647d', x, y, 42 * u, 22 * u);
    ellipse(c, x, y, 40 * u, color, 3 * u);
  }
  if (p.kit.hero === 0) vuk(b, p);
  else hero(b, p);
  if (p.weapon > 0) {
    const r = clamp(p.recoil / 0.22);
    const angle = r ? p.lastAim : p.hero.face > 0 ? -0.72 : -2.4;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    c.save();
    c.translate(x - 3 * r * dx * u, y - 36 * u);
    c.scale(u, u);
    c.rotate(Math.atan2(dy * 0.63, dx));
    if (dx < 0) c.scale(1, -1);
    const length = p.weapon === 2 ? 45 : 26;
    stroke(c, ink, 6, [-2, 1, length, 0]);
    stroke(c, '#ead1a2', 3, [0, 0, length - 1, 0]);
    stroke(c, ink, 8, [-7, 6, 6, 0, 16, 0]);
    stroke(c, '#80462b', 5, [-7, 6, 6, 0, 16, 0]);
    oval(c, color, 7, 0, 2.8, 2.8);
    if (r > 0.7) {
      halo(c, length + 4, 0, 29 * r, '#ffe687e5');
      path(c, 'M28 0L34 -11L39 -3L57 -1L39 4L36 11Z', '#ffefa5');
    }
    c.restore();
  }
  if (pair) {
    c.save();
    c.translate(x, y - (104 + Math.sin(p.now * 4) * 3) * u);
    c.scale(u, u);
    oval(c, ink, 0, 0, 11, 11);
    oval(c, color, 0, 0, 9, 9);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.font = '900 12px sans-serif';
    c.fillText(String(p.number), 0, 4.3);
    c.restore();
  }
}
function aim(b: Basin, p: Gunner, input: Aim) {
  if (!p.hp || input.look === undefined) return;
  const c = b.c,
    dx = Math.cos(input.look),
    dy = Math.sin(input.look);
  const v = b.point(p.hero.x + dx * 112, p.hero.y + dy * 112),
    m = b.locate(p.hero);
  c.save();
  c.translate(v.x, v.y);
  c.scale(v.s, v.s);
  c.rotate(Math.atan2(v.y - m.y, v.x - m.x));
  path(c, 'M-10 -9L7 -1L-10 9L-4 0Z', tint(p), ink, 2);
  c.restore();
}
export function render(b: Stage, s: Party, dt: number, low: boolean, aims: Aim[]) {
  const p = s.ally;
  paint(b, s, dt, low, {
    partner: p ?? undefined,
    ground: (field, r, l) => {
      ground(field, r, l);
      warnings(field, s);
      if (p) {
        const a = b.locate(s.hero),
          z = b.locate(p.hero);
        if (dist2(s.hero, p.hero) > 422 ** 2) {
          field.c.setLineDash([6, 7]);
          stroke(field.c, '#fff0b05a', 2, [a.x, a.y, z.x, z.y]);
          field.c.setLineDash([]);
        }
      }
    },
    hero: (field, pl) => equipped(field, pl as Gunner, !!p),
    opponent: (field, m) => foes(field, m, s),
  });
  ordnance(b, s);
  weather(b, s, low);
  aim(b, s, aims[0]);
  if (p) aim(b, p, aims[1]);
}
