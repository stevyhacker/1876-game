// A full family handover using taps on the actual calendar and landscape.
import assert from 'node:assert/strict';
import { english, chooseLanguage } from './walkthrough.mjs';
import { trial } from '../../scripts/check-game.mjs';
process.env.GAME_URL = new URL('../dist/katun/index.html', import.meta.url).href;
await trial('katun', async ({ p, tap, advance, shot, resize, el, btn, check, load }) => {
  const time = (seconds) => advance(seconds * 250);
  const village = (k) => '.lot[data-kind="' + k + '"]';
  const ready = () =>
    el('.mission span')
      .innerText()
      .then((x) => x.startsWith(english ? 'Ready' : 'Spremno'));
  async function touch(selector) {
    await el(selector).tap();
    await advance();
  }
  async function gather() {
    for (const item of ['grass', 'forest', 'stone']) {
      const ripe = village(item) + ':has(i)';
      if (await el(ripe).count()) await touch(ripe);
    }
  }
  async function build(plot) {
    if (await el(village(plot)).count()) return;
    for (let turn = 0; turn < 9; turn++) {
      await gather();
      await tap('build');
      if (await btn('build:' + plot).isEnabled()) {
        await tap('build:' + plot);
        await touch('.lot.build-here');
        return;
      }
      await tap('close');
      await time(8);
    }
    throw Error('Cannot build ' + plot);
  }
  async function complete() {
    for (let turn = 0; turn < 30; turn++) {
      if (await ready()) return;
      if (turn % 2 === 0) await gather();
      await time(10);
    }
    throw Error('Stuck at ' + (await el('.mission').innerText()));
  }
  async function leaveSeason() {
    await complete();
    assert.ok(await el('.next-season').isVisible());
    await tap('season');
    await tap('travel');
    await time(2);
  }
  await chooseLanguage(p, advance);
  await tap('play');
  await tap('speed');
  await tap('speed');
  const years = Number(process.env.YEARS) || 12;
  const route = [
    [390, 844],
    [844, 390],
    [320, 568],
    [568, 320],
    [768, 1024],
    [430, 932],
  ];
  for (let y = 0; y < years; y++) {
    const checkDate = () => el('.season strong').innerText();
    assert.ok((await checkDate()).endsWith('' + (1876 + y)));
    if (english) assert.match(await checkDate(), /Spring/);
    await resize(...route[y % route.length]);
    await check('.rural button,.village-top button,.mission');
    await touch(village('pasture'));
    if (y === 0) {
      await build('haystack');
      await tap('flock');
      await tap('shear');
      await tap('ram:2');
      await tap('mate');
      await tap('close');
    }
    if (y < 2) {
      await tap('letter');
      await tap('answer:0');
      await tap('close');
    }
    await leaveSeason();
    await build('hut');
    await build('dairy');
    if (y < 2) {
      await tap('letter');
      await tap('answer:0');
      await tap('close');
    }
    await leaveSeason();
    await tap('pazar');
    await tap('pazar:1');
    await tap('exchange:2');
    await tap('close');
    await build('barn');
    if (y < 2) {
      await tap('letter');
      await tap('answer:0');
      await tap('close');
    }
    if (!y) {
      await time(14);
      await shot('autumn');
    }
    await leaveSeason();
    await touch(village('barn'));
    await touch(village('home'));
    if (y < 2) {
      await tap('letter');
      await tap('answer:0');
      await tap('close');
    }
    if (!y) await shot('winter-fire');
    await leaveSeason();
    if (!y) await shot('year');
    await tap('close');
    console.log('Spring', 1877 + y);
  }
  if (years < 12) return;
  await resize(390, 844);
  await tap('family');
  await tap('handover');
  await shot('heir');
  await tap('confirm');
  await shot('album');
  assert.match(await el('.sheet').innerText(), /8\s*\/\s*8/);
  await tap('close');
  await tap('pause');
  await tap('home');
  await load();
  await tap('play');
  await tap('family');
  assert.match(await el('.sheet').innerText(), /Jovana.+22/s);
  await shot('generation');
});
