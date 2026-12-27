import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';
if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote browser runner.');
const engine = process.env.ENGINE || 'chromium';
const url = process.env.GAME_URL || new URL('../dist/index.html', import.meta.url).href;
const folder = fileURLToPath(new URL('../../.artifacts/v3-browser/', import.meta.url));
await mkdir(folder, { recursive: true });
const browser = await { chromium, firefox, webkit }[engine].launch(
  engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
);
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: engine !== 'firefox',
});
page.setDefaultTimeout(5700);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text());
});
const btn = (action) => page.locator('[data-action="' + action + '"]:visible').first();
const tap = (action) => btn(action).tap();
const ctl = (id) => page.locator('[data-control="' + id + '"]');
const shot = (name) => page.screenshot({ path: folder + engine + '-' + name + '.png', scale: 'css' });
const value = (k) => page.locator('[data-ui="' + k + '"]').innerText();
const panel = (kind) => page.locator('dialog[open][data-panel="' + kind + '"]').waitFor();
async function bounds(select) {
  const obstacles = await page.locator(select).evaluateAll((els) =>
    els.flatMap((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      if (!width || !height) return [];
      const at = document.elementFromPoint(x + width / 2, y + height / 2);
      return x < -0.5 ||
        y < -0.5 ||
        x + width > innerWidth + 0.5 ||
        y + height > innerHeight + 0.5 ||
        !el.contains(at)
        ? [[el.dataset.action || el.dataset.control, [x, y, width, height].map(Math.round), at?.className]]
        : [];
    }),
  );
  assert.deepEqual(
    obstacles,
    [],
    select + ' controls must be reachable at ' + JSON.stringify(page.viewportSize()),
  );
}
const fit = async (width, height) => {
  await page.setViewportSize({ width, height });
  await page.waitForFunction((w) => Math.abs(innerWidth - w) < 2, width);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
};
try {
  await page.goto(url);
  await btn('play').waitFor();
  assert.equal(await page.title(), 'Galop · Crna Gora 1876');
  assert.equal(await page.locator('html').getAttribute('lang'), 'cnr-Latn');
  assert.ok((await page.locator('meta[property="og:image"]').getAttribute('content')).endsWith('/galop.png'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(720);
  await shot('cover');
  await bounds('#cover button');
  await tap('sound');
  assert.equal(await btn('sound').getAttribute('aria-label'), 'Uključi zvuk');
  await tap('stable');
  await panel('stable');
  assert.equal(await page.locator('.herd button').count(), 3);
  await page.locator('[data-horse="2"]').tap();
  assert.equal(await page.locator('[data-horse="2"]').getAttribute('aria-pressed'), 'true');
  await shot('stable');
  await tap('close');
  await page.reload();
  await btn('play').waitFor();
  assert.equal(await btn('sound').getAttribute('aria-label'), 'Uključi zvuk');
  await tap('stable');
  assert.equal(await page.locator('[data-horse="2"]').getAttribute('aria-pressed'), 'true');
  await tap('close');
  await tap('tracks');
  await panel('tracks');
  assert.equal(await page.locator('.itinerary button:not(:disabled)').count(), 1);
  assert.equal(await page.locator('.itinerary button:disabled').count(), 3);
  await tap('history');
  await panel('history');
  assert.match(await page.locator('.story aside').innerText(), /izmišljeni/);
  const heading = await page.locator('h2').innerText();
  await tap('page-next');
  assert.notEqual(await page.locator('h2').innerText(), heading);
  await tap('page-prev');
  assert.equal(await page.locator('h2').innerText(), heading);
  await tap('close');
  await panel('tracks');
  await tap('close');
  await tap('help');
  await panel('help');
  await tap('close');
  await tap('sound');
  await tap('play');
  await page.locator('.course').waitFor();
  assert.match(await value('moment'), /3|2/);
  await bounds('.racing button');
  await shot('grid');
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => parseInt(document.querySelector('[data-ui="speed"]').textContent) > 35, null, {
    timeout: 9500,
  });
  assert.match(await ctl('sprint').getAttribute('class'), /down/);
  await ctl('left').tap();
  await page.keyboard.up('Shift');
  await page.touchscreen.tap(171, 370);
  await page.locator('[data-control="jump"].waiting').waitFor();
  await shot('ride');
  await fit(844, 390);
  await bounds('.racing button');
  await shot('wide');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await page.keyboard.press('p');
  await panel('pause');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowUp');
  assert.equal(await page.locator('[data-control].down').count(), 0);
  const frozen = await value('time');
  await page.waitForTimeout(380);
  assert.equal(await value('time'), frozen);
  await tap('help');
  await panel('help');
  await tap('close');
  await panel('pause');
  await tap('again');
  await panel('again');
  await tap('close');
  await panel('pause');
  await tap('close');
  await page.waitForTimeout(330);
  assert.notEqual(await value('time'), frozen);
  if (engine === 'chromium') {
    // Keep the throttle down while the other thumb operates the HUD or
    // flicks upwards across both gesture thresholds in a single frame.
    const input = await page.context().newCDPSession(page);
    const point = async (button, id) => {
      const r = await button.boundingBox();
      return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const touch = (type, ...touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints });
    const sprint = await point(ctl('sprint'), 1);
    const mute = await point(btn('sound'), 2);
    await touch('touchStart', sprint);
    for (const label of ['Uključi zvuk', 'Isključi zvuk']) {
      await touch('touchStart', sprint, mute);
      await touch('touchEnd', mute);
      assert.equal(await btn('sound').getAttribute('aria-label'), label);
    }
    await page.locator('[data-control="jump"].waiting').waitFor({ state: 'hidden' });
    const up = { id: 2, x: 280, y: 135 };
    await touch('touchStart', sprint, { id: 2, x: 201, y: 240 });
    await touch('touchMove', sprint, up);
    await touch('touchEnd', up);
    await page.locator('[data-control="jump"].waiting').waitFor();
    assert.match(await ctl('sprint').getAttribute('class'), /down/);
    await touch('touchEnd', sprint);
    await input.detach();
  }
  await tap('pause');
  await tap('again');
  await tap('restart');
  assert.equal(await value('remaining'), '660 m');
  await page.keyboard.press('Escape');
  await panel('pause');
  await tap('leave');
  await panel('leave');
  await tap('home');
  await btn('play').waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fit(320, 568);
  await bounds('#cover button');
  await tap('play');
  await bounds('.racing button');
  await shot('small');
  await fit(568, 320);
  await bounds('.racing button');
  await shot('small-wide');
  assert.deepEqual(errors, []);
  console.log(
    engine,
    browser.version(),
    '· menu, saves, history, mounts, touch, keyboard, rotation, jump, pause, restart and reduced motion passed',
  );
} finally {
  if (errors.length) console.error('Page errors:', errors);
  await browser.close();
}
