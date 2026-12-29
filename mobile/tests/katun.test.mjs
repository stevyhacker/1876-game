import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyWork, proceeds, workSite, workTogether } from '../katun/moba.ts';
import { live } from './household.mjs';
import {
  depart,
  available,
  gather,
  createFarm,
  valid,
  handOver,
  chooseHeir,
  age,
  chief,
  setJob,
  shear,
  step,
  mate,
  make,
  deliver,
  undo,
  tend,
  plant,
  move,
  remove,
  field,
  answer,
  affordable,
  nextSeason,
} from '../katun/household.ts';
import { build, board, find, capacity } from '../../v6/src/year.ts';
test('sixty years in Kuči with no gifts or time skips', () => {
  const { farm: s, pace } = live(60);
  console.log(
    '60 years',
    s.year,
    'generations',
    s.house,
    'family',
    s.kin.length,
    'orders',
    s.deliveries,
    'recipes',
    s.recipes,
    'season seconds',
    pace,
  );
  assert.equal(s.year, 1936);
  assert.ok(s.house >= 4);
  assert.ok(s.kin.length < 25);
  assert.ok(s.sheep.length <= capacity(s));
  assert.ok(s.lambs >= 4);
  assert.ok(s.recipes > 20);
  assert.ok(s.picked > 0);
  assert.ok(age(s, chief(s)) >= 18);
  assert.ok(valid(JSON.parse(JSON.stringify(s))));
});
for (const region of [1, 2])
  test('travel, cheese, winter and spring in region ' + region, () => {
    const { farm: s } = live(3, region);
    assert.equal(s.year, 1879);
    assert.ok(s.earned >= 9);
    assert.equal(s.breeding.length, s.sheep.length);
  });
test('family jobs, parentage, inheritance and heir selection', () => {
  const s = createFarm();
  assert.equal(handOver(s), false);
  assert.ok(chooseHeir(s, 3));
  assert.equal(chooseHeir(s, 1), false);
  assert.ok(!setJob(s, 3, 2));
  assert.ok(setJob(s, 2, 3));
  assert.ok(shear(s));
  assert.ok(!shear(s));
  assert.ok(mate(s, 0, 2));
  assert.ok(!mate(s, 1, 1));
  assert.ok(!nextSeason(s));
});
test('no duplication of crops on a move, craft cancellation or repeat visit', () => {
  const s = createFarm();
  assert.ok(build(s, 'garden', board(s).indexOf(null)));
  const run = (n) => {
    for (let i = 0; i < n * 60; i++) step(s, 1 / 60);
  };
  run(5);
  const i = find(s, 'garden'),
    j = board(s).indexOf(null);
  assert.ok(plant(s, i, 1));
  assert.ok(!plant(s, i, 1));
  assert.ok(move(s, i, j));
  assert.equal(field(s, i), undefined);
  assert.ok(tend(s, j));
  assert.ok(!tend(s, j));
  run(18);
  assert.ok(tend(s, j));
  assert.equal(s.stock.flax, 4);
  assert.ok(!tend(s, j));
  assert.ok(remove(s, j));
  const before = { ...s.stock };
  assert.ok(make(s, 3));
  assert.ok(undo(s, 0));
  assert.deepEqual(s.stock, before);
  assert.ok(!undo(s, 0));
  assert.ok(make(s, 3));
  run(11);
  assert.equal(s.stock.cloth, 1);
  assert.ok(!affordable(s, { coins: 998 }));
  assert.ok(deliver(s, 0));
  assert.ok(!deliver(s, 0));
  assert.ok(answer(s, true));
  assert.ok(!answer(s, false));
});
test('a creative settlement preserves settings and does not run the family clock', () => {
  const s = createFarm(2, true);
  for (const n of [1, 3, 2, 0]) assert.ok(nextSeason(s, n));
  assert.equal(s.year, 1876);
  assert.ok(valid(s));
});

test('trade trips occupy one adult and survive a snowy winter and save reload', () => {
  let s = createFarm();
  const member = s.kin[1],
    before = available(s, member.job);
  assert.ok(!depart(s, 0));
  s.stock.cheese = 2;
  assert.ok(depart(s, 0));
  assert.equal(available(s, member.job), before - 1);
  assert.equal(s.stock.cheese, 0);
  assert.ok(!depart(s, 0));
  s.season = 3;
  s.climate = 'snow';
  s.cloudIn = 90;
  for (let i = 0; i < 60 * 22; i++) step(s, 1 / 60);
  assert.ok(s.trip && s.trip.left > 4);
  s = JSON.parse(JSON.stringify(s));
  assert.ok(valid(s));
  for (let i = 0; i < 60 * 10; i++) step(s, 1 / 60);
  assert.equal(s.stock.coins, 11);
  assert.equal(s.trips, 1);
  assert.equal(s.trip, null);
  assert.equal(available(s, member.job), before);
  assert.ok(!gather(s, 2));
  s.stock.cloth = 1;
  s.stock.cabbage = 2;
  s.heat = true;
  assert.ok(gather(s, 2));
  assert.ok(!gather(s, 2));
  assert.equal(s.kin[1].years, 2);
  assert.ok(!valid({ ...s, stock: null }));
  assert.ok(!valid({ ...s, trip: { i: 29, left: 3 } }));
});

test('family work loads older farms, gives the displayed yield once and follows the seasons', () => {
  for (const season of [0, 1, 2, 3]) for (const i of [0, 1]) {
    const s = createFarm();
    s.season = season;
    const { member, tasks } = familyWork(s);
    const before = { ...s.stock }, task = tasks[i], index = workSite(s, task);
    board(s)[index].wait = 4;
    assert.equal(workTogether(s, index), undefined);
    board(s)[index].wait = 0;
    assert.equal(workTogether(s, index).bond, 1);
    for (const [k, n] of Object.entries(proceeds(task))) assert.equal(s.stock[k], before[k] + n);
    const copy = JSON.parse(JSON.stringify(s));
    assert.ok(valid(copy));
    assert.equal(familyWork(copy).member.id, member.id);
    assert.equal(workTogether(copy, workSite(copy, tasks[1 - i])), undefined);
    copy.season = (season + 1) % 4;
    assert.ok(!familyWork(copy).done);
  }
  assert.equal(familyWork(createFarm(0, true)), undefined);
});
