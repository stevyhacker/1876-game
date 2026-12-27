import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, ground, symbols } from '../src/game/chapters.ts';
import type { Hazard } from '../src/game/chapters.ts';
import { Run, Stepper, STEP, SWING, LIFE, STRIDE, RUN_OUT, FLAG_REACH } from '../src/game/simulation.ts';
import { joint, point, pose } from '../src/game/pose.ts';
import { parseLedger, Records } from '../src/game/records.ts';
import { random } from '../src/math.ts';
import { Resolution } from '../src/art/resolution.ts';

test('only sustained low frame rates reduce render density, with a stable lower bound', () => {
  const quality = new Resolution(2.4);
  for (let i = 0; i < 480; i++) assert.ok(!quality.sample(i % 107 === 0 ? 0.5 : 1 / 60));
  assert.equal(quality.density, 2.4);
  for (let i = 0; i < 95; i++) quality.sample(i % 3 === 0 ? 1 / 30 : 1 / 60);
  assert.ok(quality.density < 2.4 && quality.density > 1.3);
  for (let i = 0; i < 380; i++) quality.sample(1 / 25);
  assert.equal(quality.density, 1.3);
  const standard = new Resolution(1);
  for (let i = 0; i < 200; i++) assert.ok(!standard.sample(1 / 24));
});

function advanceTo(run: Run, goal: () => boolean, seconds = 14) {
  for (let i = 0; i < seconds / STEP; i++) {
    if (goal()) return;
    run.advance();
  }
  assert.fail('Timed out on ' + run.chapter.name + ' at ' + run.x + ' while ' + run.state);
}

function play(index: number, fps: number, seed: number, guided: boolean, hold: boolean, replay?: number) {
  const stepper = new Stepper();
  const r = random(seed);
  const run = new Run(index, undefined, guided ? new Set() : new Set<Hazard>(['guard', 'volley', 'wall']), replay);
  let last = run.target;
  let tapped = false;
  let lead = 0.31;
  const marks = [];
  for (let i = 0; i < fps * 100; i++) {
    const e = run.target;
    if (run.state !== 'playing') break;
    if (last !== e) {
      last = e;
      tapped = false;
      lead = 0.2 + r() * 0.24;
    }
    if (run.duel) {
      if (run.duel.phase === 'signal' && run.duel.clock > 0.25) {
        const move = run.signal!;
        run.press(move);
        if (!hold) run.release(move);
        marks.push(move);
      }
    } else if (!tapped && e && e.kind !== 'duel' && run.approach(e) < lead) {
      const move = symbols[e.kind];
      run.press(move);
      if (!hold) run.release(move);
      marks.push(move);
      tapped = true;
    }
    const alpha = stepper.tick(run, (0.78 + 0.44 * r()) / fps);
    assert.ok(alpha >= 0 && alpha <= 1);
    const { x, y } = run.sample(alpha);
    assert.ok(Number.isFinite(y) && x >= 0);
    assert.ok(run.hp >= 0 && run.hp <= LIFE);
  }
  return { run, marks };
}

test('campaign ends at Vučji do with a six-beat duel and three obtainable seals per stage', () => {
  assert.equal(chapters.at(-1)?.name, 'Vučji do');
  assert.match(chapters.at(-1)!.when, /28. jul 1876/);
  assert.equal(chapters.at(-1)?.marks.at(-1)?.sequence?.length, 6);
  for (const chapter of chapters) {
    assert.equal(chapter.marks.filter((e) => e.seal).length, 3);
    assert.ok(chapter.marks.every((m, i, all) => m.x > 0 && m.x < chapter.length && (!i || all[i - 1].x < m.x)));
  }
});

for (const [i, chapter] of chapters.entries()) {
  test(chapter.name + ' can be cleared unhurt on taps and holds at varying refresh rates', () => {
    for (const fps of [24, 30, 60, 90, 120, 144])
      for (const hold of [false, true]) {
        const { run, marks } = play(i, fps, fps * 81 + i, fps % 3 === 0, hold);
        assert.equal(run.state, 'won');
        assert.equal(run.wounded, 0);
        assert.equal(run.seals, 3);
        assert.equal(run.result.stars, 3);
        assert.equal(run.result.bestChain, marks.length);
        assert.equal(run.hits, marks.filter((a) => a === 'attack').length);
        assert.ok(run.score > 0);
        assert.equal(run.progress, 1);
        const frozen = run.result;
        run.press('attack');
        for (let j = 0; j < 240; j++) run.advance();
        assert.deepEqual(frozen, run.result);
      }
  });
}

test('a missed obstacle costs one heart and can never pin the runner at a wall', () => {
  const run = new Run();
  advanceTo(run, () => run.hp < LIFE);
  assert.equal(run.hp, LIFE - 1);
  assert.equal(run.lastMistake, 'jump');
  assert.equal(run.seen.has('wall'), false);
  const hitX = run.x;
  advanceTo(run, () => run.x > hitX + 150 && run.grounded);
  assert.equal(run.seals, 0);
  assert.equal(run.hp, LIFE - 1);
  assert.ok(Math.abs(run.y - ground(run.x, 0)) < 0.1);
  advanceTo(run, () => run.state === 'lost', 30);
  assert.equal(run.hp, 0);
  assert.equal(run.result.stars, 0);
  const end = run.x;
  run.press('jump');
  run.advance();
  assert.equal(run.x, end);
});

test('every gold cue leaves enough time for a tap, even uphill and at full chain speed', () => {
  for (const stage of chapters.keys())
    for (const seed of [undefined, 49])
      for (const chain of [0, 10]) {
        const create = () => new Run(stage, undefined, new Set(['wall', 'guard', 'volley']), seed);
        for (const [index, mark] of create().enemies.entries()) {
          if (mark.kind === 'duel') continue;
          let opportunities = 0;
          // Isolate each encounter and sample its entire approach at simulation resolution.
          for (let frames = 1; frames * STEP <= 0.55; frames++) {
            const run = create();
            const e = run.enemies[index];
            run.enemies = [e];
            run.chain = chain;
            run.velocity = run.chapter.speed * (1 + chain * 0.006);
            run.x = run.oldX = (run.approach(e) - frames * STEP) * run.chapter.speed;
            run.y = run.oldY = ground(run.x, stage);
            if (!run.ready(e, run.approach(e))) continue;
            opportunities++;
            const move = symbols[e.kind];
            run.press(move);
            run.release(move);
            advanceTo(run, () => e.done, 1);
            assert.ok(!e.missed, `${run.chapter.name} ${move} with ${frames} frames left`);
          }
          assert.ok(opportunities * STEP >= 0.28, 'retain a playable reaction window');
        }
      }
});

test('a cooling down dodge never asks for another tap', () => {
  const run = new Run();
  const volley = run.enemies.find((e) => e.kind === 'volley')!;
  assert.equal(run.cue(volley, 0.9), 'wait');
  assert.ok(run.ready(volley, 0.25));
  run.perform('dash');
  advanceTo(run, () => !run.dodge);
  assert.ok(run.recovery > 0);
  assert.equal(run.cue(volley, 0.25), '');
});

test('touch cues allow immediate taps and delayed reactions on a 30 Hz screen', () => {
  for (const stage of [0, 1, 2, 3])
    for (const heroic of [false, true])
      for (const delay of [0, heroic ? 6 : 9]) {
        const run = new Run(stage, undefined, new Set(['guard', 'wall', 'volley']), heroic ? 27 : undefined);
        const clock = new Stepper();
        let prior,
          due = -1;
        for (let frame = 0; frame < 30 * 80 && run.state === 'playing'; frame++) {
          const e = run.target;
          if (run.duel) {
            if (run.duel.phase === 'signal' && run.duel.clock >= delay / 30) {
              const cmd = run.signal!;
              run.press(cmd);
              run.release(cmd);
            }
          } else if (e) {
            if (prior !== e && run.ready(e, run.approach(e))) {
              prior = e;
              due = frame + delay;
            }
            if (frame === due) {
              const move = symbols[e.kind];
              run.press(move);
              run.release(move);
            }
          }
          clock.tick(run, 1 / 30);
        }
        assert.equal(run.result.stars, 3);
      }
});

test('the two-heart replay varies the course while preserving all seals and feasible input spacing', () => {
  for (const [stage, chapter] of chapters.entries()) {
    const variations = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const { run } = play(stage, 30, 89 + seed, false, seed % 2 === 0, seed);
      assert.equal(run.hp, 2);
      assert.equal(run.state, 'won');
      assert.ok(run.chapter.speed > chapter.speed);
      assert.equal(run.result.stars, 3);
      assert.equal(run.wounded, 0);
      variations.add(JSON.stringify(run.chapter.marks));
    }
    assert.ok(variations.size > 2);
  }
  const scores = new Records();
  scores.finish(0, play(0, 60, 27, false, false, 42).run.result, true);
  assert.equal(scores.data.heroic[0].stars, 3);
  assert.equal(scores.data.lines[0].stars, 0);
});

test('seals heal one heart and score once per pickup', () => {
  const run = new Run();
  run.hp = 2;
  advanceTo(run, () => run.approach(run.target!) < 0.27);
  run.press('jump');
  advanceTo(run, () => run.seals === 1);
  assert.equal(run.hp, 3);
  assert.equal(run.enemies[0].sealTaken, true);
  advanceTo(run, () => run.x > run.enemies[0].x + 96);
  assert.equal(run.seals, 1);
  assert.equal(run.hp, 3);
});

test('jump apex responds to release, no midair jumping, and landing can be buffered', () => {
  function apex(hold: boolean) {
    const run = new Run();
    run.press('jump');
    if (!hold) run.release('jump');
    run.advance();
    while (run.vy > 0) run.advance();
    return run.y;
  }
  assert.ok(apex(true) > apex(false) + 10);
  const run = new Run();
  run.press('jump');
  advanceTo(run, () => run.vy < -15);
  run.press('jump');
  run.advance();
  assert.ok(run.vy < 0);
  advanceTo(run, () => run.airborne < 20);
  run.press('jump');
  advanceTo(run, () => run.vy > 200, 0.2);
  assert.equal(run.grounded, false);
});

test('a held jump follows the ballistic arc and knee flexion peaks after touchdown', () => {
  const run = new Run();
  const start = run.y;
  run.press('jump');
  for (let i = 1; i <= 90; i++) {
    run.advance();
    const t = i * STEP;
    const expected = start + 72 * (4.3 * t - 0.5 * 9.81 * t * t);
    assert.ok(Math.abs(run.y - expected) < 1e-7);
  }
  advanceTo(run, () => run.grounded);
  assert.equal(run.compression, 0);
  for (let i = 0; i < 6; i++) run.advance();
  assert.ok(run.compression > 0.8);
  for (let i = 0; i < 45; i++) run.advance();
  assert.ok(run.compression < 0.01);
});

test('short and long jumps meet every wall without sudden steps in body or foot height', () => {
  for (const [stage, chapter] of chapters.entries()) {
    for (const [index, mark] of chapter.marks.entries()) {
      if (mark.kind !== 'wall') continue;
      for (const lead of [0.16, 0.18, 0.2, 0.23, 0.27, 0.3, 0.36, 0.4, 0.45, 0.48, 0.5]) {
        for (const hold of [false, true]) {
          const run = new Run(stage, undefined, new Set(['wall']));
          const wall = run.enemies[index];
          run.enemies = [wall];
          run.velocity = chapter.speed;
          run.x = (run.approach(wall) - lead) * chapter.speed;
          run.y = ground(run.x, stage);
          run.press('jump');
          if (!hold) run.release('jump');
          let previous = 0;
          for (let i = 0; i < 165; i++) {
            run.advance();
            const height = run.clearance(run.x, run.y);
            assert.ok(Math.abs(run.y - run.oldY) < 4);
            assert.ok(Math.abs(height - previous) < 6);
            previous = height;
          }
          assert.ok(wall.done && !wall.missed);
          assert.ok(run.grounded);
        }
      }
    }
  }
});

test('actions queue through impact freeze, with a cooldown on consecutive dodges', () => {
  const r = new Run();
  r.hitstop = 0.07;
  r.press('attack');
  r.advance();
  assert.equal(r.strike, 0);
  advanceTo(r, () => r.strike === SWING, 0.14);
  advanceTo(r, () => r.strike === 0, 1);
  r.press('dash');
  r.advance();
  assert.ok(r.dodge > 0);
  advanceTo(r, () => r.dodge === 0, 1);
  r.press('dash');
  for (let i = 0; i < 30; i++) r.advance();
  assert.equal(r.dodge, 0);
  advanceTo(r, () => r.recovery === 0, 1);
  r.press('dash');
  r.advance();
  assert.ok(r.dodge > 0);
});

test('duels hold the ground, retry failed beats, and do not punish inputs during the ready state', () => {
  const run = new Run(1);
  const officer = run.enemies.find((e) => e.kind === 'duel')!;
  run.enemies.forEach((e) => {
    e.done = e.x < officer.x;
  });
  run.x = officer.x - 201;
  run.y = ground(run.x, run.stage);
  advanceTo(run, () => !!run.duel);
  const start = run.x;
  run.press('attack');
  advanceTo(run, () => run.duel?.phase === 'signal');
  assert.equal(run.hp, LIFE);
  run.press('jump');
  assert.equal(run.hp, LIFE - 1);
  run.press('attack');
  assert.equal(run.hp, LIFE - 1);
  advanceTo(run, () => run.duel?.phase === 'signal');
  assert.equal(run.duel?.index, 0);
  advanceTo(run, () => run.hp === LIFE - 2);
  assert.equal(run.x, start);
  for (const action of officer.sequence!) {
    advanceTo(run, () => run.duel?.phase === 'signal');
    run.press(action);
  }
  advanceTo(run, () => run.duel === null);
  assert.equal(officer.beaten, true);
  assert.equal(run.hp, LIFE - 2);
});

test('stepping is time invariant and long frame stalls are bounded', () => {
  const sample = (fps: number) => {
    const r = new Run();
    const clock = new Stepper();
    for (let i = 0; i < fps * 3; i++) clock.tick(r, 1 / fps);
    const x = r.x;
    clock.tick(r, 30);
    assert.ok(r.x - x < 40);
    return x;
  };
  for (const fps of [24, 30, 60, 90, 144]) assert.equal(sample(fps), sample(120));
});

test('the inverse kinematics solver preserves limb lengths and the stance foot tracks the ground', () => {
  const root = point(8, -39);
  for (let i = -1; i < 100; i++) {
    const { bend, end } = joint(root, i < 0 ? root : point(110 * Math.cos(i), i - 100), 31, 28, i % 2 ? -1 : 1);
    assert.ok(Math.abs(Math.hypot(root.x - bend.x, root.y - bend.y) - 31) < 1e-7);
    assert.ok(Math.abs(Math.hypot(end.x - bend.x, end.y - bend.y) - 28) < 1e-7);
  }
  for (let i = 0; i <= 35; i++) {
    const distance = (STRIDE * i) / 100;
    const p = pose({
      distance,
      time: i / 60,
      speed: 370,
      lift: 0,
      vy: 0,
      slope: 0,
      landing: 0,
      dodge: 0,
      attack: 0,
      side: 1,
      hurt: 0,
      guard: 0,
    });
    assert.ok(Math.abs(p.legNear.end.x + distance - 32) < 0.05);
    assert.ok(Math.abs(p.legNear.end.y + 6) < 0.1);
  }
});

test('a last-second jump lands, the runner decelerates and the far hand meets the flag', () => {
  for (const stage of [0, 1, 2, 3])
    for (const replay of [undefined, 42]) {
      const run = new Run(stage, undefined, undefined, replay);
      run.enemies.forEach((e) => {
        e.done = true;
      });
      run.x = run.chapter.length - 10;
      run.y = ground(run.x, stage);
      run.velocity = run.chapter.speed;
      run.press('jump');
      advanceTo(run, () => run.state === 'won');
      const points = run.score;
      assert.ok(!run.grounded);
      for (let j = 0; j < 180; j++) {
        const v = run.velocity,
          x = run.x;
        run.advance();
        assert.ok(run.velocity <= v && run.x >= x);
      }
      assert.equal(run.score, points);
      assert.equal(run.x, run.chapter.length + RUN_OUT);
      assert.equal(run.grounded, true);
      assert.equal(run.victory, 1);
      assert.equal(run.velocity, 0);
      const p = pose({
        time: run.clock,
        distance: run.distance,
        speed: 0,
        lift: 0,
        vy: 0,
        slope: 0,
        landing: 0,
        dodge: 0,
        attack: 0,
        side: 1,
        hurt: 0,
        guard: 0,
        victory: run.victory,
      });
      assert.ok(Math.abs(p.armFar.end.x - FLAG_REACH) < 1e-7);
    }
});

test('malformed or unavailable storage keeps a playable, sequential campaign', () => {
  assert.deepEqual(parseLedger('broken data'), parseLedger(null));
  const parsed = parseLedger('{"sound":false,"lines":[{"stars":15,"score":"12","seals":-34}]}');
  assert.equal(parsed.sound, false);
  assert.deepEqual(parsed.lines[0], { stars: 3, seals: 0, score: 0, chain: 0 });
  const records = new Records();
  assert.equal(records.next, 0);
  records.finish(0, { score: 1234, stars: 2, bestChain: 6, seals: 2, hits: 4 });
  assert.equal(records.next, 1);
  records.finish(0, { score: 456, stars: 1, bestChain: 2, seals: 1, hits: 1 });
  assert.deepEqual(records.data.lines[0], { score: 1234, stars: 2, chain: 6, seals: 2 });
});
