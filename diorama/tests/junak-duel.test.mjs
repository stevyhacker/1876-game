import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { root, settings } from '../../pc/scripts/edition.mjs';

const config = settings('junak');
const result = await build({
  ...config,
  globalName: 'api',
  platform: 'node',
  format: 'iife',
  define: { ...config.define, __DIORAMA__: 'true' },
  loader: { '.svg': 'text' },
  stdin: {
    resolveDir: root,
    contents: `
      export { deploy, newRoster, quantum, step, resumable } from './pc/junak/party.ts';
      export { special, supportTime, supportRadius } from './pc/junak/arms.ts';
      export { imminent, chargeRange, windowLength, finisherSpark, counterSpark } from './pc/junak/duel.ts';
      export { spawn } from './v5/src/field.ts';
    `,
  },
});
const game = runInNewContext(result.outputFiles[0].text + '\napi;', {});
const still = { x: 0, y: 0 };
const scene = (joined = false) => {
  const s = game.deploy({ ...game.newRoster(), joined }, 'campaign');
  s.enemies.length = 0;
  return s;
};
const at = (s, offset, type = 'line') => {
  const e = game.spawn(s, type, { x: s.hero.x + offset, y: s.hero.y });
  e.cooldown = 60;
  e.stun = 0;
  s.assigned = s.serial;
  return e;
};

test('a dodge commits the pressed direction independently of aim and later movement, for both players', () => {
  const s = scene(true);
  game.step(s, { x: 1, y: 0, look: 0, dash: true, evade: -Math.PI / 2 }, { ...still, dash: true, evade: 0 });
  assert.equal(s.dashAngle, -Math.PI / 2);
  assert.equal(s.ally.dashAngle, 0);
  assert.equal(s.duel.stamina, 82);
  assert.equal(s.ally.duel.stamina, 82);
  const id = s.dashId;
  game.step(s, { x: -1, y: 0, dash: true, evade: Math.PI }, still);
  assert.equal(s.dashAngle, -Math.PI / 2);
  assert.equal(s.dashId, id);
  assert.equal(s.duel.stamina, 82);
});

test('charge warnings account for acceleration, lateral distance, remaining charge and wind-up', () => {
  for (const type of ['runner', 'chief']) {
    const s = scene();
    const m = at(s, 0, type);
    const duration = type === 'chief' ? 0.54 : 0.45;
    const speed = type === 'chief' ? 421 : 348;
    Object.assign(m, { angle: 0, vx: 0, vy: 0, charge: duration, wind: 0 });
    const reach = game.chargeRange(m, game.windowLength);
    const r = m.r + 20;
    m.x = s.hero.x - reach - r / 2;
    assert.equal(game.imminent(m, s), true);
    m.y = s.hero.y + 0.96 * r;
    assert.equal(game.imminent(m, s), false, 'grazing the edge takes longer');
    m.y = s.hero.y;
    m.charge = game.quantum;
    assert.equal(game.imminent(m, s), false);
    m.charge = 0;
    m.wind = game.windowLength;
    assert.equal(game.imminent(m, s), false);
    m.charge = duration;
    m.wind = 0;
    let velocity = 0, position = 0, finalCheck = 0;
    for (let t = duration; t > 0; t -= game.quantum) {
      finalCheck = position;
      velocity += (speed - velocity) * (1 - Math.exp(-28 * game.quantum));
      position += velocity * game.quantum;
    }
    assert.ok(Math.abs(game.chargeRange(m) - finalCheck) < 1e-6);
  }
});

test('medics and drummers signal before acting, recheck recipients and can be interrupted', () => {
  for (const role of ['doctor', 'drummer']) {
    for (const outcome of ['hit', 'escape', 'complete']) {
      const s = scene();
      const m = at(s, 140);
      const target = at(s, 86);
      const hp = (target.hp = target.max - 5);
      target.vx = target.vy = 0;
      m.role = role;
      m.skill = 0;
      game.special(s, game.quantum);
      assert.ok(m.channel > 0);
      const saved = structuredClone(s);
      assert.ok(game.resumable(saved));
      saved.enemies[0].channel = Infinity;
      assert.equal(game.resumable(saved), false);
      assert.equal(target.hp, hp);
      assert.equal(target.vx, 0);
      if (outcome === 'hit') m.hit = 0.16;
      if (outcome === 'escape') target.x = m.x + game.supportRadius + 2;
      for (let t = 0; t < game.supportTime; t += game.quantum) {
        s.now += game.quantum;
        game.special(s, game.quantum);
      }
      assert.equal(m.channel, 0);
      assert.ok(m.skill > s.now);
      assert.equal(target.hp > hp, outcome === 'complete' && role === 'doctor');
      assert.equal(target.vx < 0, outcome === 'complete' && role === 'drummer');
    }
  }
});

test('finishers anchor to real contact and a missed swing produces no impact', () => {
  for (const kind of ['finish', 'counter', 'miss']) {
    const s = scene();
    const m = at(s, 41);
    m.stun = 60;
    m.hp = m.max = 990;
    if (kind === 'finish') Object.assign(s.duel, { beats: 2, link: 0.45 });
    else s.duel.counter = 0.58;
    game.step(s, { ...still, action: 'cut', look: kind === 'miss' ? Math.PI : 0 }, still);
    assert.ok(s.duel.contact > 0);
    assert.equal(s.fx.some((e) => e.kind === 'spark'), false);
    while (s.duel.contact > 0) {
      const x = m.x;
      game.step(s, still, still);
      if (s.duel.contact > 0) continue;
      const impact = s.fx.find((e) => e.kind === 'spark');
      if (kind === 'miss') assert.equal(impact, undefined);
      else {
        assert.equal(impact.x, x);
        assert.equal(impact.size, kind === 'finish' ? game.finisherSpark : game.counterSpark);
      }
    }
  }
});
