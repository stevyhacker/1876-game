import { reachable, run } from './harness.mjs';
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
  // A small landscape viewport used to send taps on the visible sheep to
  // the empty plot below it. A regular locator tap only checks the button.
  const checkMarkers = async () => {
    const missed = await page.locator('.lot i').evaluateAll((icons) =>
      icons.filter((icon) => {
        const r = icon.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const d = r.width / 2 - 2;
        return [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) =>
          !icon.closest('button').contains(document.elementFromPoint(x + a, y + b)),
        );
      }).map((icon) => icon.closest('button').dataset.action),
    );
    assert.deepEqual(missed, [], 'A tap on a visible resource would miss its plot');
  };
  await page.goto(origin);
  await page.waitForSelector('#cover .start');
  await snap('cover');
  await act('routes');
  await snap('regions');
  await end();
  await act('play');
  await snap('spring');
  await rotate(568, 320);
  await checkMarkers();
  const pasture = page.locator('.lot[data-kind=pasture]').first();
  const badge = await pasture.locator('i').boundingBox();
  await page.touchscreen.tap(badge.x + badge.width / 2, badge.y + badge.height - 4);
  await page.waitForSelector('.lot.grazing');
  assert.ok(await pasture.evaluate((el) => el.classList.contains('grazing')));
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await rotate(390, 844);
  await act('task');
  assert.match(await page.locator('#app > .notice').innerText(), /pašnjak|pasture/i);
  await act('speed');
  await act('speed');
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
  await rotate(844, 390);
  await reachable(page.locator('dialog[open] [data-action=mate]'));
  await snap('flock-wide');
  await act('mate');
  assert.match(await page.locator('.flock-pair').innerText(), /1877/);
  await rotate(390, 844);
  await end();
  await act('family');
  const heir = page.locator('dialog[open] [data-action=heir]');
  const role = (id) => page.locator(`dialog[open] [data-action="person:${id}"]`).innerText();
  assert.match(await role(2), /Nasljednica/);
  const heart = page.locator('dialog[open] .moba strong .icon');
  assert.equal(await heart.evaluate((node) => getComputedStyle(node).display), 'inline-block');
  await snap('family');
  const task = page.locator('dialog[open] .moba button:enabled').first();
  await task.tap();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('katun:mobile:1:0'))?.moba);
  assert.equal(await page.locator('dialog[open] .moba button').count(), 0);
  await snap('family-work');
  await act('person:3');
  assert.equal(await heir.innerText(), 'Izaberi za nasljednika');
  await act('heir');
  assert.equal(await heir.innerText(), 'Izabrani nasljednik');
  await end();
  assert.match(await role(3), /Nasljednik/);
  await act('person:2');
  assert.equal(await heir.innerText(), 'Izaberi za nasljednicu');
  await act('heir');
  assert.equal(await heir.innerText(), 'Izabrana nasljednica');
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
  const balances = async (items = ['coins', 'wool']) => {
    const { stock } = await state();
    for (const k of items) {
      assert.equal(await page.locator('[data-stock=' + k + ']').innerText(), String(stock[k]));
    }
    return stock;
  };
  await balances();
  await snap('pazar');
  await rotate(844, 390);
  const stalls = page.locator('[data-action="pazar:2"]');
  const tabs = await stalls.boundingBox();
  const scrollMarket = () => page.locator('.market-list').evaluate((list) => {
    list.scrollTop = list.scrollHeight;
    const stock = document.querySelector('.market-stock').getBoundingClientRect();
    const box = list.getBoundingClientRect();
    return list.scrollTop > 0 && box.top >= stock.bottom && list.scrollWidth <= list.clientWidth;
  });
  assert.ok(await scrollMarket());
  await snap('friends-scrolled');
  await reachable(stalls);
  await act('pazar:3');
  await balances();
  await snap('trips');
  await act('pazar:1');
  await balances(['wood', 'stone', 'hay', 'milk', 'cheese']);
  assert.deepEqual(await stalls.boundingBox(), tabs, 'tabs should stay in the same position');
  await act('pazar:2');
  assert.ok(await scrollMarket());
  const purse = await balances();
  await act('sell:8');
  const paid = await balances();
  assert.equal(paid.coins, purse.coins - 2);
  assert.equal(paid.hay, purse.hay + 7);
  await snap('paid');
  assert.ok(await page.locator('.market-list').evaluate((list) => list.scrollTop > 0));
  await rotate(390, 844);
  await end();
  // Time stops in the market. Let any unfinished hay shed complete before
  // opening the calendar, which also pauses construction.
  await page.waitForSelector('.rural .next-season', { timeout: 22000 });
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
  await rotate(568, 320);
  await checkMarkers();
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

  // Stock has no cap. Long-running farms must keep all five numbers,
  // the calendar and the full Pause button inside the viewport.
  await page.goto('about:blank');
  await page.addInitScript((farm) => {
    for (const kind of ['wood', 'stone', 'hay', 'milk', 'cheese']) farm.stock[kind] = 12789;
    localStorage.setItem('katun:mobile:1:0', JSON.stringify(farm));
  }, s);
  await page.goto(origin);
  await act('play');
  await page.waitForSelector('.large-stocks');
  for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390]]) {
    await rotate(w, h);
    const fits = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      const bar = box('.larder');
      const season = box('.season');
      const tools = box('.season-tools');
      return (
        tools.right <= innerWidth &&
        bar.right <= tools.left &&
        (bar.right <= season.left || bar.bottom <= season.top) &&
        [...document.querySelectorAll('.larder b')].every((b) => {
          const r = b.getBoundingClientRect();
          return r.left >= bar.left && r.right <= bar.right && r.bottom <= bar.bottom;
        })
      );
    });
    assert.ok(fits, 'Large stores overlap the controls at ' + w + '×' + h);
    await reachable(page.locator('#game [data-action=pause]'));
    if (w === 390) await snap('large-stocks');
  }
  await page.evaluate(() => window.onMountainEvent({ type: 'safe-area', payload: [0, 52, 0, 52] }));
  await rotate(568, 320);
  await act('pazar');
  await act('pazar:1');
  await balances(['wood', 'stone', 'hay', 'milk', 'cheese']);
  await page.locator('dialog.market').evaluate(async (panel) => {
    await Promise.all(panel.getAnimations().map((animation) => animation.finished));
  });
  const stockBox = await page.locator('.barter-stock').boundingBox();
  const stockTabs = await page.locator('.market .switch').boundingBox();
  assert.ok(stockBox.y + stockBox.height <= stockTabs.y, 'large supplies must stay above the market tabs');
  await reachable(page.locator('[data-action="pazar:2"]'));
  await end();
  await act('pause');
  await page.waitForSelector('dialog[open] [data-action=home]');
});
