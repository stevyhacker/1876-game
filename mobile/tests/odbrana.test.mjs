import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Front, basic, trial } from '../odbrana/front.ts';
import { maps, chapters, weekly, weekAt } from '../odbrana/campaign.ts';
import { designs, heroes } from '../odbrana/arsenal.ts';
import { defend } from './commander.ts';
import { distance } from '../../v2/src/field.ts';

test('36 separate layouts and configured waves across seven chapters', () => {
  assert.equal(maps.length, 36);
  assert.equal(new Set(maps.map((m) => JSON.stringify(m.roads.map((r) => r.dots)))).size, 36);
  assert.equal(maps[29].name, 'Vučji do');
  for (const { start, end } of chapters) {
    assert.ok(maps[end].boss);
    for (const { waves, roads, sites, boss } of maps.slice(start, end + 1)) {
      assert.ok(sites.length >= 6);
      for (const p of sites) {
        assert.ok(sites.every((q) => q === p || distance(p, q) > 82));
        assert.ok(roads.every((r) => distance(p, r.closest(p)) >= 76));
      }
      const groups = waves.flatMap((w) => w.groups);
      assert.equal(
        groups.some((g) => g[1] === 'chief'),
        !!boss,
      );
      for (const [index, , amount] of groups) {
        assert.ok(index < roads.length);
        assert.ok(amount > 0);
      }
    }
  }
});
test('eight buildings, cost, sale, exclusive level three choices', () => {
  assert.equal(designs.length, 8);
  for (const [type, d] of designs.entries())
    for (const fork of [0, 1]) {
      const b = new Front(basic());
      b.cash = 800;
      assert.ok(b.act('place', 0, type));
      assert.ok(!b.act('place', 0, type));
      if (type === 7) assert.ok(!b.act('place', 1, type));
      assert.ok(!b.act('raise', 0, 1)); // no fork until the last upgrade
      assert.ok(b.act('raise', 0));
      assert.ok(!b.act('raise', 0, 3));
      assert.ok(b.act('raise', 0, fork));
      const post = b.bases[0];
      assert.equal(post.fork, fork);
      assert.equal(post.level, 3);
      assert.equal(post.spent, d.cost.reduce((a, n) => a + n) - 20);
      assert.ok(!b.act('raise', 0, 1 - fork));
      assert.ok(b.act('remove', 0));
      assert.equal(b.cash, 800);
    }
});
test('each hero has an independent timed power. Cannot cast during planning', () => {
  for (const [hero, h] of heroes.entries()) {
    const b = new Front({ ...basic(), hero });
    assert.ok(!b.act('skill'));
    b.act('send');
    for (let i = 0; i < 300; i++) b.step();
    assert.ok(b.act('skill'));
    assert.equal(b.skill, h.wait);
    assert.ok(!b.act('skill'));
    assert.ok(Front.replay(b.snapshot()).skill === b.skill);
  }
});
function status(b) {
  return {
    hp: b.hp,
    score: b.score,
    t: b.time,
    cash: b.cash,
    wave: b.wave,
    cleared: b.cleared,
    skill: b.skill,
    bases: b.bases.map((z) => (z ? [z.variant, z.fork, z.hits, z.cd, z.spent] : null)),
    enemies: b.enemies.map((e) => [e.kind, e.hp, e.d, e.lane, e.x, e.y, e.slow]),
    friends: b.friends.map((f) => [f.role, f.hp, f.ready, f.x, f.y]),
    shots: b.shots.map((s) => [s.time, s.duration, s.to]),
  };
}
test('planning idle time and rotations do not change deterministic resumes', () => {
  let current = new Front(basic());
  for (let n = 0; n < 15; n++) current.frame(0.21);
  current.act('place', 1, 1);
  current.act('place', 0, 0);
  current.act('hero', 121, 307);
  current.act('send');
  for (let n = 0; n < 1320; n++) {
    if (n === 711) current.act('aid', 182, 220);
    if (n === 824) current.act('skill');
    current.step();
  }
  assert.ok(!current.over);
  const replayed = Front.replay(JSON.parse(JSON.stringify(current.snapshot())));
  assert.deepEqual(status(current), status(replayed));
  for (let n = 0; n < 2160; n++) {
    current.step();
    replayed.step();
  }
  assert.deepEqual(status(current), status(replayed));
  assert.equal(current.mode, replayed.mode);
  assert.throws(() => Front.replay({ ...current.snapshot(), at: Infinity }));
  assert.throws(() => Front.replay({ ...current.snapshot(), moves: [[0, 'place', 20, 1, 0]] }));
});
test('the full journey has a winning route in each map with earned perks only', () => {
  for (const { id, name } of maps) {
    const perks = {
      coins: Math.min(2, Math.floor(id / 3)),
      stone: Math.min(2, Math.floor(id / 5)),
      hearts: id > 12 ? 1 : 0,
      time: 0,
    };
    let run;
    for (const style of [0, 1, 2, 3]) {
      run = defend({ ...basic(id), perks }, style);
      if (run.mode === 'won') break;
    }
    assert.equal(run.mode, 'won', name);
    assert.equal(run.cleared, maps[id].waves.length);
    const replay = Front.replay(run.snapshot());
    assert.equal(replay.score, run.score);
    assert.equal(replay.hp, run.hp);
  }
});
test('weekly change at Monday UTC, banned towers and rotating hero', () => {
  const start = Date.UTC(2026, 11, 14);
  assert.equal(weekAt(start - 1) + 1, weekAt(start));
  assert.equal(weekAt(start + 6 * 86400000), weekAt(start));
  for (let n = weekAt(start); n < weekAt(start) + 52; n++) {
    const b = new Front(trial(n));
    assert.equal(b.config.hero, weekly(n).hero);
    assert.ok(!b.act('place', 0, b.limit));
    assert.ok(b.act('place', 0, 0));
  }
});

test('local endless checkpoints preserve the live field, links and future random spawns', () => {
  const b = new Front({ ...basic(1), mode: 'endless' });
  assert.ok(b.act('place', 0, 0));
  assert.ok(b.act('place', 1, 1));
  for (let n = 0; n < 1610; n++) assert.ok(b.act('target', 0));
  assert.equal(b.moves.length, 0);
  assert.ok(b.act('send'));
  assert.ok(b.act('aid', 301, 241));
  assert.ok(b.act('slide', 361, 286));
  const checkpoint = (b) => JSON.parse(JSON.stringify(b.checkpoint()));
  const verify = (left, right) => {
    assert.deepEqual(status(left), status(right));
    assert.deepEqual(checkpoint(left), checkpoint(right));
  };
  let next = Front.resume(checkpoint(b));
  assert.ok(next.friends.includes(next.hero));
  assert.equal(next.friends.find((f) => f.role === 'ally').base, next.bases[1]);
  assert.ok(next.shots.length > 0);
  for (let step = 0; step < 2800 && !b.over; step++) {
    if (step % 197 === 0) {
      verify(b, next);
      next = Front.resume(checkpoint(b));
    }
    if (step === 550) {
      b.act('skill');
      next.act('skill');
    }
    if (step === 1260) {
      b.act('send');
      next.act('send');
    }
    b.step();
    next.step();
  }
  verify(b, next);
  assert.throws(() => Front.replay(checkpoint(b)));
  const late = checkpoint(b);
  late.state.clock = 108001;
  assert.equal(Front.resume(late).clock, 108001);
  assert.throws(() => Front.resume({ ...late, config: trial(weekAt()) }));
});

test('vows change legal orders and health without modifying normal matches', () => {
  const vow = (id) => new Front({ ...basic(id), mode: 'valor', hero: 1 });
  const four = vow(0);
  four.cash = 3000;
  for (let n = 0; n < 4; n++) assert.ok(four.act('place', n, 0));
  assert.ok(!four.act('place', 4, 1));
  assert.ok(four.act('remove', 0));
  assert.ok(four.act('place', 4, 1));
  const distinct = vow(1);
  assert.ok(distinct.act('place', 0, 0));
  assert.ok(!distinct.act('place', 1, 0));
  assert.ok(distinct.act('place', 1, 1));
  const low = vow(3);
  low.cash = 800;
  assert.ok(low.act('place', 0, 0));
  assert.ok(low.act('raise', 0));
  assert.ok(!low.act('raise', 0));
  for (const [id, op] of [
    [2, 'aid'],
    [4, 'slide'],
  ]) {
    const b = vow(id);
    assert.ok(b.act('send'));
    b.step();
    assert.ok(!b.act(op, 300, 240));
    assert.ok(!Front.replay(b.snapshot()).act(op, 300, 240));
  }
  const last = vow(5);
  assert.equal(last.hp, 10);
  last.act('send');
  assert.ok(last.act('skill'));
  assert.equal(last.hp, 10);
  assert.equal(new Front(basic(5)).hp, 20);
});

test('captain orders can be stopped by an intercept or a direct rockfall, with legacy rules preserved', () => {
  for (const op of ['hero', 'slide', 'miss', 'legacy']) {
    const b = new Front({ ...basic(0), signals: op !== 'legacy' });
    b.act('send');
    b.spawn({ time: b.time, road: 0, wave: 1, kind: 'chief' });
    const e = b.boss;
    e.hp = e.max * 0.6;
    b.step();
    if (op === 'legacy') {
      assert.equal(b.signal, undefined);
      continue;
    }
    assert.equal(b.signal.kind, 'rally');
    if (op === 'hero') {
      Object.assign(b.hero, { x: e.x, y: e.y });
      b.step();
    } else {
      b.impact({ kind: 'slide', to: { x: e.x + (op === 'miss' ? 130 : 0), y: e.y }, radius: 108, damage: 1 });
    }
    assert.equal(b.interrupted, op !== 'miss');
    assert.equal(!!b.signal, op === 'miss');
  }
});
test('a barrage locks the target and survives a checkpoint without firing twice', () => {
  const b = new Front({ ...basic(0), mode: 'endless', signals: true });
  b.act('place', 0, 0);
  b.act('send');
  b.spawn({ time: b.time, road: 0, wave: 1, kind: 'chief' });
  b.boss.hp *= 0.6;
  b.step();
  assert.equal(b.signal.kind, 'barrage');
  const copy = Front.resume(JSON.parse(JSON.stringify(b.checkpoint())));
  assert.deepEqual(copy.signal, b.signal);
  copy.time = copy.signal.until;
  copy.step();
  assert.ok(copy.bases[0].cd > 1.9);
  assert.equal(copy.signal, undefined);
  const cd = copy.bases[0].cd;
  copy.step();
  assert.ok(copy.bases[0].cd <= cd);
});
