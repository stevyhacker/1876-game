import { run } from './harness.mjs';
import { blank } from '../junak/legacy.ts';
import assert from 'node:assert/strict';

// Exercise the release UI against a simulated native store. A buy request alone
// must never grant access. The host is the only source of entitlement changes.
for (const app of ['odbrana', 'katun', 'junak']) {
  await run(app, async ({ page, tap, origin, snap }) => {
    const story = blank();
    story.stars.fill(2, 0, 6);
    await page.addInitScript(
      ([id, profile]) => {
        window.sent = [];
        window.Native1876 = {
          postMessage(body) {
            window.sent.push(JSON.parse(body));
          },
        };
        window.game1876 = { store: true, owned: [] };
        if (id === 'junak') localStorage.setItem('junak:mobile:1:profile', JSON.stringify(profile));
        if (id === 'odbrana')
          localStorage.setItem('odbrana:mobile:1', JSON.stringify({ rows: Array(6).fill({ stars: 2 }) }));
      },
      [app, story],
    );
    const select = (action) => `[data-action="${action}"]:visible`;
    const act = async (key) => {
      if (app === 'odbrana') return tap('section:not([inert]) button' + select(key));
      return tap('dialog[open] ' + select(key) + ', #app:not(:has(dialog[open])) ' + select(key));
    };
    const event = (payload) =>
      page.evaluate((payload) => window.onMountainEvent({ type: 'owned', payload }), payload);
    const received = async (type, value = '') =>
      assert.ok(
        await page.evaluate(
          ([type, value]) => window.sent.some((m) => m.type === type && m.value === value),
          [type, value],
        ),
        type + ' ' + value,
      );
    const count = async (action, amt) => assert.equal(await page.locator(select(action)).count(), amt, action);
    const testGate = async (key, item, n = 1) => {
      await act(key);
      await received('buy', item);
      await count(key, n);
      await snap('locked-' + item);
      await event([item]);
      await count(key, 0);
    };
    await page.goto(origin);
    await received('inventory');
    await act(app === 'odbrana' ? 'settings' : 'options');
    await act('restore');
    await received('restore');
    await act(app === 'odbrana' ? 'back' : 'close');
    if (app === 'odbrana') {
      await act('map');
      await act('region:1');
      await testGate('buy:campaign', 'campaign');
      await act('brief:6');
      await event([]);
      await count('buy:campaign', 1);
      await act('region:5');
      await testGate('buy:chronicles', 'chronicles');
      await act('brief:30');
      await act('start:story');
      await act('site:0');
      await act('place:0');
      await event([]);
      await count('buy:chronicles', 1);
      await event(['chronicles']);
      await act('brief:30');
      await count('continue:story', 1);
    } else if (app === 'katun') {
      await act('routes');
      await testGate('unlock', 'valley', 2);
      await event([]);
      await count('unlock', 2);
      await event(['valley']);
      await act('region:2');
      await page.waitForSelector('.lot:visible');
      await event([]);
      await count('unlock', 2);
      assert.ok(await page.evaluate(() => localStorage.getItem('katun:mobile:1:2')));
      await act('region:0');
      await act('family');
      await act('family:2');
      await count('unlock', 2);
      await event(['valley']);
      await count('theme:4', 1);
      await act('theme:4');
      await event([]);
      await count('unlock', 2);
    } else {
      await act('campaign');
      await act('book:1');
      assert.equal(await page.isDisabled(select('brief:6')), true);
      await testGate('unlock', 'adventure');
      await act('brief:6');
      await act('begin:6');
      await page.waitForSelector('.task:visible');
      await event([]);
      await count('unlock', 1);
      await event(['adventure']);
      await act('brief:6');
      await count('resume:campaign', 1);
    }
  });
}
