import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { click, by, press, page, shot, end } = await start('katun-demo', {
  width: 1280,
  height: 720,
  target: 'summer',
});
async function wood() {
  for (const k of ['Forest', 'Rocks', 'Meadow']) {
    const patches = await page.locator('[data-plot][aria-label="' + k + '"]').all();
    for (const p of patches) await p.click({ force: true });
  }
  await click('tasks');
}
async function build(k) {
  await click('build');
  await click('plan:' + k);
  await press('Enter');
}
try {
  await click('begin');
  await click('pace:4');
  await click('goal:0');
  await wood();
  await build('haystack');
  await by('next').click({ timeout: 17000 });
  await page.waitForTimeout(1850);
  await shot('summer');
  await wood();
  await click('goal:2');
  await build('hut');
  await build('dairy');
  await page.waitForTimeout(2900);
  await shot('dairy');
  await by('next').click({ timeout: 25000 });
  await page.waitForTimeout(1900);
  await shot('autumn');
  await wood();
  await click('market');
  await click('trade:0');
  await press('Escape');
  await build('barn');
  await by('next').click({ timeout: 20000 });
  await shot('finish');
  assert.equal(await page.locator('#p-heading').innerText(), 'First Summer complete');
  await click('home');
  await page.reload();
  await click('begin');
  assert.match(await page.locator('#k-date').innerText(), /Spring/);
  assert.equal(await by('regions').count(), 0);
  console.log('Katun offline demo clear, spring through autumn, replay begins a fresh spring.');
} finally {
  await end();
}
