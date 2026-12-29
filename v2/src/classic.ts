import { Battle, stats } from './battle.ts';
import type { Base, Enemy, Order, Post, Shot, Sink } from './battle.ts';
import { distance, fields, nextWave } from './field.ts';
import type { Point } from './field.ts';
import { blank } from './records.ts';
import type { Perks } from './records.ts';
import { routes, trials } from './routes.ts';
import type { Chapter } from './routes.ts';

export const training: Record<Post, [string, string][]> = {
  tower: [
    ['Strijelci', 'Drugi cilj prima pola štete.'],
    ['Proboj', 'Dvostruka šteta gardi i zapovjedniku.'],
  ],
  company: [
    ['Bedem', 'Svaki borac dobija još 60 života.'],
    ['Juriš', 'Svaki udarac nanosi još 10 štete.'],
  ],
  keep: [
    ['Rasap', 'Poluprečnik udara raste za 30%.'],
    ['Potres', 'Udar zaustavlja trupe na pola sekunde.'],
  ],
  bell: [
    ['Odjek', 'Usporenje raste sa 55% na 70%.'],
    ['Melem', 'Svako zvono vraća 20 života obližnjim borcima.'],
  ],
};

// Classic and the native/3D campaign share the simulation. Keep all optional rules here.
export class Classic extends Battle {
  mission: number;
  chapter: Chapter;
  biome: number;
  constructor(mission = 0, perks: Perks = blank(), chapter: Chapter = 'campaign', emit?: Sink) {
    const side = mission - fields.length;
    super(side < 0 ? mission : side + 1, perks, chapter === 'endless', emit);
    this.mission = mission;
    this.chapter = chapter;
    this.biome = side < 0 ? mission : [0, 2, 3][side];
    if (side >= 0) {
      this.field = routes[mission];
      this.bases = this.field.sites.map(() => null);
      this.cash = this.field.money + 25 * perks.coins;
      const home = this.tap(this.field.start);
      this.hero.home = home;
      this.hero.x = home.x;
      this.hero.y = home.y;
    }
    if (this.trial && mission === 0) this.hp = 1;
  }
  get trial() {
    return this.chapter === 'trials';
  }
  get goal() {
    return this.trial ? trials[this.mission] : this.endless ? 'Izdrži što više talasa.' : this.field.aim;
  }
  waveAt(n: number) {
    return this.field.waves[n] ?? nextWave(this.stage, n);
  }
  override get upcoming() {
    return this.last ? null : this.waveAt(this.wave);
  }
  override call() {
    if (!super.call()) return false;
    if (this.trial && this.mission === 3) {
      this.span -= 6;
      this.countdown = this.span;
    }
    return true;
  }
  permits(kind: Post | Order) {
    if (!this.trial) return true;
    if (this.mission === 1) return kind !== 'keep';
    if (this.mission === 2) return kind !== 'slide' && kind !== 'aid';
    return true;
  }
  override build(index: number, kind: Post) {
    return this.permits(kind) && super.build(index, kind);
  }
  override order(command: Order, p: Point, index = -1) {
    return this.permits(command) && super.order(command, p, index);
  }
  specialize(index: number, side: number) {
    const b = this.bases[index];
    if (this.over || !b || b.level !== 3 || b.specialization || (side !== 1 && side !== 2)) return false;
    b.specialization = side;
    if (b.kind === 'company' && side === 1) {
      for (const a of this.friends) {
        if (a.base !== b) continue;
        a.max += 60;
        if (a.hp > 0) a.hp += 60;
      }
    }
    this.emit('upgrade', b, 0);
    return true;
  }
  protected override damage(e: Enemy, amount: number, base: Base | null = null) {
    if (base?.specialization === 2) {
      if (base.kind === 'tower' && (e.kind === 'guard' || e.kind === 'chief')) amount *= 2;
      if (base.kind === 'company') amount += 10;
    }
    super.damage(e, amount, base);
  }
  protected override fire(b: Base, dt: number) {
    const before = this.shots.length,
      cooldown = b.cd;
    super.fire(b, dt);
    const side = b.specialization;
    if (!side) return;
    if (b.kind === 'bell' && b.cd > cooldown) {
      const { range } = stats(b.kind, b.level, this.perks);
      if (side === 1) {
        for (const e of this.enemies) if (distance(b, e) <= range) e.strength = 0.7;
      } else {
        for (const a of this.friends)
          if (a.hp > 0 && distance(b, a) <= range) a.hp = Math.min(a.max, a.hp + 20);
      }
    }
    const shot = this.shots[before];
    if (!shot || side !== 1) return;
    if (b.kind === 'keep') shot.radius *= 1.3;
    if (b.kind !== 'tower') return;
    const { range } = stats(b.kind, b.level, this.perks);
    const second = this.enemies.find((e) => e !== shot.enemy && e.hp > e.marked && distance(b, e) <= range);
    if (!second) return;
    const damage = Math.round(shot.damage / 2);
    second.marked += damage;
    this.shots.push({ ...shot, to: second, enemy: second, damage });
  }
  protected override impact(shot: Shot) {
    super.impact(shot);
    if (shot.kind !== 'keep' || shot.source?.specialization !== 2) return;
    for (const e of this.enemies) {
      if (distance(e, shot.to) <= shot.radius) e.stun = Math.max(e.stun, e.kind === 'chief' ? 0.1 : 0.5);
    }
  }
}
