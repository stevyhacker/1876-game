// Exercise the game side of the WKScriptMessageHandler contract. Recreate the
// entire browser between launches so only a message actually posted by the game
// can survive. This does not simulate the UIKit or UserDefaults implementation.
import assert from 'node:assert/strict';
import { run } from './harness.mjs';

const slots = { odbrana: 'story', katun: '0', junak: 'campaign' };
for (const [app, slot] of Object.entries(slots)) {
  const key = app + ':mobile:1:' + slot;
  const file = new URL('../dist/' + app + '/index.html', import.meta.url).href;
  const persisted = {};
  let previous;
  for (const restart of [false, true]) {
    await run(app, async ({ page, tap, snap }) => {
      const requests = [];
      await page.route(/^https?:/, (route) => {
        requests.push(route.request().url());
        return route.abort();
      });
      await page.addInitScript((mirror) => {
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new DOMException('Storage unavailable', 'SecurityError');
          },
        });
        window.outbox = [];
        window.game1876 = { store: false, owned: [], service: '', mirror };
        Object.defineProperty(window, 'webkit', {
          value: {
            messageHandlers: {
              native1876: {
                postMessage(body) {
                  window.outbox.push(body);
                },
              },
            },
          },
        });
      }, persisted);
      await page.goto(file);
      const tower = app === 'odbrana';
      const click = (action) =>
        tap(
          tower
            ? `section:not([inert]) button[data-action="${action}"]:visible`
            : `dialog[open] [data-action="${action}"]:visible, #app:not(:has(dialog[open])) [data-action="${action}"]:visible`,
        );
      const label = await page.locator('#cover .start').innerText();
      assert.match(label, restart ? /nastavi/i : /igraj/i);
      await click('play');
      if (!restart) {
        if (tower) {
          await click('start:story');
          await click('site:0');
          await click('place:0');
          await click('send');
        } else if (app === 'katun') {
          await click('flock');
          await click('shear');
          await click('close');
        }
      }
      await page.waitForSelector('[data-action="pause"]:visible');
      await page.waitForTimeout(850);
      if (restart) await snap('restored-file');
      await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
      await page.waitForSelector(tower ? '[data-action="retry"]:visible' : 'dialog[open]');
      assert.equal(await page.getByRole('button', { name: /^nastavi$/i }).count(), 1);
      const messages = await page.evaluate(() => window.outbox);
      const writes = messages.map((v) => JSON.parse(v)).filter((v) => v.type === 'save');
      assert.ok(writes.some((v) => v.key === key));
      for (const msg of writes) {
        assert.ok(Buffer.byteLength(JSON.stringify(msg)) <= 524288);
        assert.match(msg.key, /^[a-zA-Z0-9.:-]{1,96}$/);
        assert.equal(typeof msg.value, 'string');
        persisted[msg.key] = msg.value;
      }
      const state = JSON.parse(persisted[key]);
      if (tower) {
        assert.ok(state.at > (previous?.at ?? 0));
        assert.equal(state.moves.length, 2);
        if (restart) assert.deepEqual(state.moves, previous.moves);
      } else if (app === 'katun') {
        assert.ok(state.sheared && state.stock.wool >= 7);
        if (restart) assert.equal(state.stock.wool, previous.stock.wool);
      } else {
        assert.ok(state.now > (previous?.now ?? 0));
        assert.equal(state.quest.id, 0);
      }
      previous = state;
      assert.deepEqual(requests, []);
      console.log(
        app,
        restart ? 'resumed from bridge' : 'saved to bridge',
        Buffer.byteLength(persisted[key]),
        'bytes',
      );
    });
  }
}
