// Exercise the shipping bundle through the same controls as the desktop campaign.
import { start, shot } from './runner.mjs';
import assert from 'node:assert/strict';
const run = await start();
const phone = process.argv.includes('phone');
const page = await run.fresh(phone ? 393 : 1152, phone ? 852 : 680, { hasTouch: phone, isMobile: phone });
const tag = phone ? 'phone' : 'pc';
const press = (key) => page.keyboard.press(key),
  close = () => (phone ? page.locator('dialog[open] .p-title button').tap() : press('Escape'));
const by = (id) =>
  page
    .locator(`dialog[open] [data-pc="${id}"]:visible, body:not(:has(dialog[open])) [data-pc="${id}"]:visible`)
    .first();
const openSide = async (id) => {
  if (!phone || !(await page.locator('#k-game').isVisible())) return;
  if (await page.locator('dialog[open]').count()) return;
  if (await by(id).isVisible()) return;
  if (['family', 'flock', 'craft', 'journal', 'pantry', 'weather'].includes(id))
    await page.locator('.k-more').tap();
  else await page.locator('.k-primary [data-pc=tasks]').tap();
};
async function click(id) {
  await openSide(id);
  if (phone) await by(id).tap({ timeout: 24500 });
  else await by(id).click({ timeout: 24500 });
}
async function gather() {
  if ((await by('fit').isVisible()) && (await by('fit').innerText()) !== '100%') await click('fit');
  if (await page.locator('.k-fold[aria-expanded="true"]').isVisible()) await page.locator('.k-fold').tap();
  for (const label of ['Forest', 'Rocks', 'Meadow']) {
    for (const p of await page.locator(`[data-plot][aria-label="${label}"]`).all()) {
      if (!(await p.isVisible()) || (await p.evaluate((el) => el.classList.contains('waiting')))) continue;
      if (phone) await p.tap();
      else await p.click();
    }
  }
  await click('tasks');
}
async function build(k) {
  await click('build');
  await click('plan:' + k);
  await page.locator('.k-cue').waitFor();
  if (phone) await click('suggest');
  else await press('Enter');
  await page.locator('.k-cue').waitFor({ state: 'hidden' });
  console.log('placed', k);
}
async function next() {
  const date = await page.locator('#k-date').innerText();
  if (phone) await page.locator('.k-primary .can-travel[data-pc=tasks]').waitFor({ timeout: 24500 });
  await click('next');
  await page.locator('.k-changing').waitFor({ state: 'detached' });
  await page.waitForTimeout(165);
  const now = await page.locator('#k-date').innerText();
  assert.notEqual(now, date);
  console.log(now);
}
async function visit(marry = false) {
  await click('family');
  await click('tab:1');
  await click('visit:0');
  if (marry) {
    await click('wedding:0');
    await shot(page, tag + '-wedding');
  }
  await close();
}
try {
  await click('begin');
  if (phone) {
    const speed = page.locator('.k-rate');
    await speed.tap();
    await speed.tap();
    assert.equal(await speed.innerText(), '4×');
  } else await click('pace:4');
  await visit();
  await click('flock');
  await click('shear');
  await close();
  await click('goal:0');
  if (phone) assert.equal(await page.locator('#k-game.k-expanded').count(), 0);
  await gather();
  await build('haystack');
  await next();
  await shot(page, tag + '-summer');
  await visit();
  await gather();
  await click('goal:2');
  await build('hut');
  await build('dairy');
  await next();
  await click('weather');
  await click('protect');
  await gather();
  await visit(true);
  await click('market');
  await click('tab:1');
  await shot(page, tag + '-trade');
  const q = page.locator('.k-quotes');
  await q.evaluate((n) => (n.scrollTop = n.scrollHeight));
  const sell = page.locator('.k-quotes [data-pc^="sell:"]:enabled').last();
  if (phone) await sell.tap();
  else await sell.click();
  await close();
  await build('barn');
  await gather();
  await next();
  await shot(page, tag + '-winter');
  await click('goal:0');
  await click('goal:1');
  await next();
  assert.match(await page.locator('#k-date').innerText(), /1877/);
  await click('pause');
  await click('home');
  await click('slot:3');
  await build('pine');
  await page.waitForTimeout(2800);
  await click('season:3');
  await page.locator('.k-changing').waitFor({ state: 'detached' });
  await click('pause');
  await click('home');
  await page.reload();
  await click('begin');
  assert.match(await page.locator('#k-date').innerText(), /Winter/);
  for (const i of [1, 2, 0]) {
    await click('pause');
    await click('home');
    await click('regions');
    await click('slot:' + i);
    assert.match(await page.locator('#k-date').innerText(), i === 0 ? /1877/ : /1876/);
  }
  console.log(tag, 'Four seasons, marriage, markets, storm, Creative and all regional saves passed');
} catch (e) {
  console.log(
    await page
      .locator('body')
      .innerText()
      .then((s) => s.slice(0, 980)),
  );
  await shot(page, tag + '-year-failed');
  throw e;
} finally {
  await run.close();
}
