import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { click, page, press, by, shot, end } = await start('junak', {
  width: 1600,
  height: 900,
  target: 'pads',
});
const delay = (n = 118) => page.waitForTimeout(n);
const button = async (k, on, i = 0) => {
  // A busy renderer may miss a timer-only pulse. Hold each synthetic state
  // until the running game has sampled the Gamepad API on two frames.
  const target = await page.evaluate(
    ([i, k, on]) => {
      const q = window.pads[i].buttons[k];
      q.pressed = on;
      q.value = Number(on);
      return window.padReads + 2;
    },
    [i, k, on],
  );
  await page.waitForFunction((target) => window.padReads >= target, target);
};
const fire = async (k, i = 0) => {
  await button(k, true, i);
  await delay(124);
  await button(k, false, i);
  await delay(110);
};
const count = (n) =>
  page.evaluate((n) => {
    window.pads = Array.from({ length: n }, (_, i) => window.makePad(i));
  }, n);
const aim = async (i, x, y, ax = 0, ay = 0) => {
  await page.evaluate(
    ([i, x, y, u, v]) => {
      window.pads[i].axes = [x, y, u, v];
    },
    [i, x, y, ax, ay],
  );
};
const state = () => page.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
try {
  await page.evaluate(() => {
    window.makePad = (index) => ({
      index,
      connected: true,
      id: 'Standard pad QA ' + index,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    });
    window.pads = [];
    window.padReads = 0;
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => {
        window.padReads++;
        return window.pads;
      },
    });
  });
  await count(1);
  await delay();
  await fire(0);
  await by('play:0').waitFor();
  await shot('focused');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.pc), 'play:0');
  await fire(4);
  assert.notEqual(await page.evaluate(() => document.activeElement.dataset.pc), 'play:0');
  await fire(5);
  await fire(0);
  await by('pause').waitFor();
  await aim(0, 1, 0, 1, -1);
  await fire(0);
  await aim(0, 0, 0);
  await fire(9);
  let run = await state();
  assert.equal(run.dashId, 1);
  assert.ok(run.hero.x > -430);
  assert.equal(run.ally, null);
  await fire(1);
  await fire(3);
  await by('navigate').waitFor();
  await fire(1);
  await fire(9);
  await click('home');
  await click('campaign');
  await click('join');
  await click('play:0');
  await click('replace:campaign:0:0');
  const initial = await state();
  assert.ok(initial.ally);
  await aim(0, 0, -1, -0.45, -1);
  await fire(7);
  await aim(0, 0, 0);
  await delay(460);
  await fire(9);
  run = await state();
  assert.ok(run.ally.hero.y < initial.ally.hero.y - 100);
  assert.equal(run.ally.dashId, 10000001);
  assert.equal(run.dashId, 0);
  await fire(1);
  await count(2);
  await delay();
  await aim(0, 1, 0, 1, 0);
  await aim(1, 0, 1, 0, 1);
  await delay(570);
  await aim(0, 0, 0);
  await aim(1, 0, 0);
  await shot('two');
  await fire(9, 1);
  const after = await state();
  console.log(
    'Two pads, before/after',
    JSON.stringify(
      [run, after].map((q) => [q.now, q.hero.x, q.hero.y, q.ally.hero.x, q.ally.hero.y, q.ally.dash]),
    ),
  );
  assert.ok(after.hero.x > run.hero.x + 29);
  assert.ok(after.ally.hero.y > run.ally.hero.y + 29);
  await fire(1, 1);
  await count(1);
  await by('home').waitFor();
  await shot('unplugged');
  assert.equal(await page.locator('#p-heading').innerText(), 'Paused');
  await click('home');
  await count(0);
  await click('campaign');
  await click('play:0');
  await click('replace:campaign:0:0');
  await page.keyboard.down('w');
  await page.keyboard.down('ArrowRight');
  await delay(610);
  await page.keyboard.up('w');
  await page.keyboard.up('ArrowRight');
  await press('ShiftRight');
  await delay(215);
  await press('Escape');
  run = await state();
  assert.equal(run.dashId, 0);
  assert.equal(run.ally.dashId, 10000001);
  assert.ok(run.ally.hero.x > initial.ally.hero.x + 100);
  assert.ok(run.hero.y < initial.hero.y - 40);
  console.log(
    'Synthetic gamepads passed. Menu selection, solo dash, one pad assigned to P2, dual analog sticks, pause on disconnect, keyboard split.',
  );
} catch (e) {
  await shot('failure');
  throw e;
} finally {
  await end();
}
