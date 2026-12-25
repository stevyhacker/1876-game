// Run on a remote browser runner. Only pointer actions, keyboard and rendered
// controls are used, so the identical checks can run against the release URL.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { fileURLToPath } from 'node:url';
const engine = process.env.ENGINE || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch(
  engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
);
const url = process.env.GAME_URL || new URL('../dist/index.html', import.meta.url).href;
const folder = fileURLToPath(new URL('../../.artifacts/v2-qa/', import.meta.url));
await mkdir(folder, { recursive: true });
const p = await browser.newPage({
  hasTouch: true,
  isMobile: engine !== 'firefox',
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
p.setDefaultTimeout(4500);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text());
});
const screenshot = async (name) => p.screenshot({ path: folder + engine + '-' + name + '.png', scale: 'css' });
const el = (sel) => p.locator(sel).first();
const button = (action) => el('[data-action="' + action + '"]:visible');
const tap = (action) => button(action).tap();
const site = (n) => el('.site[data-index="' + n + '"]');
const buy = async (n, kind) => {
  await site(n).tap();
  await el('[data-kind="' + kind + '"]').tap();
};
const money = async () => Number(await el('#money').textContent());
const size = async (width, height) => {
  await p.setViewportSize({ width, height });
  await p.waitForFunction((w) => Math.abs(innerWidth - w) < 2, width);
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
};
async function reach(sel) {
  const result = await p.locator(sel).evaluateAll((els) => {
    const problems = [];
    for (const e of els) {
      const { x, y, width: w, height: h } = e.getBoundingClientRect();
      if (!w || !h) continue;
      const hit = document.elementFromPoint(x + w / 2, y + h / 2);
      if (x < -0.5 || x + w > innerWidth + 1 || y < -0.5 || y + h > innerHeight + 1 || !e.contains(hit))
        problems.push([
          innerWidth,
          innerHeight,
          e.dataset.action,
          e.dataset.index,
          e.dataset.kind,
          hit?.className,
          [x, y, w, h].map(Math.round),
        ]);
    }
    return problems;
  });
  assert.deepEqual(result, [], 'Buttons must be reachable · ' + JSON.stringify(result));
}
try {
  await p.goto(url, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await p.title(), 'Odbrana · Vučji do 1876');
  assert.equal(await p.locator('html').getAttribute('lang'), 'cnr-Latn');
  await reach('#cover button');
  await screenshot('poster');
  await tap('sound');
  await tap('campaign');
  assert.equal(await p.locator('[data-stage]:disabled').count(), 3);
  await tap('talents');
  assert.equal(await p.locator('[data-trait]:enabled').count(), 0);
  await tap('close');
  await tap('close');
  await tap('help');
  await tap('forts');
  assert.equal(await p.locator('[data-fort]').count(), 4);
  await size(844, 390);
  await tap('troops');
  await screenshot('guide');
  assert.equal(await p.locator('[data-person]').count(), 6);
  await tap('close');
  await tap('history');
  const first = await el('#panel-title').textContent();
  await tap('page-next');
  assert.notEqual(await el('#panel-title').textContent(), first);
  await tap('page-prev');
  assert.equal(await el('#panel-title').textContent(), first);
  await tap('close');
  await tap('play');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [360, 640],
    [375, 812],
    [667, 375],
    [844, 390],
    [1024, 768],
    [768, 1024],
    [1280, 720],
    [390, 844],
  ]) {
    await size(width, height);
    await reach('#fight button:not(.workshop button)');
    await site(1).tap();
    await reach('.workshop button');
    await tap('cancel');
    if ([320, 568, 844, 1280, 390].includes(width)) await screenshot(width + 'plan');
  }
  assert.equal(await money(), 225);
  await buy(1, 'company');
  assert.equal(await money(), 145);
  await site(1).tap();
  await tap('rally');
  await p.touchscreen.tap(109, 300);
  assert.equal(await p.locator('.targeting').count(), 0);
  await site(1).tap();
  await tap('upgrade');
  assert.equal(await money(), 40);
  await site(1).tap();
  await tap('sell');
  await tap('stop-sell');
  assert.equal(await money(), 40);
  await tap('sell');
  await tap('confirm-sell');
  assert.equal(await money(), 225);
  await buy(1, 'tower');
  await buy(3, 'keep');
  assert.equal(await money(), 40);
  await site(4).tap();
  const short = el('[data-kind="tower"]');
  assert.equal(await short.getAttribute('aria-disabled'), 'true');
  const bounds = await short.boundingBox();
  await p.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  assert.equal(await money(), 40);
  await tap('cancel');
  await site(1).tap();
  await tap('priority');
  assert.match(await button('priority').textContent(), /Najjači/);
  await tap('cancel');
  await tap('hero');
  await p.touchscreen.tap(125, 210);
  assert.equal(await button('hero').getAttribute('aria-pressed'), 'false');
  await tap('call');
  await tap('speed');
  assert.equal(await button('speed').textContent(), '2×');
  await tap('aid');
  assert.equal(await button('speed').textContent(), '0,32×');
  await p.touchscreen.tap(154, 201);
  assert.equal(await button('speed').textContent(), '2×');
  assert.equal(await p.locator('.aid.charging').count(), 1);
  const rect = await button('slide').boundingBox();
  await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await p.mouse.down();
  await p.mouse.move(195, 162, { steps: 5 });
  await p.mouse.up();
  await p.waitForSelector('.slide.charging', { state: 'attached' });
  await screenshot('ambush');
  await tap('pause');
  const remain = await el('.aid b').textContent();
  await size(844, 390);
  await p.waitForTimeout(750);
  assert.equal(await el('.aid b').textContent(), remain);
  await el('dialog [data-action="sound"]').tap();
  await tap('help');
  await tap('close');
  await tap('close');
  await tap('waves');
  assert.ok(await p.locator('.forecast').count());
  await tap('close');
  await tap('pause');
  await tap('again');
  await tap('retry');
  assert.equal(await money(), 225);
  await p.keyboard.press('Space');
  await p.keyboard.press('KeyF');
  assert.equal(await button('speed').textContent(), '2×');
  await p.keyboard.press('KeyP');
  await tap('leave');
  await tap('home');
  assert.equal(await p.locator('#cover:visible').count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    engine,
    browser.version(),
    'passed at 10 sizes · menus, controls, spending, rotation, pause and restart',
  );
} catch (e) {
  console.error('Errors', errors);
  await screenshot('error');
  throw e;
} finally {
  await browser.close();
}
