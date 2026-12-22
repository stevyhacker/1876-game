// Capture the game renderers at share-card resolution. Omit the menu controls.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const win = process.platform === 'win32';
const browser = await chromium.launch({
  channel: win ? 'msedge' : undefined,
  headless: true,
  args: win ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader'],
});
await mkdir('proof', { recursive: true });
try {
  for (const game of ['junak', 'odbrana', 'katun']) {
    const p = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: 'sr-Latn-ME' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const save = async (kind, style) =>
      p.screenshot({ path: 'proof/' + game + '-' + kind + '.jpg', type: 'jpeg', quality: 93, style });
    const click = (key) =>
      p
        .locator('[data-pc="' + key + '"]:visible')
        .first()
        .click({ timeout: 18000 });
    await p.goto(
      game === 'katun'
        ? (process.env.KATUN_URL ?? 'https://katun.bogosavljevic.me/')
        : pathToFileURL('diorama/dist/' + game + '/index.html').href,
    );
    if (game !== 'katun') {
      if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').click();
      await p.locator('#cover canvas.d-stage').waitFor();
      await p.waitForTimeout(1810);
      await save(
        'cover',
        `
      .o-tools,.o-play,.o-homefoot,.p-homefoot,.p-utils,.p-launch,.j-joined,.p-toast{visibility:hidden}
      .odbrana .o-print,.diorama.pc .p-imprint{top:17.5%!important}
      .o-print:after,.p-imprint:after{
        content:'3D';display:block;font:800 23px/1 var(--serif);letter-spacing:.035em;
        background:linear-gradient(120deg,#8b2716,#b53616 50%,#752310);color:#ffebb8;
        text-shadow:1px 1px #541b12;margin:3.1vh auto 0;width:76px;text-align:center;
        padding:.43em .4em .34em;clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%)
      }
     `,
      );
    }
    if (game === 'junak') await click('practice');
    if (game === 'odbrana') {
      await click('campaign');
      await click('launch:story');
      for (const [pad, item] of [
        [0, 1],
        [3, 0],
      ]) {
        await click('pad:' + pad);
        await click('build:' + item);
      }
      await p.keyboard.press('Space');
      await p.keyboard.press('f');
    }
    if (game === 'katun') {
      await click('begin');
      await p.keyboard.press('v');
      await p.keyboard.press('h');
    }
    await p.mouse.move(2, 5);
    await p.waitForTimeout(game === 'odbrana' ? 4750 : 1730);
    await save('play', game === 'junak' ? '#j-message{visibility:hidden}' : '');
    assert.deepEqual(errors, []);
    console.log('Rendered', game);
    await p.close();
  }
} finally {
  await browser.close();
}
