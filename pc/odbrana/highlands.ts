import {
  Front,
  trial,
  type Loadout,
  type Fort,
  type Position,
  type Tape,
} from '../../mobile/odbrana/front.ts';
import type { Stage, Climate } from '../../mobile/odbrana/campaign.ts';
import { distance, type Point, type Troop } from '../../v2/src/field.ts';
import { tick, type Enemy, type Friend, type Shot, type Sink, type Base } from '../../v2/src/battle.ts';

// Version the simulation independently of renderer changes. Older tapes stay on Front.
export const rules = 'highlands-1';
export type Company = Loadout & { rules: typeof rules; kit: number; rank: number; insignia?: number };
export function equip(c: Loadout, kit = 0, rank = 0): Company {
  if (c.mode === 'weekly') return { ...trial(c.week), rules, kit: 0, rank: 0 };
  return { ...c, rules, kit, rank };
}
export const modern = (c: Loadout) => (c as Company).rules === rules;
const climates: Climate[] = ['rain', 'mist', 'night', 'wind', 'frost', 'heat', 'sun'];
export const weeklySky = (week: number) => climates[week % climates.length];
export function riverLine(id: number, mill: boolean, t: number) {
  return mill
    ? 627 + 21 * Math.cos((t - 89) * 0.01) + 9 * Math.sin(t * 0.021)
    : 530 + 9 * Math.cos(t * 0.013 + id) + 5 * Math.sin(t * 0.027);
}
export function chokePoints(field: Stage) {
  const mill = field.name === 'Stari mlin';
  const sites: (Point & { bridge: boolean })[] = [];
  for (const road of field.roads) {
    if (field.terrain === 1 || mill) {
      const bank = (p: Point) => p.x - riverLine(field.id, mill, p.y);
      let last = bank(road.at(0));
      for (let d = 4; d < road.length; d += 4) {
        const p = road.at(d),
          next = bank(p);
        if (last * next <= 0 && sites.every((s) => distance(s, p) > 110)) sites.push({ ...p, bridge: true });
        last = next;
      }
    }
  }
  if (!sites.length)
    for (const road of field.roads) {
      const p = road.at(road.length * 0.45);
      if (sites.every((s) => distance(s, p) > 110)) sites.push({ ...p, bridge: false });
    }
  return sites;
}
type Tactic = 'shield' | 'scatter' | 'sappers';
type Threat = 'barrage' | 'rally' | 'charge';
export type Veteran = Enemy & {
  tactic?: Tactic;
  phase?: number;
  cast?: Threat;
  until?: number;
  aim?: Point;
  surge?: number;
  interrupted?: number;
};
type Pass = { index: number; since: number };
type Report = { blocks: number; interrupts: number; last?: Tactic; notice: number };
type Save = Position & { valley?: { pass: Pass; report: Report } };
export class ValleyFront extends Front {
  declare config: Company;
  readonly sites: ReturnType<typeof chokePoints>;
  pass: Pass = { index: -1, since: -100 };
  report: Report = { blocks: 0, interrupts: 0, notice: -100 };
  constructor(config: Loadout, sink?: Sink) {
    super(config, sink);
    const { kit, rank } = this.config;
    if (!modern(config) || ![0, 1, 2, 3].includes(kit) || ![0, 1, 2, 3].includes(rank))
      throw Error('Invalid company');
    if (config.mode === 'weekly') this.field = { ...this.field, weather: weeklySky(config.week) };
    this.sites = chokePoints(this.field);
    this.hero.max = Math.round(this.hero.max * (1 + rank * 0.04 + (kit === 2 ? 0.24 : 0)));
    this.hero.hp = this.hero.max;
  }
  override get boss(): Veteran | undefined {
    return super.boss;
  }
  override checkpoint() {
    const save = super.checkpoint();
    if (save.version === 2) (save as Save).valley = { pass: { ...this.pass }, report: { ...this.report } };
    return save;
  }
  static override resume(save: Tape | Save, sink?: Sink) {
    const b = super.resume(save, sink) as ValleyFront;
    if (save.version === 2 && save.valley) {
      b.pass = save.valley.pass;
      b.report = save.valley.report;
    }
    return b;
  }
  get blocked() {
    return this.time - this.pass.since < 5 ? this.sites[this.pass.index] : undefined;
  }
  override cooldown(k: 'aid' | 'slide') {
    return super.cooldown(k) * (k === 'aid' && this.config.kit === 3 ? 0.8 : 1);
  }
  protected override moveFriend(f: Friend, dt: number) {
    const travel = f === this.hero && f.moving;
    super.moveFriend(f, travel ? dt * [1, 1.28, 0.89, 1][this.config.kit] : dt);
  }
  // Read the actual defence at deployment. Keep authored roads, wave counts and rewards.
  protected override spawn(event: { kind: Troop; wave: number; road: number; time: number }) {
    super.spawn(event);
    const e: Veteran = this.enemies.at(-1)!;
    if (e.kind === 'chief') {
      e.phase = 1;
      return;
    }
    if (e.wave < 3 || e.kind === 'standard' || e.id % 3 === 0) return;
    const counts = [0, 0, 0];
    for (const b of this.bases) if (b && b.variant < 3) counts[b.variant]++;
    const peak = Math.max(...counts);
    if (peak < 2 || peak * 2 <= counts.reduce((s, n) => s + n)) return;
    const strategy = counts.indexOf(peak);
    if (strategy === 0 && (e.kind === 'line' || e.kind === 'guard')) e.tactic = 'shield';
    if (strategy === 1 && (e.kind === 'scout' || e.kind === 'horse')) e.tactic = 'sappers';
    if (strategy === 2) {
      e.tactic = 'scatter';
      e.lane = e.lane < 0 ? -17 : 17;
      e.speed *= e.id % 2 ? 1.13 : 0.9;
    }
    if (e.tactic && e.tactic !== this.report.last) {
      this.report.last = e.tactic;
      this.report.notice = this.time;
    }
  }
  protected override damage(e: Veteran, amount: number, b: Base | null = null) {
    // Frontal shields break at half health. Flankers only slip past isolated defenders.
    if (e.tactic === 'shield' && e.hp > e.max / 2 && (b as Fort)?.variant === 0) amount *= 0.76;
    super.damage(e, amount, b);
  }
  private interrupt(e: Veteran) {
    delete e.cast;
    e.interrupted = this.time + 1.2;
    e.stun = Math.max(e.stun, 0.85);
    this.report.interrupts++;
    this.emit('ring', e, 64);
  }
  protected override impact(s: Shot) {
    if (s.kind === 'slide' && s.radius === 108) {
      const index = this.sites.findIndex((p) => distance(s.to, p) <= 65);
      if (index >= 0) {
        this.pass = { index, since: this.time };
        this.report.blocks++;
        this.emit('boom', this.sites[index], 89);
      }
    }
    const e = this.boss;
    if (e?.cast && s.kind === 'slide' && distance(e, s.to) <= s.radius) this.interrupt(e);
    super.impact(s);
  }
  private commander(e: Veteran) {
    // Two distinct orders per captain. Moving the hero to intercept or landing a rockfall
    // interrupts the wind-up. Lock the chosen position before showing the warning.
    if (e.cast) {
      if (this.hero.hp > 0 && distance(this.hero, e) < 60) return this.interrupt(e);
      if (this.time < e.until!) return;
      const aim = e.aim!;
      if (e.cast === 'barrage') {
        for (const b of this.bases) if (b && distance(b, aim) <= 96) b.cd += 2.4;
        this.emit('boom', aim, 96);
      } else if (e.cast === 'rally') {
        for (const u of this.enemies)
          if (distance(e, u) < 146) {
            u.slow = u.strength = 0;
            if (u !== e && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * 0.16);
          }
        this.emit('ring', e, 146);
      } else {
        e.surge = this.time + 2.8;
        this.emit('boss', e, 0);
      }
      delete e.cast;
      return;
    }
    const phase = e.phase ?? 1;
    if (phase === 3 || e.hp / e.max > (3 - phase) / 3 || (e.interrupted ?? 0) > this.time) return;
    const role = this.field.boss ?? 'ram';
    const plan: Record<typeof role, Threat[]> = {
      ram: ['barrage', 'charge'],
      rider: ['charge', 'barrage'],
      shade: ['barrage', 'rally'],
      drummer: ['rally', 'barrage'],
      banner: ['rally', 'charge'],
      marshal: ['barrage', 'rally'],
    };
    const target = this.bases.reduce<Fort | null>((a, b) => (b && (!a || b.hits > a.hits) ? b : a), null);
    e.cast = plan[role][phase - 1];
    if (e.cast === 'barrage' && !target) e.cast = 'charge';
    const at = e.cast === 'barrage' ? target! : e;
    e.aim = { x: at.x, y: at.y };
    e.phase = phase + 1;
    e.until = this.time + 2.3;
    this.emit('boss', e, 0);
  }
  override step() {
    if (this.over || this.mode === 'plan') return super.step();
    const boss = this.boss;
    if (boss) this.commander(boss);
    const gate = this.blocked;
    for (const e of this.enemies as Veteran[]) {
      if (gate && distance(e, gate) < 49) e.stun = Math.max(e.stun, tick * 2);
      if (
        e.tactic === 'sappers' &&
        e.fighting &&
        e.waiting > 1.25 &&
        !e.stun &&
        !this.friends.some((f) => f !== this.hero && f.hp > 0 && distance(f, e) < 70 && f.foe !== e) &&
        (this.hero.hp <= 0 || distance(this.hero, e) > 96)
      ) {
        const road = this.field.roads[e.road];
        e.d = Math.min(road.length - 0.01, e.d + e.speed * tick * 0.65);
        e.remaining = road.length - e.d;
        Object.assign(e, road.at(e.d, e.lane));
      }
    }
    if (boss?.cast) boss.stun = Math.max(boss.stun, tick * 2);
    const surge = boss && (boss.surge ?? 0) > this.time;
    if (surge) boss.speed *= 1.45;
    super.step();
    if (surge) boss.speed /= 1.45;
  }
}
