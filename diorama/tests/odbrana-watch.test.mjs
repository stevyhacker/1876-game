import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceBook, restoreBook, standing } from '../../pc/odbrana/watch.ts';
import { gameRules } from '../community/rules.mjs';

test('the suggested tower engages quickly and can defend all four waves with one upgrade', async () => {
  const { basic, equip, ValleyFront } = await gameRules(true);
  const b = new ValleyFront(equip(basic()));
  assert.ok(b.act('place', 0, 0) && b.act('send'));
  while (!b.shots.length && b.time < 4) b.step();
  assert.ok(b.time < 3, 'tower should fire within three seconds');
  while (b.time < 5) b.step();
  assert.ok(b.act('raise', 0, 0));
  while (!b.over && b.clock < 15000) b.step();
  assert.equal(b.stars, 3);
  assert.equal(b.cleared, 4);
});

const fresh = () => restoreBook(null, [4, 6], [], 100);

test('veterans retain completed maps and watch credit without automatic patrol rewards', () => {
  const book = restoreBook(null, [4, 6], [true, false], 100);
  assert.deepEqual(book.best, [4, 0]);
  assert.deepEqual(standing(book, 3), { points: 16, level: 3, target: 35 });
  assert.deepEqual(book.stamps, []);
});

test('a first wave survives a defeat and a replay cannot farm it', () => {
  const b = fresh();
  assert.ok(advanceBook(b, 100, 0, 0, 1));
  const restored = restoreBook(JSON.parse(JSON.stringify(b)), [4, 6], [], 100);
  assert.equal(advanceBook(restored, 100, 0, 0, 1), false);
  assert.deepEqual(standing(restored, 0), { points: 1, level: 1, target: 6 });
  assert.ok(advanceBook(restored, 100, 1, 0, 1));
  assert.deepEqual(restored.patrols, [100]);
  assert.equal(standing(restored, 0).points, 4);
});

test('new days require fresh clears, with no penalty for skipped days', () => {
  const b = fresh();
  advanceBook(b, 100, 0, 0, 2);
  advanceBook(b, 100, 0, 2, 3);
  advanceBook(b, 102, 0, 3, 4);
  assert.deepEqual(b.stamps, [4]);
  assert.deepEqual(b.patrols, [100]);
  assert.equal(standing(b, 0).points, 6);
  advanceBook(b, 102, 0, 0, 3);
  assert.deepEqual(b.patrols, [100, 102]);
  assert.equal(standing(b, 0).points, 8);
  assert.equal(advanceBook(b, 102, 2, 0, 2), false);
});

test('bad save data cannot create spurious patrols or out-of-range wave records', () => {
  const b = restoreBook({ day: 100, best: [-5, 1e6], patrols: [99, 99, '100'], stamps: [0, 1, 1, 8, 404] },
    [4, 6], [], 100);
  assert.deepEqual(b, { day: 100, best: [0, 6], patrols: [99], stamps: [1] });
  assert.equal(standing(b, 50).target, undefined);
});
