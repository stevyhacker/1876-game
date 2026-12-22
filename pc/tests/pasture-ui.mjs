import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { click, by, press, page, shot, end } = await start('katun', {
  width: 1280,
  height: 720,
  target: 'pasture',
});
const close = () => press('Escape');
async function gather() {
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
const next = async () => {
  await by('next').click({ timeout: 20000 });
  await page.waitForTimeout(1950);
};
async function visit(marry = false) {
  await click('family');
  const role = page.locator('.k-roles [data-tip]').first();
  await role.hover();
  await page.locator('#p-modal #p-hint:visible').waitFor();
  assert.equal(await role.getAttribute('data-tip'), await page.locator('#p-hint').innerText());
  await click('tab:1');
  await click('visit:0');
  if (marry) {
    await shot('wedding');
    await click('wedding:0');
    await shot('married');
  }
  await close();
}
const date = () => page.locator('#k-date').innerText();
try {
  await click('begin');
  await click('pace:4');
  await visit();
  await click('flock');
  await click('shear');
  await close();
  await click('goal:0');
  await gather();
  await build('haystack');
  await next();
  await visit();
  await gather();
  await click('goal:2');
  await build('hut');
  await build('dairy');
  await next();
  await click('weather');
  await shot('gale');
  await click('protect');
  await gather();
  await visit(true);
  await click('market');
  await click('tab:1');
  const q = page.locator('.k-quotes');
  await q.evaluate((n) => (n.scrollTop = n.scrollHeight));
  const old = await q.evaluate((n) => n.scrollTop);
  await page.locator('.k-quotes [data-pc^="sell:"]:enabled').last().click();
  assert.ok((await q.evaluate((n) => n.scrollTop)) >= old || (await q.evaluate((n) => n.scrollTop)) > 0);
  await close();
  await build('barn');
  await gather();
  await next();
  await shot('winter');
  await click('goal:0');
  await click('goal:1');
  await next();
  assert.match(await date(), /1877/);
  await click('pause');
  await click('home');
  await click('slot:3');
  await build('pine');
  await page.waitForTimeout(2800);
  const plant = page.locator('.k-plot:not(.wild)').last();
  const id = await plant.getAttribute('data-plot');
  const plot = page.locator('[data-plot="' + id + '"]');
  const previous = await plot.boundingBox();
  const x = previous.x + previous.width / 2,
    y = previous.y + previous.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 120, y + 36, { steps: 11 });
  await shot('moving');
  await page.mouse.up();
  for (const [dx, dy] of [
    [-120, -35],
    [147, -48],
    [-87, 71],
    [83, 80],
    [196, 50],
  ]) {
    if (!(await page.locator('.k-cue').isVisible())) break;
    await page.mouse.click(x + dx, y + dy);
  }
  const after = await plot.boundingBox();
  assert.ok(Math.abs(after.x - previous.x) > 20, 'manual movement');
  await shot('planted');
  await click('season:3');
  await page.waitForTimeout(2120);
  await shot('winter-town');
  await click('pause');
  await click('home');
  await page.reload();
  await click('begin');
  assert.match(await date(), /Winter/);
  assert.ok(Math.abs((await plot.boundingBox()).x - after.x) < 2);
  await click('pause');
  await click('home');
  await click('regions');
  await click('slot:1');
  assert.match(await date(), /1876/);
  await click('pause');
  await click('home');
  await click('regions');
  await click('slot:0');
  assert.match(await date(), /1877/);
  console.log(
    'Four seasons, marriage, gale defence, market scrolling, tooltip, free placement, winter and independent save slots passed.',
  );
} catch (e) {
  await shot('failure');
  throw e;
} finally {
  await end();
}
