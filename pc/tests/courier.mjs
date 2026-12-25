import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { click, by, press, page, shot, end } = await start('junak-demo', {
  width: 1366,
  height: 768,
  target: 'courier',
});
const manual = process.env.PC_DIORAMA === '1';
const play = manual ? (await import('../../diorama/tests/keys.mjs')).keyboard(page) : null;
const snaps = new Set();
async function snap(id) {
  if (!snaps.has(id)) {
    await shot(id, 105);
    snaps.add(id);
  }
}
let chose = 0,
  paths = 0,
  restored = false;
try {
  await click('settings');
  await click('bindings');
  await click('remap:KeyR');
  await press('ArrowUp');
  await press('Escape');
  await click('begin');
  assert.equal(await page.locator('.j-pin').count(), 3);
  await click('company:1');
  await click(manual ? 'weapon:0' : 'weapon:2');
  await press('Escape');
  for (let id = 0; id < 3; id++) {
    await click('play:' + id);
    let until = Date.now() + 145000,
      order = 0;
    while (Date.now() < until) {
      if (await page.locator('.j-recap').isVisible()) break;
      if (await by('card:0').isVisible()) {
        const path = await page.locator('.j-gain h2').textContent();
        if (path === 'Evolve your weapon') {
          await snap('evolution');
          paths++;
        } else {
          await snap('gifts');
          chose++;
          if (!restored) {
            const title = await by('card:0').innerText();
            await press('Escape');
            await by('home').waitFor();
            await press('Escape');
            assert.equal(await by('card:0').innerText(), title);
            await press('p');
            await click('orders');
            await by('navigate').waitFor();
            await press('Escape');
            assert.equal(await page.locator('#p-heading').innerText(), 'Paused');
            await press('Escape');
            assert.equal(await by('card:0').innerText(), title);
            await click('giftPause');
            await click('home');
            await click('begin');
            assert.equal(await by('card:0').innerText(), title);
            console.log('Paused and resumed a gift selection with keyboard, map and save menu.');
            await page.reload();
            await click('begin');
            assert.equal(await by('card:0').innerText(), title);
            restored = true;
            assert.equal(await by('shuffle').locator('kbd').textContent(), '↑');
            await press('r');
            assert.ok(await by('shuffle').isEnabled());
            await press('ArrowUp');
            assert.ok(await by('shuffle').isDisabled());
          }
        }
        await press('1');
        continue;
      }
      if (await by('navigate').isVisible()) {
        await click('navigate');
        continue;
      }
      if (Date.now() >= order) {
        await press('m');
        order = Date.now() + 1280;
        if (await by('navigate').isVisible()) await click('navigate');
      }
      const status = await page.locator('#j-brief b').innerText();
      if (/1\/3/.test(status)) await snap('mission' + id);
      if (/chief|flag/.test(status)) await snap('commander');
      if (play) await play();
      await page.waitForTimeout(play ? 44 : 193);
    }
    await snap('result' + id);
    const text = await page.locator('.j-recap h2').innerText();
    assert.ok(/Victory|The courier has arrived/.test(text), text);
    console.log('Courier chapter', id + 1, await page.locator('.j-ledger').innerText());
    if (id < 2) await click('continue');
  }
  assert.ok(restored && chose && paths);
  assert.equal(await by('continue').count(), 0);
  await click('campaign');
  await page.reload();
  await click('begin');
  assert.equal(await page.locator('.j-pin.won').count(), 3);
  console.log(
    'Demo complete via map and keyboard. Weapon evolves, gift resumes and three wins persist.',
    paths,
    chose,
  );
} catch (e) {
  if (manual) await page.screenshot({ path: 'proof/junak-courier-failed.jpg', type: 'jpeg' });
  await shot('failure', 0);
  throw e;
} finally {
  await end();
}
