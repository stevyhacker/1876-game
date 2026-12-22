// Puts all three levels through the real DOM and keyboard bindings with a new save.
import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { page, by, press, click, shot, end } = await start('odbrana-demo', {
  width: 1440,
  height: 810,
  target: 'watches',
});
try {
  await click('campaign');
  for (let mission = 0; mission < 3; mission++) {
    const sites = [0, 1, 0, 2, 3, 0, 4, 0, 2, 0];
    const orders = sites.slice(0, 5).map((v, i) => [i, v + 1, [70, 80, 115, 95, 135][v]]);
    for (const [i, price] of [
      [0, 75],
      [2, 75],
      [3, 125],
      [0, 150],
      [2, 150],
      [3, 195],
      [1, 85],
      [1, 140],
    ])
      orders.push([i, 1, price]);
    await shot('atlas' + mission);
    await click('launch:story');
    const state = async () =>
      page.evaluate(() => ({
        cash: +document.querySelector('#o-gold').textContent,
        wave: document.querySelector('#o-wave').textContent,
        live: !document.querySelector('#p-modal').open,
      }));
    async function spend() {
      while (orders.length) {
        const s = await state();
        if (!s.live || s.cash < orders[0][2]) break;
        const [i, digit] = orders.shift();
        // A win can arrive between a bounty and the next purchase.
        try {
          await by('pad:' + i).click({ timeout: 1600 });
        } catch (err) {
          if (!(await state()).live) return;
          throw err;
        }
        await press(String(digit));
        if (await by('cancel').count()) await press('Escape');
      }
    }
    await spend();
    await press('Space');
    await press('f');
    await press('f');
    const until = Date.now() + 145000;
    let wave = 0;
    while ((await state()).live) {
      assert.ok(Date.now() < until, 'stalled');
      await spend();
      const s = await state();
      if (!s.live) break;
      const now = +s.wave.split(' ')[0];
      if (now !== wave) {
        wave = now;
        console.log('Watch', mission + 1, s.wave, 'hearts', await page.locator('#o-hp').textContent());
        if (wave === 3) await shot('engagement' + mission);
      }
      if ((await by('skill').isEnabled()) && wave >= 2) await press('q');
      await page.waitForTimeout(550);
    }
    await shot('result' + mission);
    const title = await page.locator('#p-heading').innerText();
    console.log(title);
    assert.equal(title, mission === 2 ? 'Three watches complete' : 'Victory');
    if (mission < 2) await click('following');
  }
  assert.equal(await by('following').count(), 0);
  await click('campaign');
  assert.equal(await page.locator('[data-pc^="pick:"]').count(), 3);
  await page.reload();
  await click('campaign');
  assert.equal(await page.locator('.o-marker.won').count(), 3);
  console.log('All 3 levels won with real inputs. Progress persisted.');
} finally {
  await end();
}
