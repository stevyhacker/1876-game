import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, spawn, dist2, contain, obstacles, edge, score, orbit, type Run } from '../src/field.ts';
import { attributes, need, roll, today } from '../src/abilities.ts';
import { choose, redraw, update } from '../src/run.ts';
import { Camera } from '../src/camera.ts';

function advance(s: Run, count: number, x = 0, y = 0) {
  for (let i = 0; i < count; i++) {
    update(s, { x, y }, 1 / 60);
    s.events.length = 0;
  }
}
test('world to screen and back agrees at the edges and through camera shake', () => {
  // Exercise the pure geometry without a DOM or a canvas.
  const b = new Camera(390, 844);
  Object.assign(b, {
    x: 144,
    y: -139,
    shakeX: 3,
    shakeY: -4,
    w: 390,
    h: 844,
    focus: 460,
    depth: 989,
    scale: 0.9,
  });
  for (const x of [0, 195, 390])
    for (const y of [0, 420, 844]) {
      const p = b.pick(x, y),
        q = b.locate(p);
      assert.ok(Math.abs(x - q.x) + Math.abs(y - q.y) < 1e-8);
    }
});
test('walking uses acceleration and normalized diagonal input, terrain is solid', () => {
  const a = begin(),
    b = begin();
  a.enemies = [];
  b.enemies = [];
  advance(a, 16, 1);
  advance(b, 16, 1, 1);
  assert.ok(Math.abs(dist2(a.hero, { x: 0, y: 0 }) - dist2(b.hero, { x: 0, y: 0 })) < 1e-6);
  assert.ok(a.hero.vx > 0 && a.hero.vx < a.spec.speed);
  for (const obstacle of obstacles) {
    const body = { x: obstacle.x, y: obstacle.y, r: 14 };
    contain(body);
    assert.ok(dist2(obstacle, body) >= (obstacle.r + body.r) ** 2 - 0.1);
  }
  const body = { x: 2000, y: -2100, r: 20 };
  contain(body);
  assert.equal(body.x, edge.x - 20);
  assert.equal(body.y, -edge.y + 20);
});
test('daily roster, starting vow and draws depend on the same Podgorica date', () => {
  assert.equal(today(new Date('2026-07-20T22:30Z')), 20260721);
  const a = begin('daily', 702, 1),
    b = begin('daily', 702, 2);
  assert.deepEqual(a, b);
  advance(a, 660);
  advance(b, 660);
  assert.deepEqual(a, b);
  assert.equal(a.day, 702);
  assert.notEqual(a.seed, a.day);
  assert.equal(a.draft.length, 3);
  assert.equal(new Set(a.draft).size, 3);
  const frozen = JSON.stringify(a);
  advance(a, 120);
  assert.equal(JSON.stringify(a), frozen);
  assert.ok(redraw(a));
  assert.equal(redraw(a), false);
  assert.equal(choose(a, 'bread'), false);
  const restored = JSON.parse(JSON.stringify(a));
  assert.ok(choose(a, a.draft[0]));
  assert.ok(choose(restored, restored.draft[0]));
  advance(a, 110);
  advance(restored, 110);
  assert.deepEqual(a, restored);
});
test('upgrades respect caps, scale defense and create orbiting stars', () => {
  const r = { circle: 5, reach: 4, heart: 3 };
  for (const k of roll(r, () => 0.4)) assert.ok(k !== 'circle' && k !== 'reach');
  const s = begin();
  s.draft = ['circle', 'trail', 'hawk'];
  assert.ok(choose(s, 'circle'));
  assert.equal(orbit(s).length, 2);
  assert.equal(attributes(r, 2).health, 215);
  assert.ok(need(10) > need(5));
});
test('a dash is directional, grants a short grace period and cannot repeat immediately', () => {
  const a = begin();
  a.enemies = [];
  spawn(a, 'line', { x: 0, y: -48 });
  update(a, { x: 0, y: -1, dash: true }, 1 / 60);
  assert.ok(a.hero.y < 0 && a.grace > 0.25);
  for (let i = 0; i < 28; i++) update(a, { x: 0, y: -1, dash: true }, 1 / 60);
  assert.equal(a.dashId, 1);
  assert.equal(a.kills, 1);
  assert.equal(a.hp, 100);
});
test('the call clears charge, knocks back a crowd and heals', () => {
  const s = begin();
  s.power = 100;
  s.hp = 50;
  update(s, { x: 0, y: 0, call: true }, 1 / 60);
  assert.ok(s.hp > 50 && s.kills > 8 && s.shoutDelay > 9);
  const cool = s.shoutDelay;
  update(s, { x: 0, y: 0, call: true }, 1 / 60);
  assert.ok(s.shoutDelay < cool);
});
test('falling rocks threaten the marked area after a delay', () => {
  const s = begin();
  s.enemies = [];
  s.cool = 30;
  s.slide = 0.1;
  advance(s, 60);
  assert.equal(s.danger.length, 1);
  assert.equal(s.hp, 100);
  advance(s, 57);
  assert.ok(s.hp < 100);
});
test('standing still is unsafe and defeat freezes scoring', () => {
  const s = begin('endless', 1876);
  for (let i = 0; i < 7200 && !s.end; i++) {
    advance(s, 1);
    if (s.draft.length) choose(s, s.draft[0]);
  }
  assert.equal(s.end, 'lost');
  const points = score(s);
  advance(s, 60);
  assert.equal(score(s), points);
});
test('a full six-wave run can win with both chiefs defeated and hundreds of characters', () => {
  const s = begin('story', 1876);
  let peak = 0;
  for (let i = 0; i < 230 * 60 && !s.end; i++) {
    const dir = (i / 60) * 0.83;
    update(s, { x: Math.cos(dir), y: Math.sin(dir), dash: i % 246 === 0, call: true }, 1 / 60);
    s.events.length = 0;
    if (s.draft.length) choose(s, s.draft[0]);
    peak = Math.max(peak, s.enemies.length);
  }
  assert.equal(s.end, 'won');
  assert.equal(s.chiefs, 2);
  assert.equal(s.step, 6);
  assert.ok(peak > 185 && peak <= 280);
  assert.ok(s.level >= 15);
});
test('the crowd cap never suppresses a boss and endless mode keeps running after dawn', () => {
  const s = begin('endless');
  s.now = 149.99;
  s.step = 5;
  s.shift = 150;
  while (s.enemies.length < 280) spawn(s, 'line');
  advance(s, 1);
  assert.equal(s.enemies.length, 280);
  assert.equal(s.enemies.filter((m) => m.type === 'chief').length, 1);
  s.now = 179.99;
  s.chiefs = 2;
  advance(s, 1);
  assert.equal(s.end, '');
  assert.equal(s.step, 7);
});
