import { clamp, lerp, mod, random, smooth, TAU } from '../math.ts';
import { grade, ground, symbols } from '../game/chapters.ts';
import type { Move } from '../game/chapters.ts';
import { DODGE, FLAG_REACH, opponentX, RUN_OUT, sealLocation, SWING } from '../game/simulation.ts';
import type { Effect, Encounter, Run } from '../game/simulation.ts';
import type { Motion } from '../game/pose.ts';
import { fit } from './cover.ts';
import { figure } from './figure.ts';
import { oval, poly, wash } from './land.ts';
import type { Pen } from './land.ts';
import { dryWall, Scenery } from './scenery.ts';
import { Resolution } from './resolution.ts';

const ink = '#14232b',
  cream = '#fff0c6',
  gold = '#ffcc65';
const badges: Record<Move, string> = { jump: '#9c581e', attack: '#c92c1b', dash: '#196b7a' };

function cue(c: Pen, x: number, y: number, move: Move, f: number, radius: number, ready: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(radius / 18, radius / 18);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (ready) {
    oval(c, '#ffe18e51', 0, 0, 24, 24);
    oval(c, '#ffdb69', 0, 0, 21, 21);
  }
  poly(c, ready ? gold : ink, [-6, 16, 0, 25, 6, 16]);
  oval(c, ink, 0, 0, 20, 20);
  oval(c, badges[move], 0, 0, 16, 16);
  c.strokeStyle = ready ? '#ffdf77' : cream;
  c.lineWidth = ready ? 3.3 : 1.5;
  c.beginPath();
  c.arc(0, 0, 17, -Math.PI * 0.5, TAU * (0.99 - f * 0.94) - Math.PI * 0.5);
  c.stroke();
  if (move === 'jump') {
    poly(c, cream, [-11, 1, 0, -10, 11, 1, 3, -1, 3, 10, -3, 10, -3, -1]);
  } else if (move === 'attack') {
    poly(c, cream, [-8, 6, 6, -9, 11, -11, 9, -5, -6, 8]);
    c.lineWidth = 2.6;
    poly(c, cream, [-9, 0, 0, 9], false);
    poly(c, cream, [-4, 5, -10, 10], false);
  } else {
    for (const a of [-10, 0]) poly(c, cream, [a, -10, a + 11, 0, a, 10, a + 4, 0]);
  }
  c.restore();
}

function seal(c: Pen, x: number, y: number, time: number) {
  const wave = Math.sin(time * 4.5);
  c.save();
  c.translate(x, y + 3 * wave);
  const glow = c.createRadialGradient(0, 0, 4, 0, 0, 34);
  glow.addColorStop(0, '#fff6aadb');
  glow.addColorStop(1, '#ffb50800');
  c.fillStyle = glow;
  c.fillRect(-34, -34, 68, 68);
  c.scale(0.86 + Math.cos(4 * time) * 0.14, 1);
  oval(c, '#653215', 0, 1, 15, 15);
  oval(c, '#ffeb8d', 0, -1, 14, 14);
  oval(c, '#e38a27', 0, 0, 12, 12);
  oval(c, '#8a441d', 0, -1, 9.6, 9.6);
  poly(c, '#ffe168', [-4, -8, 4, -8, 2, -2, 7, -5, 7, 3, 2, 1, 4, 7, -4, 7, -2, 1, -7, 3, -7, -5, -2, -2]);
  c.rotate(time * 0.85);
  c.translate(0, -13);
  poly(c, '#fffaca', [-7, 0, -1, -1, 0, -7, 1, -1, 7, 0, 1, 1, 0, 7, -1, 1]);
  c.restore();
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  color: string;
  size: number;
  kind: 'dust' | 'spark' | 'flash';
}
interface TextNote {
  x: number;
  y: number;
  t: number;
  amount: number;
  perfect: boolean;
  color: string;
}

export class World {
  canvas: HTMLCanvasElement;
  pen!: Pen;
  w = 1;
  h = 1;
  scale = 1;
  resolution = new Resolution(1);
  displayWidth = 1;
  displayHeight = 1;
  layer?: Scenery;
  reduced = false;
  shake = 0;
  scar = 0;
  zoom = 0;
  elapsed = 0;
  end = 0;
  stage = 0;
  particles: Mote[] = [];
  labels: TextNote[] = [];
  rand = random(1876);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }
  rasterize(density: number) {
    this.pen = fit(this.canvas, this.displayWidth, this.displayHeight, density);
    this.scale = this.canvas.width / this.w;
    this.pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
  }
  resize(w: number, h: number) {
    this.displayWidth = w;
    this.displayHeight = h;
    this.w = Math.max(510, Math.min(1560, (534 * w) / h));
    this.h = (h * this.w) / w;
    this.rasterize(2.4);
    this.resolution = new Resolution(this.canvas.width / w);
    this.layer?.resize(this.w, this.h);
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  open(stage: number, w: number, h: number) {
    this.stage = stage;
    if (this.layer?.stage !== stage) this.layer = undefined;
    this.resize(w, h);
    if (!this.layer) {
      this.layer = new Scenery(stage, this.scale);
      this.layer.resize(this.w, this.h);
    }
    this.end = this.shake = this.scar = this.zoom = this.elapsed = 0;
    this.particles = [];
    this.labels = [];
  }
  event(name: Effect, x: number, y: number, value: number) {
    if (name === 'wound') {
      this.shake = 9;
      this.scar = 0.55;
      this.burst(x, y, 12, 160, 'spark');
    }
    if (name === 'attack') this.shake = Math.max(this.shake, 0.9);
    if (name === 'jump' || name === 'land' || name === 'step' || name === 'dash') {
      const strength = name === 'step' ? 2 : name === 'dash' ? 16 : 10;
      this.burst(x - 8, y + 3, strength, 90, 'dust');
    }
    if (name === 'shot') this.burst(x, y, 11, 110, 'flash');
    if (name === 'clash') {
      this.shake = 5;
      this.burst(x, y, 17, 246, 'spark');
      this.burst(x, y, 4, 90, 'flash');
    }
    if (name === 'perfect') {
      const label = this.labels.at(-1);
      if (label) {
        label.perfect = true;
        label.color = '#ffdf69';
      }
      this.burst(x, y, 8, 188, 'spark');
    }
    if (name === 'seal' || name === 'win') this.burst(x, y + 10, name === 'win' ? 52 : 15, 198, 'spark');
    const bonus = ['clash', 'leap', 'near', 'dodge', 'seal'].includes(name);
    if (bonus) {
      const last = this.labels.at(-1);
      // A seal can be picked up on the very same jump as a wall bonus.
      if (name === 'seal' && last && last.t < 0.25 && Math.abs(last.x - x) < 60) {
        last.amount += 250;
        last.color = gold;
      } else {
        const height = name === 'seal' ? 28 : name === 'leap' ? 134 : 75;
        this.labels.push({
          x: x + 10,
          y: y + height,
          t: 0,
          amount: name === 'seal' ? 250 : value,
          perfect: false,
          color: name === 'seal' ? gold : cream,
        });
      }
    }
  }
  burst(x: number, y: number, count: number, speed: number, kind: Mote['kind']) {
    const r = this.rand;
    const dust = kind === 'dust';
    const shades = dust
      ? this.stage === 2
        ? ['#b29f8a', '#917867']
        : ['#e9b368', '#ffe7aa', '#b98256']
      : kind === 'flash'
        ? ['#fffde9', '#ffb423']
        : ['#ffb628', '#fff5af', '#ff7616'];
    const n = this.reduced ? Math.ceil(count * 0.33) : count;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        v = speed * (0.31 + r() * 0.69);
      this.particles.push({
        x,
        y,
        vx: dust ? -r() * v * 2 : Math.cos(a) * v,
        vy: dust ? 0.34 * v + r() * v * 0.5 : Math.sin(a) * v + 80,
        t: 0,
        life: kind === 'flash' ? 0.15 : 0.24 + r() * 0.41,
        color: shades[Math.floor(r() * shades.length)],
        size: dust ? 5 + 6 * r() : kind === 'flash' ? 18 : 1 + r() * 2.2,
        kind,
      });
    }
  }
  effects(c: Pen, dt: number) {
    for (const m of this.particles) {
      m.t += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const dust = m.kind === 'dust';
      m.vy -= dt * (dust ? 110 : 545);
      const life = clamp(1 - m.t / m.life);
      c.globalAlpha = life * (dust ? 0.48 : 1);
      if (dust) oval(c, m.color, m.x, -m.y, m.size * (1.45 - life), m.size * (1.4 - life));
      else if (m.kind === 'flash') oval(c, m.color, m.x, -m.y, life * m.size, life * m.size);
      else poly(c, m.color, [m.x, -m.y, m.x - m.vx * 0.058, -m.y + m.vy * 0.058, m.x + m.size, -m.y + m.size]);
    }
    this.particles = this.particles.filter((m) => m.t < m.life);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const label of this.labels) {
      label.t += dt;
      label.x += dt * 134;
      c.globalAlpha = clamp(2.2 - label.t * 3.5);
      c.font = '900 23px Source, sans-serif';
      c.strokeStyle = '#10202bea';
      c.fillStyle = label.color;
      c.lineWidth = 4;
      const y = -label.y - smooth(label.t * 1.9) * 49;
      const text = (label.perfect ? '✦ +' : '+') + label.amount;
      c.strokeText(text, label.x, y);
      c.fillText(text, label.x, y);
    }
    this.labels = this.labels.filter((n) => n.t < 0.65);
    c.globalAlpha = 1;
  }

  hero(c: Pen, run: Run, x: number, y: number) {
    const air = run.clearance(x, y);
    const lost = run.state === 'lost';
    const end = smooth(this.end * 1.8);
    const m: Motion = {
      time: run.clock,
      distance: run.distance,
      speed: run.velocity,
      lift: air,
      vy: run.vy,
      slope: grade(x, this.stage),
      landing: run.compression,
      dodge: run.dodge,
      attack: run.strike,
      side: run.slashSide,
      hurt: lost ? 1 : run.recoil / 0.36,
      guard: run.duel ? 1 : 0,
      victory: run.victory,
    };
    oval(c, '#0e1a22aa', x, air - y + 3, 37 - clamp(air * 0.2, 0, 24), 6 - clamp(air * 0.04, 0, 3));
    c.save();
    c.translate(x, -y);
    if (lost) {
      c.translate(-18 * end, 7 * end);
      c.rotate(-end * 1.4);
    }
    if (run.invulnerable > 0.05 && !lost && !this.reduced) c.globalAlpha = 0.78 + 0.22 * Math.cos(run.clock * 36);
    if (run.dodge > 0 && !this.reduced) {
      const u = 1 - run.dodge / DODGE;
      c.save();
      c.globalAlpha = 0.2 * Math.sin(Math.PI * u);
      c.translate(-22, 0);
      figure(c, m, 'hero');
      c.restore();
      for (let i = 0; i < 6; i++) {
        const h = -16 - i * 9;
        poly(c, '#fff4bf9e', [-88 - (i % 3) * 13, h, -22, h - 2, -46, h + 1]);
      }
    }
    figure(c, m, 'hero');
    c.restore();
  }

  enemy(c: Pen, run: Run, e: Encounter, x: number) {
    const officer = e.kind === 'duel',
      shooter = e.kind === 'volley';
    const actorX = opponentX(e, x);
    const dx = actorX - x;
    if (dx < -this.w * 0.55 || dx > this.w + 100 || (e.beaten && e.out > 0.74)) return;
    let base = ground(actorX, this.stage);
    const timing = run.approach(e);
    const beat = officer && run.duel?.enemy === e ? run.duel : null;
    const impact = beat?.phase === 'break' && beat.good && run.signal === 'attack' ? 0.16 : 0;
    const recent =
      beat?.phase === 'break'
        ? smooth((beat.clock - impact) / 0.07) * smooth(1 - (beat.clock - impact) / 0.39)
        : 0;
    const advancing = shooter || officer ? 0 : clamp(1 - Math.abs(timing - 0.55) * 2);
    const attack = clamp((0.27 - timing) / 0.42);
    const preparing = beat?.phase === 'break' ? beat.response : beat?.phase === 'signal' ? beat.clock : 0;
    const windup = 0.069 * smooth(preparing / 0.19);
    const parry = run.signal === 'attack' && beat?.good;
    const elapsed = beat?.phase === 'break' ? windup + beat.clock * (parry ? 1.3 : 0.92) : windup;
    const charge = windup / 0.069;
    const advance = beat?.phase === 'break' ? smooth(beat.clock / 0.15) * smooth((0.44 - beat.clock) / 0.27) : 0;
    const m: Motion = {
      time: run.clock,
      distance: officer ? 0 : Math.max(0, e.x + 76 - actorX),
      speed: e.done ? 0 : 103 * advancing,
      lift: 0,
      vy: 0,
      slope: -grade(actorX, this.stage),
      landing: 0,
      dodge: 0,
      attack: shooter
        ? 0
        : officer
          ? elapsed > 0
            ? Math.max(0, SWING - elapsed)
            : 0
          : e.done
            ? Math.max(0, 0.17 - e.out)
            : attack > 0
              ? SWING * (1 - attack)
              : 0,
      side: officer && run.signal === 'jump' ? -1 : 1,
      duelMove: beat ? run.signal : null,
      hurt: e.beaten ? 1 : recent * (beat?.good && run.signal === 'attack' ? 0.96 : 0.14),
      guard: officer || shooter ? 1 : 0,
    };
    c.save();
    if (shooter) {
      base += 11;
      c.globalAlpha = 0.94;
    }
    if (e.beaten) c.globalAlpha = 1 - smooth((e.out - 0.4) / 0.28);
    oval(c, '#101f2785', actorX, -base + 2, 32, 5);
    c.translate(actorX, -base);
    if (e.beaten) {
      const fall = smooth(e.out / 0.39);
      c.translate(0, -12 * fall - Math.sin(Math.PI * fall) * 16);
      c.rotate(1.47 * fall);
    }
    if (beat) c.translate(parry ? recent * 14 : charge * 3 * (1 - advance) - advance * 12, 0);
    if (shooter) c.scale(-0.9, 0.9);
    else if (officer) c.scale(-1.085, 1.085);
    else c.scale(-1, 1);
    figure(c, m, officer ? 'officer' : shooter ? 'sentinel' : 'guard');
    c.restore();

    if (shooter && !e.done) {
      const sy = ground(e.x, run.stage) + 78;
      if (!e.fired && timing < 1.22) {
        c.save();
        c.lineWidth = 1.8;
        c.setLineDash([7, 8]);
        c.globalAlpha = 0.65 + Math.sin(this.elapsed * 20) * 0.26;
        poly(c, '#ff682c', [actorX - 58, -base - 80, x - 45, -sy], false);
        c.restore();
      }
      if (e.fired) {
        const u = clamp(timing / 0.48);
        const shotX = lerp(e.x, actorX - 79, u);
        const shotY = lerp(sy, base + 80, u);
        c.save();
        c.lineWidth = 6;
        poly(c, '#e74a1b', [shotX, -shotY, shotX + 51, -shotY], false);
        c.lineWidth = 2.5;
        poly(c, '#ffefaa', [shotX, -shotY, shotX + 45, -shotY], false);
        oval(c, '#fff0bc', shotX, -shotY, 5, 3);
        c.restore();
      }
    }
  }

  sceneryFX(c: Pen, x: number, height: number) {
    const { stage, w, h, elapsed: t } = this;
    c.save();
    if (!this.reduced && stage === 1) {
      c.globalAlpha = 0.37;
      c.lineWidth = 1.2;
      c.strokeStyle = '#d1f2ee';
      c.beginPath();
      for (let j = 0; j < 126; j++) {
        const k = 1 + (j % 5) * 0.18;
        const dx = w - mod(j * 3241 + t * 250 * k + x * 0.63, w);
        const dy = mod(j * 763 + t * 570 * k, h);
        c.moveTo(dx, dy);
        c.lineTo(dx - 6 * k, dy + 14 * k);
      }
      c.stroke();
    } else if (!this.reduced) {
      for (let j = 0; j < 43; j++) {
        const k = 1 + (j % 6) * 0.2;
        const dx = w - mod(j * 1378 + t * 36 * k + x * (0.21 + (j % 9) * 0.13), w);
        const dy = mod(j * 531 - t * 11 * k + Math.sin(t * k) * 6, height);
        c.globalAlpha = 0.44 + 0.38 * Math.sin(t * 2.3 + j);
        oval(c, stage === 3 ? '#ff921f' : '#fff3a8', dx, dy, k * 1.1, k * 0.64, -0.4);
      }
    }
    c.restore();
  }
  draw(run: Run, alpha: number, dt: number) {
    if (run.state === 'playing' && this.resolution.sample(dt)) this.rasterize(this.resolution.density);
    const c = this.pen,
      scenery = this.layer!;
    const { w, h } = this;
    const portrait = h > w;
    const active = run.state === 'playing';
    this.elapsed += dt;
    if (!active) this.end += dt;
    this.zoom = lerp(this.zoom, run.duel ? 1 : 0, 1 - Math.exp(-dt * 5.4));
    this.shake *= Math.exp(-dt * 13);
    this.scar = Math.max(0, this.scar - dt);
    const { x, y } = run.sample(alpha);
    const groundAt = ground(x, this.stage);
    const base = h * (portrait ? 0.669 : 0.701) + groundAt * 0.57 + Math.max(y - groundAt, 0) * 0.085;
    const arrive = run.state === 'won' ? smooth(this.end) : 0;
    const lead = lerp(lerp(w * (portrait ? 0.211 : 0.246), w / 2 - 52, this.zoom), w * 0.428, arrive);
    const offset = x - lead;
    const t = this.elapsed;
    const shake = this.reduced ? 0 : this.shake;
    c.fillStyle = '#0c1721';
    c.fillRect(0, 0, w, h);
    c.save();
    scenery.vista(c, offset, base, t);
    this.sceneryFX(c, x, base);

    const scale =
      1 +
      this.zoom * (this.reduced ? 0.08 : portrait ? 0.28 : 0.39) +
      arrive * (this.reduced ? 0 : 0.17) +
      shake * 0.004;
    c.translate(w * 0.5 + Math.cos(125 * t) * shake, base + Math.sin(106 * t) * shake * 0.55);
    c.scale(scale, scale);
    c.translate(-w * 0.5, -base);
    scenery.ground(c, offset, base);
    c.save();
    c.translate(-offset, base);
    for (const e of run.enemies) {
      if (e.x < offset - 360 || e.x > offset + w + 150) continue;
      if (e.kind === 'wall') dryWall(c, e.x, -ground(e.x, this.stage), this.stage);
      else this.enemy(c, run, e, x);
      if (e.seal && !e.sealTaken && !e.missed) {
        const p = sealLocation(e, run.stage);
        seal(c, p.x, -p.y, t);
      }
    }
    const end = run.chapter.length + RUN_OUT + FLAG_REACH;
    if (end - x < w) scenery.flag(c, end, -ground(end, this.stage), t, smooth(run.victory));
    this.hero(c, run, x, y);
    // Duel points have their own space in the command strip.
    if (run.duel) this.labels.length = 0;
    this.effects(c, dt);
    const target = run.target;
    if (target && active && !run.duel && target.kind !== 'duel') {
      const approach = run.approach(target);
      const taken =
        (target.kind === 'wall' && !run.grounded) ||
        (target.kind === 'volley' && run.dodge > 0) ||
        (target.kind === 'guard' && run.strike > 0);
      const signal = run.cue(target, approach);
      if (signal && approach < 1.45 && !(taken && approach < 0.56)) {
        const dx = target.kind === 'guard' ? opponentX(target, x) : target.x;
        const cx = Math.min(offset + w - 34, dx);
        const a = target.kind === 'wall' ? (target.seal ? 'high' : 'low') : 'above';
        const cy = -ground(cx, this.stage) - (a === 'high' ? 205 : a === 'low' ? 105 : 170);
        const level = clamp(1 - approach / 0.93);
        const ready = signal === 'ready';
        c.globalAlpha = clamp((1.45 - approach) * 3.2) * (ready ? 1 : 0.86);
        cue(c, cx, cy - 4 * Math.sin(t * 5), symbols[target.kind], level, (portrait ? 22 : 17) + level * 3, ready);
        c.globalAlpha = 1;
      }
    }
    c.restore();
    scenery.foreground(c, offset, base);
    c.restore();
    c.fillStyle = wash(c, 0, h * (portrait ? 0.19 : 0.23), ['#07121ee8', '#0d1b268a', '#0e1d2900']);
    c.fillRect(0, 0, w, h * 0.24);
    if (this.scar > 0) {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(h, w) * 0.57);
      g.addColorStop(0.29, '#d3221500');
      g.addColorStop(1, '#da2d17cb');
      c.globalAlpha = clamp(this.scar * 2);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }
  }
}
