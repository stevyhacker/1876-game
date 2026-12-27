import { test } from 'node:test';
import assert from 'node:assert/strict';
import { journal, unlocked, valleys, roads, units, type Lane, type UnitCard } from '../src/valleys.ts';
import { restoreBattle, restoreJournal } from '../src/saves.ts';
import {
  battle,
  canSend,
  dispatch,
  leader,
  limit,
  outcome,
  rally,
  record,
  tick,
  levelOf,
  hold,
  objective,
  type Battle,
} from '../src/war.ts';

function pass(s: Battle, seconds: number) {
  for (let n = 0; n < Math.round(seconds * 60) && !s.end; n++) tick(s, 1 / 60);
}
// Use only the same orders available from the four cards and the rally button.
function play(s: Battle, interval = 1) {
  const list: UnitCard[] =
    s.level === 5
      ? ['band', 'horse', 'guard', 'band', 'horse', 'guard']
      : ['guard', 'band', 'horse', 'horse', 'band', 'guard'];
  let n = 0,
    lane: Lane = 0;
  dispatch(s, 'vuk', lane);
  for (let i = 0; !s.end && s.now < 160; i++) {
    const role = list[n % list.length];
    const main = (n % 2 ? 0 : 1) as Lane;
    if (dispatch(s, role, main) || dispatch(s, role, main ? 0 : 1)) n++;
    if (!leader(s)) dispatch(s, 'vuk', lane);
    else if (i && i % 6 === 0 && s.level >= 4) {
      const other = lane ? 0 : 1;
      if (dispatch(s, 'vuk', other)) lane = other;
    }
    rally(s);
    pass(s, interval);
    assert.ok(s.supply >= 0 && s.supply <= limit);
    assert.ok(s.morale >= 0 && s.morale <= 100);
    assert.ok(s.units.every((u) => Number.isFinite(u.at) && u.life > 0 && u.life <= u.max));
    assert.ok(s.units.filter((u) => u.role === 'vuk').length <= 1);
  }
  return s;
}
test('the first order starts the clock and the supply pool is shared by the roads', () => {
  const s = battle();
  pass(s, 30);
  assert.deepEqual(s, battle());
  assert.equal(dispatch(s, 'band', 0), true);
  assert.equal(dispatch(s, 'guard', 1), true);
  assert.equal(s.supply, 0);
  const before = structuredClone(s);
  assert.equal(dispatch(s, 'horse', 0), false);
  assert.deepEqual(s, before);
  pass(s, 3);
  assert.equal(canSend(s, 'band', 1), '');
  assert.ok(canSend(s, 'guard', 0));
  assert.ok(s.units[0].at > 15);
});
test('another order on a full road supports the front without adding a fifth overlapping squad', () => {
  const s = battle();
  for (let i = 0; i < 4; i++) {
    s.supply = limit;
    assert.ok(dispatch(s, 'guard', 0));
  }
  s.units[0].life -= 45;
  const before = s.supply,
    hp = s.units[0].life;
  assert.ok(dispatch(s, 'band', 0));
  assert.equal(s.supply, before - units.band.cost);
  assert.equal(s.units.length, 4);
  assert.equal(s.units[0].life, hp + 18);
  assert.equal(s.posts[0].support, 4);
  assert.equal(dispatch(s, 'band', 0), false);
  assert.equal(s.supply, before - units.band.cost);
  assert.ok(dispatch(s, 'band', 1));
  pass(s, 4.1);
  assert.equal(s.posts[0].support, 0);
  assert.ok(dispatch(s, 'guard', 0));
  assert.equal(s.posts[0].support, 5);
});
test('Vuk crosses between roads with a cooldown and can never be duplicated', () => {
  const s = battle();
  assert.ok(dispatch(s, 'vuk', 0));
  const id = leader(s)!.id;
  assert.equal(dispatch(s, 'vuk', 1), false);
  assert.ok(dispatch(s, 'guard', 1));
  pass(s, 4.1);
  assert.ok(!dispatch(s, 'vuk', 0));
  const before = s.supply;
  assert.ok(dispatch(s, 'vuk', 1));
  assert.equal(s.supply, before);
  pass(s, 0.6);
  assert.ok(leader(s)!.cross > 0);
  assert.ok(leader(s)!.at !== leader(s)!.from);
  pass(s, 0.95);
  assert.equal(leader(s)!.cross, 0);
  assert.equal(leader(s)!.id, id);
  assert.equal(leader(s)!.lane, 1);
  assert.equal(dispatch(s, 'vuk', 0), false);
  leader(s)!.life = 0;
  pass(s, 0.1);
  assert.equal(leader(s), undefined);
  assert.ok(s.recall > 0);
  assert.ok(!dispatch(s, 'vuk', 0));
  pass(s, 10);
  assert.ok(dispatch(s, 'vuk', 0));
  assert.notEqual(leader(s)!.id, id);
});
test('a rally heals both roads, briefly stuns opponents and cannot be double spent', () => {
  const s = battle();
  for (const n of roads) dispatch(s, 'band', n);
  pass(s, 1.5);
  assert.equal(rally(s), false);
  for (const u of s.units) u.life -= 20;
  s.morale = 100;
  assert.ok(rally(s));
  assert.equal(rally(s), false);
  assert.equal(s.morale, 0);
  assert.ok(s.units.every((u) => (u.side === 1 ? u.life === u.max : u.stun > 0)));
  pass(s, 4.6);
  assert.equal(s.boost, 0);
});
test('all six objectives are distinct, ordered, and cannot be won by waiting', () => {
  assert.equal(new Set(valleys.map((a) => a.goal)).size, 6);
  for (const [i, v] of valleys.entries()) {
    const s = battle(i);
    assert.equal(levelOf(s).name, v.name);
    assert.ok(
      v.orders.every(
        ([at, lane, role], j) => at >= (v.orders[j - 1]?.[0] ?? 0) && roads.includes(lane) && units[role],
      ),
    );
    dispatch(s, 'band', 1);
    pass(s, 120);
    assert.equal(s.end, 'lost', v.name);
    const before = structuredClone(s);
    pass(s, 2);
    tick(s, 1);
    assert.ok(!dispatch(s, 'vuk', 0));
    assert.deepEqual(s, before);
  }
});
for (const [i, v] of valleys.entries())
  test(v.name + ' can be won with three stars using the card deck', () => {
    const s = play(battle(i));
    assert.equal(s.end, 'won', objective(s));
    assert.equal(outcome(s), 3, Math.ceil(s.now) + ' s, HP ' + s.home);
    if (i === 1) assert.ok(s.control >= hold);
    if (i === 2) assert.ok(s.posts.every((p) => p.cart >= 90));
    if (i === 3 || i === 5) assert.ok(s.posts.every((p) => p.tower === 0));
    if (i === 4) {
      assert.equal(s.wave, 5);
      assert.ok(!s.units.some((u) => u.side < 0));
    }
    if (i === 5) assert.ok(s.lastStand && s.enemy === 0);
  });
test('the bridge clock advances only under joint control', () => {
  const s = battle(1);
  dispatch(s, 'horse', 0);
  s.orders = [];
  s.due = 90;
  pass(s, 8);
  assert.equal(s.posts[0].owner, 1);
  assert.equal(s.control, 0);
  dispatch(s, 'horse', 1);
  pass(s, 8);
  assert.ok(s.control > 1 && s.control < hold);
  s.units = s.units.filter((u) => u.lane === 0);
  s.posts[1].owner = -1;
  const held = s.control;
  pass(s, 3);
  assert.equal(s.control, held);
  assert.equal(s.end, '');
});
test('a caravan with no escort never advances on its own', () => {
  const s = battle(2);
  dispatch(s, 'horse', 1);
  pass(s, 6);
  assert.equal(s.posts[0].cart, 0);
  assert.ok(s.posts[1].cart > 0);
  s.units = s.units.filter((u) => u.side !== 1);
  const x = s.posts[1].cart;
  pass(s, 5);
  assert.equal(s.posts[1].cart, x);
});
test('siege cannot finish through one route, even with no reinforcements', () => {
  const s = battle(5);
  s.orders = [];
  s.due = 120;
  dispatch(s, 'horse', 1);
  dispatch(s, 'vuk', 1);
  pass(s, 38);
  assert.equal(s.posts[1].tower, 0);
  assert.ok(s.posts[0].tower > 0);
  assert.equal(s.enemy, levelOf(s).enemy);
  assert.equal(s.end, '');
});
test('roundtrip saves carry pending reinforcements and Vuk mid-crossing exactly', () => {
  const a = battle(3);
  dispatch(a, 'vuk', 1);
  dispatch(a, 'guard', 0);
  pass(a, 5);
  dispatch(a, 'vuk', 0);
  pass(a, 0.25);
  const copy = restoreBattle(JSON.parse(JSON.stringify(a)));
  assert.ok(copy);
  for (const s of [a, copy]) {
    pass(s, 10);
    dispatch(s, 'horse', 0);
    pass(s, 10);
  }
  assert.deepEqual(copy, a);
});
test('A damaged quick save cannot block valid campaign progress or older battles', () => {
  const b = battle();
  dispatch(b, 'guard', 1);
  assert.equal(restoreBattle({ level: 0, units: [], posts: [{}, {}] }), null);
  assert.equal(restoreBattle({ ...b, posts: [null, null] }), null);
  assert.equal(restoreBattle({ ...b, orders: [[1, 2, 'band']] }), null);
  assert.equal(restoreBattle({ ...b, units: [{ ...b.units[0], role: 'missing' }] }), null);
  const legacy = b.posts.map(({ meter, owner, cart, tower }) => ({ meter, owner, cart, tower }));
  assert.deepEqual(restoreBattle({ ...b, posts: legacy }), b);
  assert.deepEqual(restoreBattle({ ...b, fx: null })?.fx, []);
  const book = restoreJournal({ stars: [3, 2, null], times: [20, 31, -1], record: 87 });
  assert.equal(unlocked(book), 2);
  assert.deepEqual(book.stars, [3, 2, 0, 0, 0, 0]);
  assert.deepEqual(book.times, [20, 31, 0, 0, 0, 0]);
  assert.equal(book.record, 87);
});
test('replays preserve the fastest time and all earned stars, independent of free play', () => {
  const j = journal(),
    s = play(battle(0));
  assert.equal(unlocked(j), 0);
  record(j, s);
  assert.equal(unlocked(j), 1);
  const best = s.now;
  s.now += 120;
  s.home = 10;
  record(j, s);
  assert.equal(j.times[0], best);
  assert.equal(j.stars[0], 3);
  const a = play(battle(0, 'practice'));
  assert.equal(a.end, 'won');
  record(j, a);
  assert.equal(j.times[0], best);
  const f = battle(0, 'frontier');
  dispatch(f, 'band', 1);
  pass(f, 92);
  assert.equal(f.end, 'lost');
  record(j, f);
  assert.equal(j.record, f.now);
  assert.equal(unlocked(j), 1);
});
test('frontier keeps scheduling attacks after all five authored waves', () => {
  const s = battle(0, 'frontier');
  s.home = 99999;
  dispatch(s, 'band', 0);
  pass(s, 82);
  assert.ok(s.wave > 5);
  assert.ok(s.orders.length);
  assert.equal(s.end, '');
});
test('the stars follow the time and camp percentage shown on the results screen', () => {
  const s = battle(0),
    l = levelOf(s);
  s.end = 'won';
  s.now = l.par + 59 / 60;
  s.home = l.home * 0.7;
  assert.equal(outcome(s), 3);
  s.now = l.par + 1 - 1e-12;
  assert.equal(outcome(s), 2);
  s.home--;
  assert.equal(outcome(s), 1);
});
