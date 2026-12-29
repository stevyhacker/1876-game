import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, jumpCue } from '../../v3/src/race.ts';
import { Records, validRun } from '../../v3/src/records.ts';
import { JumpReplay } from '../src/replay.ts';
import { breed, championship, profile, scoreRound, importRun, crosses } from '../src/career.ts';

test('the first clean jump remains replayable after the finish without changing the result', () => {
  const race = new Race(0);
  const clip = new JumpReplay();
  while (!race.player.finish && race.elapsed < 120) {
    if (jumpCue(race.player, race.next, race.track) === 'ready') race.jump();
    race.step();
    clip.record(race.player);
  }
  const before = structuredClone(race.player);
  assert.ok(before.finish);
  assert.ok(clip.ready);
  assert.equal(clip.sample(0)!.rider.height, 0);
  assert.ok(clip.sample(2.4)!.rider.height >= race.track.obstacles[0].height);
  assert.equal(clip.sample(4.7)!.rider.height, 0);
  assert.equal(clip.sample(5), undefined);
  assert.deepEqual(race.player, before);
  assert.equal(new JumpReplay().sample(0), undefined);
});

test('all twelve foal/course combinations reach the finish and produce replayable rides', () => {
  for (const i of [0, 1, 2]) {
    let cup = championship();
    for (let track = 0; track < 4; track++) {
      const race = new Race(track, crosses[i][0]);
      const p = race.player;
      p.horse = breed(i);
      while (!p.finish && race.elapsed < 150) {
        const shoe = race.track.shoes[p.shoe];
        if (shoe && shoe.at - p.d < 30) race.steer(shoe.lane - p.lane);
        if (jumpCue(p, race.next, race.track) === 'ready') race.jump();
        race.boost = p.energy > (race.boost ? 8 : 50);
        race.step();
      }
      assert.ok(p.finish);
      const run = { time: p.finish, mount: crosses[i][0], frames: race.trace.frames };
      assert.ok(validRun(run, track));
      const imported = importRun(JSON.stringify({ version: 1, course: track, run }));
      const ghost = new Race(track, 0, imported.run);
      while (ghost.elapsed <= p.finish + 0.1 && !ghost.player.finish) ghost.step();
      assert.equal(ghost.pack[1].finish, p.finish);
      scoreRound(cup, race);
      scoreRound(cup, race);
      assert.equal(cup.round, track + 1);
      assert.equal(
        cup.table.reduce((a, b) => a + b, 0),
        28 * cup.round,
      );
      if (track !== 3) cup = profile(JSON.stringify({ cup })).cup!;
    }
  }
});
test('untrusted rides and broken saves do not enter the race', () => {
  for (const invalid of [
    '{',
    'null',
    '{}',
    ' '.repeat(112001),
    JSON.stringify({ version: 1, course: 0, run: { mount: 0, time: 41, frames: [1] } }),
  ])
    assert.throws(() => importRun(invalid));
  assert.deepEqual(profile('invalid'), profile(null));
  assert.equal(profile('{"cup":{"round":2,"table":[10]}}').cup, null);
});
test('3D records cannot clobber 2D campaign data', () => {
  const seen = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => seen.get(key),
      setItem: (key: string, v: string) => seen.set(key, v),
    },
  });
  const original = new Records();
  original.data.mount = 1;
  original.save();
  const three = new Records('galop-3d:1');
  three.data.mount = 2;
  three.save();
  assert.equal(new Records().data.mount, 1);
  assert.equal(new Records('galop-3d:1').data.mount, 2);
  Reflect.deleteProperty(globalThis, 'localStorage');
});
