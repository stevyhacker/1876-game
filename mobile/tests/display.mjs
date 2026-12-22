import assert from 'node:assert/strict';
import { run } from './harness.mjs';
import { hud, unsafeControls } from './safe-rectangle.mjs';

for (const [app, selectors] of Object.entries(hud)) {
  await run(
    app,
    async ({ origin, page, tap, rotate, snap, name }) => {
      const tower = app === 'odbrana';
      const button = (id) => '[data-action="' + id + '"]';
      const settings = async () => {
        if (tower) await tap('#library ' + button('settings'));
        await page.waitForSelector(button('camera-space'));
      };
      const closeSettings = async () => {
        if (tower) await tap('#library ' + button('back'));
        await tap((tower ? '#library ' + button('back') : 'dialog[open] ' + button('close')) + ':visible');
        await page.waitForSelector(button('pause'));
      };
      const check = async (edges) => {
        const errors = await page.evaluate(unsafeControls, { labels: selectors, edges });
        assert.deepEqual(errors, [], app + ' HUD outside the safe rectangle ' + edges);
      };
      const native = async (edges) => {
        await page.evaluate((payload) => window.onMountainEvent({ type: 'safe-area', payload }), edges);
        await page.waitForTimeout(60);
      };
      await page.addInitScript(() => {
        window.game1876 = { safeArea: [103, 0, 0, 0] };
      });
      await page.goto(origin);
      await tap('#cover ' + button('play'));
      if (tower) await tap(button('start:story'));
      await page.waitForSelector(button('pause'));
      await check([52, 0, 0, 0]);
      if (tower) {
        const bar = page.locator('.defencebar');
        const barTop = async () => Math.round((await bar.boundingBox()).y);
        assert.equal(await barTop(), 58);
        if (name === 'chromium') {
          // Recent Android WebViews also supply env(safe-area-inset-top).
          // Either source can be the larger one. Equal reports must not stack.
          const cdp = await page.context().newCDPSession(page);
          for (const top of [52, 65, 25, 0]) {
            await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top } });
            await page.waitForTimeout(80);
            assert.equal(await barTop(), 6 + Math.max(52, top));
          }
          await cdp.detach();
        }
        const site = page.locator(button('site:0'));
        const before = await site.boundingBox();
        // A cutout can change without a viewport resize. Touch targets must move too.
        await native([0, 0, 0, 0]);
        assert.notEqual((await site.boundingBox()).y, before.y);
        await native([103, 0, 0, 0]);
        assert.equal((await site.boundingBox()).y, before.y);
        await site.tap();
        await tap(button('place:0'));
      }
      await snap('camera-auto');
      await tap(button('pause'));
      await settings();
      const camera = page.locator(button('camera-space'));
      assert.match(await camera.innerText(), /Auto/i);
      await native([0, 0, 0, 0]);
      await camera.tap();
      assert.match(await camera.innerText(), /Više/i);
      await check([56, 0, 0, 0]);
      await page.reload();
      await page.waitForSelector('#cover ' + button('play'));
      assert.ok(await page.locator('html[data-camera-space]').count());
      await native([0, 0, 0, 0]);
      await tap('#cover ' + button('play'));
      await page.waitForSelector(button('pause'));
      await check([56, 0, 0, 0]);
      await tap(button('pause'));
      await settings();
      await rotate(844, 390);
      await check([0, 52, 0, 52]);
      await native([0, 0, 0, 128]);
      await check([0, 52, 0, 64]);
      await camera.tap();
      await check([0, 0, 0, 64]);
      await native([0, 128, 0, 0]);
      await check([0, 64, 0, 0]);
      await native([0, 0, 0, 0]);
      await check([0, 0, 0, 0]);
      await rotate(412, 906);
      await native([112, 0, 48, 0]);
      await check([56, 0, 24, 0]);
      await closeSettings();
      await snap('camera-restored');
    },
    { deviceScaleFactor: 2, viewport: { width: 412, height: 906 } },
  );
}
