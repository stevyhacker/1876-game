import { run } from './harness.mjs';
import assert from 'node:assert/strict';
await run('katun', async ({ page, tap, snap, rotate, origin }) => {
  const act = (key) =>
    tap(
      'dialog[open] [data-action="' +
        key +
        '"]:visible, #app:not(:has(dialog[open])) [data-action="' +
        key +
        '"]:visible',
    );
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('katun:mobile:1:0')));
  const end = async () => {
    await act('close');
    await page.waitForTimeout(120);
  };
  const supply = (kind) => tap('.lot[data-kind=' + kind + ']');
  await page.goto(origin);
  await page.waitForSelector('#cover .start');
  await snap('cover');
  await act('routes');
  await snap('regions');
  await end();
  await act('play');
  await snap('spring');
  await act('task');
  assert.match(await page.locator('#app > .notice').innerText(), /pašnjak|pasture/i);
  await act('speed');
  await act('speed');
  await supply('pasture');
  await supply('grass');
  await supply('forest');
  await supply('stone');
  await act('build');
  await snap('build');
  await act('build:haystack');
  await snap('place');
  assert.match(await page.locator('.place-order small').innerText(), /4 .+ 2 /);
  await tap('.lot.build-here');
  await page.waitForFunction(
    () => !document.querySelector('.mission span').textContent.includes('Napasi'),
    null,
    { timeout: 22000 },
  );
  await act('flock');
  await act('shear');
  await act('ram:2');
  await snap('flock');
  await act('mate');
  await end();
  await act('family');
  await snap('family');
  await act('person:2');
  await act('job:3');
  await snap('relative');
  await end();
  await act('family:1');
  await act('claim');
  await snap('album');
  await end();
  await act('make');
  await act('craft:2');
  await snap('make');
  await end();
  await act('pazar');
  await snap('pazar');
  await act('pazar:3');
  await snap('trips');
  await act('pazar:2');
  await act('sell:8');
  await end();
  await act('season');
  await snap('calendar');
  await act('travel');
  await page.waitForTimeout(560);
  await snap('summer');
  const s = await state();
  assert.equal(s.season, 1);
  assert.ok(s.sheared && s.pair[1] === 2);
  await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
  await snap('pause');
  await page.reload();
  await act('play');
  assert.equal((await state()).season, 1);
  await rotate(844, 390);
  await snap('wide');
  await act('pause');
  await act('home');
  await act('screen');
  await page.waitForSelector('html[lang=en]');
  await rotate(320, 568);
  await act('creative');
  await act('season');
  await act('travel:3');
  await page.waitForTimeout(1800);
  await snap('winter');
  await act('inventory');
  await snap('inventory');
});
