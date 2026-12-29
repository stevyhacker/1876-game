import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapters, books, captions } from '../junak/chronicle.ts';
import { dist2, spawn, terrain } from '../../v5/src/field.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import { route } from '../../v5/src/navigation.ts';
import { withinPar } from '../../shared/clock.ts';
import { counterWindow, start, finish, pick, step, validJourney } from '../junak/adventure.ts';
import {
  value,
  freePoints,
  learn,
  blank,
  reset,
  equip,
  hero,
  validLegend,
  relics,
  evolutions,
} from '../junak/legacy.ts';
import { journey, walk } from './runner.mjs';

test('three books of six distinct routes with reachable seals and landmarks', () => {
  assert.equal(chapters.length, books.length * 6);
  assert.equal(captions.length, 18);
  assert.equal(new Set(chapters.map((c) => JSON.stringify(c.stops))).size, 18);
  for (const [id, chapter] of chapters.entries()) {
    assert.equal(
      new Set(chapters.slice(6 * Math.floor(id / 6), 6 * Math.floor(id / 6) + 6).map((c) => c.mission)).size,
      6,
    );
    const s = start(blank(), 'campaign', id);
    for (const p of [...chapter.stops, chapter.exit, chapter.seal, chapter.start]) {
      const path = route(chapter.start, p, terrain(s));
      assert.ok(path.length && dist2(p, path.at(-1)) < 12 * 12, chapter.title);
    }
  }
});
test('all campaign stars and relics are attainable without permanent upgrades', () => {
  const l = blank();
  assert.ok(!equip(l, 0) && !hero(l, 3) && !learn(l, 0));
  for (const [i, a] of chapters.entries()) {
    assert.equal(unlocked(l), i);
    let won = 0,
      used = false;
    for (let h = 0; h < 4; h++) {
      if (!hero(l, h)) continue;
      const { s } = journey(i, h, h === 2 ? 2 : 0);
      if (s.end !== 'won' || !s.quest.seal || !withinPar(s.now, a.par)) continue;
      won++;
      if (used) continue;
      used = true;
      assert.ok(finish(l, s));
      assert.ok(!finish(l, s), 'no duplicate rewards');
      assert.equal(l.stars[i], 3);
      assert.equal(value(l), (i + 1) * 3);
      assert.ok(validLegend(l));
    }
    assert.ok(won >= Math.min(2, i + 1), a.place + ' needs another viable path (' + won + ')');
  }
  assert.equal(l.clears, 18);
  assert.equal(l.found.filter(Boolean).length, relics.length);
  assert.ok(equip(l, 3) && equip(l, 1) && equip(l, 5) && equip(l, 11));
  assert.deepEqual(l.gear, [1, 5, 11]);
  for (let i = 0; i < l.talents.length; i++)
    for (const expected of [true, true, true, false]) assert.equal(learn(l, i), expected);
  assert.equal(freePoints(l), 0);
  reset(l);
  assert.equal(freePoints(l), 54);
});
test('at least two builds can win every heroic replay', () => {
  for (const [i, a] of chapters.entries()) {
    let wins = 0;
    for (let h = 0; h < 4 && wins < 2; h++) {
      const { s } = journey(i, h, h === 2 ? 2 : 0, true, true);
      if (s.end === 'won') wins++;
    }
    assert.equal(wins, 2, a.place);
  }
});
test('a caravan saved during a crossing plays identically after a reload', () => {
  const s = start(blank(), 'campaign', 8);
  walk(s, 60 * 16);
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(validJourney(copy));
  assert.ok(copy.quest.leg > 0 && copy.quest.leg < 7);
  for (const game of [copy, s]) walk(game);
  assert.equal(copy.end, 'won');
  assert.deepEqual(JSON.stringify(copy), JSON.stringify(s));
  assert.ok(!validJourney(copy));
});
test('a daily challenge never brings in personal stats, training or equipment', () => {
  const a = blank(),
    b = blank();
  b.hero = 3;
  b.vow = 2;
  b.gear = [1, 4, 8];
  b.talents.fill(3);
  const runs = [a, b].map((l) => start(l, 'daily', 0, false, 20261216));
  assert.deepEqual(runs[0], runs[1]);
  for (const s of runs)
    for (let i = 0; i < 60 * 15; i++) {
      if (s.draft.length) pick(s, s.draft[0]);
      step(s, { x: Math.cos(i / 45), y: Math.sin(i / 45), call: true, dash: i % 211 === 0 }, 1 / 60);
    }
  assert.deepEqual(runs[0], runs[1]);
});
test('all six gift pairs activate once and invalid picks leave the run untouched', () => {
  const s = start(blank(), 'story');
  for (const [i, e] of evolutions.entries()) {
    for (const k of [e.mark, e.mark, e.pair]) {
      s.draft = [k];
      assert.ok(!pick(s, 'bread'));
      assert.ok(pick(s, k));
    }
    assert.equal(s.learned[i], true);
    assert.equal(s.herald, i + 1);
  }
  step(s, { x: 0.2, y: 0.4, call: true, dash: true }, 1 / 60);
  assert.ok(s.enemies.every((e) => Number.isFinite(e.hp)));
});
test('time and seal rewards can be earned separately, personal records never regress', () => {
  const l = blank(),
    a = journey(0).s;
  a.quest.seal = false;
  assert.ok(finish(l, a));
  assert.equal(l.stars[0], 2);
  const earlier = l.times[0],
    b = journey(0).s;
  b.now = 100;
  assert.ok(finish(l, b));
  assert.equal(l.stars[0], 3);
  assert.equal(l.clears, 1);
  assert.equal(l.times[0], earlier);
});

test('one timely dash counters overlapping threats, never a blocked or early input', () => {
  for (const [delay, cooldown, ready] of [[0.2, 0, true], [0.4, 0, false], [0.2, 1, false]]) {
    const s = start(blank(), 'endless');
    const x = s.hero.x, y = s.hero.y;
    s.strike = 1;
    s.nextDash = cooldown;
    s.enemies = [];
    spawn(s, 'guard', { x: x + 112, y });
    const foe = s.enemies[0], hp = foe.hp;
    s.danger = Array.from({ length: 2 }, () => ({ x, y, r: 64, life: delay }));
    assert.equal(counterWindow(s), ready);
    step(s, { x: 1, y: 0, dash: true, call: false }, 1 / 60);
    assert.equal(foe.hp, hp - (ready ? Math.ceil(32 * s.spec.power) : 0));
    assert.equal(!!s.counterUntil, ready);
    assert.equal(counterWindow(s), false);
    assert.ok(validJourney(JSON.parse(JSON.stringify(s))));
  }
});
test('the counter cue respects melee reach, charge direction and stun', () => {
  const s = start(blank(), 'campaign', 0);
  s.enemies = [];
  spawn(s, 'runner', s.hero);
  const m = s.enemies[0];
  Object.assign(m, { x: s.hero.x + 90, y: s.hero.y, wind: 0.2, angle: 0, stun: 0 });
  assert.equal(counterWindow(s), false);
  m.angle = Math.PI;
  assert.equal(counterWindow(s), true);
  m.stun = 1;
  assert.equal(counterWindow(s), false);
  Object.assign(m, { type: 'line', stun: 0 });
  assert.equal(counterWindow(s), false);
  m.x = s.hero.x + 25;
  assert.equal(counterWindow(s), true);
});
