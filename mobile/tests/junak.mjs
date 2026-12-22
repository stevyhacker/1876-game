import { run } from './harness.mjs';
import assert from 'node:assert/strict';
await run('junak', async ({ page, tap, snap, rotate, origin }) => {
  const act = (key) =>
    tap(
      'dialog[open] [data-action="' +
        key +
        '"]:visible, #app:not(:has(dialog[open])) [data-action="' +
        key +
        '"]:visible',
    );
  const state = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem('junak:mobile:1:' + k)), key);
  const end = async () => {
    await act('close');
    await page.waitForTimeout(130);
  };
  await page.goto(origin);
  await page.waitForSelector('#cover .start');
  await snap('cover');
  await act('heroes:0');
  await snap('people');
  await act('heroes:1');
  await snap('relics');
  await act('heroes:2');
  await snap('train');
  await act('bonds');
  await snap('bonds');
  await end();
  await act('heroes:3');
  await act('vow:2');
  await end();
  await act('campaign');
  await snap('map');
  await act('book:1');
  await snap('map2');
  await act('book:2');
  await snap('map3');
  await act('book:0');
  await act('brief:0');
  await snap('brief');
  await act('begin:0');
  await snap('field');
  await act('objective');
  await snap('chart');
  await act('walk-0');
  await page.waitForTimeout(2250);
  await snap('letters');
  await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
  await page.waitForSelector('dialog[open]');
  await snap('pause');
  const before = await state('campaign');
  assert.ok(before.now > 0.5 && before.kit.vow === 2);
  await page.reload();
  await act('play');
  await page.waitForSelector('.task:visible');
  await snap('resume');
  await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
  if (await page.locator('.j-draft').count()) await act('close');
  await act('home');
  await act('modes');
  await snap('modes');
  await act('mode:daily');
  await snap('daily');
  await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
  await page.waitForSelector('.j-options');
  assert.ok((await state('campaign')).now >= before.now);
  assert.equal((await state('daily')).kit.vow, 0);
  await act('home');
  await act('screen');
  await page.waitForSelector('html[lang=en]');
  await rotate(320, 568);
  await snap('small');
  await act('campaign');
  await snap('smallmap');
  await act('book:1');
  await snap('smallmap2');
  await end();
  await act('heroes:0');
  await snap('smallheroes');
  await end();
  await act('modes');
  await act('mode:story');
  await snap('smallfield');
  await rotate(844, 390);
  await snap('wide');
});
