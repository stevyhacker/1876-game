import assert from 'node:assert/strict';
import { trial } from '../../scripts/check-game.mjs';
await trial('v5', async ({ p, el, btn, tap, advance, resize, shot, check, load, engine }) => {
  // Exercise the same daily challenge on every run. The production clock stays untouched.
  // Playwright's full clock also hooks animation frames, which this driver controls separately.
  await p.addInitScript(() => {
    const calendar = () => Date.parse(window.testDay ?? '2026-12-16T11:00:00Z');
    window.Date = new Proxy(Date, {
      construct(target, args) {
        return Reflect.construct(target, args.length ? args : [calendar()]);
      },
      get(target, prop) {
        return prop === 'now' ? calendar : Reflect.get(target, prop);
      },
    });
  });
  await load();
  const sizes = [
    [320, 568],
    [667, 375],
    [1280, 720],
    [390, 844],
  ];
  for (const [w, h] of sizes) {
    await resize(w, h);
    await check('#cover button,#cover h1');
  }
  await tap('help');
  await tap('close');
  await tap('campaign');
  assert.equal(await p.locator('.trail-map button:disabled').count(), 5);
  for (const [w, h] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await resize(w, h);
    await check('.trail-map button');
    if (w !== 390) await shot('atlas-' + w);
  }
  await shot('route');
  await tap('chapter-0');
  assert.match(await el('#sheet-title').textContent(), /Pisma/);
  await tap('campaign');
  await tap('vows');
  await tap('vow-2');
  await tap('play');
  assert.match(await el('.health small').textContent(), /140/);
  await check('#game button,.gauges,.stick');
  const pointer = await el('.stick').boundingBox();
  await p.mouse.move(pointer.x + pointer.width * 0.5, pointer.y + pointer.height * 0.5);
  await p.mouse.down();
  await p.mouse.move(pointer.x + pointer.width, pointer.y);
  await advance(300);
  assert.match(await el('.stick').getAttribute('class'), /active/);
  await p.mouse.up();
  await tap('dash');
  await advance(120);
  assert.equal(await btn('dash').getAttribute('aria-disabled'), 'true');
  await tap('pause');
  const frozen = await btn('goals').textContent();
  await advance(3300);
  assert.equal(await btn('goals').textContent(), frozen);
  await tap('home');
  if (!process.env.ARCADE_ONLY) {
    await tap('campaign');
    await tap('chapter-0');
    await tap('start-0');
    const names = ['Grahovo', 'Crni kuk', 'Bišina', 'Klanac', 'Vrbica', 'Vučji do'];
    for (const [id, place] of names.entries()) {
      assert.equal(await el('.run-watch b').textContent(), place);
      for (const [w, h] of sizes) {
        await resize(w, h);
        await check('#game button,.gauges,.stick');
      }
      await shot('chapter-' + id);
      await tap('objective');
      await shot('map-' + id);
      for (const [w, h] of [
        [320, 568],
        [568, 320],
        [390, 844],
      ]) {
        await resize(w, h);
        await check('.overview button');
        if (w === 568 && id === 5) await shot('summit-wide');
      }
      if (id === 0) {
        await tap('walk-4');
        await advance(800);
        await tap('pause');
        await tap('home');
        await load();
        await tap('play');
        assert.equal(await el('.run-watch b').textContent(), place);
      } else await tap('close');
      for (let k = 0; k < 75; k++) {
        if (await p.locator('dialog[open]').count()) {
          const options = await p
            .locator('.options button')
            .evaluateAll((bs) => bs.map((b) => b.dataset.action));
          if (!options.length) break;
          await tap(
            ['circle', 'thunder', 'hawk', 'tempo', 'force', 'heart', 'reach']
              .map((x) => 'pick-' + x)
              .find((x) => options.includes(x)) || options[0],
          );
          continue;
        }
        if (k === 3 || k === 11) await shot('field-' + id + '-' + k);
        if ((await btn('call').getAttribute('aria-disabled')) === 'false') await tap('call');
        if (id !== 4 || k < 2) {
          await tap('objective');
          // Detour for healing after the first camp, then keep up with the moving captains.
          if (
            id === 5 &&
            (await el('#sheet-title').innerText()).includes('1/2') &&
            (await btn('walk-4').count())
          ) {
            await tap('walk-4');
            if ((await btn('dash').getAttribute('aria-disabled')) === 'false') {
              await advance(160);
              if (!(await p.locator('dialog[open]').count())) await tap('dash');
            }
          } else await p.locator('dialog .links [data-action^="walk-"]').tap();
          await advance();
        }
        await advance(id === 2 ? 1500 : id === 5 ? 1000 : 2300);
      }
      console.log(
        place,
        await el('dialog[open] #sheet-title')
          .textContent({ timeout: 850 })
          .catch(() => ''),
        await btn('objective')
          .textContent()
          .catch(() => ''),
      );
      assert.equal(await el('#sheet-title').textContent(), id === 5 ? 'Pohod je završen!' : 'Pobjeda!');
      assert.ok((await p.locator('dialog .route-stars .lit').count()) > 0);
      await shot('result-' + id);
      if (id < 5) await tap('next');
      else await tap('campaign');
    }
    await shot('all-missions');
    assert.equal(await p.locator('.trail-map button:disabled').count(), 0);
    await tap('close');
    await load();
    await tap('campaign');
    assert.equal(await p.locator('.trail-map button:disabled').count(), 0);
    await tap('chapter-0');
    await tap('start-0');
    await tap('pause');
    await tap('home');
  }
  await tap('modes');
  await tap('mode-daily');
  if (await btn('new-daily').count()) await tap('new-daily');
  assert.match(await el('.health small').textContent(), /100/);
  await advance(11000);
  assert.equal(await el('#sheet-title').textContent(), 'Izaberi moć');
  await tap('shuffle');
  const choices = await p.locator('.options button').allTextContents();
  assert.equal(choices.length, 3);
  await shot('upgrade');
  await load();
  await tap('modes');
  await tap('resume');
  assert.deepEqual(await p.locator('.options button').allTextContents(), choices);
  await p.keyboard.press('1');
  await advance();
  assert.equal(await p.locator('dialog[open]').count(), 0);
  await tap('stats');
  assert.ok(await p.locator('dialog .inventory span').count());
  await tap('close');
  await tap('pause');
  await tap('restart');
  await tap('again');
  for (const [w, h] of sizes) {
    await resize(w, h);
    await check('#game button,.gauges,.stick');
  }
  if (engine === 'chromium') {
    // Complete a whole daily without reaching into state. Press actual movement and
    // power buttons, and choose a build by reading the three visible offers.
    const dirs = ['d', 's', 'a', 'w'];
    let moves = 0,
      picks = 0,
      gotNight = false,
      gotLast = false;
    for (let i = 0; i < 180; i++) {
      if (await p.locator('dialog[open]').count()) {
        const options = await p
          .locator('.options button')
          .evaluateAll((bs) => bs.map((b) => b.dataset.action));
        if (!options.length) break;
        const pick =
          ['circle', 'thunder', 'force', 'hawk', 'reach', 'tempo', 'heart']
            .map((x) => 'pick-' + x)
            .find((x) => options.includes(x)) || options[0];
        await tap(pick);
        picks++;
        continue;
      }
      const value = await el('.run-watch b').innerText();
      if (!gotNight && value.startsWith('1:2')) {
        await shot('night');
        gotNight = true;
      }
      if (!gotLast && value.startsWith('0:2')) {
        await shot('swarm');
        await p.keyboard.down('d');
        console.log('Last wave frame interval (ms)', await p.evaluate(() => window.measureFrames(48)));
        await p.keyboard.up('d');
        gotLast = true;
        continue;
      }
      const dir = dirs[moves++ % 4];
      await p.keyboard.down(dir);
      if ((await btn('call').getAttribute('aria-disabled')) === 'false') await tap('call');
      await advance(1800);
      await p.keyboard.up(dir);
    }
    await shot('daily');
    console.log('daily', picks, await el('dialog').innerText());
    assert.ok(picks > 9 && gotNight && gotLast);
    assert.equal(await el('#sheet-title').textContent(), 'Svanulo je!');
    await tap('home');
  } else {
    await advance(1000);
    await tap('pause');
    await tap('home');
  }
  await tap('modes');
  await tap('mode-endless');
  if (await btn('new-endless').count()) await tap('new-endless');
  assert.equal(await el('.run-watch b').innerText(), '0:00');
  // Stand still through the falling rocks to exercise defeat and restart.
  for (let i = 0; i < 25; i++) {
    await advance(10000);
    if (await p.locator('.options button:visible').count()) await p.locator('.options button').first().tap();
    else if (await btn('again').count()) break;
  }
  assert.equal(await el('#sheet-title').textContent(), 'Vuk je pao');
  await tap('again');
  assert.equal(await el('.run-watch b').innerText(), '0:00');
  await tap('pause');
  await tap('home');
  await tap('modes');
  await tap('mode-daily');
  if (await btn('new-daily').count()) await tap('new-daily');
  await advance(400);
  await load();
  await tap('modes');
  assert.match(await btn('resume').textContent(), /Izazov dana/);
  await p.addInitScript(() => {
    window.testDay = '2026-12-16T23:02:00Z';
  });
  await load();
  await tap('modes');
  assert.equal(await btn('resume').count(), 0);
  await tap('close');
  assert.match(await btn('play').textContent(), /Nastavi/);
  await tap('play');
  assert.equal(await el('.run-watch b').textContent(), 'Grahovo');
  await tap('pause');
  await tap('home');
});
