// Simulate an external game gallery and a browser blocking third-party site storage.
import { start, shot, optOut } from './runner.mjs';
import { strict as assert } from 'node:assert';
const run = await start();
try {
  for (const deny of [false, true]) {
    const p = await run.browser.newPage({ viewport: { width: 920, height: 650 }, locale: 'en-US' });
    await p.addInitScript(optOut);
    const errors = run.errors;
    p.on('pageerror', (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(0, 200));
        errors.push(m.text());
      }
    });
    if (deny)
      await p.addInitScript(() => {
        for (const key of ['localStorage', 'sessionStorage'])
          Object.defineProperty(window, key, {
            get() {
              throw new DOMException('Third-party storage blocked', 'SecurityError');
            },
          });
      });
    await p.setContent(
      '<!doctype html><iframe title="play" width="880" height="590" allow="fullscreen; autoplay" sandbox="allow-scripts allow-same-origin" src="' +
        run.url +
        '"></iframe>',
      { waitUntil: 'domcontentloaded' },
    );
    const frame = p.frameLocator('iframe');
    if (deny) await frame.getByText('Session only', { exact: true }).waitFor({ timeout: 18000 });
    await frame.locator('.trail-start').click({ timeout: 25000 });
    await frame.locator('.walking').waitFor();
    await frame.locator('.k-switch').click();
    await frame.locator('.k-view[data-mode=farm]').waitFor();
    await frame.locator('.k-dock [data-pc="family"]').click();
    await frame.locator('dialog[open]').waitFor();
    await p.keyboard.press('Escape');
    await frame.locator('dialog[open]').waitFor({ state: 'hidden' });
    await shot(p, 'gallery-' + (deny ? 'session' : 'normal'));
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      'Framed launch, walk, farm and family passed with storage ' + (deny ? 'blocked' : 'available'),
    );
  }
} finally {
  await run.close();
}
