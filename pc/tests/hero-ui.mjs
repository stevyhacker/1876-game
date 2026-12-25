import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const [sku = 'junak', w = 1280, h = 720, locale = 'en-US', target = 'hero'] = process.argv.slice(2);
const { by, click, press, page, shot, end } = await start(sku, { width: +w, height: +h, locale, target });
try {
  await shot('title');
  await click('begin');
  await shot('map');
  if (sku === 'junak') {
    await click('book:3');
    await shot('salt');
    await click('book:0');
  }
  await click('company:0');
  await shot('team');
  await click('company:1');
  await shot('guns');
  await click('weapon:1');
  await click('company:2');
  await shot('training');
  await click('company:3');
  await shot('relics');
  await press('Escape');
  await click('records:0');
  await click('records:1');
  await shot('links');
  await press('Escape');
  await click('play:0');
  await shot('action');
  await page.mouse.move(+w * 0.65, +h * 0.28);
  await page.mouse.down();
  await page.keyboard.down('w');
  await page.waitForTimeout(860);
  await page.keyboard.up('w');
  await page.mouse.up();
  await shot('combat');
  await press('m');
  await shot('orders');
  await click('navigate');
  await page.waitForTimeout(600);
  await press('Escape');
  await shot('pause');
  await click('settings');
  await press('Escape');
  await by('home').waitFor();
  await press('p');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await press('p');
  await click('home');
  await page.reload();
  await click('begin');
  await shot('resume');
  await press('Escape');
  await click('settings');
  const before = await page.evaluate(() => document.documentElement.lang);
  await Promise.all([page.waitForEvent('load'), page.locator('#p-modal [data-pc=language]').click()]);
  assert.notEqual(await page.evaluate(() => document.documentElement.lang), before);
  await by('closeDesk').waitFor();
  await press('Escape');
  await shot('translated');
  await press('Escape');
  await click('home');
  await click('campaign');
  await click('join');
  await click('play:0');
  await click('replace:campaign:0:0');
  await page.keyboard.down('d');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1160);
  await page.keyboard.up('d');
  await page.keyboard.up('ArrowUp');
  await shot('pair');
  const p = await page.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
  assert.equal(p.ally.kit.hero, 1);
  await press('Escape');
  await click('home');
  if (sku === 'junak') {
    await click('challenges');
    await shot('modes');
    await click('mode:endless');
    await shot('endless', 1650);
  }
  console.log('Hero UI passed.');
} catch (e) {
  await shot('failure', 0);
  throw e;
} finally {
  await end();
}
