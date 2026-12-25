import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  advance,
  begin,
  board,
  build,
  canRemove,
  capacity,
  collect,
  exchange,
  feedCost,
  find,
  goals,
  heatCost,
  improve,
  ready,
  reposition,
  salvage,
  spot,
  supplies,
  tick,
  winter,
  type Year,
} from '../src/year.ts';

function pass(s: Year, seconds: number) {
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
    tick(s, 1 / 60);
    s.events.length = 0;
  }
}
function cross(s: Year) {
  assert.deepEqual(
    goals(s).filter((g) => !g.done),
    [],
  );
  assert.ok(ready(s));
  assert.ok(advance(s));
}
function spring(s: Year) {
  assert.ok(collect(s, 3));
  assert.ok(collect(s, 12));
  assert.ok(build(s, 'haystack', 15));
  pass(s, 11);
  cross(s);
}
test('from the first pasture to the first lambs, both settlements survive the winter', () => {
  const s = begin();
  assert.equal(advance(s), false);
  spring(s);
  assert.equal(s.season, 1);
  assert.equal(find(s, 'haystack'), -1);
  for (const i of [1, 4, 22, 18, 7]) assert.ok(collect(s, i));
  assert.ok(build(s, 'hut', 8));
  assert.ok(build(s, 'dairy', 14));
  pass(s, 24);
  assert.ok(s.made >= 3);
  cross(s);
  assert.equal(s.season, 2);
  assert.equal(find(s, 'haystack'), 15);
  assert.ok(exchange(s, 0));
  for (const i of [0, 5, 12]) assert.ok(collect(s, i));
  assert.ok(build(s, 'barn', 9));
  pass(s, 6);
  cross(s);
  assert.equal(s.season, 3);
  assert.ok(!advance(s));
  const before = { ...s.stock };
  assert.ok(winter(s, 8));
  assert.equal(winter(s, 8), false);
  assert.ok(!advance(s));
  assert.ok(winter(s, 9));
  assert.equal(winter(s, 9), false);
  assert.equal(s.stock.wood, before.wood - heatCost(s));
  assert.equal(s.stock.hay, before.hay - feedCost(s));
  cross(s);
  assert.equal(s.year, 1877);
  assert.equal(s.season, 0);
  assert.equal(s.sheep.length, 7);
  assert.equal(s.maps[1][8]?.kind, 'hut');
  assert.equal(s.maps[1][14]?.kind, 'dairy');
  assert.equal(board(s)[9]?.kind, 'barn');
  assert.ok(!s.heat && !s.food && !s.made && !s.trades);
  pass(s, 36);
  assert.ok(s.milked >= 2);
  cross(s);
  assert.equal(s.season, 1);
  pass(s, 29);
  assert.ok(s.made >= 4);
});
test('the year waits for the player, with no off-screen consumption', () => {
  const s = begin();
  pass(s, 65);
  assert.equal(s.year, 1876);
  assert.equal(s.season, 0);
  assert.ok(s.milked >= 3);
  assert.equal(s.stock.hay, 2);
  assert.ok(collect(s, 12));
  assert.ok(build(s, 'haystack', 15));
  pass(s, 6);
  assert.ok(ready(s));
  assert.equal(advance(s, 2), false);
  const village = structuredClone(board(s));
  cross(s);
  pass(s, 32);
  assert.deepEqual(s.maps[0], village);
});
test('harvesting and grazing take time, a water trough speeds up pasture recovery', () => {
  const s = begin();
  assert.equal(collect(s, 8), false);
  assert.ok(collect(s, 12));
  assert.equal(collect(s, 12), false);
  assert.equal(s.stock.hay, 7);
  assert.ok(collect(s, 3));
  pass(s, 2);
  assert.equal(s.stock.milk, 0);
  pass(s, 5);
  assert.equal(s.milked, 1);
  assert.equal(s.stock.milk, 4);
  assert.ok(collect(s, 12));
  const grass = board(s)[3]!;
  const wait = grass.wait;
  assert.ok(wait > 2);
  board(s)[6] = spot('spring');
  pass(s, 1);
  assert.ok(Math.abs(grass.wait - (wait - 2)) < 1e-8);
});
test('an occupied or invalid destination never spends materials or overwrites another plot', () => {
  const s = begin();
  const before = structuredClone(s);
  for (const i of [-1, 24, 5, 0.5, NaN]) {
    assert.ok(!build(s, 'pine', i));
    assert.ok(!reposition(s, 8, i));
  }
  assert.ok(!build(s, 'home', 10));
  assert.ok(!exchange(s, 1));
  assert.ok(!exchange(s, 7));
  assert.deepEqual(s, before);
});
test('only a finished structure may move, upgrade or be reclaimed', () => {
  const s = begin();
  assert.ok(build(s, 'sawmill', 7));
  assert.ok(!salvage(s, 7));
  assert.ok(!reposition(s, 7, 9));
  assert.ok(!improve(s, 7));
  pass(s, 4);
  assert.ok(collect(s, 0));
  assert.ok(improve(s, 7));
  pass(s, 3);
  const p = board(s)[7];
  assert.ok(reposition(s, 7, 9));
  assert.equal(board(s)[7], null);
  assert.equal(board(s)[9], p);
  assert.equal(p?.level, 2);
  const { wood, stone } = s.stock;
  assert.ok(salvage(s, 9));
  assert.equal(s.stock.wood, wood + 6);
  assert.equal(s.stock.stone, stone + 4);
  assert.equal(board(s)[9], null);
});
test('summer cheese bought at the market adds to stores but not to the production goal', () => {
  const s = begin(false, 1);
  s.stock.milk = 12;
  const before = s.stock.cheese;
  for (let i = 0; i < 3; i++) assert.ok(exchange(s, 3));
  assert.equal(s.stock.cheese, before + 3);
  assert.equal(s.stock.milk, 0);
  assert.equal(s.made, 0);
  assert.equal(s.earned, 0);
  assert.equal(goals(s).find((goal) => goal.action === 'dairy')?.done, false);
});
test('the dairy consumes milk in pairs, stops when empty and caps at level three', () => {
  const s = begin(true, 1);
  s.stock.milk = 1;
  s.stock.cheese = 0;
  assert.ok(build(s, 'dairy', 3));
  pass(s, 4);
  assert.equal(s.stock.cheese, 0);
  assert.ok(improve(s, 3));
  pass(s, 0.5);
  assert.ok(improve(s, 3));
  pass(s, 0.5);
  assert.ok(!improve(s, 3));
  s.stock.milk = 5;
  pass(s, 6);
  assert.equal(s.stock.cheese, 2);
  assert.equal(s.stock.milk, 1);
  assert.equal(s.made, 2);
  assert.equal(s.earned, 2);
});
test('barn and fire can be supplied from an empty winter inventory', () => {
  const s = begin(false, 3);
  for (const k of supplies) s.stock[k] = 0;
  board(s)[6] = spot('barn');
  assert.ok(!winter(s, 8) && !winter(s, 6));
  assert.ok(!collect(s, 12) && !collect(s, 3));
  for (let i = 0; i < 2; i++) {
    assert.ok(collect(s, 0) && collect(s, 5));
    assert.ok(exchange(s, 4));
    pass(s, 9.1);
  }
  assert.ok(collect(s, 21));
  assert.ok(winter(s, 8) && winter(s, 6));
  cross(s);
});
test('a household always has space for its flock and cannot lose its only home', () => {
  const s = begin();
  s.stock.cheese = 30;
  assert.ok(!canRemove(s, 8) && !canRemove(s, 13));
  assert.ok(!salvage(s, 3) && !salvage(s, 12));
  assert.equal(capacity(s), 10);
  assert.ok(exchange(s, 5) && exchange(s, 5));
  assert.equal(s.sheep.length, 9);
  assert.ok(!exchange(s, 5));
  assert.equal(s.stock.cheese, 26);
  assert.ok(build(s, 'pen', 2));
  assert.equal(capacity(s), 10);
  pass(s, 4);
  assert.equal(capacity(s), 16);
  assert.ok(canRemove(s, 13));
  assert.ok(exchange(s, 5));
  assert.ok(!canRemove(s, 2) && !canRemove(s, 13));
});
test('a full summer settlement still has paths to pasture for the maximum flock', () => {
  const s = begin(true, 1);
  for (let i = 0; i < 24; i++) if (!board(s)[i]) board(s)[i] = spot(i < 8 ? 'pen' : 'hut');
  assert.equal(capacity(s), 28);
  for (let j = 0; j < 11; j++) assert.ok(exchange(s, 5));
  s.sheep.push({ ...s.sheep[0], offset: 2.1, x: s.sheep[0].x + 5 });
  assert.equal(s.sheep.length, 28);
  assert.ok(!exchange(s, 5));
  assert.ok(collect(s, 7));
  pass(s, 32);
  assert.ok(s.milked >= 2);
  for (const a of [...s.sheep, s.guide, s.dog, s.hand]) {
    assert.ok(a.x > 0 && a.x < 1000 && a.y > 0 && a.y < 650);
    assert.ok(Number.isFinite(a.walk) && a.walk > 5);
  }
});
test('save and reload midway through a job and a walk are deterministic', () => {
  const s = begin();
  assert.ok(collect(s, 3));
  assert.ok(build(s, 'haystack', 6));
  pass(s, 1.5);
  const resumed = JSON.parse(JSON.stringify(s));
  pass(s, 21);
  pass(resumed, 21);
  assert.deepEqual(resumed, s);
});
test('creative mode can revisit either map without consuming materials or changing year', () => {
  const s = begin(true);
  const ledger = { ...s.stock };
  assert.ok(build(s, 'garden', 2));
  pass(s, 0.5);
  assert.ok(advance(s, 1));
  assert.equal(board(s)[2], null);
  assert.ok(build(s, 'hut', 2));
  pass(s, 0.5);
  assert.ok(advance(s, 3));
  assert.ok(winter(s, 8));
  assert.ok(advance(s, 0));
  assert.ok(!s.heat);
  assert.equal(s.year, 1876);
  assert.equal(board(s)[2]?.kind, 'garden');
  assert.deepEqual(s.stock, ledger);
  assert.ok(advance(s, 1));
  assert.equal(board(s)[2]?.kind, 'hut');
});
