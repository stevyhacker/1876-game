// Remote browser runner. Exercise the actual HUD and inspect the resulting
// saved campaign, including input sequences shorter than a render frame.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const errors = [];
try {
  for (const duo of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 840, height: 402 },
      isMobile: true,
      hasTouch: true,
      locale: duo ? 'sr-Latn-ME' : 'en-US',
    });
    p.on('pageerror', (e) => errors.push(e.message));
    const button = (command) => p.locator(`[data-pc="${command}"]:visible`).first();
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...args);
      };
    });
    await p.goto(new URL('../dist/junak/index.html', import.meta.url).href);
    await p.locator('#classic').tap();
    await button('begin').tap();
    if (duo) await button('join').tap();
    await button('play:0').tap();
    const dash = button(duo ? 'dash:2' : 'dash:1');
    await dash.waitFor();
    const cdp = await p.context().newCDPSession(p);
    const signal = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], i) => ({ id: i + 1, x, y })),
      });
    const box = await dash.boundingBox();
    const origin = [box.x + box.width / 2, box.y + box.height / 2];
    await signal('touchStart', origin);
    await signal('touchCancel');
    assert.ok(await dash.evaluate((b) => b.classList.contains('ready')), 'cancel must not dodge');
    await signal('touchStart', origin);
    await signal('touchMove', [origin[0], origin[1] - 32]);
    await signal('touchEnd');
    await p.locator(`[data-pc="dash:${duo ? 2 : 1}"]:not(.ready)`).waitFor();
    if (duo) {
      await p.evaluate(() => {
        for (const [type, code] of [
          ['keydown', 'KeyA'],
          ['keydown', 'Space'],
          ['keyup', 'KeyA'],
          ['keyup', 'Space'],
        ]) window.dispatchEvent(new KeyboardEvent(type, { code, cancelable: true }));
      });
      await p.locator('[data-pc="dash:1"]:not(.ready)').waitFor();
    }
    // Keep the save independent of Chromium's post-flick tap suppression.
    await p.keyboard.press('Escape');
    await p.locator('dialog[open]').waitFor();
    const state = await p.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
    assert.equal(state.dashId, 1);
    assert.equal(state.dashAngle, duo ? Math.PI : -Math.PI / 2);
    if (duo) {
      assert.equal(state.ally.dashId, 1e7 + 1);
      assert.equal(state.ally.dashAngle, -Math.PI / 2);
    }
    assert.deepEqual(errors, []);
    await p.close();
    console.log(duo ? 'Co-op key snapshot and independent flick passed.' : 'Solo cancel and flick passed.');
  }
} finally {
  await browser.close();
}
