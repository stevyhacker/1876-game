import { clamp, lerp, smooth, TAU } from '../../src/math.ts';
import { banner } from '../../src/art/banner.ts';
import { fit } from '../../src/art/cover.ts';
import { oval, poly } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { badge, soldier, withdraw } from './actors.ts';
import { stats } from './battle.ts';
import type { Base, Battle, Enemy, Friend, Order, Post, Signal, Shot } from './battle.ts';
import { distance, pt } from './field.ts';
import type { Point } from './field.ts';
import { buildSite, logo } from './fort.ts';
import { Atlas } from './map.ts';
import type { Insets } from './map.ts';
import { halo, ink, path, stroke } from './stone.ts';
import { shadow, terrain, weather } from './terrain.ts';
import type { Landmark, TerrainStyle } from './terrain.ts';

interface Event extends Point {
  kind: Signal;
  start: number;
  value: number;
  life: number;
  unit?: Friend | Enemy;
}
export interface Focus {
  guideSite?: number;
  site: number;
  order: Order | null;
  aim: Point | null;
  missed?: boolean;
  preview: Post | null;
  radius?: number;
}
const duration: Partial<Record<Signal, number>> = {
  build: 0.81,
  sell: 0.85,
  fall: 0.88,
  upgrade: 0.93,
  swing: 0.16,
  hit: 0.18,
  boom: 0.49,
  ring: 0.87,
  order: 0.65,
  alert: 1.15,
  revive: 0.75,
  hurt: 0.51,
};
const gold = '#ffe597',
  ivory = '#fff2c4',
  teal = '#65f5e2';
const roof = { tower: 42, company: 23, bell: 46, keep: 38 };

function ring(c: Pen, a: Atlas, p: Point, r: number, color: string, line = 2, fill = '', dashes = false) {
  const m = a.screen(p);
  c.save();
  c.beginPath();
  c.ellipse(m.x, m.y, Math.max(0, r * a.sx), Math.max(0, r * a.sy), 0, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (dashes) c.setLineDash([6 * a.u, 5 * a.u]);
  c.lineWidth = Math.max(1, line * a.u);
  c.strokeStyle = color;
  c.stroke();
  c.restore();
}
function text(c: Pen, value: number, x: number, y: number, positive = true) {
  c.textAlign = 'center';
  c.font = '900 21px Source, sans-serif';
  const label = (value > 0 ? '+' : '') + value;
  c.lineWidth = 4.4;
  c.strokeStyle = '#26191b';
  c.lineJoin = 'round';
  c.strokeText(label, x, y);
  c.fillStyle = positive ? gold : '#ffc0a0';
  c.fillText(label, x, y);
}

function gate(c: Pen, a: Atlas, b: Battle, t: number) {
  const { x, y } = a.screen(b.exit);
  const k = a.u;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  halo(c, 0, -20, 51, '#ffd04f69');
  shadow(c, 1, 0, 28, 8);
  stroke(c, ink, 5, [0, 0, 0, -84]);
  stroke(c, '#d8994f', 2.5, [-0.9, 0, -0.9, -84]);
  oval(c, ink, 0, -84, 4.4, 4.4);
  oval(c, gold, -1, -85, 2.7, 2.7);
  const dir = a.portrait ? (x < a.width / 2 ? 1 : -1) : -1;
  banner(c, 0, -79, dir * 50, 34, t);
  path(c, 'M-21 -13L-13 -17L13 -17L21 -13L25 0L1 6L-24 1Z', '#805643', ink, 2.3);
  poly(c, '#ffd88b', [-21, -12, -12, -16, 10, -16, 19, -12, 4, -10, -21, -9]);
  poly(c, '#da9451', [-21, -8, 3, -9, 1, 4, -22, 0]);
  stroke(c, ink, 1.6, [-11, -8, -10, -3, 1, -3, 3, -9]);
  c.restore();
}
function march(c: Pen, a: Atlas, b: Battle, t: number) {
  const { u } = a;
  for (const [i, route] of b.field.roads.entries()) {
    const start = a.screen(route.at(1)),
      next = a.screen(route.at(50));
    const angle = Math.atan2(next.y - start.y, next.x - start.x);
    if (b.mode === 'plan') {
      for (let d = 58; d < route.length - 50; d += 107) {
        const offset = (t * 41) % 107;
        const p = a.screen(route.at(d + offset)),
          q = a.screen(route.at(d + offset + 8));
        if (d + offset > route.length - 42) continue;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
        c.scale(u, u);
        c.globalAlpha = 0.24 + 0.23 * Math.cos(t * 3.5 - d * 0.007 + i);
        poly(c, '#7e391b', [-6, -8, 5, 0, -6, 8, -2, 0]);
        c.restore();
      }
    }
    c.save();
    c.translate(start.x, start.y);
    c.scale(u, u);
    oval(c, ink, 0, 0, 19, 19);
    oval(c, '#ffb553', 0, 0, 17, 17);
    oval(c, '#ae211b', 0, 0, 15.3, 15.3);
    badge(c, -3, 0, 9, 0, ivory);
    c.rotate(angle);
    const x = 19 + Math.sin(t * 5) * 2;
    poly(c, ink, [x, -12, x + 12, 0, x, 12, x + 3, 0]);
    poly(c, gold, [x + 3, -7, x + 9, 0, x + 3, 7, x + 5, 0]);
    c.restore();
  }
}

function building(c: Pen, a: Atlas, b: Base, t: number, selected: boolean, reduced: boolean) {
  const { x, y } = a.screen(b);
  c.save();
  c.translate(x, y + 6 * a.u);
  const age = reduced ? 1 : t - b.born;
  const rise = smooth(age / 0.28) + 0.085 * Math.sin(Math.PI * clamp((age - 0.21) / 0.23));
  const kick = reduced ? 0 : 0.036 * Math.sin((Math.PI * b.kick) / 0.26);
  c.scale((1 + kick) * a.u, (1 - kick) * a.u);
  c.scale(1, rise);
  if (selected) halo(c, 0, -28, 50, '#fff899ce');
  c.drawImage(logo(b.kind, b.level), -50, -112, 100, 132);
  if (b.specialization) {
    c.save();
    c.translate(22, -roof[b.kind] - 6);
    stroke(c, ink, 3, [0, 5, 0, -25]);
    const flutter = reduced ? 0 : Math.sin(t * 5.2 + b.index) * 2;
    poly(c, b.specialization === 1 ? '#bf3920' : '#007477', [
      0,
      -24,
      21,
      -22 + flutter,
      16,
      -16 + flutter,
      20,
      -9 + flutter,
      0,
      -11,
    ]);
    stroke(c, ivory, 1.6, [0, -24, 21, -22 + flutter]);
    for (let i = 0; i < b.specialization; i++) {
      const x = 9 + (i - (b.specialization - 1) * 0.5) * 6;
      stroke(c, ivory, 2.8, [x, -20, x, -14]);
    }
    c.restore();
  }
  if (b.kick > 0.12 && b.kind === 'tower') halo(c, 0, -roof.tower, 16, '#fff0aca5');
  const w = 7 + b.level * 5;
  path(c, `M${-w} 5H${w}l4 6-4 7H${-w}l-4 -7Z`, ink, '#dba861', 1.25);
  for (let i = 0; i < b.level; i++) {
    const x = (i - 0.5 * (b.level - 1)) * 10;
    poly(c, gold, [x - 4, 11, x, 7, x + 4, 11, x, 15]);
  }
  c.restore();
}

function at(shot: Shot, a: Atlas, n: number) {
  const start = a.screen(shot.from);
  const end = a.screen(shot.enemy ?? shot.to);
  const s = a.u;
  const origin = shot.kind === 'slide' ? 202 : roof[shot.source!.kind] + (shot.source!.level - 1) * 5;
  const arc = shot.kind === 'tower' ? 6 : shot.kind === 'keep' ? 67 : 23;
  return pt(
    lerp(start.x, end.x, n),
    lerp(start.y - origin * s, end.y - (shot.enemy ? 21 : 0) * s, n) - s * 4 * n * (1 - n) * arc,
  );
}
function flying(c: Pen, a: Atlas, shot: Shot) {
  const n = clamp(shot.time / shot.duration);
  const { x, y } = at(shot, a, n),
    prev = at(shot, a, Math.max(0, n - 0.17));
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(y - prev.y, x - prev.x));
  c.scale(a.u, a.u);
  if (shot.kind === 'tower') {
    stroke(c, '#7c3613', 4, [-18, 0, 0, 0]);
    stroke(c, '#ffec9d', 2.8, [-18, 0, 0, 0]);
    oval(c, ivory, 0, 0, 3, 3);
  } else {
    const scale = shot.kind === 'keep' ? 0.78 : 1.28;
    c.scale(scale, scale);
    poly(c, '#fff2b1aa', [-37, -5, 2, -4, 3, 5, -29, 8, -16, 2]);
    c.rotate(n * 6);
    path(c, 'M-10-2L-5-10L6-8L11 1L4 9L-6 8Z', '#70452d', ink, 2.7);
    poly(c, '#f9bc60', [-9, -3, -5, -9, 6, -7, -3, -3, -4, 5]);
  }
  c.restore();
}

function effect(c: Pen, a: Atlas, e: Event, t: number, reduced: boolean, dynamic: boolean) {
  const n = clamp((t - e.start) / e.life);
  const p = a.screen(e),
    col = e.kind === 'ring' ? teal : gold;
  c.save();
  c.globalAlpha = 1 - n * n;
  if (e.kind === 'ring' || e.kind === 'order' || e.kind === 'boom' || e.kind === 'revive') {
    const r = Math.abs(e.value) > 4 ? Math.abs(e.value) : 39;
    const radius = r * (1 - (1 - n) ** 2);
    ring(c, a, e, radius, col, 2.4, col + '32');
    if (e.kind === 'ring') ring(c, a, e, Math.max(0, radius - 20), col, 1.6);
  }
  c.translate(p.x, p.y);
  c.scale(a.u, a.u);
  if (e.kind === 'boom' || e.kind === 'hit' || e.kind === 'swing' || e.kind === 'hurt') {
    const major = e.kind === 'boom';
    const r = major ? e.value : 21;
    c.translate(0, major ? 0 : -18);
    if (dynamic && !reduced && major) {
      oval(c, '#522c2470', 0, 0, r * 0.54, r * 0.25);
      const burst = 1 - smooth(n / 0.47);
      if (burst > 0) {
        c.save();
        c.globalAlpha *= burst;
        for (let i = 0; i < 8; i++) {
          c.rotate(TAU / 8);
          poly(c, i % 2 ? '#ffd76f' : '#fff3c7', [-6, 0, 0, -r * (0.26 + n * (i % 2 ? 1.45 : 0.93)), 6, 0]);
        }
        c.restore();
      }
    }
    halo(c, 0, 0, (major ? 51 : 19) * (1 - n * 0.5), major ? '#ffad3be5' : '#ffefb4df');
    if (!reduced)
      for (let i = 0; i < (major ? 17 : 6); i++) {
        const ang = i * 2.395 + e.start;
        const d = (0.56 + (i % 3) * 0.13) * r * n;
        const x = Math.cos(ang) * d,
          y = Math.sin(ang) * d * 0.8 - 4 * n * (1 - n) * r * 0.49;
        if (major) {
          oval(c, i % 2 ? '#f2cd96a0' : '#7d523459', x * 0.76, y * 0.43, 5 + n * 9, 6 + n * 6);
          oval(c, i % 3 ? '#473235' : '#f9ae52', x, y, 3.1, 2.5);
        } else stroke(c, ivory, 1.8, [x, y, x * 1.45, y * 1.25]);
      }
  }
  if (['build', 'upgrade', 'sell', 'fall', 'alert'].includes(e.kind)) {
    if (e.kind === 'build' || e.kind === 'upgrade') {
      for (let i = 0; i < 9; i++)
        oval(c, gold, Math.cos(i * 1.72) * 32, 5 - 4 * n * (1 - n) * (20 + i * 4), 1.9, 1.8);
    }
    const y = e.kind === 'alert' ? -31 : e.kind === 'fall' ? -28 : -65;
    if (e.kind !== 'upgrade' || e.value)
      text(c, e.value, 0, y - (reduced ? 0 : 42 * smooth(n)), e.kind !== 'alert');
  }
  c.restore();
}

export class Board {
  backdrop: HTMLCanvasElement;
  live: HTMLCanvasElement;
  ctx!: Pen;
  a!: Atlas;
  marks: Landmark[] = [];
  effects: Event[] = [];
  reduced: boolean;
  dynamic = false;
  biome = 0;
  constructor(container: HTMLElement, reduced: boolean) {
    this.backdrop = container.querySelector('.terrain')!;
    this.live = container.querySelector('.action')!;
    this.reduced = reduced;
  }
  resize(
    w: number,
    h: number,
    inset: Insets,
    b: Battle,
    biome = b.stage,
    seed = biome,
    style?: TerrainStyle,
  ) {
    this.a = new Atlas(w, h, inset);
    this.ctx = fit(this.live, w, h, 1.8);
    this.biome = biome;
    this.marks = terrain(fit(this.backdrop, w, h), this.a, biome, b.field, seed, style);
  }
  event(kind: Signal, p: Point, value: number, start: number) {
    const life = duration[kind];
    if (!life) return;
    const unit = (kind === 'fall' || kind === 'hurt') && 'hp' in p ? (p as Friend | Enemy) : undefined;
    this.effects.push({ kind, x: p.x, y: p.y, value, start, life, unit });
  }
  protected drawUnit(c: Pen, a: Atlas, unit: Friend | Enemy, time: number, _battle: Battle) {
    soldier(c, a, unit, time, this.dynamic && !this.reduced);
  }
  protected drawPost(c: Pen, a: Atlas, base: Base, time: number, selected: boolean) {
    building(c, a, base, time, selected, this.reduced);
  }
  paint(b: Battle, f: Focus) {
    const { ctx: c, a, reduced } = this;
    const { u, width: w, height: h } = a;
    const t = reduced ? 0 : b.time;
    c.clearRect(0, 0, w, h);
    weather(c, a, this.biome, t, this.marks);
    march(c, a, b, t);
    gate(c, a, b, t);
    const selected = b.bases[f.site],
      site = b.field.sites[f.site];
    if (site) {
      const radius =
        f.radius ?? stats(selected?.kind ?? f.preview ?? 'tower', selected?.level ?? 1, b.perks).range;
      ring(c, a, site, radius, '#293d38a6', 5);
      ring(c, a, site, radius, gold, 2.3, '#ffe08024', true);
      ring(c, a, site, 42, gold, 2.2, '#ffe47255');
      if (selected?.kind === 'company') {
        const start = a.screen(selected),
          end = a.screen(selected.flag);
        c.save();
        c.setLineDash([4 * u, 5 * u]);
        stroke(c, ink, 3 * u, [start.x, start.y, end.x, end.y]);
        c.restore();
        ring(c, a, selected.flag, 28, gold, 3, '#fffabc55');
      }
    }
    if (b.hero.hp > 0 && (b.hero.moving || f.order === 'hero')) {
      ring(c, a, b.hero.home, 24, gold, 2);
      if (distance(b.hero, b.hero.home) > 25) {
        const start = a.screen(b.hero),
          end = a.screen(b.hero.home);
        c.save();
        c.setLineDash([4 * u, 5 * u]);
        stroke(c, ivory, 2 * u, [start.x, start.y, end.x, end.y]);
        c.restore();
      }
    }
    const guide = b.mode === 'plan' && !b.bases.some(Boolean) && !site && !f.order;
    for (const [i, point] of b.field.sites.entries()) {
      if (b.bases[i]) continue;
      const p = a.screen(point);
      c.save();
      c.translate(p.x, p.y);
      c.scale(u, u);
      if (guide && i === (f.guideSite ?? 1)) {
        halo(c, 0, -3, 59 + 9 * Math.sin(4 * t), '#ffffa9df');
        const y = -54 + Math.sin(t * 5) * 5;
        path(c, `M-7 ${y}h14v8h9l-16 14-16 -14h9Z`, '#e23917', ivory, 2);
      }
      if (f.site === i) c.scale(1.14, 1.14);
      if (f.order) c.globalAlpha = 0.52;
      buildSite(c);
      c.restore();
    }
    if (!reduced) {
      for (const e of this.effects)
        if (e.unit && b.time - e.start < 0.38) withdraw(c, a, e.unit, (b.time - e.start) / 0.38);
    }
    const entities: (Enemy | Friend | Base)[] = [
      ...b.enemies,
      ...b.friends.filter((f) => f.hp > 0),
      ...b.bases.filter((e): e is Base => !!e),
    ];
    entities.sort((x, y) => (a.portrait ? x.x - y.x : x.y - y.y));
    for (const unit of entities) {
      if ('hp' in unit) this.drawUnit(c, a, unit, t, b);
      else this.drawPost(c, a, unit, b.time, unit === selected);
    }
    for (const shot of b.shots) flying(c, a, shot);
    this.effects = this.effects.filter((e) => b.time - e.start < e.life);
    for (const e of this.effects) effect(c, a, e, b.time, reduced, this.dynamic);
    if (f.order && f.aim) {
      const aim = b.tap(f.aim);
      const ok =
        f.order !== 'rally' ||
        (!!selected && distance(aim, selected) <= stats('company', selected.level, b.perks).range);
      ring(
        c,
        a,
        aim,
        f.order === 'slide' ? 108 : f.order === 'aid' ? 53 : 29,
        ok ? teal : '#ff3520',
        3.5,
        ok ? '#28ffe242' : '#ff332255',
      );
    }
    if (b.flash > 0 && !reduced) {
      c.strokeStyle = `rgba(211,36,22,${b.flash})`;
      c.lineWidth = u * 25;
      c.strokeRect(0, 0, w, h);
    }
  }
}
