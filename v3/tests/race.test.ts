import { test } from 'node:test';
import assert from 'node:assert/strict';
import { random } from '../../src/math.ts';
import { course, tracks, STEP, COUNTDOWN, stable, LANE, clearsLane, formatTime } from '../src/courses.ts';
import { Race, hoofbeats, jumpCue, maxLeapTime, jumpWindow } from '../src/race.ts';
import { Trace, Records, validRun } from '../src/records.ts';
import type { RecordRun } from '../src/records.ts';

function runFor(g: Race, seconds: number) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) g.step();
}
function ride(g: Race, style: 'idle' | 'hold' | 'jump' | 'all') {
  const p = g.player;
  while (!p.finish && g.elapsed < 145) {
    const s = g.track.shoes[p.shoe];
    if (g.phase === 'race' && style === 'all' && s && s.at - p.d < 32 && s.lane !== p.lane)
      g.steer(s.lane - p.lane);
    if ((style === 'all' || style === 'jump') && g.next && g.next.at - p.d < 0.59 * p.speed) g.jump();
    g.boost = style === 'all' ? p.energy > (g.boost ? 7 : 46) || g.remaining < 48 : style !== 'idle';
    g.step();
  }
  assert.equal(g.phase, 'finish');
  return g;
}

test('Routes are reproducible, have separate approaches and finish on a straight', () => {
  assert.equal(tracks.length, 4);
  for (const [i, t] of tracks.entries()) {
    const road = course(i);
    assert.equal(road.name, t.name);
    assert.equal(road.bend(0) === 0 || Math.abs(road.bend(0)) < 0.6, true);
    assert.ok(Math.abs(road.bend(t.length)) < 0.24);
    assert.deepEqual(road.shoes, course(i).shoes);
    assert.ok(road.shoes.length > 20);
    let last = 0;
    for (const gate of road.obstacles) {
      assert.ok(gate.left >= -2 && gate.right <= 2 && gate.left <= gate.right);
      assert.ok(gate.at - last > 40);
      assert.ok(!road.bridges.some(([a, b]) => gate.at >= a && gate.at <= b));
      assert.equal(clearsLane(gate, gate.left * LANE), false);
      assert.equal(clearsLane(gate, (gate.right + 1) * LANE), true);
      assert.ok(road.shoes.every((s) => Math.abs(gate.at - s.at) >= 9));
      last = gate.at;
    }
    assert.ok(t.length - last > 44);
  }
  assert.equal(formatTime(59.999), '1:00,00');
  assert.equal(formatTime(72.844), '1:12,84');
});

test('Countdown holds the grid, pre-selecting a direction never teleports the horse', () => {
  const g = new Race();
  g.steer(1);
  g.jump();
  g.boost = true;
  runFor(g, COUNTDOWN);
  assert.equal(g.elapsed, 0);
  assert.equal(g.phase, 'race');
  assert.equal(g.player.d, 0);
  assert.equal(g.player.x, 0);
  assert.equal(g.player.energy, 100);
  g.step();
  assert.ok(g.player.x > 0 && g.player.x < 0.01);
  assert.ok(g.player.speed > 0 && g.player.speed < 0.1);
  assert.equal(g.player.height, 0);
  assert.equal(g.rank, g.pack.length);
  for (let j = 0; j < 25; j++) g.steer(-1);
  assert.equal(g.player.lane, -2);
  runFor(g, 2);
  assert.ok(g.player.x >= -2 * LANE);
});

test('Every mount has a ballistic arc, a landing and a cooldown that prevents double jumping', () => {
  for (const [i, h] of stable.entries()) {
    const g = new Race(0, i),
      p = g.player;
    runFor(g, COUNTDOWN + 0.8);
    g.jump();
    runFor(g, 0.35);
    const up = p.height;
    assert.ok(up > 0.98 && up < 1.22);
    const expected = h.leap * 0.35 - (9.81 * 0.35 * 0.35) / 2;
    assert.ok(Math.abs(up - expected) < 1e-9);
    g.jump();
    runFor(g, 0.22);
    assert.ok(p.vy < 0);
    const [early, late] = jumpWindow(p, g.next!);
    assert.ok(early > 0 && late < maxLeapTime(p));
    runFor(g, 0.5);
    assert.equal(p.height, 0);
    assert.equal(p.vy, 0);
    assert.deepEqual(g.events, ['start', 'jump', 'land']);
    assert.ok(p.leapCooldown > 0);
  }
});
test('Exhaustion limits sprinting, rest and horseshoes restore energy, and stalking saves it', () => {
  const a = new Race(),
    p = a.player;
  runFor(a, COUNTDOWN);
  a.track.shoes = [];
  a.track.obstacles = [];
  a.pack = [p];
  a.boost = true;
  runFor(a, 9.1);
  assert.equal(p.spent, true);
  assert.ok(p.energy < 10);
  a.boost = false;
  runFor(a, 3.6);
  assert.equal(p.spent, false);
  assert.ok(p.energy > 30);
  const before = p.energy;
  a.track.shoes = [0.2, 0.5, 0.8].map((d) => ({ at: p.d + d, lane: 0 }));
  runFor(a, 0.1);
  assert.equal(p.collected, 3);
  assert.ok(p.energy >= before + 48);
  assert.ok(p.kick > 1.7);
  assert.deepEqual(a.events.slice(-3), ['shoe', 'shoe', 'streak']);
  const b = new Race(),
    c = new Race();
  runFor(b, COUNTDOWN);
  runFor(c, COUNTDOWN);
  b.pack = [b.player, b.pack[1]];
  b.pack[1].lane = 0;
  b.pack[1].x = 0;
  c.pack = [c.player];
  b.boost = c.boost = true;
  runFor(b, 0.4);
  runFor(c, 0.4);
  assert.ok(b.player.draft);
  assert.ok(b.player.energy > c.player.energy);
});
test('Avoiding a partial obstacle, jumping and hitting it have distinct results', () => {
  function attempt(x: number, jump: boolean) {
    const g = new Race();
    runFor(g, COUNTDOWN);
    g.pack = [g.player];
    g.player.speed = 13;
    g.player.x = x * LANE;
    g.player.lane = x;
    g.track.obstacles = [{ at: 6, left: -1, right: 1, kind: 'hay', height: 0.61 }];
    if (jump) g.jump();
    runFor(g, 0.53);
    return g.player;
  }
  const outside = attempt(2, false),
    air = attempt(0, true),
    hit = attempt(0, false);
  assert.equal(outside.misses + outside.clean, 0);
  assert.equal(air.clean, 1);
  assert.equal(hit.misses, 1);
  assert.ok(hit.speed < outside.speed * 0.62);
  assert.ok(hit.rattle > 0.4);
});

test('Jumping on the first lit frame clears Grahovo even when a sprint runs out', () => {
  for (const [mount, horse] of stable.entries()) {
    const g = new Race(0, mount);
    g.boost = true;
    let last = -1;
    while (!g.player.finish && g.elapsed < 100) {
      if (g.player.gate !== last && jumpCue(g.player, g.next, g.track) === 'ready') {
        last = g.player.gate;
        g.jump();
      }
      g.step();
    }
    assert.ok(g.events.includes('tired'));
    assert.equal(g.player.clean, g.track.obstacles.length, horse.name);
    assert.equal(g.player.misses, 0);
    assert.equal(jumpCue(g.player, g.next, g.track), '');
  }
});
test('All three horses can win the four routes. Idle runs lose and a held sprint alone earns no medal', () => {
  for (let t = 0; t < tracks.length; t++) {
    const idle = ride(new Race(t), 'idle');
    assert.equal(idle.rank, 6);
    for (let h = 0; h < stable.length; h++) {
      const g = ride(new Race(t, h), 'all');
      assert.ok(g.player.finish < idle.player.finish);
      assert.equal(g.rank, 1, tracks[t].name + ' ' + stable[h].name);
      assert.equal(g.player.misses, 0);
      assert.ok(g.player.collected >= 20);
      assert.equal(g.standings[0], g.player);
      assert.equal(g.standings.length, 6);
      const time = g.elapsed;
      runFor(g, 0.2);
      assert.equal(g.elapsed, time);
      assert.ok(g.player.finish > g.elapsed - STEP && g.player.finish <= g.elapsed);
      assert.ok(ride(new Race(t, h), 'hold').rank > 3);
    }
  }
  assert.ok(ride(new Race(0), 'jump').rank <= 3);
  assert.ok(ride(new Race(3), 'jump').rank > 3);
});
test('Arbitrary inputs leave riders finite, inside the course and moving forward', () => {
  const rand = random(42);
  for (let t = 0; t < tracks.length; t++) {
    const race = new Race(t, t % 3);
    let ticks = 0;
    while (!race.player.finish && race.elapsed < 145) {
      if (ticks++ % 35 === 0) {
        race.steer(rand() < 0.5 ? -1 : 1);
        race.boost = rand() > 0.22;
        if (rand() < 0.27) race.jump();
      }
      const d = race.pack.map((r) => r.d);
      race.step();
      for (const r of race.pack) {
        assert.ok(r.d >= d[r.id]);
        assert.ok(Math.abs(r.x) <= 2 * LANE);
        assert.ok(r.energy >= 0 && r.energy <= 100);
        assert.ok(r.height >= 0 && r.height < 1.35);
        assert.ok(r.speed >= 0 && r.speed <= 25);
      }
    }
    assert.ok(race.player.finish);
    assert.equal(race.standings.indexOf(race.player) + 1, race.rank);
  }
});
test('The saved ghost replays measured poses, cannot block the player, and cannot earn a medal', () => {
  const g = ride(new Race(0, 2), 'all');
  const record: RecordRun = { mount: 2, time: g.player.finish, frames: g.trace.frames };
  assert.ok(validRun(record, 0));
  assert.ok(!validRun({ ...record, time: 1 }, 0));
  assert.ok(!validRun({ ...record, frames: [0, 1, 2, 3] }, 0));
  assert.ok(!validRun({ ...record, frames: record.frames.map((v, i) => (i === 17 ? -900 : v)) }, 0));
  const trial = new Race(0, 0, record);
  const rival = trial.pack[1];
  assert.equal(rival.horse, stable[2]);
  runFor(trial, COUNTDOWN + 4);
  assert.ok(Math.abs(rival.d * 10 - record.frames[160]) < 0.001);
  assert.equal(trial.player.blocked, false);
  assert.equal(trial.player.draft, false);
  Trace.read(record, record.time, rival);
  assert.equal(rival.finish, record.time);
  const book = new Records();
  const solo = ride(new Race(0, 0, record), 'idle');
  assert.equal(solo.rank, 2);
  book.result(solo);
  assert.equal(book.stage, 0);
});
test('Medals and records persist separately, damaged and unavailable storage recover', () => {
  const map = new Map<string, string>();
  const key = 'galop-1876:3';
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
    },
  });
  try {
    map.set(key, '{broken');
    const b = new Records();
    assert.equal(b.stage, 0);
    assert.equal(b.complete, false);
    assert.ok(b.persistent);
    for (const [i] of tracks.entries()) {
      const reward = b.result(ride(new Race(i), 'all'));
      assert.ok(reward.unlocked && reward.newGold && reward.personal);
      const again = new Records();
      assert.equal(again.stage, i + 1);
      assert.equal(again.golds, i + 1);
      assert.ok(again.data.scores[i].best);
    }
    assert.equal(b.complete, true);
    assert.deepEqual([...map.keys()], [key]);
    const before = b.data.scores[0].best!.time;
    b.result(ride(new Race(), 'idle'));
    assert.equal(new Records().data.scores[0].best!.time, before);
    assert.equal(new Records().data.scores[0].place, 1);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    const volatile = new Records();
    volatile.result(ride(new Race(), 'all'));
    assert.equal(volatile.persistent, false);
    assert.equal(volatile.stage, 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('Horses cut off in a pack cannot overlap, jump sideways or squeeze through a closed gap', () => {
  const rand = random(1876);
  for (let round = 0; round < 16; round++) {
    const g = new Race(round % 4, round % 3);
    const prev = g.pack.map((r) => r.x);
    for (let k = 0; k < 17000 && !g.player.finish; k++) {
      if (k % 22 === 0) {
        if (rand() < 0.56) g.steer(rand() - 0.5);
        if (rand() < 0.16) g.jump();
        g.boost = rand() > 0.2;
      }
      g.step();
      for (const a of g.pack) {
        assert.ok(Math.abs(a.x - prev[a.id]) <= 6.95 * STEP + 1e-6);
        prev[a.id] = a.x;
        if (a.finish) continue;
        for (const b of g.pack) {
          if (b.id >= a.id || b.finish) continue;
          assert.ok(Math.abs(a.x - b.x) >= 1.12 - 1e-6 || Math.abs(a.d - b.d) >= 2.76 - 1e-6);
        }
      }
    }
    assert.ok(g.player.finish);
  }
});

test('hoof contacts keep their order and do not repeat on the frame boundary', () => {
  const hits: number[] = [],
    delays: number[] = [];
  const play = (leg: number, delay: number) => {
    hits.push(leg);
    delays.push(delay);
  };
  hoofbeats(0.98, 1.22, 0.093, play);
  assert.deepEqual(hits, [0, 1]);
  assert.equal(delays[0], 0);
  assert.ok(delays[1] > 0.06 && delays[1] < 0.07);
  hoofbeats(1.22, 1.407, 0.067, play);
  hoofbeats(1.407, 1.407, 0, play);
  hoofbeats(1.407, 1.6, 0.079, play);
  hoofbeats(1.6, 1.99, 0.14, play);
  assert.deepEqual(hits, [0, 1, 2, 3]);
  assert.equal(delays[2], 0);
  assert.equal(delays[3], 0);
});
