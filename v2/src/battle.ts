import { clamp, random } from '../../src/math.ts';
import { distance, fields, nearest, nextWave, pt, schedule, troops } from './field.ts';
import type { Point, Troop } from './field.ts';
import { blank } from './records.ts';
import type { Perks } from './records.ts';

export const tick = 1 / 60;
export const lives = 20;
export const kinds = ['tower', 'company', 'keep', 'bell'] as const;
export type Post = (typeof kinds)[number];
export type Order = 'hero' | 'aid' | 'slide' | 'rally';
export type Mode = 'plan' | 'active' | 'won' | 'lost';
export type Priority = 'first' | 'strong';
type Stats = {
  name: string;
  short: string;
  detail: string;
  price: number[];
  range: number[];
  damage: number[];
  period: number[];
};
export const buildings: Record<Post, Stats> = {
  tower: {
    name: 'Kula',
    short: 'Brz napad',
    detail: 'Brzo pogađa po jednog protivnika.',
    price: [70, 95, 150],
    range: [190, 214, 238],
    damage: [23, 40, 63],
    period: [0.75, 0.68, 0.59],
  },
  company: {
    name: 'Četa',
    short: 'Zadržava',
    detail: 'Borci izlaze na put i zadržavaju protivnike. Mjesto okupljanja možeš pomjeriti.',
    price: [80, 105, 140],
    range: [185, 210, 244],
    damage: [13, 20, 28],
    period: [0.98, 0.88, 0.8],
  },
  keep: {
    name: 'Gradina',
    short: 'Po grupi',
    detail: 'Udarcem u zemlju pogađa cijelu grupu.',
    price: [115, 145, 195],
    range: [179, 206, 226],
    damage: [47, 79, 115],
    period: [2.32, 2.08, 1.87],
  },
  bell: {
    name: 'Zvonik',
    short: 'Usporava',
    detail: 'Zvuk zvona usporava i slabi sve protivnike u dometu.',
    price: [95, 110, 165],
    range: [147, 172, 191],
    damage: [7, 12, 19],
    period: [1.72, 1.59, 1.43],
  },
};
export const cooldowns = { aid: 24, slide: 32 };
export const slowRates = [0.34, 0.46, 0.55];
export const stats = (kind: Post, level: number, perks: Perks) => {
  const b = buildings[kind],
    i = level - 1;
  return {
    range: b.range[i],
    damage: Math.round(b.damage[i] * (kind === 'company' ? 1 : 1 + 0.06 * perks.stone)),
    period: b.period[i],
  };
};
export interface Base extends Point {
  specialization?: 1 | 2;
  index: number;
  kind: Post;
  level: number;
  spent: number;
  cd: number;
  kick: number;
  born: number;
  priority: Priority;
  flag: Point;
  hits: number;
}
interface Body extends Point {
  id: number;
  hp: number;
  max: number;
  swing: number;
  hurt: number;
  run: number;
  stride: number;
  faceX: number;
  faceY: number;
  rest: number;
  fighting: boolean;
}
export interface Enemy extends Body {
  kind: Troop;
  road: number;
  d: number;
  remaining: number;
  speed: number;
  lane: number;
  slow: number;
  strength: number;
  stun: number;
  inspired: boolean;
  wave: number;
  waiting: number;
  marked: number;
}
export interface Friend extends Body {
  role: 'hero' | 'ally' | 'reserve';
  base: Base | null;
  home: Point;
  foe: Enemy | null;
  slot: number;
  ready: number;
  expires: number;
  level: number;
  moving: boolean;
}
export interface Shot {
  from: Point;
  to: Point;
  enemy: Enemy | null;
  kind: 'tower' | 'keep' | 'slide';
  time: number;
  duration: number;
  damage: number;
  radius: number;
  source: Base | null;
}
interface Deployment {
  time: number;
  road: number;
  kind: Troop;
  wave: number;
}
export type Signal =
  | 'hit'
  | 'boom'
  | 'fall'
  | 'order'
  | 'hurt'
  | 'build'
  | 'sell'
  | 'start'
  | 'end'
  | 'ring'
  | 'swing'
  | 'ready'
  | 'revive'
  | 'boss'
  | 'upgrade'
  | 'alert';
export type Sink = (evt: Signal, point: Point, value: number) => void;
const zero = pt(0, 0);
function body(id: number, p: Point, hp: number): Body {
  return {
    x: p.x,
    y: p.y,
    id,
    hp,
    max: hp,
    swing: 0,
    hurt: 0,
    run: 0,
    stride: 0,
    faceX: 1,
    faceY: 0,
    rest: 0,
    fighting: false,
  };
}
// The articulated strike reaches contact 0.15 seconds into the gesture.
// Check the crossing, so a single attack can never hit on successive ticks.
const contact = 0.405 - 0.15;
function animate(b: Body, dt: number) {
  const before = b.swing;
  b.rest = Math.max(0, b.rest - dt);
  b.swing = Math.max(0, b.swing - dt);
  b.hurt = Math.max(0, b.hurt - dt);
  b.run *= Math.exp(-16 * dt);
  b.fighting = false;
  return before > contact && b.swing <= contact;
}
function face(b: Body, p: Point) {
  const len = distance(p, b);
  if (len < 0.1) return;
  b.faceX = (p.x - b.x) / len;
  b.faceY = (p.y - b.y) / len;
}
function walk(b: Body, p: Point) {
  const d = distance(b, p);
  if (!d) return;
  face(b, p);
  b.stride += d;
  b.x = p.x;
  b.y = p.y;
  b.run = 1;
}
function approach(b: Body, p: Point, speed: number, dt: number, stop = 0) {
  const d = distance(b, p);
  if (d <= stop + 0.2) return;
  const ease = clamp((d - stop) / 19, 0.32, 1);
  const step = Math.min(d - stop, speed * dt * ease) / d;
  walk(b, pt(b.x + (p.x - b.x) * step, b.y + (p.y - b.y) * step));
}

// Separate simulation time from presentation. The same orders work on a phone,
// while accelerated, and in deterministic no-browser campaign tests.
export class Battle {
  stage: number;
  field: (typeof fields)[number];
  endless: boolean;
  perks: Perks;
  mode: Mode = 'plan';
  cash: number;
  hp = lives;
  score = 0;
  kills = 0;
  wave = 0;
  cleared = 0;
  time = 0;
  countdown = 0;
  span = 1;
  flash = 0;
  powers = { aid: 0, slide: 0 };
  bases: (Base | null)[];
  enemies: Enemy[] = [];
  friends: Friend[] = [];
  shots: Shot[] = [];
  hero: Friend;
  future: Deployment[] = [];
  emit: Sink;
  #sequence = 0;
  #rand: ReturnType<typeof random>;
  #remainder = 0;
  constructor(stage = 0, perks: Perks = blank(), endless = false, emit: Sink = () => {}) {
    this.stage = stage;
    this.field = fields[stage];
    this.endless = endless;
    this.perks = { ...perks };
    this.emit = emit;
    this.cash = this.field.money + 25 * perks.coins;
    this.bases = this.field.sites.map(() => null);
    this.#rand = random(1876 + stage * 407);
    const point = nearest(this.field.roads, this.field.start);
    this.hero = this.addFriend('hero', point, point, 0, null);
    this.hero.faceX = -1;
  }
  protected stream() {
    return { seed: this.#rand.state(), sequence: this.#sequence };
  }
  protected restoreStream(seed: number, sequence: number) {
    this.#rand = random(seed);
    this.#sequence = sequence;
  }
  get over() {
    return this.mode === 'lost' || this.mode === 'won';
  }
  get stars() {
    return this.mode === 'won' ? 1 + Number(this.hp >= 14) + Number(this.hp === lives) : 0;
  }
  get last() {
    return !this.endless && this.wave >= this.field.waves.length;
  }
  get available() {
    return !this.over && !this.last && this.future.length === 0;
  }
  get reward() {
    return this.available && this.wave > 0 ? Math.ceil(this.countdown * 1.7) : 0;
  }
  get priceFactor() {
    return this.mode === 'plan' ? 1 : 0.7;
  }
  get boss() {
    return this.enemies.find((e) => e.kind === 'chief' && e.hp > 0);
  }
  get exit() {
    return this.field.roads[0].dots.at(-1)!;
  }
  get upcoming() {
    return this.last ? null : nextWave(this.stage, this.wave);
  }
  refund(base: Base) {
    return Math.round(base.spent * this.priceFactor);
  }
  cooldown(k: 'aid' | 'slide') {
    return cooldowns[k] * (1 - 0.1 * this.perks.time);
  }
  tap(point: Point) {
    return nearest(this.field.roads, point, 42);
  }
  call() {
    if (!this.available) return false;
    const next = this.upcoming!;
    const bonus = this.reward;
    this.cash += bonus;
    this.score += bonus * 4;
    this.mode = 'active';
    this.wave++;
    const events = schedule(next);
    this.future = events.map((event) => ({ ...event, time: this.time + 0.38 + event.time, wave: this.wave }));
    this.span = this.countdown = events.at(-1)!.time + 11.8 + Math.max(0, 3 - this.stage);
    this.emit('start', this.field.roads[events[0].road].dots[0], bonus);
    return true;
  }
  build(index: number, kind: Post) {
    return this.construct(index, kind, buildings[kind]?.price[0]);
  }
  protected construct(index: number, kind: Post, cost: number) {
    if (this.over || !this.field.sites[index] || this.bases[index] || !kinds.includes(kind)) return false;
    const site = this.field.sites[index];
    if (this.cash < cost) return false;
    this.cash -= cost;
    const base: Base = {
      ...site,
      index,
      kind,
      level: 1,
      spent: cost,
      cd: 0,
      kick: 0,
      born: this.time,
      priority: 'first',
      flag: this.tap(site),
      hits: 0,
    };
    this.bases[index] = base;
    if (kind === 'company') this.muster(base);
    this.emit('build', base, -cost);
    return true;
  }
  upgrade(index: number) {
    const base = this.bases[index];
    return base ? this.improve(index, buildings[base.kind].price[base.level]) : false;
  }
  protected improve(index: number, cost: number) {
    const b = this.bases[index];
    if (!b || this.over || b.level >= 3) return false;
    if (cost > this.cash) return false;
    this.cash -= cost;
    b.spent += cost;
    b.level++;
    b.born = this.time;
    b.cd = 0;
    if (b.kind === 'company') this.muster(b);
    this.emit('upgrade', b, -cost);
    return true;
  }
  sell(index: number) {
    const b = this.bases[index];
    if (!b || this.over) return false;
    const amount = this.refund(b);
    this.cash += amount;
    this.bases[index] = null;
    this.friends = this.friends.filter((s) => s.base !== b);
    this.emit('sell', b, amount);
    return true;
  }
  order(command: Order, p: Point, index = -1) {
    if (this.over) return false;
    const aim = this.tap(p);
    if (command === 'rally') {
      const base = this.bases[index];
      if (!base || base.kind !== 'company' || distance(base, aim) > stats(base.kind, base.level, this.perks).range)
        return false;
      base.flag = aim;
      for (const a of this.friends)
        if (a.base === base) this.direct(a, this.formation(aim, a.slot, base.level + 1));
    } else if (command === 'hero') {
      if (this.hero.hp <= 0) return false;
      this.direct(this.hero, aim);
    } else {
      if (this.mode !== 'active' || this.powers[command] > 0) return false;
      this.powers[command] = this.cooldown(command);
      if (command === 'aid') {
        for (let i = 0; i < 3; i++) {
          const home = this.formation(aim, i, 3);
          const a = this.addFriend('reserve', pt(aim.x - 30 + i * 20, aim.y + 30), home, i, null);
          a.expires = this.time + 13;
        }
      } else {
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.5;
          const to = i === 0 ? aim : pt(aim.x + Math.cos(a) * 48, aim.y + Math.sin(a) * 48);
          this.shots.push({
            kind: 'slide',
            from: pt(to.x + 33, to.y - 22),
            to,
            enemy: null,
            time: 0,
            duration: 0.33 + i * 0.115,
            damage: (i === 0 ? 110 : 32) + this.stage * 5,
            radius: i === 0 ? 108 : 82,
            source: null,
          });
        }
      }
    }
    this.emit('order', aim, command === 'slide' ? 108 : command === 'aid' ? 55 : 29);
    return true;
  }
  private direct(a: Friend, p: Point) {
    a.home = p;
    a.foe = null;
    a.moving = true;
    a.swing = 0;
  }
  private formation(spot: Point, i: number, n: number) {
    const anchor = this.tap(spot),
      road = this.field.roads[anchor.road];
    return road.at(anchor.d + (i - (n - 1) / 2) * 25, i % 2 ? 10 : -10);
  }
  private soldierHP(role: Friend['role'], level: number) {
    return Math.round(
      (role === 'hero' ? 250 + this.stage * 42 : role === 'reserve' ? 108 + this.stage * 14 : 75 + level * 31) *
        (1 + this.perks.hearts * 0.2),
    );
  }
  private addFriend(role: Friend['role'], at: Point, home: Point, slot: number, base: Base | null) {
    const level = base?.level ?? 1;
    const a: Friend = {
      ...body(++this.#sequence, at, this.soldierHP(role, level)),
      role,
      base,
      slot,
      home,
      foe: null,
      level,
      expires: Infinity,
      ready: 0,
      moving: true,
    };
    this.friends.push(a);
    return a;
  }
  private muster(b: Base) {
    for (let slot = 0; slot <= b.level; slot++) {
      const home = this.formation(b.flag, slot, b.level + 1);
      const existing = this.friends.find((f) => f.base === b && f.slot === slot);
      if (existing) {
        existing.level = b.level;
        existing.hp = existing.max = this.soldierHP('ally', b.level);
        existing.ready = 0;
        existing.home = home;
      } else this.addFriend('ally', b, home, slot, b);
    }
  }

  protected spawn(event: Deployment) {
    const { kind, road, wave } = event,
      route = this.field.roads[road],
      spec = troops[kind];
    const beyond = Math.max(0, wave - this.field.waves.length);
    const scale = (1 + [0, 0.36, 0.72, 0.8][this.stage] + (wave - 1) * 0.095) * (1 + 0.17 * beyond) ** 1.58;
    const lane = (this.#rand() - 0.5) * 21;
    const b = body(++this.#sequence, route.at(0, lane), Math.round(spec.hp * scale));
    const e: Enemy = {
      ...b,
      kind,
      road,
      wave,
      lane,
      d: 0,
      speed: spec.speed * (0.96 + 0.08 * this.#rand()),
      remaining: route.length,
      slow: 0,
      strength: 0,
      stun: 0,
      waiting: 0,
      inspired: false,
      marked: 0,
    };
    this.enemies.push(e);
    if (kind === 'chief') this.emit('boss', e, 0);
  }
  protected damage(e: Enemy, amount: number, base: Base | null = null) {
    if (e.hp <= 0) return;
    if (e.kind === 'guard' && base?.kind === 'tower') amount = Math.round(amount * 0.64);
    if (base) base.hits += Math.min(amount, e.hp);
    e.hp -= amount;
    e.hurt = 0.15;
    if (e.hp <= 0) {
      const loot = troops[e.kind].reward;
      this.kills++;
      this.cash += loot;
      this.score += loot * 5;
      this.emit('fall', e, loot);
    }
  }
  protected moveFriend(a: Friend, dt: number) {
    if (a.expires <= this.time) return;
    if (a.hp <= 0) {
      if (a.ready > this.time) return;
      const start = a.base ?? a.home;
      a.x = start.x;
      a.y = start.y;
      a.hp = a.max;
      a.moving = true;
      a.rest = 0;
      this.emit('revive', a, a.role === 'hero' ? 1 : 0);
    }
    const strike = animate(a, dt);
    const hero = a.role === 'hero';
    const speed = hero ? 235 : 155;
    if (a.moving) {
      approach(a, a.home, speed, dt);
      if (distance(a, a.home) > 6) return;
      a.moving = false;
      a.faceX = -1;
      a.faceY = 0;
    }
    const radius = hero ? 96 : 70;
    if (a.foe && (a.foe.hp <= 0 || distance(a.home, a.foe) > radius + 18)) a.foe = null;
    if (!a.foe) {
      let best = Infinity;
      for (const e of this.enemies) {
        if (e.hp <= 0 || distance(a.home, e) > radius) continue;
        const busy = this.friends.some((other) => other !== a && other.foe === e);
        const rank = (busy ? 100 : 0) + distance(a, e) + 0.013 * e.remaining;
        if (rank < best) {
          best = rank;
          a.foe = e;
        }
      }
    }
    const e = a.foe;
    if (!e) {
      approach(a, a.home, speed * 0.74, dt, 2);
      if (distance(a, a.home) < 3) {
        a.faceX = -1;
        a.faceY = 0;
      }
      if (a.rest <= 0) a.hp = Math.min(a.max, a.hp + a.max * dt * 0.064);
      return;
    }
    const reach = e.kind === 'horse' || e.kind === 'chief' ? 25 : 20;
    if (distance(a, e) > reach + 2) {
      approach(a, e, speed, dt, reach);
      return;
    }
    face(a, e);
    a.fighting = true;
    const troop = buildings.company;
    if (strike) {
      this.damage(
        e,
        hero ? 39 + this.stage * 6 : a.base ? troop.damage[a.level - 1] : 20 + this.stage * 3,
        a.base,
      );
      this.emit('swing', e, hero ? 1 : 0);
    }
    if (a.rest <= 0) {
      a.rest = hero ? 0.67 : a.base ? troop.period[a.level - 1] : 0.8;
      a.swing = 0.405;
    }
  }
  private moveEnemy(e: Enemy, dt: number, standards: Enemy[]) {
    if (e.hp <= 0) return;
    const strike = animate(e, dt);
    e.stun = Math.max(0, e.stun - dt);
    e.slow = Math.max(0, e.slow - dt);
    if (!e.slow) e.strength = 0;
    if (e.stun > 0) return;
    e.inspired = standards.some((s) => s !== e && s.hp > 0 && distance(s, e) < 108);
    const chief = e.kind === 'chief';
    const target = this.friends.find((a) => a.hp > 0 && a.fighting && a.foe === e);
    if (target) {
      e.fighting = true;
      face(e, target);
      if (e.rest <= 0) {
        e.rest = chief ? 0.88 : 1.12;
        e.swing = 0.405;
      }
      if (strike) {
        target.hp -= Math.round(troops[e.kind].hit * (1 + this.stage * 0.12));
        target.hurt = 0.18;
        if (target.hp <= 0) {
          target.ready = this.time + (target.role === 'hero' ? 10 : 6);
          target.foe = null;
          target.fighting = false;
          if (target.role === 'reserve') target.expires = 0;
          this.emit('hurt', target, target.role === 'hero' ? 1 : 0);
        }
      }
      // The commander can force his way out of a prolonged encirclement.
      e.waiting += dt;
      if (!chief || e.waiting < 2.25) return;
    } else e.waiting = 0;
    const speed = e.speed * (1 - e.strength * (chief ? 0.45 : 1)) * (e.inspired ? 1.21 : 1);
    e.d += speed * dt;
    const route = this.field.roads[e.road];
    e.remaining = route.length - e.d;
    walk(e, route.at(e.d, e.lane));
    if (e.remaining <= 0) {
      e.hp = 0;
      const cost = troops[e.kind].cost;
      this.hp = Math.max(0, this.hp - cost);
      this.flash = 0.44;
      this.emit('alert', e, -cost);
    }
  }
  protected fire(b: Base, dt: number) {
    b.kick = Math.max(0, b.kick - dt);
    if (b.kind === 'company') return;
    b.cd = Math.max(0, b.cd - dt);
    if (b.cd > 0) return;
    const { range, damage, period } = stats(b.kind, b.level, this.perks);
    let target: Enemy | null = null;
    let rank = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0 || distance(e, b) > range) continue;
      if (b.kind === 'bell') {
        e.slow = period + 0.4;
        e.strength = Math.max(e.strength, slowRates[b.level - 1]);
        this.damage(e, damage, b);
        target = e;
      } else {
        if (b.kind === 'tower' && e.hp <= e.marked) continue;
        const weight = b.priority === 'strong' ? -(e.hp - e.marked) : e.remaining;
        if (weight < rank) {
          target = e;
          rank = weight;
        }
      }
    }
    if (!target) return;
    b.cd = period;
    b.kick = 0.26;
    if (b.kind === 'bell') {
      this.emit('ring', b, range);
      return;
    }
    const tower = b.kind === 'tower';
    const duration = tower ? 0.1 + distance(b, target) / 1780 : 0.43 + distance(b, target) / 1410;
    const lead = target.fighting || target.stun > 0 ? 0 : duration * target.speed * (1 - target.strength);
    const to = this.field.roads[target.road].at(target.d + lead, target.lane);
    if (tower) target.marked += damage;
    this.shots.push({
      from: b,
      to,
      enemy: tower ? target : null,
      kind: b.kind,
      time: 0,
      duration,
      damage,
      radius: tower ? 0 : 60 + b.level * 7,
      source: b,
    });
  }
  protected impact(shot: Shot) {
    const e = shot.enemy;
    if (e) {
      e.marked -= shot.damage;
      if (e.hp > 0) {
        this.damage(e, shot.damage, shot.source);
        this.emit('hit', e, 0);
      }
    } else {
      const slide = shot.kind === 'slide';
      for (const enemy of this.enemies) {
        if (distance(enemy, shot.to) > shot.radius) continue;
        this.damage(enemy, shot.damage, shot.source);
        if (slide) enemy.stun = Math.max(enemy.stun, enemy.kind === 'chief' ? 0.08 : 0.36);
      }
      this.emit('boom', shot.to, shot.radius);
    }
  }
  frame(seconds: number) {
    this.#remainder += clamp(seconds, 0, 0.25);
    while (this.#remainder >= tick) {
      this.step();
      this.#remainder -= tick;
    }
  }
  step() {
    if (this.over) return;
    this.time += tick;
    this.flash = Math.max(0, this.flash - tick);
    if (this.mode === 'active') {
      if (!this.last) {
        this.countdown = Math.max(0, this.countdown - tick);
        if (this.countdown === 0) this.call();
      }
      while (this.future.length && this.future[0].time <= this.time) this.spawn(this.future.shift()!);
      for (const k of ['aid', 'slide'] as const) {
        if (this.powers[k] <= 0) continue;
        this.powers[k] = Math.max(0, this.powers[k] - tick);
        if (this.powers[k] === 0) this.emit('ready', zero, k === 'aid' ? 0 : 1);
      }
    }
    this.friends = this.friends.filter((a) => a.expires > this.time);
    for (const a of this.friends) this.moveFriend(a, tick);
    if (this.mode === 'plan') return;
    for (const b of this.bases) if (b) this.fire(b, tick);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      shot.time += tick;
      if (shot.time < shot.duration) continue;
      this.impact(shot);
      this.shots.splice(i, 1);
    }
    const standards = this.enemies.filter((e) => e.kind === 'standard');
    for (const e of this.enemies) {
      this.moveEnemy(e, tick, standards);
      if (this.hp <= 0) break;
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    if (this.hp <= 0) {
      this.mode = 'lost';
      this.emit('end', this.exit, 0);
      return;
    }
    if (!this.future.length && !this.enemies.length) this.countdown = Math.min(this.countdown, 4.5);
    this.cleared = (this.enemies[0]?.wave ?? this.future[0]?.wave ?? this.wave + 1) - 1;
    if (this.last && !this.future.length && !this.enemies.length) {
      this.mode = 'won';
      this.score += this.hp * 45;
      this.emit('end', this.exit, this.stars);
    }
  }
}
