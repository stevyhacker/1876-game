import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Run, dist2, terrain, score } from '../src/field.ts';
import { current, startMission, markers, goalText } from '../src/mission.ts';
import { chapters, badges, unlocked, reward, emptyBook } from '../src/chapters.ts';
import { update, choose } from '../src/run.ts';
import { send, route } from '../src/navigation.ts';
import type { Gift } from '../src/abilities.ts';

const order: Gift[] = ['circle', 'thunder', 'hawk', 'tempo', 'force', 'heart', 'reach'];
function walk(s: Run, frames: number, approach = true, seal = false) {
  for (let i = 0; i < frames && !s.end; i++) {
    if (s.draft.length) assert.ok(choose(s, order.find((k) => s.draft.includes(k)) ?? s.draft[0]));
    if (approach && i % 20 === 0) {
      const q = s.quest!;
      const goal = seal && !q.seal ? chapters[q.id].seal : current(s);
      if (goal && dist2(goal, s.hero) > 48 ** 2) send(s, goal);
    }
    update(s, { x: 0, y: 0, call: approach }, 1 / 60);
    s.events.length = 0;
  }
}
test('six distinct chapter maps have passable starts, bonus seals and destinations', () => {
  assert.equal(new Set(chapters.map((a) => a.mission)).size, 6);
  for (const [id, a] of chapters.entries()) {
    const s = startMission(id);
    assert.equal(terrain(s), a.rocks);
    for (const mark of [...a.stops, a.exit, a.seal]) {
      const travel = route(a.start, mark, terrain(s));
      assert.ok(travel.length > 0, a.title);
      assert.ok(dist2(travel.at(-1)!, mark) < 12 * 12, a.title);
    }
  }
});
for (const [id, a] of chapters.entries())
  test(a.place + ' can be completed with the bonus using movement, upgrades and calls', () => {
    const s = startMission(id);
    walk(s, 90 * 60, true, true);
    assert.equal(s.end, 'won', goalText(s));
    assert.equal(badges(s.quest!, s.now), 3);
    assert.ok(s.hp > 0);
    assert.ok(s.kills > 10 && s.level > 1);
    if (a.mission === 'summit') assert.equal(s.chiefs, 3);
    if (a.mission === 'scouts') assert.equal(s.quest!.team.length, 3);
    if (a.mission === 'caravan') assert.equal(dist2(s.quest!.escort, a.exit), 0);
    if (a.mission === 'defend') assert.equal(s.quest!.wave, 4);
    const saved = JSON.stringify(s);
    walk(s, 71);
    update(s, { x: 1, y: 0 }, 1 / 60);
    assert.equal(JSON.stringify(s), saved);
  });
test('surviving the old clock alone never completes a level or spawns endless reinforcements', () => {
  for (const id of [0, 1, 2, 3, 4, 5]) {
    const s = startMission(id);
    walk(s, 181 * 60, false);
    assert.notEqual(s.end, 'won');
    assert.ok(s.serial < 100);
  }
});
test('a chapter snapshot preserves the caravan, route and enemies across a reload', () => {
  const s = startMission(2);
  walk(s, 60 * 22);
  assert.ok(s.quest!.leg > 0 && s.quest!.leg < 7);
  const copy = JSON.parse(JSON.stringify(s));
  walk(s, 40 * 60);
  walk(copy, 40 * 60);
  assert.deepEqual(s, copy);
  assert.equal(s.end, 'won');
});
test('stars, progress and score persist independently and cannot regress on replay', () => {
  const book = emptyBook();
  for (let i = 0; i < 6; i++) {
    assert.equal(unlocked(book), i);
    const s = startMission(i);
    walk(s, 90 * 60, true, true);
    reward(book, s.quest!, s.now, score(s));
    const before = JSON.stringify(book);
    const repeat = startMission(i);
    reward(book, repeat.quest!, 260, 1);
    assert.equal(JSON.stringify(book), before);
  }
  assert.equal(
    book.stars.reduce((a, b) => a + b),
    18,
  );
  assert.equal(unlocked(book), 5);
});
test('manual movement cancels a plotted path and does not collect distant markers', () => {
  const s = startMission(0);
  send(s, chapters[0].stops[1]);
  assert.ok(s.quest!.path.length);
  update(s, { x: 1, y: 0 }, 1 / 60);
  assert.deepEqual(s.quest!.path, []);
  assert.equal(markers(s).filter((m) => m.kind === 'letter').length, 3);
});
test('the flag can be lost while Vuk himself is still healthy', () => {
  const s = startMission(4);
  walk(s, 60 * 80, false);
  assert.equal(s.end, 'lost');
  assert.equal(s.quest!.protect, 0);
  assert.ok(s.hp > 0);
});
test('the campaign clock and time star agree through the last displayed second', () => {
  const s = startMission(0);
  assert.equal(badges(s.quest!, chapters[0].par + 0.9), 2);
  assert.equal(badges(s.quest!, chapters[0].par + 1), 1);
});
