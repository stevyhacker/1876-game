// Play a fresh campaign using real touch input, time, budgets and rewards.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildings } from '../src/battle.ts';
import { fields } from '../src/field.ts';
import { plans } from './plans.ts';
const url = process.env.GAME_URL || new URL('../dist/index.html', import.meta.url).href;
const folder = fileURLToPath(new URL('../../.artifacts/v2-journey/', import.meta.url));
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
});
const errors = [];
p.on('pageerror', (error) => errors.push(error.message));
p.setDefaultTimeout(3500);
const tap = (sel) =>
  p
    .locator(sel + ':visible')
    .first()
    .tap();
const act = (k) => tap('[data-action="' + k + '"]');
const snap = (name) => p.screenshot({ path: folder + name + '.png', scale: 'css' });
const done = () => p.locator('dialog[data-panel="results"][open]').count();
const read = () =>
  p.evaluate(() => [
    +document.querySelector('#money').textContent,
    +document.querySelector('#hp').textContent,
    +(document.querySelector('#wave').textContent.match(/Talas (\d+)/)?.[1] || 0),
  ]);
async function play(stage) {
  const plan = plans[stage],
    levels = new Array(10).fill(0);
  const start = Date.now();
  let n = 0,
    last = 0,
    begin = 0,
    aid = false,
    slide = false;
  async function shop() {
    if (n >= plan.length) return false;
    const { kind, site } = plan[n],
      level = levels[site];
    const price = buildings[kind].price[level];
    const gold = +(await p.locator('#money').innerText());
    if (gold < price || (await done())) return false;
    await tap('[data-index="' + site + '"]');
    if (level) await act('upgrade');
    else await tap('[data-kind="' + kind + '"]');
    levels[site]++;
    n++;
    return true;
  }
  while (await shop()) {}
  await act('speed');
  await act('call');
  while (!(await done())) {
    assert.ok(Date.now() - start < 152000, 'Time limit for ' + fields[stage].name);
    const [cash, lives, wave] = await read();
    if (wave !== last) {
      begin = Date.now();
      last = wave;
      console.log(fields[stage].name, 'wave', wave, 'HP', lives, 'gold', cash, 'purchases', n);
    }
    if (stage === 3) {
      const seconds = (Date.now() - begin) / 1000;
      if ((wave === 4 && seconds > 2.4 && !aid) || (wave === 8 && seconds > 8 && !slide)) {
        const chief = wave === 8;
        await act(chief ? 'slide' : 'aid');
        await p.touchscreen.tap(202, chief ? 546 : 551);
        if (chief) slide = true;
        else aid = true;
      }
    }
    if (await shop()) continue;
    if (last === 2 && !p.shot) {
      p.shot = true;
      await snap('stage-' + stage);
    }
    await p.waitForTimeout(260);
  }
  p.shot = false;
  await p.waitForTimeout(670);
  await snap('result-' + stage);
  const stars = await p.locator('.stars .lit').count();
  console.log('Finished', fields[stage].name, stars, 'stars', Math.round((Date.now() - start) / 1000), 's');
  assert.ok(stars >= 1, 'Lost at ' + fields[stage].name);
  return stars;
}
try {
  await p.goto(url);
  await act('play');
  for (let stage = 0; stage < 4; stage++) {
    const stars = await play(stage);
    if (stage < 3) {
      await act('talents');
      const perk = ['coins', 'stone', 'hearts'][stage];
      for (let i = 0; i < stars; i++) await tap('[data-trait="' + perk + '"]');
      await snap('skills-' + stage);
      await act('close');
      if (!stage) {
        await p.reload();
        await act('play');
        assert.equal(await p.locator('.stage-info strong').textContent(), 'Bišina');
      } else await act('next');
    }
  }
  await act('endless');
  await snap('unlocked');
  await tap('[data-stage="0"]');
  assert.match(await p.locator('#wave').innerText(), /beskrajno/i);
  await act('call');
  await p.waitForTimeout(500);
  await snap('watch');
  assert.deepEqual(errors, []);
  console.log('Campaign, earned skills, reload, final victory, endless play verified');
} catch (e) {
  console.error(errors);
  await snap('error');
  throw e;
} finally {
  await browser.close();
}
