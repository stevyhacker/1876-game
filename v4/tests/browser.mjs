import assert from 'node:assert/strict';
import { trial } from '../../scripts/check-game.mjs';
await trial('v4', async ({ p, el, btn, tap, advance, check, resize, load, shot, engine }) => {
  const dimensions = [
    [320, 568],
    [568, 320],
    [1280, 720],
    [390, 844],
  ];
  const stock = async () => Number(await el('.stock b').textContent());
  const status = () => el('[data-action="goal"] b').textContent();
  const visible = async (sel) => (await p.locator(sel + ':visible').count()) > 0;
  for (const [w, h] of dimensions) {
    await resize(w, h);
    await check('#cover h1,#cover button');
  }
  await tap('help');
  await shot('help');
  await tap('close');
  await tap('campaign');
  for (const [w, h] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await resize(w, h);
    await check('.trail-map button');
    if (w !== 390) await shot('atlas-' + w);
  }
  assert.equal(await p.locator('.trail-map button:disabled').count(), 5);
  await tap('chapter-0');
  await tap('campaign');
  await tap('close');
  await tap('play');
  await advance(5000);
  assert.equal(await status(), 'Grahovo · 0:00');
  assert.ok(await visible('.lane-0.suggested'));
  assert.equal(await btn('card-vuk').locator('em').innerText(), '0');
  assert.equal(await stock(), 7);
  // Missing a top button must not issue the first order on the road below.
  const top = await btn('speed').boundingBox();
  await p.touchscreen.tap(top.x + top.width + 6, top.y + top.height / 2);
  await advance(1200);
  assert.equal(await stock(), 7);
  assert.equal(await status(), 'Grahovo · 0:00');
  await btn('send-0').click();
  await p.keyboard.press('Space');
  await advance();
  assert.match(await el('.order').innerText(), /Poklič se puni/);
  assert.equal(await stock(), 4, 'Space must not repeat the clicked order');
  await advance(3200);
  assert.match(await el('.order').innerText(), /Pošalji i Vuka/);
  assert.ok(await visible('.card.vuk.suggested'));
  await tap('card-vuk');
  assert.ok(await visible('.lane-1.suggested'));
  assert.equal(await p.locator('.suggested').count(), 1);
  const available = await stock();
  await tap('send-1');
  assert.equal(await stock(), available, 'Vuk is free');
  assert.equal(await p.locator('.suggested').count(), 0);
  await tap('pause');
  await tap('restart');
  await tap('again');
  await tap('card-vuk');
  await tap('send-1');
  await advance(3100);
  assert.ok(await visible('.lane-0.suggested'), 'A Vuk-first opening should suggest the other road');
  assert.match(await el('.order').innerText(), /Sada pošalji četu/);
  await p.keyboard.press('ArrowRight');
  await advance();
  assert.equal(await p.locator('.suggested').count(), 0, 'Stacking the same road is still a legal order');
  await tap('pause');
  await tap('restart');
  await tap('again');
  if (engine === 'chromium') {
    const input = await p.context().newCDPSession(p);
    const finger = async (k, id) => {
      const r = await btn('card-' + k).boundingBox();
      return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const touch = (type, ...touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints });
    const road = { id: 1, x: 80, y: 400 };
    const other = await finger('horse', 2);
    await touch('touchStart', await finger('guard', 1));
    await touch('touchMove', road);
    await touch('touchStart', road, other);
    await touch('touchEnd', other);
    await advance();
    assert.ok(await visible('#game.dragging .lane-0.hot'), 'The second finger cannot cancel the drag');
    await p.keyboard.press('3');
    await p.keyboard.press('ArrowRight');
    assert.equal(await stock(), 7);
    await touch('touchEnd', road);
    await advance();
    assert.equal(await stock(), 3, 'Only the guard shown under the finger should deploy');
    assert.equal(await btn('card-guard').getAttribute('aria-pressed'), 'true');
    await input.detach();
    await tap('pause');
    await tap('restart');
    await tap('again');
  }
  const drag = async (k, x, y) => {
    const r = await btn('card-' + k).boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    await p.mouse.move(x, y, { steps: 6 });
    await advance();
    await shot('drag-' + k);
    await p.mouse.up();
    await advance();
  };
  await drag('vuk', 80, 400);
  assert.equal(await stock(), 7);
  assert.match(await el('.vuk small').textContent(), /4 s/);
  await p.keyboard.press('1');
  await p.keyboard.press('ArrowRight');
  await advance();
  assert.equal(await stock(), 4);
  await drag('guard', 290, 359);
  assert.equal(await stock(), 0);
  await tap('send-0');
  assert.match(await el('.order').innerText(), /Sačekaj/);
  await advance(4300);
  await tap('card-vuk');
  await tap('send-1');
  await advance(700);
  await shot('switch');
  assert.equal(await btn('card-band').getAttribute('aria-pressed'), 'true');
  await tap('speed');
  const before = await status();
  await advance(2000);
  assert.notEqual(before, await status());
  await tap('speed');
  await tap('goal');
  await shot('objective');
  await tap('close');
  await tap('pause');
  const frozen = await status(),
    left = await stock();
  await advance(10000);
  assert.equal(await status(), frozen);
  await tap('home');
  await load();
  assert.match(await btn('play').innerText(), /Nastavi/i);
  await tap('play');
  assert.equal(await status(), frozen);
  assert.equal(await stock(), left);
  await tap('pause');
  await tap('restart');
  await tap('again');
  assert.equal(await stock(), 7);
  await tap('send-1');
  await advance(43000);
  assert.equal(await el('#sheet-title').textContent(), 'Tabor je pao');
  await shot('defeat');
  await tap('again');
  const stages = ['Grahovo', 'Crni kuk', 'Bišina', 'Klanac', 'Vrbica', 'Vučji do'];
  for (const [id, name] of stages.entries()) {
    assert.equal(await status(), name + ' · 0:00');
    for (const [w, h] of dimensions) {
      await resize(w, h);
      await check('#game button,.forecast,.stock,.order');
      if (id === 3 && w === 568) await shot('snow-wide');
    }
    await shot('stage-' + id);
    await tap('card-vuk');
    await tap('send-0');
    const cycle =
      id < 5
        ? ['guard', 'band', 'horse', 'horse', 'band', 'guard']
        : ['band', 'horse', 'guard', 'band', 'horse', 'guard'];
    const costs = { band: 3, guard: 4, horse: 5 };
    let turn = 0,
      vuk = 0,
      calls = 0,
      swaps = 0,
      aid = 0;
    for (let i = 0; i < 170; i++) {
      if (await visible('dialog[open]')) break;
      if ([8, 20, 37, 61, 85, 103].includes(i)) await shot('battle-' + id + '-' + i);
      if (id === 4 && i === 26) {
        await resize(1000, 636);
        await shot('night-wide');
      }
      if (id === 4 && i === 41) await resize(390, 844);
      const role = cycle[turn % cycle.length];
      if ((await stock()) >= costs[role]) {
        await tap('card-' + role);
        let lane = (turn + 1) % 2;
        const blocked = await p
          .locator('.deploy')
          .evaluateAll((bs) => bs.map((b) => b.classList.contains('locked')));
        if (blocked[lane]) lane = 1 - lane;
        if (!blocked[lane]) {
          if (await visible('.lane-' + lane + '.support')) {
            if (!aid) await shot('support-' + id);
            aid++;
          }
          await tap('send-' + lane);
          turn++;
        }
      }
      if (!(await el('.vuk small').textContent())) {
        if (await visible('.card.around')) {
          await tap('card-vuk');
          await tap('send-' + vuk);
        } else if (i && i % 6 === 0 && id >= 4) {
          vuk = 1 - vuk;
          await tap('card-vuk');
          await tap('send-' + vuk);
          swaps++;
        }
      }
      if ((await btn('rally').getAttribute('aria-disabled')) === 'false') {
        await tap('rally');
        calls++;
      }
      await advance(1000);
    }
    console.log(
      engine,
      await status(),
      'turns',
      turn,
      'calls',
      calls,
      'swaps',
      swaps,
      'reinforcements',
      aid,
      await el('#sheet-title').textContent(),
    );
    assert.ok(turn > 3);
    if (id === 5) assert.ok(aid > 0 && swaps > 0 && calls > 0);
    assert.equal(await el('#sheet-title').textContent(), id === 5 ? 'Pohod je završen!' : 'Pobjeda!');
    assert.match(await el('dialog .stats').textContent(), /Poražene čete/);
    assert.ok((await p.locator('dialog .route-stars .lit').count()) > 0);
    if (id < 5) assert.ok((await el('dialog .next-battle').innerText()).includes(stages[id + 1]));
    else assert.equal(await p.locator('dialog .next-battle').count(), 0);
    await shot('victory-' + id);
    if (id < 5) await tap('next');
    else await tap('campaign');
  }
  await shot('all-levels');
  assert.equal(await p.locator('.trail-map button:disabled').count(), 0);
  await tap('close');
  await load();
  await tap('campaign');
  assert.equal(await p.locator('.trail-map button:disabled').count(), 0);
  await tap('chapter-1');
  await tap('start-1');
  await tap('pause');
  await tap('home');
  await tap('free');
  await tap('try-practice');
  await tap('new-practice');
  assert.match(await status(), /Vježba/);
  await tap('card-horse');
  await tap('send-0');
  await advance(5600);
  assert.equal(await stock(), 10);
  await tap('pause');
  await tap('home');
  await tap('free');
  await tap('try-frontier');
  await tap('new-frontier');
  await tap('send-1');
  await advance(54000);
  assert.equal(await el('#sheet-title').textContent(), 'Novi rekord!');
  await tap('home');
  await tap('free');
  assert.doesNotMatch(await btn('try-frontier').textContent(), /0:00/);
});
