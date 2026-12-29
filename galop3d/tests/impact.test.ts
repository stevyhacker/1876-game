import test from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../../v3/src/race.ts';
import { LANE } from '../../v3/src/courses.ts';
import { deflection, reaction } from '../src/impact.ts';

function approach(index: number, lane = 0) {
  const g = new Race();
  while (g.elapsed < 0) g.step();
  const gate = g.track.obstacles[index];
  g.pack = [g.player];
  Object.assign(g.player, { x: lane * LANE, lane, d: gate.at - 7, gate: index, speed: 14 });
  return { g, gate, p: g.player };
}

test('solid obstacles give under the leading hoof, hold through contact and return once', () => {
  for (const i of [0, 1]) {
    const { g, p, gate } = approach(i);
    let max = 0,
      previous = 0,
      returning = false;
    for (let tick = 0; tick < 175; tick++) {
      g.step();
      const bend = deflection(p, i, gate, 0);
      assert.equal(deflection(p, i, gate, -1), 0);
      assert.ok(Math.abs(previous - bend) < 0.16);
      if (p.d > gate.at && p.d < gate.at + 1.9) assert.equal(bend, 1);
      if (bend < previous) returning = true;
      if (returning) assert.ok(bend <= previous);
      previous = bend;
      max = Math.max(max, bend);
    }
    assert.equal(p.misses, 1);
    assert.equal(max, 1);
    assert.equal(previous, 0);
    assert.deepEqual(Object.values(reaction(p)), [0, 0, 0, 0, 0]);
  }
});

test('a clean jump compresses on landing without disturbing the barrier', () => {
  for (const i of [0, 1, 2]) {
    const { g, p, gate } = approach(i);
    g.jump();
    let land = 0;
    for (let j = 0; j < 210; j++) {
      g.step();
      assert.equal(deflection(p, i, gate, 0), 0);
      const { check, landing } = reaction(p);
      assert.equal(check, 0);
      land = Math.max(land, landing);
    }
    assert.equal(p.clean, 1);
    assert.ok(land > 0.99);
    assert.equal(reaction(p).landing, 0);
  }
});

test('a rider passing the open side of a hay bale leaves it still', () => {
  const { g, p, gate } = approach(1, 1);
  for (let t = 0; t < 145; t++) {
    g.step();
    assert.equal(deflection(p, 1, gate, 0), 0);
  }
  assert.equal(p.misses, 0);
  assert.equal(p.clean, 0);
});

test('rider inertia follows the horse and a splash is gentler than a rail strike', () => {
  for (const i of [0, 2]) {
    const { g, p } = approach(i);
    while (!p.misses && g.elapsed < 2) g.step();
    assert.equal(p.misses, 1);
    const frames = Array.from({ length: 102 }, () => {
      const pose = reaction(p);
      const copy = { ...p };
      g.step();
      assert.deepEqual(reaction(copy), pose);
      return pose;
    });
    const peak = (key: keyof (typeof frames)[number]) =>
      frames.reduce((a, f, t) => (f[key] > frames[a][key] ? t : a), 0);
    assert.ok(peak('check') < peak('rider') && peak('rider') < peak('rebound'));
    assert.ok(Math.abs(frames[peak('check')].check - (i ? 0.47 : 1)) < 0.005);
    assert.deepEqual(Object.values(frames.at(-1)!), [0, 0, 0, 0, 0]);
  }
});
