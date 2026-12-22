import { clamp, lerp, mod, TAU, random } from '../../src/math.ts';
import { poly, oval, type Pen } from '../../src/art/land.ts';
import { stroke, ink, halo, box, path } from '../../v2/src/stone.ts';
import { person } from '../../shared/people.ts';
import { chapters } from './chapters.ts';
import { trail, landmark, markers, guideArrow } from './quest-art.ts';
import type { Marker } from './mission.ts';
import {
  orbit,
  stats,
  terrain,
  type Stone,
  type Run,
  type Point,
  type Fx,
  type Enemy,
  type Foe,
} from './field.ts';
import { Basin, scenery } from './basin.ts';

const outfit = { line: 'sentinel', runner: 'guard', guard: 'officer', chief: 'officer' } as const;
function star(c: Pen, x: number, y: number, r: number, hot = false) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  path(
    c,
    'M0-1.21L.36-.38L1.11 0L.37.4L0 1.27L-.36.41L-1.15 0L-.36-.4Z',
    hot ? '#fff6a9' : '#ffc434',
    hot ? '#e85e0b' : '#7b3813',
    0.18,
  );
  poly(c, '#ffffd3', [0, -0.98, 0, 0.02, -0.8, 0, -0.32, -0.26]);
  poly(c, '#ef6b0d', [0, 1.16, 0, 0, 0.91, 0, 0.4, 0.27]);
  c.restore();
}
function falcon(c: Pen, x: number, y: number, size: number, t: number, dir: number) {
  c.save();
  c.translate(x, y);
  c.scale(dir * size, size);
  const lift = 12 * Math.sin(t * 13);
  poly(c, ink, [
    -10,
    0,
    -23,
    lift - 13,
    -38,
    lift - 18,
    -27,
    lift - 18,
    -11,
    lift - 16,
    3,
    -6,
    11,
    -6,
    17,
    -1,
    10,
    0,
    4,
    6,
    -9,
    4,
    -24,
    10,
    -16,
    0,
  ]);
  poly(c, '#a7491e', [-17, 1, -9, -2, 10, -6, 3, 4, -6, 4, -18, 7]);
  poly(c, ink, [-4, 1, -28, 15 - lift, -21, 13 - lift, -28, 19 - lift, -6, 11 - lift, 6, 1]);
  poly(c, '#ffdf8b', [6, -4, 12, -5, 16, -1, 12, -2, 7, 0]);
  c.restore();
}
function cut(c: Pen, x: number, y: number, r: number, angle: number, width: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.69);
  c.rotate(angle);
  const start = lerp(-width, width * 0.58, t * t),
    end = lerp(-width, width, clamp(0.22 + t * 1.44));
  for (const [color, k] of [
    ['#f64b1644', 0.48],
    ['#ffbe3e9e', 0.78],
    ['#fffdc4', 0.945],
  ] as [string, number][]) {
    c.beginPath();
    c.arc(0, 0, r, start, end);
    c.arc(0, 0, r * k, end, start, true);
    c.fillStyle = color;
    c.fill();
  }
  c.restore();
}
function particle(b: Basin, e: Fx, s: Run) {
  const { c } = b,
    { x, y, s: u } = b.locate(e);
  const a = 1 - e.ttl / e.span,
    t = s.now;
  if (x < -u * 400 || y < -u * 400 || x > b.w + u * 400 || y > b.h + u * 400) return;
  c.save();
  c.globalAlpha = clamp((1 - a) * 1.68);
  switch (e.kind) {
    case 'cut':
      cut(c, x, y - u * 19, u * e.size, e.angle, s.spec.angle, a);
      break;
    case 'fall': {
      const type = e.type as Foe,
        h = stats[type].h * u;
      c.translate(
        x + Math.cos(e.angle) * u * 37 * a,
        y - u * 43 * Math.sin(a * Math.PI) + Math.sin(e.angle) * 20 * a * u,
      );
      c.rotate((Math.cos(e.angle) > 0 ? 1 : -1) * a * 1.56);
      person(c, outfit[type], 0, 0, h * (1 - a * 0.38), Math.cos(e.angle), 'stun', 0, false);
      break;
    }
    case 'falcon': {
      const target = b.locate(e.to!);
      const u1 = lerp(x, target.x, a),
        v1 = lerp(y - u * 129, target.y - u * 27, a);
      stroke(c, '#ffed9799', u * 5, [x, y - u * 129, u1, v1]);
      falcon(c, u1, v1, u * 1.4, t, Math.sign(target.x - x) || 1);
      break;
    }
    case 'thunder': {
      const v = b.locate(e.to!),
        rnd = random(Math.floor(e.x * 9 + e.y * 19)),
        points: number[] = [];
      for (let i = 0; i <= 7; i++)
        points.push(
          lerp(x, v.x, i / 7) + (i % 7 ? rnd() - 0.5 : 0) * 30 * u,
          lerp(y - 42 * u, v.y - 37 * v.s, i / 7) + (i % 7 ? rnd() - 0.5 : 0) * 24 * u,
        );
      stroke(c, '#076c987b', 10 * u, points);
      stroke(c, '#84ecfb', 6 * u, points);
      stroke(c, '#fffef4', 2.5 * u, points);
      break;
    }
    case 'dash': {
      c.translate(x, y);
      c.rotate(e.angle);
      c.globalAlpha *= 0.67;
      poly(c, '#ffdb5e', [-97 * u, -16 * u, 24 * u, -34 * u, 4 * u, 9 * u]);
      break;
    }
    case 'flare':
    case 'call': {
      c.beginPath();
      c.ellipse(x, y, e.size * u * a, e.size * u * a * 0.68, 0, 0, TAU);
      c.lineWidth = (1 - a) * u * 32;
      c.strokeStyle = '#ffe98c';
      c.stroke();
      break;
    }
    case 'dust': {
      for (let j = 0; j < 23; j++) {
        const r = (0.4 + a) * e.size * (0.15 + (j % 4) * 0.22) * u;
        oval(
          c,
          j % 2 ? '#694533b8' : '#f5d193b8',
          x + r * Math.sin(j * 12),
          y + r * 0.68 * Math.cos(j * 12) - a * u * 20,
          (12 + 17 * a) * u,
          (10 + 16 * a) * u,
        );
      }
      break;
    }
    default: {
      const green = e.kind === 'heal',
        blood = e.kind === 'hit';
      for (let j = 0; j < 7; j++) {
        const r = u * a * (blood ? 55 : 30),
          k = j * 2.41;
        const xx = x + Math.cos(k) * r,
          yy = y - r * 1.6 + Math.sin(k) * r - u * 17;
        stroke(c, green ? '#c2ff8b' : blood ? '#f78127' : '#fffacd', 2.7 * u, [
          xx,
          yy,
          xx + u * 6 * Math.cos(k),
          yy + u * 6 * Math.sin(k),
        ]);
      }
    }
  }
  c.restore();
}
function blazon(c: Pen, x: number, y: number, u: number) {
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  path(c, 'M-10-4L-5 1L0-8L5 1L10-4L7 5H-7Z', '#ffe17c', ink, 2);
  c.restore();
}
function arrow(b: Basin, p: Point, color: string) {
  const q = b.locate(p),
    { w, h, c } = b;
  const dx = q.x - w * 0.5,
    dy = q.y - h * 0.5;
  const scale = Math.max(Math.abs(dx) / (w * 0.5 - 21), Math.abs(dy) / (h * 0.5 - 87));
  if (scale < 1) return;
  c.save();
  c.translate(w * 0.5 + dx / scale, h * 0.5 + dy / scale);
  c.rotate(Math.atan2(dy, dx));
  path(c, 'M-10-9L8 0L-10 9L-5 0Z', color, ink, 2);
  c.restore();
}
function opponent(b: Basin, m: Enemy, t: number) {
  const { c } = b,
    { x, y, s } = b.locate(m);
  const chief = m.type === 'chief',
    h = stats[m.type].h * s;
  if (x < -h || x > b.w + h || y < -12 || y > b.h + h + 22) return;
  const waiting = m.wind > 0,
    strike = m.charge > 0 || m.stun > 0.1;
  if (chief) {
    oval(c, '#ae210f82', x, y, h * 0.58, h * 0.19);
    blazon(c, x, y - h * 1.2, s * 1.5);
  }
  const pose =
    m.hit > 0.06
      ? 'stun'
      : strike || waiting
        ? 'attack'
        : Math.abs(m.vx) + Math.abs(m.vy) > 10
          ? 'run'
          : 'rest';
  person(
    c,
    outfit[m.type],
    x,
    y,
    h,
    m.face,
    pose,
    pose === 'attack'
      ? m.charge > 0
        ? 0.49
        : waiting
          ? 0.21
          : 0.68
      : pose === 'run'
        ? m.travel / (stats[m.type].h * 1.31)
        : t * 0.6,
  );
  if (m.type === 'runner') {
    const z = t * 12 + m.id;
    poly(c, '#cc2c1f', [
      x - m.face * h * 0.08,
      y - h * 0.77,
      x - m.face * h * 0.51,
      y - h * 0.62 + Math.sin(z) * h * 0.06,
      x - m.face * h * 0.15,
      y - h * 0.68,
    ]);
  }
  if (chief || (m.hp < m.max && m.hit > 0)) {
    const width = h * (chief ? 1.05 : 0.61);
    box(c, ink, x - width * 0.5 - 1, y - h * 1.025 - 2, width + 2, chief ? 8 : 5);
    box(
      c,
      chief ? '#ffa34e' : '#e84926',
      x - width * 0.5,
      y - h * 1.025 - 1,
      (width * m.hp) / m.max,
      chief ? 6 : 3,
    );
  }
}
export function vuk(b: Basin, s: Run) {
  const { c } = b,
    h = s.hero,
    { x, y, s: u } = b.locate(h);
  const t = s.now;
  if (s.grace > 0) {
    c.beginPath();
    c.ellipse(x, y - 37 * u, 36 * u, 52 * u, 0, 0, TAU);
    c.fillStyle = '#ffedab27';
    c.fill();
    c.strokeStyle = '#fff3b49e';
    c.lineWidth = u * 2;
    c.stroke();
  }
  const attack = s.swing > 0,
    move = Math.abs(h.vx) + Math.abs(h.vy) > 9;
  c.save();
  c.translate(x, y);
  c.rotate(clamp(h.vx * 0.00028, -0.17, 0.17));
  if (s.hit > 0 && Math.floor(t * 17) % 2) c.globalAlpha = 0.64;
  person(
    c,
    'hero',
    0,
    0,
    74 * u,
    h.face,
    s.dash ? 'run' : attack ? 'attack' : move ? 'run' : 'rest',
    s.dash
      ? h.travel / 93
      : attack
        ? 1 - s.swing / Math.min(0.37, s.spec.period)
        : move
          ? h.travel / 95
          : t * 0.69,
  );
  c.restore();
  const y1 = y - u * (89 + 3 * Math.sin(t * 4));
  stroke(c, ink, 7 * u, [x - 9 * u, y1 - 5 * u, x, y1 + u, x + 9 * u, y1 - 5 * u]);
  stroke(c, '#ffdd53', 4 * u, [x - 9 * u, y1 - 5 * u, x, y1 + u, x + 9 * u, y1 - 5 * u]);
}
function warnings(b: Basin, s: Run) {
  const { c } = b;
  for (const d of s.danger) {
    const { x, y, s: u } = b.locate(d),
      q = 1 - clamp(d.life / 1.66);
    c.beginPath();
    c.ellipse(x, y, u * d.r, u * d.r * 0.66, 0, 0, TAU);
    c.fillStyle = '#891a1385';
    c.fill();
    c.lineWidth = 3 * u;
    c.strokeStyle = '#ffda94';
    c.stroke();
    c.beginPath();
    c.ellipse(x, y, u * d.r * q, u * d.r * 0.66 * q, 0, 0, TAU);
    c.fillStyle = '#f4301a84';
    c.fill();
    c.fillStyle = '#ffefc7';
    c.textAlign = 'center';
    c.font = '900 ' + Math.floor(u * 37) + 'px Vollkorn,serif';
    c.fillText('!', x, y + 8 * u);
    if (d.life < 0.37) {
      const v = y - u * 770 * d.life;
      poly(c, ink, [
        x - 17 * u,
        v,
        x - 7 * u,
        v - 28 * u,
        x + 7 * u,
        v - 29 * u,
        x + 18 * u,
        v - 13 * u,
        x + 12 * u,
        v,
      ]);
      poly(c, '#da8752', [x - 17 * u, v, x - 7 * u, v - 28 * u, x + 7 * u, v - 29 * u, x - 5 * u, v - 19 * u]);
    }
  }
  for (const m of s.enemies) {
    if (m.wind <= 0) continue;
    const boss = m.type === 'chief',
      reach = boss ? 222 : m.type === 'runner' ? 154 : 39;
    const q = b.locate(m),
      p = b.point(m.x + Math.cos(m.angle) * reach, m.y + Math.sin(m.angle) * reach);
    const pts = [q.x, q.y, p.x, p.y];
    stroke(c, '#73191086', q.s * (boss ? 54 : 29), pts);
    stroke(c, '#ff52249e', q.s * (boss ? 37 : 14), pts);
    stroke(c, '#ffcc7e', q.s * 2, pts);
  }
}
type Row = { y: number; enemy?: Enemy; rock?: Stone; marker?: Marker; ally?: number; hero?: Run };
export type PaintLayers = {
  partner?: Run;
  ground?: (b: Basin, s: Run, low: boolean) => void;
  hero?: (b: Basin, s: Run) => void;
  opponent?: (b: Basin, m: Enemy, t: number) => void;
};
export function paint(b: Basin, s: Run, dt: number, low: boolean, layers?: PaintLayers) {
  b.follow(s, dt, low);
  const { w, h, c } = b,
    t = s.now;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  b.ground(t, low);
  const night = s.quest ? chapters[s.quest.id].night : clamp((1 - Math.cos(((t + 6) * TAU) / 180)) * 0.51);
  box(c, 'rgba(20,27,65,' + night * 0.56 + ')', 0, 0, w, h);
  const h1 = b.locate(s.hero);
  if (night > 0.12) halo(c, h1.x, h1.y, 275 * h1.s, '#fff1994b');
  const second = layers?.partner;
  if (second && night > .12) {
    const loc = b.locate(second.hero);
    halo(c, loc.x, loc.y, 275 * loc.s, '#96ebff4b');
  }
  for (const f of second ? s.flames.concat(second.flames) : s.flames) {
    const { x, y, s: u } = b.locate(f);
    const heat = clamp(f.life * 2);
    oval(c, '#e4571888', x, y, 35 * u * heat, 20 * u * heat);
    for (let j = 0; j < 4; j++) {
      const k = t * 8 + j * 1.225,
        x1 = x + Math.cos(k) * u * 17,
        y1 = y + Math.sin(k) * 9 * u;
      poly(c, j % 2 ? '#ffce3c' : '#fe7021', [
        x1 - 6 * u,
        y1,
        x1 + 7 * u,
        y1,
        x1 - u * 8,
        y1 - (24 + 9 * Math.sin(k)) * u * heat,
      ]);
    }
  }
  layers?.ground?.(b, s, low);
  const pins = s.quest ? markers(s) : [];
  if (s.quest) trail(b, s, pins);
  warnings(b, s);
  for (const d of s.drops) {
    const { x, y, s: u } = b.locate(d);
    if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
    if (d.kind === 'star') star(c, x, y - 5 * u, 7 * u * (1 + 0.16 * Math.sin(t * 6 + x)));
    else {
      oval(c, ink, x, y - 7 * u, 13 * u, 13 * u);
      if (d.kind === 'fruit') {
        oval(c, '#f13920', x, y - 6 * u, 9 * u, 8 * u);
        oval(c, '#fff5d5', x - 3 * u, y - 9 * u, 2 * u, 2 * u);
        oval(c, '#9cb647', x + 4 * u, y - 15 * u, 5 * u, 3 * u, -0.6);
      } else star(c, x, y - 7 * u, 10 * u, true);
    }
  }
  for (const e of s.fx) if (e.kind === 'fall' || e.kind === 'dash') particle(b, e, s);
  const rows: Row[] = terrain(s).map((rock) => ({ y: rock.y, rock }));
  for (const marker of pins) rows.push({ y: marker.y - 1, marker });
  if (s.quest) for (const [i, scout] of s.quest.team.entries()) rows.push({ y: scout.y, ally: i });
  for (const enemy of s.enemies) rows.push({ y: enemy.y, enemy });
  rows.push({ y: s.hero.y, hero: s });
  if (second) rows.push({ y: second.hero.y, hero: second });
  rows.sort((a, b) => a.y - b.y);
  oval(c, '#381e185e', h1.x, h1.y, 42 * h1.s, 22 * h1.s);
  c.beginPath();
  c.ellipse(h1.x, h1.y, 40 * h1.s, 20 * h1.s, 0, 0, TAU);
  c.lineWidth = 3 * h1.s;
  c.strokeStyle = '#ffe684';
  c.stroke();
  for (const r of rows) {
    if (r.enemy) {
      opponent(b, r.enemy, t);
      layers?.opponent?.(b, r.enemy, t);
    } else if (r.rock) scenery(b, r.rock, t, s.hero, second?.hero);
    else if (r.marker) landmark(b, s, r.marker);
    else if (r.ally !== undefined) {
      const scout = s.quest!.team[r.ally],
        p = b.locate(scout);
      oval(c, '#95e9ff8a', p.x, p.y, p.s * 22, p.s * 8);
      person(
        c,
        'hero',
        p.x,
        p.y,
        p.s * 59,
        scout.face,
        scout.swing
          ? 'attack'
          : Math.abs(scout.x - s.hero.x) + Math.abs(scout.y - s.hero.y) > 87
            ? 'run'
            : 'rest',
        scout.swing ? 1 - scout.swing / 0.32 : scout.travel / 79,
      );
    } else if (r.hero) (layers?.hero ?? vuk)(b, r.hero);
  }
  drawGifts(b,s);
  if (second) drawGifts(b,second);
  for (const e of s.fx) if (e.kind !== 'fall' && e.kind !== 'dash') particle(b, e, s);
  if (!s.quest) for (const m of s.enemies) if (m.type === 'chief') arrow(b, m, '#ff9a39');
  if (!low)
    for (let j = 0; j < 23; j++) {
      const x = mod(j ** 2 * 77 - t * 32, w),
        y = mod(h + j * 51 - t * ((j % 2) + 17), h);
      oval(c, '#ffe995ae', x, y, 1.55, 1, -0.5);
    }
  const grad = c.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.57);
  grad.addColorStop(0, '#0e171c00');
  grad.addColorStop(0.61, '#0e151f00');
  grad.addColorStop(1, s.hit > 0.03 ? '#a40a07b8' : '#091520b4');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  if (s.quest) guideArrow(b, s, pins);
  c.restore();
}

function drawGifts(b: Basin, s: Run) {
  if (s.hp <= 0) return;
  const t=s.now, c=b.c;
  if (s.rank.hawk && s.bird > 0.32) {
    const k = t * 2.6,
      q = b.point(s.hero.x + Math.cos(k) * 81, s.hero.y + Math.sin(k) * 73);
    falcon(c, q.x, q.y - 120 * q.s, q.s, t, Math.sin(k) > 0 ? -1 : 1);
  }
  for (const q of orbit(s)) {
    const { x, y, s: u } = b.locate(q);
    halo(c, x, y - 18 * u, 22 * u, '#ffb112cc');
    star(c, x, y - 18 * u, u * 14, true);
  }
}
