import { run } from './harness.mjs';
import assert from 'node:assert/strict';

for (const app of ['odbrana', 'katun', 'junak']) {
  await run(app, async ({ page, tap, origin, snap, rotate }) => {
    const tower = app === 'odbrana',
      village = app === 'katun';
    const slot = app + ':mobile:1:' + (tower ? 'story' : village ? '0' : 'campaign');
    const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot);
    const act = (action) =>
      tap(
        tower
          ? `section:not([inert]) button[data-action="${action}"]:visible`
          : `dialog[open] [data-action="${action}"]:visible, #app:not(:has(dialog[open])) [data-action="${action}"]:visible`,
      );
    const settings = () => act(tower ? 'settings' : 'options');
    const switchAt = async (action, lang) => {
      await Promise.all([page.waitForEvent('domcontentloaded'), act(action)]);
      await page.waitForSelector('html[lang="' + lang + '"]');
    };
    const resetPause = async (lang) => {
      if (tower) await settings();
      await switchAt(tower ? 'lang' : 'screen', lang);
      const resume = lang === 'en' ? (tower ? /^continue$/i : /^resume$/i) : /^nastavi$/i;
      await page.getByRole('button', { name: resume }).waitFor();
    };
    await page.goto(origin);
    const coverButton = page.locator('#cover [data-action=screen]');
    assert.equal(await coverButton.innerText(), 'English');
    await switchAt('screen', 'en');
    assert.equal(await coverButton.innerText(), 'Crnogorski');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await page.getByRole('button', { name: /^play$/i }).waitFor();
    if (!village) assert.match(await page.title(), tower ? /Defence/ : /The Last Hero/);
    for (const [w, h, inset = 0] of [
      [390, 844],
      [402, 874, 62],
      [375, 812, 44],
      [320, 568],
      [568, 320],
      [768, 1024],
    ]) {
      await page.evaluate((pad) => {
        document.documentElement.style.setProperty('--safe-top', pad + 'px');
      }, inset);
      await rotate(w, h);
      await snap('en-' + w);
      const issues = await page.evaluate(() => {
        const out = [];
        const figure = document.querySelector('.e6 #cover .portrait');
        if (figure && innerWidth < innerHeight) {
          const gap =
            figure.getBoundingClientRect().top -
            document.querySelector('#cover .date').getBoundingClientRect().bottom;
          if (gap < 4) out.push('Only ' + gap.toFixed(1) + 'px between the cover date and portrait');
        }
        for (const el of document.querySelectorAll('#cover button')) {
          const r = el.getBoundingClientRect();
          if (
            r.left < -1 ||
            r.top < -1 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1 ||
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
            out.push(el.outerHTML.slice(0, 100));
        }
        return out;
      });
      assert.deepEqual(issues, [], app + ' cover ' + w + 'x' + h);
    }
    await rotate(390, 844);
    await settings();
    await snap('en-settings');
    if (!tower) {
      const selectable = await page.locator('dialog[open] button').evaluateAll((buttons) =>
        buttons
          .filter((button) => {
            const style = getComputedStyle(button);
            return (style.userSelect || style.webkitUserSelect) !== 'none';
          })
          .map((button) => button.textContent),
      );
      assert.deepEqual(selectable, [], 'A long press must not select the text of a game button');
    }
    await switchAt(tower ? 'lang' : 'screen', 'cnr-Latn');
    assert.ok((await page.locator('body').innerText()).includes('Muzika'));
    await switchAt(tower ? 'lang' : 'screen', 'en');
    assert.ok((await page.locator('body').innerText()).includes('Music'));
    await act(tower ? 'back' : 'close');
    await act('play');
    if (tower) {
      await page
        .getByText(/build|towers/i)
        .first()
        .waitFor();
      await act('start:story');
      await act('site:0');
      await act('place:0');
      await act('send');
    } else if (village) {
      await page.getByRole('button', { name: /Graze the flock/i }).waitFor();
      await act('flock');
      await act('shear');
      await act('close');
    } else {
      await page.getByText(/gather the letters/i).waitFor();
      await page.touchscreen.tap(290, 420);
    }
    await snap('en-field');
    await act('pause');
    const before = await state();
    assert.ok(before);
    await resetPause('cnr-Latn');
    await snap('cnr-paused');
    assert.deepEqual(await state(), before);
    await resetPause('en');
    await snap('en-paused');
    assert.deepEqual(await state(), before);
    await act(tower ? 'back' : 'close');
    await page.getByRole('button', { name: /^pause$/i }).waitFor();
    await snap('en-continued');
    await page.reload();
    await page.getByRole('button', { name: /^resume$/i }).waitFor();
    assert.equal(await coverButton.innerText(), 'Crnogorski');
  });
}
