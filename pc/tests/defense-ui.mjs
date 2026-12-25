import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const [sku = 'odbrana-demo', w = '1280', h = '720', locale = 'en-US'] = process.argv.slice(2);
const { page, click, by, press, shot, end } = await start(sku, { width: +w, height: +h, locale });
try {
  await shot('title');
  await click('settings');
  await shot('options');
  await press('Escape');
  await click('company');
  await shot('company');
  await press('Escape');
  await click('campaign');
  await shot('atlas');
  if (sku === 'odbrana') {
    await click('region:7');
    await shot('lake');
  }
  await click('launch:story');
  await shot('pass');
  await click('pad:0');
  await by('build:0').hover();
  await shot('market');
  await press('1');
  await click('pad:0');
  await shot('fort');
  await press('Escape');
  await press('Space');
  await press('f');
  await shot('action', 1100);
  await page.mouse.move(340, 300);
  await page.mouse.wheel(0, -320);
  await shot('detail');
  await press('0');
  await press('p');
  await press('Escape');
  await shot('pause');
  await click('settings');
  await click('closeDesk');
  await by('home').waitFor();
  await click('home');
  await page.reload();
  await click('resume:story');
  await by('pad:0').waitFor();
  assert.match(await page.locator('#o-wave').innerText(), /^1/);
  await press('F1');
  await shot('guide');
} finally {
  await end();
}
