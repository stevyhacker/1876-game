import { trial } from '../../scripts/check-game.mjs';
import assert from 'node:assert/strict';
await trial('v6', async ({ p, el, btn, tap, resize, advance, load, shot, check }) => {
  const lot = (i) => el('[data-plot="' + i + '"]');
  const kind = async (i) => lot(i).getAttribute('data-kind');
  const touch = async (i) => {
    await lot(i).tap();
    await advance(130);
  };
  async function build(name, i) {
    await tap('build');
    await tap('make-' + name);
    assert.ok(await lot(i).isEnabled());
    await touch(i);
    assert.equal(await kind(i), name);
  }
  async function inspect(season) {
    assert.match(await btn('almanac').textContent(), new RegExp(season));
    for (const [w, h] of [
      [320, 568],
      [568, 320],
      [1280, 720],
      [390, 844],
    ]) {
      await resize(w, h);
      await check('.village-top button,.village-bottom button,.lot,.lot i');
    }
    await shot(season);
  }
  const travel = async () => {
    await tap('season');
    assert.equal(await btn('travel').count(), 1, await el('dialog').innerText());
    await tap('travel');
    await advance(1950);
  };
  await check('#cover button,#cover h1');
  await tap('help');
  await tap('close');
  await tap('journal');
  await tap('close');
  await tap('play');
  await inspect('Proljeće');
  await tap('inventory');
  await tap('close');
  await touch(3);
  await touch(12);
  await build('haystack', 15);
  await advance(11300);
  await travel();
  await inspect('Ljeto');
  for (const i of [1, 4, 18, 22, 7]) await touch(i);
  await build('hut', 8);
  await build('dairy', 14);
  await advance(23800);
  await shot('highland');
  await travel();
  await inspect('Jesen');
  await tap('market');
  await tap('exchange-0');
  for (const i of [0, 5, 12]) await touch(i);
  await build('barn', 9);
  await advance(5000);
  await tap('pause');
  await tap('home');
  await load();
  await tap('play');
  assert.equal(await kind(9), 'barn');
  await travel();
  await inspect('Zima');
  await touch(9);
  await touch(8);
  await advance(1800);
  await shot('hearth');
  await tap('season');
  await tap('travel');
  assert.match(await el('dialog header small').textContent(), /1877/);
  await tap('close');
  await tap('pause');
  await tap('photo');
  assert.ok(await p.locator('#game.photo').count());
  await p.touchscreen.tap(170, 300);
  await advance();
  assert.equal(await p.locator('#game.photo').count(), 0);
  await tap('pause');
  await tap('home');
  await tap('creative');
  await tap('sandbox');
  // Changing the season from the header should cancel an unplaced order.
  await tap('build');
  await tap('make-dairy');
  await tap('almanac');
  await tap('go-2');
  await advance(1750);
  assert.ok(await btn('build').isVisible());
  assert.equal(await kind(9), 'empty');
  await build('dairy', 9);
  await advance(600);
  await touch(9);
  await tap('upgrade-9');
  await advance(600);
  await touch(9);
  await tap('move-9');
  await touch(11);
  assert.equal(await kind(9), 'empty');
  assert.equal(await kind(11), 'dairy');
  await touch(11);
  await tap('remove-11');
  await tap('salvage-11');
  assert.equal(await kind(11), 'empty');
  await touch(11);
  await tap('decor');
  await tap('make-garden');
  await advance(600);
  assert.equal(await kind(11), 'garden');
  await tap('season');
  await tap('go-1');
  await advance(2400);
  await tap('speed');
  await tap('speed');
  assert.equal(await btn('speed').textContent(), '4×');
  await p.keyboard.press('Escape');
  await tap('home');
  await load();
  await tap('creative');
  assert.match(await btn('almanac').textContent(), /Ljeto/);
  await tap('pause');
  await tap('home');
  await tap('play');
  assert.match(await btn('almanac').textContent(), /1877/);
  assert.equal(await kind(9), 'barn');
});
