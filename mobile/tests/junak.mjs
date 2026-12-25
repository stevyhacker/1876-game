import { reachable, run } from './harness.mjs';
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
  const checkMedal = async (selector) => {
    const fits = await page.locator(selector).evaluate((icon) => {
      const r = icon.getBoundingClientRect();
      const owner = icon.parentElement.getBoundingClientRect();
      return (
        r.width > 0 &&
        Math.abs(r.width - r.height) < 1 &&
        r.left >= owner.left - 1 &&
        r.right <= owner.right + 1 &&
        r.top >= owner.top - 1 &&
        r.bottom <= owner.bottom + 1
      );
    });
    assert.ok(fits, selector + ' should be circular and stay in its own card');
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
  assert.match(await page.locator('.targets').innerText(), /Cilj|Target/);
  await snap('brief');
  await act('begin:0');
  await snap('field');
  await tap('.portrait-inset');
  await page.waitForSelector('dialog.j-powers[open]');
  await end();
  await act('objective');
  await snap('chart');
  const close = page.locator('.mission-chart .tool[data-action="close"]');
  await reachable(close);
  assert.ok(
    await close.evaluate((button) => {
      const r = button.getBoundingClientRect();
      const title = document.querySelector('.mission-chart h2');
      const text = document.createRange();
      text.selectNodeContents(title);
      return (
        title.scrollWidth <= title.clientWidth + 1 &&
        [...text.getClientRects()].every(
          (line) => line.top >= r.bottom || line.bottom <= r.top || line.right + 3 <= r.left,
        )
      );
    }),
    'The close button must leave the objective count visible in portrait',
  );
  await rotate(905, 411);
  await reachable(close);
  assert.ok(
    await close.evaluate((b) =>
      b.getBoundingClientRect().bottom <= document.querySelector('.mission-chart .fine').getBoundingClientRect().top,
    ),
    'Close covers the mission hint',
  );
  await reachable(page.locator('.mission-chart .j-line [data-action^="walk-"]'));
  await snap('wide-chart');
  await rotate(390, 844);
  await act('walk-0');
  await page.waitForTimeout(2250);
  await snap('letters');
  await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
  await page.waitForSelector('dialog[open]');
  await snap('pause');
  const before = await state('campaign');
  assert.ok(before.now > 0.5 && before.kit.vow === 2);
  await page.reload();
  // The native host can suspend between a tap and the first game frame.
  // Even after an immediate resume the pending tap must not start combat.
  const resume = page.locator('#cover [data-action=play]');
  await resume.evaluate((button) => {
    button.addEventListener(
      'click',
      () => requestAnimationFrame(() => {
        window.onMountainEvent({ type: 'suspend' });
        window.onMountainEvent({ type: 'resume' });
      }),
      { once: true },
    );
  });
  await resume.tap();
  await page.waitForSelector('#cover:not([hidden]) [data-action=play]:enabled');
  assert.deepEqual(await state('campaign'), before);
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

  // Resume at a choice with long combination descriptions and a redraw.
  await page.goto('about:blank');
  await page.addInitScript((save) => {
    if (sessionStorage.getItem('portrait-choice')) {
      // The actual level-three choice from the iPhone playthrough.
      save.draft = ['trail', 'hawk', 'wind'];
      save.rank = { hawk: 1 };
      save.level = 3;
      save.offers = 1;
    } else {
      save.draft = ['thunder', 'circle', 'wind'];
      Object.assign(save.rank, { thunder: 1, circle: 1, tempo: 1 });
      save.level = 2;
      save.offers = 2;
    }
    localStorage.setItem('junak:mobile:1:campaign', JSON.stringify(save));
  }, before);
  await page.goto(origin);
  await act('play');
  await page.waitForSelector('dialog.j-draft[open]');
  await page.touchscreen.tap(3, 3);
  assert.ok(await page.locator('.j-draft[open]').isVisible(), 'Stray taps must not dismiss a level-up');
  for (const [width, height] of [[844, 390], [568, 320], [320, 568]]) {
    await rotate(width, height);
    const choices = page.locator('.j-gifts button');
    assert.equal(await choices.count(), 3);
    for (const button of await choices.all()) await reachable(button);
    await checkMedal('.j-gifts .medal.wind');
    await reachable(page.locator('.j-draft [data-action=shuffle]'));
    await reachable(page.locator('.j-draft [data-action=bonds]'));
    await snap('gifts-' + width);
  }
  await act('bonds');
  await checkMedal('.j-bond .medal.wind');
  await end();
  await act('shuffle');
  await tap('.j-gifts button');
  await page.waitForSelector('dialog.j-draft[open]', { state: 'hidden' });

  await rotate(420, 912);
  await page.evaluate(() => sessionStorage.setItem('portrait-choice', '1'));
  await page.reload();
  await page.evaluate(() => window.onMountainEvent({ type: 'safe-area', payload: [64, 0, 34, 0] }));
  await act('play');
  await page.waitForSelector('dialog.j-draft[open]');
  await checkMedal('.j-gifts .medal.wind');
  for (const gift of ['trail', 'hawk', 'wind'])
    await reachable(page.locator('.j-gifts [data-action="pick:' + gift + '"]'));
  await snap('gifts-portrait');
  await act('pick:wind');
  await page.waitForSelector('dialog.j-draft[open]', { state: 'hidden' });
});
