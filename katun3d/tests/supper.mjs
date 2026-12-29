import assert from 'node:assert/strict';
import { start, shot } from './runner.mjs';
const run = await start();
const touch = process.argv.includes('phone');
const p = await run.fresh(touch ? 390 : 1100, touch ? 844 : 685, { hasTouch: touch, isMobile: touch });
p.setDefaultTimeout(125000);
const press = async (target, key = 'g') => (touch ? p.locator(target).tap() : p.keyboard.press(key));
const wait = (action) => p.locator('[data-action="' + action + '"]:visible').waitFor();
const image = (name) => shot(p, 'spring-' + (touch ? 'touch-' : 'desk-') + name);
async function catchTrout() {
  await press('.k-supper');
  await wait('cast');
  await press('.k-supper', 'r');
  await wait('wait');
  await p.waitForTimeout(1200);
  await image('fish');
  await wait('reel');
  await press('.k-supper', 'r');
  await (touch ? p.locator('.k-supper').waitFor({ state: 'hidden' }) : wait('walk'));
}
try {
  await press('.trail-start', 'Enter');
  await p.locator('.walking').waitFor();
  await image('start');
  for (const step of ['1/3', '2/3', 'Return', 'reward']) {
    await press('.k-bells');
    if (step === 'reward') await p.locator('.k-onward').waitFor();
    else await p.locator('.k-bells').filter({ hasText: step }).waitFor();
    if (touch && step === '2/3') await catchTrout();
    console.log(step);
  }
  if (!touch) await catchTrout();
  await wait('walk');
  assert.match(await p.locator('.k-supper').innerText(), /Family supper/);
  await press('.k-supper');
  await wait('stir');
  await p.waitForTimeout(1800);
  await image('fire');
  for (let i = 0; i < 3; i++) {
    await p.waitForTimeout(780);
    await press('.k-supper', 'r');
  }
  await p.locator('.k-supper').waitFor({ state: 'hidden', timeout: 10000 });
  await p.waitForTimeout(1100);
  await image('shared');
  await p.reload();
  await p.locator('.trail-start').click();
  await p.locator('.walking').waitFor();
  assert.equal(await p.locator('.k-supper').isVisible(), false);
  assert.equal(await p.locator('.k-bells').isVisible(), false);
  console.log('Supper and save passed');
} finally {
  await run.close();
}
