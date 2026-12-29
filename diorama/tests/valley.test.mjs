import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameRules } from '../community/rules.mjs';
import { community } from '../community/server.mjs';
const {
  maps,
  trial,
  weekAt,
  basic,
  equip,
  Front,
  ValleyFront,
  defend,
  proofOf,
  verify,
  decode,
  encode,
  template,
  decodeChart,
} = await gameRules(true);
const fresh = (overrides = {}) => new ValleyFront(equip({ ...basic(), ...overrides }));
test('All routes have usable targets, attacks close a crossing and reopen after five seconds', () => {
  for (const { id } of maps) {
    const b = fresh({ id });
    assert.ok(b.sites.length);
    const p = b.sites[0];
    assert.ok(b.act('send'));
    assert.ok(b.act('slide', p.x, p.y));
    for (let i = 0; i < 24; i++) b.step();
    assert.deepEqual(b.blocked, p);
    const copy = ValleyFront.resume(JSON.parse(JSON.stringify(b.checkpoint())));
    assert.deepEqual(copy.blocked, p);
    assert.equal(copy.report.blocks, 1);
    for (let i = 0; i < 303; i++) b.step();
    assert.equal(b.blocked, undefined);
  }
});
test('Endless barriers, kit and units survive checkpoints. Old tapes stay on the original rules', () => {
  const b = new ValleyFront(equip({ ...basic(), mode: 'endless' }, 2, 2));
  assert.ok(b.hero.hp > fresh().hero.hp * 1.3);
  const p = b.sites[0];
  b.act('send');
  b.act('slide', p.x, p.y);
  for (let i = 0; i < 85; i++) b.step();
  const copy = ValleyFront.resume(JSON.parse(JSON.stringify(b.checkpoint())));
  assert.deepEqual(copy.blocked, b.blocked);
  for (let i = 0; i < 350; i++) {
    copy.step();
    b.step();
  }
  assert.deepEqual(JSON.stringify(copy.checkpoint()), JSON.stringify(b.checkpoint()));
  const old = new Front(basic());
  old.act('send');
  old.step();
  assert.equal(Front.resume(old.snapshot()).constructor, Front);
});
test('Boss orders are telegraphed, resolve in two phases and can be interrupted by either tool', () => {
  for (const role of ['ram', 'rider', 'shade', 'banner', 'drummer', 'marshal']) {
    const b = fresh();
    b.field = { ...b.field, boss: role };
    b.act('send');
    b.spawn({ time: 0, road: 0, kind: 'chief', wave: 3 });
    const e = b.boss;
    e.hp = Math.floor(e.max * 0.62);
    b.step();
    assert.equal(e.phase, 2);
    assert.ok(e.cast);
    b.hero.x = e.x;
    b.hero.y = e.y;
    b.step();
    assert.equal(b.report.interrupts, 1);
    assert.equal(e.cast, undefined);
    b.hero.x = b.hero.home.x = 880;
    b.hero.y = b.hero.home.y = 430;
    for (let j = 0; j < 90; j++) b.step();
    e.hp = Math.floor(e.max * 0.29);
    b.step();
    assert.equal(e.phase, 3);
    assert.ok(e.cast);
    assert.ok(b.act('slide', e.x, e.y));
    for (let j = 0; j < 24; j++) b.step();
    assert.equal(b.report.interrupts, 2);
  }
});
test('Unanswered artillery suppression, counter formations and equipment bonuses', () => {
  const b = fresh();
  b.act('place', 0, 0);
  b.act('place', 1, 0);
  b.act('send');
  b.spawn({ time: 0, road: 0, kind: 'chief', wave: 3 });
  const boss = b.boss;
  boss.hp = Math.floor(boss.max * 0.6);
  b.step();
  assert.equal(boss.cast, 'barrage');
  for (let i = 0; i < 140; i++) b.step();
  assert.ok(!boss.cast && b.bases[0].cd > 2);
  for (const [tower, kind, tactic] of [
    [0, 'guard', 'shield'],
    [1, 'scout', 'sappers'],
    [2, 'line', 'scatter'],
  ]) {
    const game = fresh();
    game.cash = 600;
    game.act('place', 0, tower);
    game.act('place', 1, tower);
    for (let j = 0; j < 3; j++) game.spawn({ time: 0, road: 0, kind, wave: 3 });
    assert.equal(game.report.last, tactic);
  }
  const horn = new ValleyFront(equip(basic(), 3, 3));
  assert.equal(horn.cooldown('aid'), b.cooldown('aid') * 0.8);
  assert.equal(horn.cooldown('slide'), b.cooldown('slide'));
});
const week = weekAt();
const run = defend(equip(trial(week), 3, 3), 2, true, ValleyFront);
const proof = proofOf(run);
test('Weekly replays enforce weather, time, kit, legal actions and exact week', () => {
  assert.equal(run.config.kit, 0);
  assert.equal(run.config.rank, 0);
  const entry = verify('Čedo', decode('run', encode('run', proof)));
  assert.equal(entry.score, run.score);
  assert.throws(() => verify('X', { ...proof, at: proof.at + 1 }));
  assert.throws(() => verify('X', { ...proof, week: week - 1 }));
  assert.throws(() => verify('X', { ...proof, score: 100000 }));
  assert.throws(() => verify('X', { ...proof, moves: [[0, 'place', 999, 0, 0]] }));
  assert.throws(() => decode('map', encode('run', proof)));
});
test('Private preview shares charts and replay-verified results without accepting scripts or scores', async (t) => {
  const server = await community();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const html = await (await fetch(origin)).text();
  assert.ok(html.includes('name="odbrana-community"'));
  const send = (path, data, cookie = '') =>
    fetch(origin + '/community/' + path, {
      method: 'POST',
      body: JSON.stringify({ name: 'Miloš', data }),
      headers: { origin, cookie, 'Content-Type': 'application/json' },
    });
  const chart = template('Žabljak');
  assert.deepEqual(decodeChart(decode('map', encode('map', chart))), chart);
  assert.equal((await send('maps', chart)).status, 200);
  assert.equal((await send('maps', chart)).status, 200);
  assert.equal((await send('maps', { ...chart, name: '<script>' })).status, 400);
  assert.deepEqual(await (await fetch(origin + '/community/maps')).json(), [{ name: 'Miloš', chart }]);
  assert.equal((await send('scores', { ...proof, score: 9999 })).status, 400);
  const res = await send('scores', proof);
  assert.equal(res.status, 200);
  await send('scores', proof, res.headers.get('set-cookie').split(';')[0]);
  const board = await (await fetch(origin + '/community/scores')).json();
  assert.deepEqual(board, [verify('Miloš', proof)]);
});

test('Daily orders rotate through unlocked starting maps and require campaign victories', async () => {
  const { orderFor, fulfilled, decoration } = await gameRules();
  const cycle = new Set();
  for (let d = 0; d < 15; d++) {
    const { map, goal } = orderFor(d);
    cycle.add(map + '-' + goal);
    const b = fresh({ id: map });
    b.report.blocks = 1;
    b.moves = [
      [0, 'place', 0, 0, 0],
      [0, 'place', 1, 3, 0],
      [0, 'place', 2, 1, 0],
    ];
    assert.equal(fulfilled(b, d), false);
    b.mode = 'won';
    assert.ok(fulfilled(b, d));
    b.hp = 13;
    b.report.blocks = 0;
    b.moves.pop();
    assert.equal(fulfilled(b, d), false);
  }
  assert.equal(cycle.size, 15);
  assert.deepEqual([0, 1, 3, 7, 8].map(decoration), [0, 1, 2, 3, 3]);
});

test('All eight level III choices have distinct, valid geometry', async () => {
  const { Carve } = await import('../src/world/carve.ts');
  const { fort } = await import('../src/odbrana/forts.ts');
  for (let type = 0; type < 8; type++) {
    const shapes = [0, 1].map((branch) => {
      const g = new Carve();
      fort(g, type, 3, branch);
      const mesh = g.done();
      const positions = mesh.getAttribute('position');
      assert.ok(positions.array.every(Number.isFinite));
      assert.ok(mesh.getAttribute('normal').array.every(Number.isFinite));
      assert.ok(mesh.index.array.every((i) => i < positions.count));
      mesh.dispose();
      return positions.array;
    });
    assert.notDeepEqual(shapes[0], shapes[1]);
  }
});
