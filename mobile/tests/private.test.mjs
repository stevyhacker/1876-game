import { test } from 'node:test';
import assert from 'node:assert/strict';
import { privateServer } from '../server/private.mjs';
import { trial } from '../odbrana/front.ts';
import { weekAt } from '../odbrana/campaign.ts';
import { defend } from './commander.ts';
import { once } from 'node:events';

test('private service replays matches and keeps only anonymous, consented counters', async (t) => {
  let now = Date.UTC(2026, 11, 14, 0, 5, 0);
  const { server, summary } = privateServer({ clock: () => now });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const prefix = 'http://127.0.0.1:' + server.address().port + '/v1/';
  const post = (path, value, origin = 'null') =>
    fetch(prefix + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify(value),
    });
  const get = () => fetch(prefix + 'scores').then((r) => r.json());
  const submit = (replay, player = null) => post('scores', { replay, player });
  assert.deepEqual((await get()).scores, []);
  const week = weekAt(now);
  const run = defend(trial(week), 2);
  assert.equal(run.mode, 'won');
  const tape = run.snapshot();
  assert.equal((await submit({ ...tape, score: 900000 })).status, 400);
  assert.equal((await submit({ ...tape, at: 1e8 })).status, 400);
  assert.equal((await submit({ ...tape, at: tape.at - 1 })).status, 400);
  assert.equal((await submit({ ...tape, config: { ...tape.config, school: 1 } })).status, 400);
  assert.equal((await submit({ ...tape, moves: [[0, 'raise', 0, 1, 0], ...tape.moves] })).status, 400);
  assert.equal((await submit(tape, 'bad')).status, 400);
  const result = await submit(tape);
  assert.equal(result.status, 200);
  const { player, alias } = await result.json();
  assert.match(player, /^[0-9a-f]{64}$/);
  assert.equal((await submit(tape, player)).status, 200);
  assert.equal((await submit(tape)).status, 409);
  assert.deepEqual(await get(), { week, scores: [{ alias, score: run.score }] });
  assert.equal(
    (await post('usage', { app: 'junak', event: 'open', value: 1 }, 'https://example.org')).status,
    403,
  );
  assert.equal((await post('usage', { app: 'junak', event: 'open', value: 1, player })).status, 400);
  assert.equal((await post('usage', { app: 'odbrana', event: 'open', value: 1e4 })).status, 400);
  assert.equal((await post('usage', { app: 'katun', event: 'play', value: 1 })).status, 204);
  assert.equal((await post('usage', { app: 'katun', event: 'play', value: 1 })).status, 204);
  assert.equal((await post('usage', { bad: 'x'.repeat(280) })).status, 413);
  assert.equal((await fetch(prefix + 'usage')).status, 405);
  assert.deepEqual(JSON.parse(JSON.stringify(summary())), [
    { day: '2026-12-14', app: 'katun', event: 'play', total: 2 },
  ]);
  now += 7 * 86400000;
  assert.equal((await submit(tape, player)).status, 400);
  assert.deepEqual((await get()).scores, []);
});

test('loopback restart preserves records, excludes raw player data and rotates public aliases', async (t) => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { DatabaseSync } = await import('node:sqlite');
  const dir = await mkdtemp(join(tmpdir(), '1876-weekly-')),
    file = join(dir, 'game.sqlite');
  let now = Date.UTC(2026, 11, 15);
  let api;
  const boot = async () => {
    api = privateServer({ clock: () => now, file });
    api.server.listen(0, '127.0.0.1');
    await once(api.server, 'listening');
    return 'http://127.0.0.1:' + api.server.address().port + '/v1/';
  };
  const shutdown = () => new Promise((resolve) => api.server.close(resolve));
  t.after(async () => {
    if (api?.server.listening) await shutdown();
    await rm(dir, { recursive: true, force: true });
  });
  let prefix = await boot();
  const player = '01'.repeat(32);
  const submit = async () => {
    const config = trial(weekAt(now));
    const run = [0, 1, 2, 3].map((n) => defend(config, n)).find((b) => b.mode === 'won');
    const res = await fetch(prefix + 'scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player, replay: run.snapshot() }),
    });
    assert.equal(res.status, 200);
    return res.json();
  };
  const first = await submit();
  await shutdown();
  prefix = await boot();
  assert.deepEqual((await fetch(prefix + 'scores').then((r) => r.json())).scores, first.scores);
  const again = await submit();
  assert.equal(again.alias, first.alias);
  assert.equal(again.scores.length, 1);
  now += 7 * 86400000;
  const after = await submit();
  assert.notEqual(after.alias, first.alias);
  assert.equal(after.scores.length, 1);
  now += 7 * 86400000;
  assert.deepEqual((await fetch(prefix + 'scores').then((r) => r.json())).scores, []);
  await shutdown();
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare('SELECT * FROM weekly').all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].week, after.week);
    assert.notEqual(rows[0].player, player);
    assert.equal(rows[0].alias, after.alias);
    assert.deepEqual(Object.keys(rows[0]), ['week', 'player', 'alias', 'score', 'proof']);
  } finally {
    db.close();
  }
});
