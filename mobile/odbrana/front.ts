import {
  Battle,
  stats,
  slowRates,
  tick,
  type Base,
  type Enemy,
  type Friend,
  type Shot,
  type Sink,
} from '../../v2/src/battle.ts';
import { blank, type Perks } from '../../v2/src/records.ts';
import { distance, nearest, pt, type Group, type Point, type Troop, type Wave } from '../../v2/src/field.ts';
import { vowOf } from './vows.ts';
import { maps, weekly, type Stage } from './campaign.ts';
import { designs, heroes } from './arsenal.ts';

type Signal = { kind: 'rally' | 'barrage'; until: number; target: Point };
type Captain = Enemy & { signal?: Signal; orders?: number; stopped?: number };

export interface Loadout {
  // Only new touch campaigns opt in. Older tapes and the desktop ruleset
  // must replay without extra orders changing their outcome.
  signals?: boolean;
  id: number;
  hero: number;
  school: number;
  perks: Perks;
  mode: 'story' | 'weekly' | 'endless' | 'valor';
  week: number;
}
export function basic(id = 0): Loadout {
  return { id, hero: 0, school: 0, perks: blank(), mode: 'story', week: 0 };
}
export function trial(week: number): Loadout {
  const { id, hero } = weekly(week);
  return {
    ...basic(id),
    mode: 'weekly',
    week,
    hero,
    school: 2,
    perks: { coins: 1, hearts: 1, time: 1, stone: 1 },
  };
}
export type Command =
  | 'place'
  | 'raise'
  | 'remove'
  | 'send'
  | 'target'
  | 'rally'
  | 'hero'
  | 'aid'
  | 'slide'
  | 'skill';
export type Move = [number, Command, number, number, number];
export interface Tape {
  version: 1;
  config: Loadout;
  at: number;
  moves: Move[];
}
export interface Burst {
  from: Point;
  to: Point;
  t: number;
  kind: 'heal' | 'falcon' | 'aura' | 'coin' | 'frost' | 'vanish';
  life: number;
}
export type Fort = Base & { variant: number; fork: number };
type Spawn = { kind: Troop; wave: number; time: number; road: number };
const allowed: Command[] = [
  'place',
  'raise',
  'remove',
  'send',
  'target',
  'rally',
  'hero',
  'aid',
  'slide',
  'skill',
];
const clone = (p: Point) => pt(p.x, p.y);
export class Front extends Battle {
  declare field: Stage;
  declare bases: (Fort | null)[];
  config: Loadout;
  limit = -1;
  clock = 0;
  moves: Move[] = [];
  bursts: Burst[] = [];
  skill = 0;
  rush = 0;
  bossTimer = 0;
  bossPhase = 0;
  bossVeil = false;
  private pending = 0;
  private clearedWaves = 0;
  private planCursor = 0;
  private replaying = false;
  constructor(config: Loadout, sink: Sink = () => {}) {
    const area = maps[config.id];
    if (!area || !heroes[config.hero]) throw Error('Unknown expedition');
    super(Math.min(3, Math.floor(config.id / 7)), config.perks, config.mode === 'endless', sink);
    this.config = { ...config, perks: { ...config.perks } };
    this.field = area;
    this.hp = this.maxHearts;
    if (config.mode === 'weekly') this.limit = weekly(config.week).banned;
    this.cash = area.money + 25 * this.perks.coins;
    this.bases = area.sites.map(() => null);
    const p = nearest(area.roads, area.start);
    Object.assign(this.hero, p, { home: clone(p), moving: false });
    this.hero.max = Math.round(this.hero.max * [1.15, 1, 1.26, 0.98][config.hero]);
    this.hero.hp = this.hero.max;
  }
  get upcoming(): Wave | null {
    if (this.last) return null;
    if (this.wave < this.field.waves.length) return this.field.waves[this.wave];
    const groups: Group[] = [];
    const kinds: Troop[] = ['guard', 'scout', 'line', 'horse', 'standard', 'horse', 'line'];
    for (let i = 0; i < this.field.roads.length; i++)
      for (let j = 0; j < 5; j++) {
        const type = kinds[(this.wave * 3 + j + i) % 7];
        groups.push([i, type, type === 'standard' ? 1 : 3, 0.72, j * 0.28]);
      }
    if ((this.wave + 1 - this.field.waves.length) % 4 === 0) groups.push([0, 'chief', 1]);
    return { title: 'Straža', groups };
  }
  get reward() {
    return super.reward * (this.config.school === 2 ? 2 : 1);
  }
  cooldown(k: 'aid' | 'slide') {
    return super.cooldown(k) * (this.config.school === 2 ? 0.8 : 1);
  }
  get multiplier() {
    const n = this.field.id;
    if (this.field.size) return this.field.size.strength;
    return n < 30 ? 0.85 + 0.078 * n + (n > 11 ? 0.28 : 0) : [1.86, 2.46, 3.18, 2.18, 2.84, 3.16][n - 30];
  }
  get enemyTime() {
    return this.time - this.planCursor;
  }
  private visual(kind: Burst['kind'], p: Point, q = p, life = 0.55) {
    if (!this.replaying) this.bursts.push({ kind, from: clone(p), to: clone(q), t: this.time, life });
  }
  cost(type: number, level = 0) {
    return (
      designs[type].cost[level] +
      (level === 0 && this.field.weather === 'frost' ? 10 : 0) -
      (level === 1 && !this.config.school ? 20 : 0)
    );
  }
  get vow() {
    return this.config.mode === 'valor' ? vowOf(this.config.id) : -1;
  }
  get maxHearts() {
    return this.vow === 5 ? 10 : 20;
  }
  get levelCap() {
    return this.vow === 3 ? 2 : 3;
  }
  restricted(op: Command) {
    return (this.vow === 2 && op === 'aid') || (this.vow === 4 && op === 'slide');
  }
  limited(type: number) {
    if (this.vow === 0 && this.bases.filter(Boolean).length >= 4) return true;
    return (
      type === this.limit || ((type === 7 || this.vow === 1) && this.bases.some((b) => b?.variant === type))
    );
  }
  private place(index: number, v: number) {
    const design = designs[v];
    if (!design || this.limited(v) || !this.field.sites[index]) return false;
    const cost = this.cost(v);
    if (this.cash < cost) return false;
    // Let the original core create and link the squad. New support structures
    // have no squad of their own, even when they use a camp foundation.
    const kind = v === 7 ? 'bell' : design.shape;
    if (!this.construct(index, kind, cost)) return false;
    const b = this.bases[index] as Fort;
    Object.assign(b, {
      variant: v,
      fork: -1,
      spent: cost,
      priority: v === 4 ? 'strong' : 'first',
      cd: v === 7 ? 5 : 0,
    });
    return true;
  }
  private promote(b: Fort, fork: number) {
    if (b.level >= this.levelCap || (fork !== 0 && !(b.level === 2 && fork === 1))) return false;
    const cost = this.cost(b.variant, b.level);
    if (cost > this.cash) return false;
    if (!this.improve(b.index, cost)) return false;
    if (b.level === 3) {
      b.fork = fork;
      if (b.variant === 1 && fork === 0)
        for (const f of this.friends)
          if (f.base === b) {
            f.max *= 2;
            f.hp = f.max;
          }
    }
    if (b.variant === 7) b.cd = 4;
    return true;
  }
  // This is the only input surface used by touch controls, checkpoints and the
  // score verifier. Quantising inputs before applying them makes replay exact.
  act(op: Command, a = 0, b = 0, c = 0) {
    if (
      this.over ||
      (!this.endless && this.moves.length >= 1500) ||
      this.restricted(op) ||
      !allowed.includes(op)
    )
      return false;
    a = Math.round(a);
    b = Math.round(b);
    c = Math.round(c);
    if (![a, b, c].every((n) => Number.isSafeInteger(n) && n >= -1 && n <= (this.field.size?.width ?? 1000))) return false;
    const base = this.bases[a];
    let ok = false;
    switch (op) {
      case 'place':
        ok = this.place(a, b);
        break;
      case 'raise':
        ok = !!base && this.promote(base, b);
        break;
      case 'remove':
        ok = this.sell(a);
        break;
      case 'send':
        if (this.mode === 'plan') {
          this.time = this.planCursor = 0;
          for (const pad of this.bases) if (pad) pad.born = -1;
        }
        ok = this.call();
        break;
      case 'skill':
        ok = this.activate();
        break;
      case 'target':
        if (base && [0, 2, 4].includes(base.variant)) {
          base.priority = base.priority === 'first' ? 'strong' : 'first';
          ok = true;
        }
        break;
      case 'hero':
      case 'aid':
      case 'slide':
      case 'rally':
        if (b > (this.field.size?.height ?? 600) || a < 0 || b < 0) return false;
        ok = this.order(op, pt(a, b), c);
        if (ok && this.mode === 'plan') {
          for (const f of this.friends)
            if (op === 'hero' ? f === this.hero : op === 'rally' && f.base?.index === c) {
              f.x = f.home.x;
              f.y = f.home.y;
              f.moving = false;
            }
        }
        break;
    }
    if (ok && !this.endless) {
      // Store just the arguments used by this order. Equivalent touches must
      // produce the same recording, whether a site was previously selected or not.
      if (op === 'skill' || op === 'send') a = 0;
      if (op === 'skill' || op === 'send' || op === 'remove' || op === 'target') b = 0;
      if (op !== 'rally') c = 0;
      this.moves.push([this.clock, op, a, b, c]);
    }
    return ok;
  }
  activate() {
    if (this.skill > 0 || this.mode !== 'active' || this.hero.hp <= 0) return false;
    const id = this.config.hero;
    this.skill = heroes[id].wait * (this.config.school === 2 ? 0.8 : 1);
    if (id === 0) this.rush = 7;
    if (id <= 1) {
      for (const f of this.friends) {
        if (id === 1 && f.hp <= 0) f.ready = this.time;
        if (f.hp > 0) {
          f.hp = Math.min(f.max, f.hp + f.max * (id ? 0.68 : 0.38));
          this.visual('heal', f);
        }
      }
      if (id === 1) this.hp = Math.min(this.maxHearts, this.hp + 2);
    } else if (id === 2) {
      for (const e of this.enemies) {
        e.stun = Math.max(e.stun, e.kind === 'chief' ? 1.6 : 3);
        this.visual('frost', e, e, 1.6);
      }
    } else {
      for (const e of [...this.enemies].sort((a, b) => b.hp - a.hp).slice(0, 7)) {
        this.visual('falcon', this.hero, e);
        this.damage(e, 140);
      }
    }
    this.emit('ring', this.hero, 127);
    return true;
  }
  protected spawn(event: Spawn) {
    super.spawn(event);
    const e = this.enemies.at(-1)!,
      boss = e.kind === 'chief';
    const rate = 1 + [0, 0.36, 0.72, 0.8][this.stage] + (e.wave - 1) * 0.095;
    e.max = Math.max(
      1,
      Math.round(((e.max * (this.multiplier + (e.wave - 1) * 0.095)) / rate) * (boss ? 0.82 : 1)),
    );
    e.hp = e.max;
    if (this.vow !== -1) e.speed *= 1.12;
    if (this.field.weather === 'wind' && e.kind === 'horse') e.speed *= 0.82;
    if (this.field.weather === 'rain') e.speed *= 0.91;
    if (boss) {
      this.bossPhase = 0;
      this.bossTimer = this.time + 3.7;
      this.bossVeil = false;
    }
  }
  protected moveFriend(f: Friend, dt: number) {
    const advanced = f.base && (f.base as Fort).fork === 1;
    super.moveFriend(f, dt * (this.rush > 0 ? 1.35 : 1) * (advanced ? 1.4 : 1));
  }
  private lit(p: Point) {
    return this.bases.some((b) => b?.variant === 3 && distance(p, b) < 215 + b.level * 23);
  }
  radius(type: number, level: number, at: Point, fork = -1) {
    let reach =
      type < 4 ? stats(designs[type].shape, level, this.perks).range : designs[type].range + 14 * (level - 1);
    if ((type === 0 && fork === 1) || (type === 3 && fork === 0) || (type === 4 && fork === 1)) reach += 64;
    const weather = this.field.weather;
    if (![1, 3, 5, 6, 7].includes(type) && !this.lit(at))
      reach *= weather === 'night' ? 0.8 : weather === 'mist' ? 0.85 : 1;
    return reach;
  }
  protected damage(e: Enemy, amount: number, b: Base | null = null) {
    const v = (b as Fort | null)?.variant;
    if (e.kind === 'chief') {
      const role = this.field.boss;
      if (this.bossVeil && b && v !== 3 && !this.lit(b)) return;
      if ((role === 'ram' || role === 'marshal') && e.hp > e.max / 2) amount *= 0.68;
    }
    if (v === 4 && e.kind === 'guard') amount /= 0.64;
    super.damage(e, Math.round(amount), b);
  }
  private allies(b: Fort, reach: number) {
    for (const f of this.friends) {
      if (distance(f, b) > reach) continue;
      if (f.hp <= 0) {
        if (b.fork === 0) f.ready -= 1.35;
        continue;
      }
      const before = f.hp;
      const power = (this.field.weather === 'heat' ? 2 : 1) * (b.fork === 1 ? 2 : 1);
      f.hp = Math.min(f.max, f.hp + (12 + b.level * 10) * power);
      if (before < f.hp) {
        this.visual('heal', f);
        b.hits += f.hp - before;
      }
    }
  }
  protected fire(b: Fort, dt: number) {
    if (b.variant === 1) return super.fire(b, dt);
    b.kick = Math.max(0, b.kick - dt);
    b.cd = Math.max(0, b.cd - dt);
    if (b.cd > 0) return;
    const type = b.variant,
      level = b.level,
      i = level - 1,
      fork = b.fork;
    const reach = this.radius(type, level, b, fork);
    if (type === 5) {
      this.allies(b, reach);
      b.cd = 2.4 - i * 0.3;
      return;
    }
    if (type === 6) {
      b.cd = 2;
      this.visual('aura', b);
      return;
    }
    if (type === 7) {
      // No passive income in planning or between waves.
      if (!this.enemies.some((e) => e.hp > 0)) return;
      const amount = 14 + level * 6;
      b.cd = fork === 0 ? 5.5 : 10 - i * 0.9;
      this.cash += amount;
      b.hits += amount;
      this.emit('fall', b, amount);
      this.visual('coin', b);
      if (fork === 1) {
        const count = this.friends.filter((f) => f.role === 'reserve' && f.expires > this.time).length;
        if (count < 6) {
          const previous = this.powers.aid;
          this.powers.aid = 0;
          this.order('aid', b.flag);
          this.powers.aid = previous;
        }
      }
      return;
    }
    const enemies = this.enemies.filter((e) => e.hp > 0 && distance(e, b) <= reach);
    if (!enemies.length) return;
    const st = stats(b.kind, level, this.perks);
    let damage = st.damage,
      period = st.period;
    let buff = 0,
      heat = 0;
    for (const forge of this.bases) {
      if (!forge || forge.variant !== 6 || distance(forge, b) > this.radius(6, forge.level, forge)) continue;
      buff = Math.max(buff, 0.11 * forge.level + (forge.fork === 0 ? 0.12 : 0));
      if (forge.fork === 1) heat = 0.32;
    }
    if (type === 4) {
      damage = [74, 127, 176][i] * (fork === 1 ? 2 : 1) * (1 + 0.06 * this.perks.stone);
      period = 1.54;
    }
    if (type === 3) {
      for (const e of enemies) {
        e.slow = period + 0.48;
        e.strength = Math.max(e.strength, slowRates[i]);
        this.damage(e, damage * (fork === 1 ? 3 : 1), b);
      }
      b.cd = period;
      b.kick = 0.26;
      this.emit('ring', b, reach);
      return;
    }
    if (type === 0) {
      if (fork === 0) period *= 0.5;
      if (fork === 1) damage *= 2;
    }
    if (type === 2 && fork === 1) damage *= 1.26;
    period *= 1 - buff;
    damage = Math.round(damage * (1 + heat));
    const targets = enemies.filter(
      (e) => (type === 2 || e.hp > e.marked) && !(e.kind === 'chief' && this.bossVeil && !this.lit(b)),
    );
    targets.sort((l, r) =>
      b.priority === 'first' ? l.remaining - r.remaining : r.hp - r.marked - l.hp + l.marked,
    );
    if (!targets.length) return;
    b.cd = period;
    b.kick = 0.26;
    for (const e of targets.slice(0, type === 4 && fork === 0 ? 2 : 1)) {
      if (type === 4) {
        this.visual('falcon', b, e, 0.38);
        this.damage(e, damage, b);
        this.emit('hit', e, 0);
        continue;
      }
      const direct = type === 0,
        duration = direct ? 0.1 + distance(b, e) / 1780 : 0.43 + distance(b, e) / 1410;
      const lead = e.fighting || e.stun ? 0 : duration * e.speed * (1 - e.strength);
      if (direct) e.marked += damage;
      this.shots.push({
        from: b,
        to: this.field.roads[e.road].at(e.d + lead, e.lane),
        enemy: direct ? e : null,
        kind: direct ? 'tower' : 'keep',
        time: 0,
        duration,
        damage,
        radius: direct ? 0 : 60 + level * 7 + (fork === 1 ? 39 : 0),
        source: b,
      });
    }
  }
  get signal() {
    return (this.boss as Captain | undefined)?.signal;
  }
  get interrupted() {
    return ((this.boss as Captain | undefined)?.stopped ?? 0) > this.time;
  }
  private stopOrder(e: Captain) {
    delete e.signal;
    e.stopped = this.time + 1.4;
    e.stun = Math.max(e.stun, 1.4);
    this.emit('ring', e, 110);
  }
  private issueOrder(e: Captain) {
    if (e.signal) {
      if (this.hero.hp > 0 && distance(this.hero, e) < 60) return this.stopOrder(e);
      const { kind, target, until } = e.signal;
      if (this.time < until) {
        e.stun = Math.max(e.stun, 2 * tick);
        return;
      }
      delete e.signal;
      if (kind === 'barrage') {
        for (const fort of this.bases) if (fort && distance(fort, target) <= 96) fort.cd += 2;
        this.emit('boom', target, 96);
      } else {
        for (const q of this.enemies) {
          if (q === e || q.hp <= 0 || distance(q, e) > 146) continue;
          q.slow = q.strength = 0;
          q.hp = Math.min(q.max, q.hp + q.max * 0.16);
        }
        this.emit('ring', e, 146);
      }
      return;
    }
    const orders = e.orders ?? 0;
    if (orders >= 2 || e.hp * 3 > e.max * (2 - orders) || this.interrupted) return;
    const firstRally = ['banner', 'drummer', 'rider'].includes(this.field.boss ?? '');
    const fort = this.bases.reduce<Fort | null>((best, b) => b && (!best || b.hits > best.hits) ? b : best, null);
    const aim = (orders === 0) === firstRally ? null : fort;
    e.orders = orders + 1;
    e.signal = { kind: aim ? 'barrage' : 'rally', until: this.time + 2.5, target: clone(aim ?? e) };
    this.emit('boss', e, 0);
  }
  protected impact(s: Shot) {
    if (s.kind === 'slide') {
      const e = this.boss as Captain | undefined;
      if (e?.signal && distance(e, s.to) <= s.radius) this.stopOrder(e);
    }
    super.impact(s);
    if (s.kind === 'keep' && (s.source as Fort)?.fork === 0)
      for (const e of this.enemies) if (distance(e, s.to) < s.radius) e.stun = Math.max(e.stun, 0.93);
  }
  private chief(e: Enemy) {
    if (this.config.signals && this.config.mode !== 'weekly') this.issueOrder(e);
    const role = this.field.boss ?? 'ram';
    if (role === 'banner' && this.enemies.some((q) => q !== e && q.hp > 0 && distance(e, q) < 140))
      e.hp = Math.min(e.max, e.hp + tick * 28);
    if (role === 'shade') {
      const hide = this.time % 6.1 < 2.3 && !this.lit(e);
      if (hide !== this.bossVeil) this.visual('vanish', e);
      this.bossVeil = hide;
    }
    if (
      role === 'rider' &&
      this.bossPhase < 2 &&
      e.d >= (this.field.roads[e.road].length * (1 + this.bossPhase)) / 3
    ) {
      this.bossPhase++;
      e.speed *= 1.45;
      this.emit('ring', e, 82);
    }
    if (role === 'marshal' && e.hp <= e.max / 2 && !this.bossPhase) {
      this.bossPhase++;
      e.speed *= 1.5;
      this.emit('ring', e, 110);
    }
    if ((role === 'drummer' || role === 'marshal') && this.time >= this.bossTimer) {
      this.bossTimer = this.time + 6;
      for (let i = 0; i < 2; i++) {
        this.spawn({ time: this.time, road: e.road, kind: i ? 'line' : 'scout', wave: e.wave });
        const guard = this.enemies.at(-1)!;
        guard.d = Math.max(0, e.d - i * 35 - 16);
        Object.assign(guard, this.field.roads[e.road].at(guard.d, guard.lane));
        guard.remaining = this.field.roads[e.road].length - guard.d;
      }
      this.emit('boss', e, 0);
    }
  }
  step() {
    if (this.over) return;
    if (this.mode === 'plan') {
      this.planCursor += tick;
      this.time = this.planCursor;
      return;
    }
    this.clock++;
    this.skill = Math.max(0, this.skill - tick);
    this.rush = Math.max(0, this.rush - tick);
    const boss = this.boss;
    if (boss) this.chief(boss);
    else this.bossVeil = false;
    super.step();
    if (this.cleared > this.clearedWaves) {
      if (this.config.school === 1 && !this.over) this.hp = Math.min(this.maxHearts, this.hp + 1);
      this.clearedWaves = this.cleared;
    }
    if (this.bursts.length) this.bursts = this.bursts.filter((p) => this.time - p.t < p.life);
  }
  frame(dt: number, beforeLastStep?: () => void) {
    this.pending += Math.min(0.25, Math.max(0, dt));
    while (this.pending >= tick) {
      if (this.pending < 2 * tick) beforeLastStep?.();
      this.step();
      this.pending -= tick;
    }
    return this.pending / tick;
  }
  // Weekly scores must be replayable from the very first input. Endless
  // play is local and may last indefinitely, so keep only the current field.
  checkpoint(): Tape | Position {
    if (!this.endless) return this.snapshot();
    const {
      time,
      mode,
      clock,
      cash,
      hp,
      score,
      kills,
      wave,
      cleared,
      countdown,
      span,
      flash,
      powers,
      skill,
      rush,
      bossTimer,
      bossPhase,
      bossVeil,
    } = this;
    return {
      version: 2,
      config: this.config,
      stream: this.stream(),
      state: {
        time,
        mode,
        clock,
        cash,
        hp,
        score,
        kills,
        wave,
        cleared,
        countdown,
        span,
        flash,
        powers,
        skill,
        rush,
        bossTimer,
        bossPhase,
        bossVeil,
      },
      bases: this.bases,
      enemies: this.enemies,
      future: this.future,
      friends: this.friends.map(({ base, foe, expires, ...a }) => ({
        ...a,
        expires: Number.isFinite(expires) ? expires : null,
        base: base?.index ?? null,
        foe: foe?.id ?? null,
      })),
      shots: this.shots.map(({ source, enemy, from, ...v }) => ({
        ...v,
        from: clone(from),
        enemy,
        source: source && this.bases[source.index] === source ? source.index : source,
      })),
    };
  }
  static resume(save: Tape | Position, sink: Sink = () => {}) {
    if (save.version === 1) return this.replay(save, sink);
    if (
      save.version !== 2 ||
      save.config.mode !== 'endless' ||
      !['plan', 'active'].includes(save.state.mode) ||
      save.bases.length !== maps[save.config.id].sites.length ||
      !Number.isInteger(save.stream.seed) ||
      !Number.isSafeInteger(save.stream.sequence)
    )
      throw Error('Bad position');
    const b = new this(save.config, sink);
    b.restoreStream(save.stream.seed, save.stream.sequence);
    for (const key of persistentFields) {
      const v = save.state[key];
      if (key !== 'mode' && key !== 'powers' && !Number.isFinite(v) && typeof v !== 'boolean')
        throw Error('Bad counter');
      Object.assign(b, { [key]: v });
    }
    b.clearedWaves = b.cleared;
    b.planCursor = b.mode === 'plan' ? b.time : 0;
    b.bases = save.bases;
    b.enemies = save.enemies;
    b.future = save.future;
    const units = new Map(b.enemies.map((e) => [e.id, e]));
    b.friends = save.friends.map(({ base, foe, expires, ...a }) => ({
      ...a,
      base: base === null ? null : b.bases[base],
      foe: foe === null ? null : (units.get(foe) ?? null),
      expires: expires ?? Infinity,
    }));
    b.hero = b.friends.find((f) => f.role === 'hero')!;
    if (!b.hero || b.bases.some((v, i) => v && (!designs[v.variant] || v.index !== i)))
      throw Error('Bad company');
    // A shot can outlive its source or target. Keep such references detached
    // instead of attaching it to a replacement building on the same plot.
    b.shots = save.shots.map(({ source, enemy, ...v }) => ({
      ...v,
      source: typeof source === 'number' ? b.bases[source] : source,
      enemy: enemy ? (units.get(enemy.id) ?? enemy) : null,
    }));
    return b;
  }
  snapshot(): Tape {
    if (this.endless) throw Error('Use a field checkpoint for endless play');
    return { version: 1, config: this.config, at: this.clock, moves: this.moves.slice() };
  }
  static replay(tape: Tape, sink: Sink = () => {}) {
    if (
      tape?.version !== 1 ||
      !Number.isInteger(tape.at) ||
      tape.at < 0 ||
      tape.at > 108000 ||
      !Array.isArray(tape.moves) ||
      tape.moves.length > 1500
    )
      throw Error('Bad recording');
    const state = new this(tape.config);
    state.replaying = true;
    const advance = (until: number) => {
      if (!Number.isSafeInteger(until) || until < state.clock || until > tape.at) throw Error('Bad time');
      while (state.clock < until) {
        if (state.mode !== 'active') throw Error('Outside of battle');
        state.step();
      }
    };
    for (const m of tape.moves) {
      if (!Array.isArray(m) || m.length !== 5 || !m.slice(2).every(Number.isInteger)) throw Error('Bad action');
      advance(m[0]);
      if (!state.act(m[1], m[2], m[3], m[4])) throw Error('Impossible order');
    }
    advance(tape.at);
    state.replaying = false;
    state.emit = sink;
    return state;
  }
}

const persistentFields = [
  'time',
  'mode',
  'clock',
  'cash',
  'hp',
  'score',
  'kills',
  'wave',
  'cleared',
  'countdown',
  'span',
  'flash',
  'powers',
  'skill',
  'rush',
  'bossTimer',
  'bossPhase',
  'bossVeil',
] as const;
export type Position = {
  version: 2;
  config: Loadout;
  stream: { seed: number; sequence: number };
  state: Pick<Front, (typeof persistentFields)[number]>;
  bases: Front['bases'];
  enemies: Enemy[];
  future: Front['future'];
  friends: (Omit<Friend, 'base' | 'foe' | 'expires'> & {
    base: number | null;
    foe: number | null;
    expires: number | null;
  })[];
  shots: (Omit<Shot, 'source'> & { source: number | Base | null })[];
};
