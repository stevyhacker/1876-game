import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle, tick } from '../src/battle.ts';
import type { Post } from '../src/battle.ts';
import { Classic } from '../src/classic.ts';
import { distance, fields, nearest, schedule } from '../src/field.ts';
import { Chronicle, readSave } from '../src/records.ts';
import { ambushes, routes } from '../src/routes.ts';
import { plans } from './plans.ts';

test('The three ambushes have eighteen separate waves, accessible sites and one defending flag', () => {
  assert.equal(readSave(null).ambush.length, ambushes.length);
  assert.equal(ambushes.flatMap((f) => f.waves).length, 18);
  for (const [i, f] of ambushes.entries()) {
    const b = new Classic(i + fields.length, undefined, 'ambush');
    assert.equal(b.field, f);
    assert.equal(b.bases.length, f.sites.length);
    assert.equal(b.cash, f.money);
    assert.equal(distance(b.tap(f.start), b.hero), 0);
    assert.equal(f.roads.length, i + 1);
    for (const road of f.roads) {
      assert.ok(road.length > 1050);
      assert.deepEqual(road.at(road.length), f.roads[0].at(f.roads[0].length));
    }
    for (const site of f.sites) {
      assert.ok(distance(nearest(f.roads, site), site) > 61);
      assert.ok(f.sites.every((p) => p === site || distance(p, site) > 120));
    }
    for (const [n, wave] of f.waves.entries()) {
      assert.equal(b.waveAt(n), wave);
      assert.ok(schedule(wave).every((event) => f.roads[event.road]));
    }
    b.call();
    for (let n = 0; n < 200 / tick && !b.over; n++) b.step();
    assert.equal(b.mode, 'lost');
  }
});

test('Each trial restricts its own battle only, including orders sent by keyboard', () => {
  assert.equal(new Classic(0, undefined, 'trials').hp, 1);
  assert.equal(new Classic(0).hp, 20);
  assert.equal(new Classic(1, undefined, 'trials').build(0, 'keep'), false);
  assert.ok(new Classic(1).build(0, 'keep'));
  const solo = new Classic(2, undefined, 'trials');
  solo.call();
  assert.ok(!solo.order('aid', solo.hero));
  assert.ok(!solo.order('slide', solo.hero));
  assert.ok(solo.order('hero', solo.exit));
  const rush = new Classic(3, undefined, 'trials');
  const original = new Battle(3);
  rush.call();
  original.call();
  assert.equal(original.span - rush.span, 6);
  assert.deepEqual(original.future, rush.future);
});

test('Campaign and endless play match the shared battle until a new path is chosen', () => {
  for (const [i] of fields.entries()) {
    for (const mode of ['campaign', 'endless'] as const) {
      const before = new Battle(i, undefined, mode === 'endless');
      const now = new Classic(i, undefined, mode);
      for (const b of [before, now]) {
        b.build(1, 'keep');
        b.build(2, 'tower');
        b.call();
        for (let step = 0; step < 45 / tick; step++) b.step();
      }
      for (const key of [
        'hp',
        'score',
        'cash',
        'wave',
        'kills',
        'enemies',
        'bases',
        'future',
        'upcoming',
      ] as const)
        assert.deepEqual(now[key], before[key]);
    }
  }
});

test('Every trial and ambush is winnable with earned coins, no forced waves or injected units', () => {
  const types: Record<string, Post> = { t: 'tower', c: 'company', b: 'bell', k: 'keep' };
  const order = (line: string) => line.split(' ').map((s) => ({ site: +s[0], kind: types[s[1]] }));
  const guides = [
    plans[0],
    order('6t 5c 4t 6t 6t 5c 4t 4t 8t 8t 5c 8t 7b 7b 7b'),
    plans[2],
    plans[3],
    order('0k 2t 1b 0k 2t 0k 2t 3k 1b 1b 3k 3k'),
    order('6k 5k 2t 6k 5k 2t 6k 5k 2t 7t 7t 7t 8c 8c 8c 3t 3t 3t 4t 4t 4t'),
    order('5k 7k 6t 8b 5k 7k 6t 5k 7k 6t 9t 9t 9t 3k 3k 3k 8b 8b 8b 4t 4t 4t'),
  ];
  for (const [mission, field] of routes.entries()) {
    // The last trial unlocks only after the four original victories. The side route needs no perks.
    const perks = mission === 3 ? { coins: 3, stone: 3, time: 0, hearts: 3 } : undefined;
    const b = new Classic(mission, perks, mission < fields.length ? 'trials' : 'ambush');
    const plan = [...guides[mission]];
    const buy = () => {
      if (!plan.length) return false;
      const { site, kind } = plan[0];
      const base = b.bases[site];
      if (!(base ? b.upgrade(site) : b.build(site, kind))) return false;
      if (base?.level === 3) assert.ok(b.specialize(site, mission === 6 && kind === 'tower' ? 2 : 1));
      plan.shift();
      return true;
    };
    while (buy()) {}
    b.call();
    for (let n = 0; n < 300 / tick && !b.over; n++) {
      if (n % 60 === 0) buy();
      b.step();
      assert.ok(b.cash >= 0);
    }
    assert.equal(b.mode, 'won', field.name);
    assert.equal(b.cleared, field.waves.length);
    assert.equal(b.upcoming, null);
  }
});

class Range extends Classic {
  constructor(kind: Post) {
    super();
    this.cash = 500;
    assert.ok(this.build(0, kind));
    assert.ok(!this.specialize(0, 1));
    assert.ok(this.upgrade(0) && this.upgrade(0));
    for (let i = 0; i < 2; i++) {
      this.spawn({ road: 0, wave: 1, kind: 'guard', time: 0 });
      const p = this.bases[0]!.flag;
      Object.assign(this.enemies[i], { x: p.x, y: p.y, fighting: true, d: this.tap(p).d });
    }
  }
  train(side: number) {
    const cash = this.cash;
    assert.ok(!this.specialize(0, 3));
    assert.ok(this.specialize(0, side));
    assert.ok(!this.specialize(0, side === 1 ? 2 : 1));
    assert.equal(this.cash, cash);
  }
  attack() {
    this.fire(this.bases[0]!, tick);
    for (const shot of this.shots) this.impact(shot);
    return this.shots;
  }
  hit() {
    this.damage(this.enemies[0], 28, this.bases[0]);
    return this.enemies[0].max - this.enemies[0].hp;
  }
}
test('Each rank III path has a distinct effect and is mutually exclusive for that building', () => {
  const pair = (kind: Post) => [new Range(kind), new Range(kind)];
  const [double, pierce] = pair('tower');
  double.train(1);
  pierce.train(2);
  assert.equal(double.attack().length, 2);
  assert.ok(double.enemies.every((e) => e.hp < e.max && !e.marked));
  assert.equal(pierce.attack().length, 1);
  assert.equal(pierce.enemies[0].max - pierce.enemies[0].hp, Math.round(63 * 2 * 0.64));
  const [shield, attack] = pair('company');
  const hp = shield.friends[1].max;
  shield.train(1);
  attack.train(2);
  assert.ok(shield.friends.slice(1).every((a) => a.hp === hp + 60 && a.hp === a.max));
  assert.equal(attack.hit() - shield.hit(), 10);
  const [wide, stun] = pair('keep');
  wide.train(1);
  stun.train(2);
  assert.equal(wide.attack()[0].radius, stun.attack()[0].radius * 1.3);
  assert.equal(stun.enemies[0].stun, 0.5);
  assert.equal(wide.enemies[0].stun, 0);
  const [slow, heal] = pair('bell');
  slow.train(1);
  heal.train(2);
  const location = heal.bases[0]!.flag;
  Object.assign(heal.hero, { x: location.x, y: location.y, hp: 10 });
  heal.attack();
  heal.attack();
  slow.attack();
  assert.equal(heal.hero.hp, 30);
  assert.equal(slow.enemies[0].strength, 0.7);
  assert.equal(heal.enemies[0].strength, 0.55);
});

test('Old saves retain their campaign budget and unlock medals without duplicating records', () => {
  const book = new Chronicle();
  book.data = readSave(JSON.stringify({ lines: [{ stars: 3, score: 700 }], perks: { coins: 2 } }));
  assert.ok(book.canPlay(0, 'trials') && book.canPlay(4, 'ambush'));
  assert.ok(!book.canPlay(1, 'trials') && !book.canPlay(5, 'ambush'));
  assert.ok(!book.canPlay(4, 'campaign') && !book.canPlay(4, 'endless'));
  assert.equal(book.medals.filter((m) => m.done).length, 1);
  book.record(0, 1, 2000, false, 5, true);
  book.record(0, 1, 300, false, 5, true);
  book.record(0, 0, 6000, false, 3, true);
  assert.equal(book.data.trials[0], 2000);
  assert.equal(book.data.lines[0].score, 700);
  for (const i of [4, 5, 6]) {
    assert.ok(book.canPlay(i, 'ambush'));
    book.record(i, 3, 9000, false, 5);
  }
  assert.deepEqual(book.earned, ['Gorski vuk']);
  book.record(6, 1, 2000, false, 7);
  assert.deepEqual(book.earned, []);
  assert.equal(book.available, 1);
  assert.equal(book.next, 1);
  assert.deepEqual(readSave(JSON.stringify(book.data)), book.data);
  const invalid = readSave('{"ambush":[{"stars":6}],"trials":[-5,"300",1.2,null]}');
  assert.equal(invalid.ambush[0].stars, 3);
  assert.deepEqual(invalid.trials, [0, 0, 0, 0]);
});
