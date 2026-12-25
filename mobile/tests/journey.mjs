// Play through the public UI, advancing only the animation clock. No
// access to internal game state, test codes, fake victories or storage.
import { trial } from '../../scripts/check-game.mjs';
import assert from 'node:assert/strict';
import { english, chooseLanguage } from './walkthrough.mjs';
import { chapters } from '../junak/chronicle.ts';
process.env.GAME_URL = new URL('../dist/junak/index.html', import.meta.url).href;
await trial('junak', async ({ p, btn, el, tap, check, advance, resize, shot, load }) => {
  await chooseLanguage(p, advance);
  await tap('heroes:0');
  await tap('heroes:3');
  await tap('vow:2');
  await tap('close');
  const play = async () => {
    // The test clock advances one frame per tap. The cover acknowledges Play
    // on that frame and enters the mission or briefing on the next one.
    await tap('play');
    const starting = btn('play');
    assert.equal(await starting.getAttribute('aria-busy'), 'true');
    assert.ok(await starting.isDisabled());
    assert.match(await starting.textContent(), english ? /Loading…/ : /Učitavanje…/);
    await advance();
  };
  await play();
  let wins = 0;
  const places = [];
  for (const [i, chapter] of chapters.entries()) {
    await advance(150);
    for (const [w, h] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await resize(w, h);
      await check('#game button,.gauges,.stick');
    }
    await shot('start-' + i);
    if (i === 0 || i === 6 || i === 12) {
      await tap('objective');
      await shot('overview-' + i);
      await tap('walk-4');
      await advance(800);
      if (i === 0) {
        await tap('pause');
        await tap('home');
        await load();
        await play();
      }
    }
    const defend = chapter.mission === 'defend';
    for (let n = 0; n < 126; n++) {
      if (await p.locator('dialog[open]').count()) {
        if (!(await p.locator('.j-draft[open]').count())) break;
        const options = await p
          .locator('dialog [data-action^="pick:"]')
          .evaluateAll((bs) => bs.map((b) => b.dataset.action));
        if (i === 0 && n < 8) await shot('level-up');
        const key = ['thunder', 'tempo', 'circle', 'hawk', 'force', 'heart', 'reach', 'cheer']
          .map((k) => 'pick:' + k)
          .find((k) => options.includes(k));
        await tap(key || options[0]);
        continue;
      }
      if (n === 7 || (i === 17 && n === 24)) await shot('playing-' + i + '-' + n);
      if ((await btn('call').getAttribute('aria-disabled')) === 'false') await tap('call');
      const detour =
        [0, 6, 12].includes(i) &&
        n < 4 &&
        !(await el('.combo').textContent()).includes(english ? 'Seal' : 'Pečat');
      if (!detour && (!defend || n === 0)) {
        await tap('objective');
        await el('dialog .j-line [data-action^="walk-"]').tap();
        await advance();
      }
      await advance(chapter.mission === 'caravan' ? 1050 : chapter.mission === 'summit' ? 1100 : 1750);
    }
    const title = await el('dialog[open] #sheet-title')
      .textContent({ timeout: 900 })
      .catch(() => '');
    console.log(
      chapter.place,
      title,
      await el('.health small').textContent(),
      (await el('.task').textContent()).trim(),
    );
    if (english) assert.match(title, /Victory!|Campaign complete!/);
    await shot('result-' + i);
    assert.equal(await p.locator('dialog .j-awards [role=img]').count(), 3);
    assert.match(await el('dialog .j-awards').textContent(), /Cilj|Target/);
    assert.ok(await p.locator('dialog .chapter-stars .earned').count(), chapter.place);
    if (i === 0) {
      for (const [w, h] of [[844, 390], [568, 320]]) {
        await resize(w, h);
        await shot('wide-victory-' + w);
        await check('dialog.j-result button');
        assert.ok(
          await el('dialog.j-result .sheet').evaluate((sheet) =>
            sheet.scrollHeight <= sheet.clientHeight + 1 && sheet.scrollWidth <= sheet.clientWidth + 1,
          ),
          'Grahovo rewards and the whole action row should be visible together',
        );
      }
      await resize(390, 844);
    }
    wins++;
    places.push(chapter.place);
    if (i === 0 || i === 3 || i === 7) {
      await tap('heroes:0');
      const aim = i === 0 ? 1 : i === 3 ? 2 : 3;
      if (await btn('hero:' + aim).isEnabled()) await tap('hero:' + aim);
      await tap('heroes:1');
      if (!i && (await btn('equip:0').isEnabled())) await tap('equip:0');
      await tap('heroes:2');
      for (const k of [1, 2, 0, 6]) if (await btn('learn:' + k).isEnabled()) await tap('learn:' + k);
      await tap('close');
      await play();
    } else if (i < chapters.length - 1) await tap('forward');
    if (i < chapters.length - 1) await tap('begin:' + (i + 1));
  }
  assert.equal(wins, 18);
  assert.equal(new Set(places).size, 18);
  await tap('home');
  await load();
  await tap('campaign');
  await tap('book:2');
  assert.equal(await p.locator('dialog .chapter-marker button:disabled').count(), 0);
  await shot('completed');
});
