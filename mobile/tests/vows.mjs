import { run } from './harness.mjs';
import { defend } from './commander.ts';
import { basic } from '../odbrana/front.ts';
import assert from 'node:assert/strict';

await run('odbrana', async ({ origin, page, tap, rotate, snap }) => {
  const profile = 'odbrana:mobile:1';
  const click = (action) => tap('section:not([inert]) button[data-action="' + action + '"]:visible');
  const check = async (a) =>
    page.waitForSelector('section:not([inert]) button[data-action="' + a + '"]:visible');
  const played = defend(
    { ...basic(5), mode: 'valor', school: 2, perks: { coins: 2, hearts: 1, time: 1, stone: 2 } },
    0,
  );
  assert.equal(played.mode, 'won');
  const tape = played.snapshot(),
    at = tape.at - 40;
  await page.goto(origin);
  // Start with five medals and a legitimate save just before the sixth victory.
  await page.evaluate(
    ([key, v]) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          rows: Array.from({ length: 6 }, (_, id) => ({ stars: 3, valor: id < 5 ? 7000 : 0 })),
        }),
      );
      localStorage.setItem(key + ':valor', JSON.stringify(v));
    },
    [profile, { ...tape, at, moves: tape.moves.filter((m) => m[0] <= at) }],
  );
  await page.reload();
  await click('map');
  await click('region:0');
  await snap('vow-map');
  await click('brief:5');
  await snap('vow-brief');
  await click('vow');
  await snap('vow');
  await click('continue:valor');
  await check('seals');
  await snap('vow-win');
  assert.equal(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).rows[5].valor, profile),
    played.score,
  );
  await click('seals');
  await snap('vow-collection');
  await click('seal:0');
  assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).seal, profile), 0);
  await click('seal:0');
  await page.reload();
  await click('map');
  await click('region:0');
  await click('brief:3');
  await click('vow');
  await rotate(320, 568);
  await snap('vow-small');
  await click('start:valor');
  await page.waitForSelector('.defencebar .wax');
  await click('site:0');
  await click('place:0');
  await click('site:0');
  await click('raise:0');
  await click('site:0');
  assert.equal(await page.locator('[data-action="raise:0"]').count(), 0);
  await snap('vow-locked');
  await click('cancel');
  await click('send');
  await click('pause');
  await rotate(844, 390);
  await snap('vow-wide');
  await click('home');
  await click('map');
  await click('region:0');
  await click('brief:3');
  await click('vow');
  await check('continue:valor');
  assert.equal(await page.evaluate((key) => localStorage.getItem(key + ':story'), profile), null);
  await page.reload();
  await click('play');
  await click('pause');
  await click('home');
  await click('map');
  await click('region:0');
  await click('brief:0');
  await click('start:endless');
  await click('site:1');
  await click('place:0');
  await click('send');
  await click('pause');
  await click('home');
  await click('play');
  await check('continue:valor');
  await check('continue:endless');
  await snap('saves');
  await click('continue:endless');
  assert.ok(
    await page
      .locator('#talas')
      .innerText()
      .then((s) => !s.includes('/')),
  );
  await click('pause');
  await click('home');
  await click('play');
  await click('continue:valor');
  assert.ok(
    await page
      .locator('#talas')
      .innerText()
      .then((s) => s.includes('/')),
  );
});
