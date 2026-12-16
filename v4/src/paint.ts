import { banner } from '../../src/art/banner.ts';
import { poly, oval, type Pen } from '../../src/art/land.ts';
import { mod, TAU, clamp } from '../../src/math.ts';
import { halo, ink, stroke, path } from '../../v2/src/stone.ts';
import { shower } from '../../shared/country.ts';
import { house, fence, smoke, lamp } from '../../shared/homestead.ts';
import { wagon } from '../../shared/wagon.ts';
import { camp, post, position, road, stream, wet, type Board } from './terrain.ts';
import { battalion, locate, tint, blue, gold, ice, meter } from './actors.ts';
import { roads, type Lane, type Side } from './valleys.ts';
import { towerAt, type Effect, type Battle } from './war.ts';
function pennant(c: Pen, side: number, t: number, scale = 1) {
  c.save();
  c.scale(scale, scale);
  stroke(c, ink, 5, [0, 0, 0, -54]);
  stroke(c, '#ffd691', 1.9, [0, -53, 0, -3]);
  oval(c, ink, 0, -54, 3.75, 3.75);
  oval(c, gold, 0, -54, 2.5, 2.5);
  if (side === 1) banner(c, 0, -51, 32, 21, t);
  else {
    const sway = Math.sin(t * 4) * 2.8;
    const b = side === 0 ? 22 : 35;
    const col = side === 0 ? '#fff2ba' : blue;
    poly(c, ink, [0, -52, -b, -52 + sway, -b, -29 + sway, 0, -29]);
    poly(c, col, [-1, -50, -b + 2, -50 + sway, -b + 2, -31 + sway, -1, -31]);
    if (side < 0) {
      c.translate(-15, -40 + sway * 0.5);
      oval(c, '#ffedac', 0, 0, 8, 8);
      oval(c, col, -2, -1, 6.6, 6.6);
      poly(c, '#ffedac', [-8, -5, -7, -1, -3, 0, -7, 1, -8, 5, -9, 1, -13, 0, -9, -1]);
    }
  }
  c.restore();
}
function base(b: Board, s: Battle, side: Side, t: number) {
  const { c, z, v } = b,
    p = camp(b, side);
  const own = side === 1;
  const life = own ? s.home / v.home : v.enemy ? s.enemy / v.enemy : 1;
  const hit = s.fx.find((f) => f.type === 'burst' && f.side !== side && f.at !== towerAt);
  const shake = hit ? Math.cos(hit.age * 43) * (1 - hit.age / hit.life) * 3 : 0;
  c.save();
  c.translate(p.x + shake * z, p.y);
  c.scale(z, z);
  oval(c, '#181e2b55', 1, 4, 62, 16);
  oval(c, tint(side), 0, 2, 57, 13);
  oval(c, '#231924', 0, 2, 54, 10);
  house(c, own ? 'home' : 'camp', -24, 1, 0.61, v.tone === 4);
  house(c, own ? 'keep' : 'tower', 10, 3, 0.87, v.tone === 4);
  house(c, own ? 'hut' : 'den', 36, 4, 0.46);
  fence(c, -45, 8, 34, 12, 4, true);
  fence(c, 19, 9, 31, 11, 4, true);
  if (life < 0.68 || v.tone === 2) smoke(c, 11, -48, life < 0.3 ? 1.2 : 0.61, t);
  if (v.tone === 2 || life < 0.34) lamp(c, 5, -14, 24, t);
  c.save();
  c.translate(own ? -22 : 23, -24);
  pennant(c, side, t, 1.08);
  c.restore();
  if (own || v.enemy > 0) meter(c, 0, 14, 74, 6, life, own ? '#fa5a36' : '#4eb9fc');
  if (v.goal === 'siege' && !own && s.posts.some((r) => r.tower)) {
    c.translate(0, 12);
    oval(c, ink, 0, 0, 13, 13);
    path(c, 'M-6-1L-6-5Q-4-13 2-10Q7-9 6-1H3V-5Q0-10-3-5V-1ZM-8-2H8V9H-8Z', gold);
    oval(c, ink, 0, 3, 2, 2);
  }
  c.restore();
}
function crossing(b: Board, s: Battle, lane: Lane, t: number) {
  const { c, z } = b;
  const { owner, meter: m } = s.posts[lane];
  // Set infantry flags to the inside of the bridge to leave the road clear.
  const p = post(b, lane, 50, -49 * z);
  c.save();
  c.translate(p.x, p.y + 10 * z);
  c.scale(z, z);
  path(c, 'M-16 0L-13-7L14-6L19 0L15 7L-12 9Z', '#855838', ink, 1.5);
  oval(c, '#151d2a77', 0, 3, 20, 7);
  oval(c, ink, 0, 0, 17, 6.6);
  oval(c, tint(owner), 0, 0, 15, 4.9);
  c.beginPath();
  c.ellipse(0, 0, 16, 6, 0, -Math.PI / 2, TAU * Math.abs(m) - Math.PI / 2);
  c.lineWidth = 3;
  c.strokeStyle = m > 0 ? gold : ice;
  c.stroke();
  c.scale(lane && b.small ? 1 : -1, 1);
  pennant(c, owner, t, b.v.goal === 'bridges' ? 1.05 : 0.79);
  c.restore();
}
function tower(b: Board, s: Battle, lane: Lane, t: number) {
  const { c, z, v } = b;
  if (!v.towers[lane]) return;
  const p = post(b, lane, towerAt, 35 * z),
    left = s.posts[lane].tower;
  c.save();
  c.translate(p.x, p.y + 8 * z);
  c.scale(z, z);
  house(c, 'tower', 0, 0, 0.66, v.tone === 4);
  if (left > 0) meter(c, 0, 7, 43, 5, left / v.towers[lane], ice);
  if (left < v.towers[lane] * 0.4 && left > 0) smoke(c, 4, -44, 0.57, t);
  c.translate(-4, -35);
  pennant(c, left > 0 ? -1 : 1, t, 0.59);
  c.restore();
}
function cart(b: Board, s: Battle, lane: Lane, t: number) {
  if (b.v.goal !== 'escort') return;
  const { c, z } = b,
    q = s.posts[lane].cart,
    p = post(b, lane, q, -28 * z);
  const moving =
    q < 90 &&
    s.units.some((u) => !u.cross && u.lane === lane && u.side === 1 && u.at > q + 4) &&
    !s.units.some((u) => u.lane === lane && u.side === -1 && u.at <= q + 9);
  c.save();
  c.translate(p.x, p.y);
  c.scale(z, z);
  c.save();
  c.scale(b.small && lane === 0 ? -0.37 : 0.37, 0.37);
  wagon(c, q * 8, t, moving);
  c.restore();
  if (q >= 90) {
    oval(c, ink, 0, -33, 12, 12);
    oval(c, '#154331', 0, -33, 10, 10);
    stroke(c, '#ffecab', 3, [-5, -34, -1, -30, 5, -37]);
  } else meter(c, 0, 8, 40, 4, q / 90, gold);
  c.restore();
}
function impact(b: Board, e: Effect) {
  const { c, z } = b;
  const f = e.age / e.life;
  const at = e.type === 'cry' ? f * 100 : e.at;
  const p =
    e.type === 'burst' && (at === 0 || at === 100)
      ? camp(b, at === 0 ? 1 : -1)
      : e.type === 'flag' && at === 50
        ? post(b, e.lane, 50, -49 * z)
        : position(b, e.lane, at);
  const col = e.side === 1 ? gold : ice;
  c.save();
  c.translate(p.x, p.y);
  c.scale(z * e.size, z * e.size);
  c.globalAlpha = 1 - f;
  if (e.type === 'heal') {
    c.translate(0, -36 - 14 * f);
    stroke(c, ink, 7, [-6, 0, 6, 0]);
    stroke(c, ink, 7, [0, -6, 0, 6]);
    stroke(c, '#b6ff83', 3.5, [-6, 0, 6, 0]);
    stroke(c, '#b6ff83', 3.5, [0, -6, 0, 6]);
  } else if (e.type === 'clash' || e.type === 'rush' || e.type === 'burst') {
    c.translate(0, -18);
    halo(c, 0, 0, 32 - f * 10, '#ffdf89cc');
    for (let i = 0; i < 7; i++) {
      c.rotate(TAU / 7);
      const x = 6 + 23 * f + Math.sin(i) * 4;
      poly(c, i % 2 ? '#fff5c2' : '#ffc75c', [0, 0, x, -2, x + 3, 0, x, 2]);
    }
  } else {
    const r = 14 + f * (e.type === 'cry' ? 74 : e.type === 'breach' ? 54 : 31);
    c.lineWidth = (1 - f) * 4;
    c.strokeStyle = col;
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.45, 0, 0, TAU);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const u = i * 2.4;
      const x = Math.cos(u) * r,
        y = Math.sin(u) * r * 0.45 - 24 * f;
      oval(c, e.type === 'fall' ? '#ffedb877' : col, x, y, 4, 2.9);
    }
  }
  c.restore();
}
function glints(b: Board, t: number) {
  if (!wet(b)) return;
  const { c, z, sky } = b,
    length = b.small ? b.w : b.h;
  for (let i = 0; i < 66; i++) {
    const q = mod(i * 59 + t * 24 * z, length);
    const p = stream(b, q);
    if (
      p.y < sky + 4 * z ||
      roads.some((l) => {
        const k = position(b, l, 50);
        return Math.hypot(p.x - k.x, p.y - k.y) < 47 * z;
      })
    )
      continue;
    const offset = Math.sin(i * 5.2) * 18 * z;
    oval(
      c,
      '#e1ffd7a4',
      p.x + (b.small ? 0 : offset),
      p.y + (b.small ? offset : 0),
      (3 + Math.sin(t * 2 + i) * 2) * z,
      0.88 * z,
    );
  }
}
export function draw(b: Board, s: Battle, time: number, hot: Lane | null, low: boolean) {
  const { c, v, z, w, h } = b;
  const t = low ? s.now * 0.5 : time;
  // The cached map has the exact pixel dimensions of the visible canvas.
  c.save();
  c.resetTransform();
  c.drawImage(b.ground, 0, 0);
  c.restore();
  c.lineJoin = c.lineCap = 'round';
  if (!low) glints(b, t);
  if (v.tone === 2) {
    c.fillStyle = '#0e173a59';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      const a = Math.sin(i * 324) * w * 0.47 + w * 0.5 + Math.sin(i + t) * 8;
      const y = h * 0.5 + Math.cos(i * 7.6) * h * 0.35 + Math.sin(t + i * 2) * 8;
      halo(c, a, y, 6 * z, '#ffe66492');
    }
  }
  for (const lane of roads) {
    const p = s.posts[lane];
    if (hot === lane) {
      stroke(c, '#fff3a395', 51 * z, road(b, lane));
      c.setLineDash([5 * z, 11 * z]);
      c.lineDashOffset = -t * z * 39;
      stroke(c, '#b14c21dd', 4 * z, road(b, lane));
      c.setLineDash([]);
      c.lineDashOffset = 0;
    } else if (!s.started) {
      for (let j = 0; j < 6; j++) {
        const d = 8 + mod(t * 6 + j * 6, 36);
        const a = position(b, lane, d),
          n = position(b, lane, d + 2);
        c.save();
        c.globalAlpha = clamp(Math.sin((Math.PI * (d - 8)) / 36)) * 0.93;
        c.translate(a.x, a.y);
        c.rotate(Math.atan2(n.y - a.y, n.x - a.x));
        c.scale(z, z);
        path(c, 'M-6-10L6 0L-6 10L-2 0Z', '#fff4a6', '#833917', 1.6);
        c.restore();
      }
    }
    if (p.owner !== 0 && v.goal === 'bridges') {
      const q = position(b, lane, 50);
      halo(c, q.x, q.y, 56 * z, p.owner === 1 ? '#ff782391' : '#239eff98');
    }
    crossing(b, s, lane, t);
    tower(b, s, lane, t);
    cart(b, s, lane, t);
  }
  for (const side of [-1, 1] as const) base(b, s, side, t);
  const lineup = s.units.slice().sort((a, d) => locate(b, a).y - locate(b, d).y);
  for (const u of lineup) {
    // Let both front ranks remain visible as a vertical road closes up.
    let contact = 0;
    if (b.small && !u.cross)
      for (const enemy of lineup)
        if (enemy.lane === u.lane && !enemy.cross && enemy.side !== u.side)
          contact = Math.max(contact, clamp((15 - Math.abs(u.at - enemy.at)) / 9));
    battalion(b, u, t, u.side === 1 && (s.boost > 0 || s.posts[u.lane].support > 0), contact);
  }
  for (const e of s.fx) if (!low || e.type !== 'fall') impact(b, e);
  if (v.tone === 4 && !low) shower(c, w, h, t, true);
}
