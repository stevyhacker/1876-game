import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, buildings, kinds, lives, stats, tick } from '../src/battle.ts';
import type { Signal } from '../src/battle.ts';
import { fields, distance, pt, schedule } from '../src/field.ts';
import { blank } from '../src/records.ts';
import { plans } from './plans.ts';

const advance = (b: Battle, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / tick); i++) b.step();
};
const trace = (b: Battle) => [
  b.mode,
  b.wave,
  b.cash,
  b.hp,
  b.score,
  b.kills,
  b.friends.map((a) => [a.hp, a.x, a.y]),
  b.enemies.map((e) => [e.hp, e.d]),
];

test('Preparation waits indefinitely and permits full refunds', () => {
  const b = new Battle();
  const cash = b.cash;
  assert.equal(b.build(-1, 'tower'), false);
  assert.equal(b.build(40, 'tower'), false);
  assert.equal(b.build(1, 'company'), true);
  assert.equal(b.build(1, 'tower'), false);
  assert.equal(b.friends.length, 3);
  for (const soldier of b.friends) assert.equal('priority' in soldier, false);
  assert.ok(b.upgrade(1));
  assert.equal(b.friends.length, 4);
  assert.equal(b.upgrade(1), false);
  assert.equal(b.bases[1]?.level, 2);
  advance(b, 90);
  assert.equal(b.wave, 0);
  assert.equal(b.mode, 'plan');
  assert.ok(b.friends.every((a) => distance(a, a.home) < 3));
  assert.ok(b.sell(1));
  assert.equal(b.cash, cash);
  assert.equal(b.sell(1), false);
  assert.equal(b.friends.length, 1);
  assert.equal(b.order('slide', b.hero), false);
  assert.equal(b.order('aid', b.hero), false);
  for (const kind of kinds) {
    assert.ok(b.build(0, kind));
    assert.equal(b.cash, cash - buildings[kind].price[0]);
    b.sell(0);
  }
});

test('Early next waves require deployment to finish and grant the advertised bonus once', () => {
  const b = new Battle();
  assert.ok(b.call());
  assert.equal(b.call(), false);
  assert.equal(b.wave, 1);
  assert.equal(b.reward, 0);
  advance(b, 8);
  assert.equal(b.future.length, 0);
  assert.ok(b.reward > 0);
  const expected = b.cash + b.reward;
  assert.ok(b.call());
  assert.equal(b.cash, expected);
  assert.equal(b.call(), false);
  assert.equal(b.wave, 2);
  assert.ok(b.build(3, 'keep'));
  const cash = b.cash;
  assert.ok(b.sell(3));
  assert.equal(b.cash, cash + Math.round(0.7 * 115));
});

test('Orders move Vuk continuously, restrict the rally point and release reinforcements', () => {
  const b = new Battle();
  const route = b.field.roads[0];
  const start = pt(b.hero.x, b.hero.y);
  const p = route.at(367);
  assert.ok(b.order('hero', p));
  b.step();
  assert.ok(distance(start, b.hero) > 0 && distance(start, b.hero) < 4);
  advance(b, 5);
  assert.ok(distance(b.hero, p) < 3);
  b.build(1, 'company');
  assert.ok(b.order('rally', b.field.sites[1], 1));
  assert.ok(!b.order('rally', b.exit, 1));
  assert.ok(!b.order('rally', start, 3));
  b.call();
  assert.ok(b.order('aid', p));
  assert.ok(!b.order('aid', p));
  assert.equal(b.friends.filter((a) => a.role === 'reserve').length, 3);
  assert.ok(b.order('slide', p));
  assert.equal(b.shots.length, 5);
  assert.ok(!b.order('slide', p));
  advance(b, 1);
  assert.equal(b.shots.length, 0);
  advance(b, 13);
  assert.equal(b.friends.filter((a) => a.role === 'reserve').length, 0);
  advance(b, 10.1);
  assert.ok(b.order('aid', p));
  assert.ok(!b.order('slide', p));
  advance(b, 8);
  assert.ok(b.order('slide', p));
});

test('A fallen hero becomes unavailable and returns to his post', () => {
  const b = new Battle();
  b.call();
  b.hero.hp = 0;
  b.hero.ready = b.time + 10;
  assert.equal(b.order('hero', b.exit), false);
  advance(b, 9.9);
  assert.equal(b.hero.hp, 0);
  advance(b, 0.2);
  assert.equal(b.hero.hp, b.hero.max);
  assert.ok(b.order('hero', b.exit));
});

test('One simulation gives the same battle at 30, 60 and 120 Hz and at double speed', () => {
  const run = (fps: number, speed = 1) => {
    const b = new Battle();
    b.build(1, 'keep');
    b.build(3, 'company');
    b.call();
    for (let i = 0; i < (40 * fps) / speed; i++) b.frame(speed / fps);
    return trace(b);
  };
  const control = run(60);
  for (const pair of [
    [30, 1],
    [120, 1],
    [60, 2],
  ])
    assert.deepEqual(run(pair[0], pair[1]), control);
});

test('Earned upgrades affect their advertised systems and stay fixed during a battle', () => {
  const perks = { coins: 3, stone: 3, time: 3, hearts: 3 };
  const base = new Battle(),
    b = new Battle(0, perks);
  Object.assign(perks, blank());
  assert.equal(b.cash - base.cash, 75);
  assert.equal(b.hero.max / base.hero.max, 1.6);
  assert.equal(b.cooldown('aid'), 0.7 * base.cooldown('aid'));
  assert.equal(stats('tower', 1, b.perks).damage, 27);
  assert.equal(stats('company', 1, b.perks).damage, stats('company', 1, base.perks).damage);
});

test('Leaving each road undefended can lose the game, which then freezes', () => {
  for (const stage of fields.keys()) {
    const b = new Battle(stage);
    b.call();
    advance(b, 180);
    assert.equal(b.mode, 'lost');
    assert.equal(b.hp, 0);
    assert.equal(b.stars, 0);
    const lost = trace(b);
    b.frame(0.25);
    assert.equal(b.order('hero', b.hero), false);
    assert.equal(b.sell(1), false);
    assert.equal(b.build(1, 'tower'), false);
    assert.equal(b.call(), false);
    assert.deepEqual(trace(b), lost);
  }
});

function campaign(stage: number, infinite = false) {
  const perks = { coins: stage ? 3 : 0, stone: stage > 1 ? 3 : 0, hearts: stage > 2 ? 3 : 0, time: 0 };
  const events: Signal[] = [];
  const b = new Battle(stage, perks, infinite, (kind) => {
    events.push(kind);
  });
  const orders = [...plans[stage]];
  function buy() {
    const action = orders[0];
    if (!action) return false;
    const { site, kind } = action,
      built = b.bases[site];
    if (built ? b.upgrade(site) : b.build(site, kind)) {
      orders.shift();
      return true;
    }
    return false;
  }
  while (buy()) {}
  b.call();
  for (let n = 0; n < 60 * (infinite ? 750 : 300) && !b.over; n++) {
    if (n % 60 === 0) buy();
    b.step();
    assert.ok(b.hp >= 0 && b.hp <= lives && b.cash >= 0);
  }
  assert.equal(events.filter((e) => e === 'end').length, 1);
  return { b, events };
}

test('The full campaign can be completed with actual budgets, automatic waves and earned perks', () => {
  for (const stage of fields.keys()) {
    const { b, events } = campaign(stage);
    assert.equal(b.mode, 'won', b.field.name);
    assert.equal(b.cleared, b.field.waves.length);
    assert.ok(b.stars >= 2);
    assert.equal(events.filter((e) => e === 'boss').length, stage === 3 ? 1 : 0);
    assert.ok(b.kills <= b.field.waves.reduce((n, w) => n + schedule(w).length, 0));
    if (!stage) assert.equal(b.stars, 3);
  }
});

test('The final commander reaching the flag costs all 20 lives', () => {
  const b = new Battle(3);
  b.wave = 7;
  b.call();
  while (!b.boss && !b.over) b.step();
  assert.ok(b.boss);
  const boss = b.boss;
  boss.d = b.field.roads[boss.road].length - 0.01;
  b.step();
  assert.equal(b.mode, 'lost');
  assert.equal(b.hp, 0);
});

test('Endless watch continues beyond the last campaign wave and ends under mounting pressure', () => {
  const { b } = campaign(0, true);
  assert.ok(b.cleared > b.field.waves.length);
  assert.equal(b.mode, 'lost');
  assert.equal(b.stars, 0);
});

test('Melee feedback arrives at the contact frame, once per motion', () => {
  let hits = 0;
  const battle = new Battle(0, blank(), false, (event) => {
    if (event === 'swing') hits++;
  });
  battle.order('hero', battle.field.roads[0].at(66));
  advance(battle, 5);
  battle.call();
  for (let frame = 0; frame < 150 && !battle.hero.swing; frame++) battle.step();
  const first = battle.enemies[0];
  assert.ok(first && battle.hero.swing > 0);
  advance(battle, 0.1);
  assert.equal(hits, 0);
  assert.equal(first.hp, first.max);
  advance(battle, 0.1);
  assert.equal(hits, 1);
  assert.ok(first.hp < first.max);
  advance(battle, 0.27);
  assert.equal(hits, 1);
});
