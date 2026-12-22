import { keyboard } from './keys.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { start } from '../../pc/tests/ui.mjs';

process.env.PC_DIORAMA = '1';
const { page, click, by, end, press } = await start('junak', {
  width: 1440,
  height: 810,
  locale: 'sr-Latn-ME',
});
const save = () =>
  page.evaluate(() =>
    ['book', 'campaign', 'practice'].map((k) => window.game1876.mirror['junak.pc.1.' + k] ?? 'null'),
  );
const shot = (id) => page.screenshot({ path: 'proof/junak-' + id + '.jpg', type: 'jpeg', quality: 95 });
try {
  await mkdir('proof', { recursive: true });
  await click('begin');
  await click('company:1');
  await click('weapon:0');
  await press('Escape');
  await click('play:0');
  await page.waitForTimeout(740);
  await shot('grahovo');
  await press('Escape');
  await click('home');
  const [book, slot] = await save();
  assert.ok(JSON.parse(slot).quest.id === 0);
  await click('practice');
  const play = keyboard(page);
  let order = 0,
    beacons = 0,
    choices = 0;
  const until = Date.now() + 138000;
  while (Date.now() < until) {
    if (await page.locator('.j-recap').isVisible()) break;
    if (await by('card:0').isVisible()) {
      await press('1');
      choices++;
      continue;
    }
    const state = await page.locator('#j-brief b').textContent();
    if (state.includes(beacons + 1 + '/3')) {
      beacons++;
      console.log('Signal', beacons);
      await shot('beacon' + beacons);
    }
    if (await by('navigate').isVisible()) {
      await click('navigate');
      continue;
    }
    if (Date.now() > order) {
      await press('m');
      order = Date.now() + 1540;
      if (await by('navigate').isVisible()) await click('navigate');
    }
    await play();
    await page.waitForTimeout(46);
  }
  await shot('outcome');
  console.log(await page.locator('.j-recap').innerText());
  assert.equal(await page.locator('.j-recap h2').innerText(), 'Pobjeda');
  assert.equal(await by('continue').count(), 0);
  assert.deepEqual(await save(), [book, slot, 'null']);
  await click('retry');
  await click('pause');
  await click('home');
  assert.equal(JSON.parse((await save())[2]).quest.id, 1);
  assert.deepEqual((await save()).slice(0, 2), [book, slot]);
  console.log('Crni kuk won, retried and left a separate checkpoint.', choices, 'rewards');
} finally {
  await end();
}
