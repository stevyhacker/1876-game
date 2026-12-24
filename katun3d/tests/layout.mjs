import { start, shot } from './runner.mjs';
import { strict as assert } from 'node:assert';
const run = await start();
const by = (p, name) =>
  p
    .locator(
      `dialog[open] [data-pc="${name}"]:visible, body:not(:has(dialog[open])) [data-pc="${name}"]:visible`,
    )
    .first();
const findings = [];
async function scan(p, label, photo = false) {
  const rows = await p.evaluate(() => {
    const boxes = [];
    for (const n of document.querySelectorAll(
      (document.querySelector('dialog[open]') ? 'dialog[open] ' : '') +
        ':is(.p-inside,.k-contents,.k-top,.k-stock,.k-dock,.k-quotes,.k-quote,.k-goals,button,.k-bookrow,.p-strip,.k-tabs,.k-person,.p-launch,.p-homefoot,.k-actions,.k-cue)',
    )) {
      const r = n.getBoundingClientRect();
      if (!(r.width && r.height) || n.closest('.k-fields') || getComputedStyle(n).visibility === 'hidden')
        continue;
      const name = n.dataset.pc || n.className;
      const overflow = Math.round(n.scrollWidth - n.clientWidth);
      if (overflow > 4 || r.right > innerWidth + 2 || r.left < -2)
        boxes.push([name, overflow, Math.round(r.left), Math.round(r.right)]);
    }
    return boxes;
  });
  if (rows.length) findings.push([label, rows.slice(0, 5)]);
  if (photo) await shot(p, label);
}
try {
  for (const spec of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ['375x812', '844x390', '960x540']) {
    const [w, h] = spec.split('x').map(Number);
    const p = await run.fresh(w, h, {
      locale: 'sr-Latn-ME',
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    const check = (k, photo = false) => scan(p, 'me' + spec + '-' + k, photo);
    const click = async (id) => {
      if (!(await by(p, id).isVisible()) && (await p.locator('.k-more').isVisible())) {
        await p.locator('.k-more').tap();
        await check('more');
      }
      await by(p, id).tap();
    };
    const close = () => p.locator('dialog[open] .p-title button').tap();
    await check('title', true);
    await click('help');
    await check('guide');
    await close();
    await click('settings');
    await check('settings', true);
    await close();
    await click('regions');
    await check('regions');
    await click('slot:2');
    await check('farm', true);
    await click('family');
    for (const k of [0, 1, 2, 3]) {
      await click('tab:' + k);
      await check('family' + k, k === 0);
    }
    await close();
    for (const id of ['flock', 'market', 'journal']) {
      await click(id);
      await check(id, id !== 'journal');
      const tabs = await p.locator('dialog .k-tabs [data-pc^="tab:"]').count();
      for (let k = 1; k < tabs; k++) {
        await click('tab:' + k);
        await check(id + k);
      }
      await close();
    }
    await click('pause');
    await click('settings');
    const locale = await p.locator('html').getAttribute('lang');
    await Promise.all([p.waitForEvent('load'), click('language')]);
    await p.locator('.k-view').waitFor();
    console.log(
      'Switched',
      locale,
      '→',
      await p.locator('html').getAttribute('lang'),
      await p.locator('.k-town').innerText(),
    );
    await check('resumed');
    await p.close();
  }
} finally {
  console.log('layout issues', JSON.stringify(findings).slice(0, 2066));
  await run.close();
}
assert.equal(findings.length, 0, 'Check horizontal overflow in the reported controls');
