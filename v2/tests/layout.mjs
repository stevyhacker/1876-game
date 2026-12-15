// Dedicated fresh context for inspecting later maps. The end-to-end journey
// separately earns all unlocks from a clean save via normal touch controls.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { saveKey } from '../src/records.ts';
import { fields } from '../src/field.ts';
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(4000);
const folder = '.artifacts/v2-layout/';
await mkdir(folder, { recursive: true });
const tap = (selector) =>
  page
    .locator(selector + ':visible')
    .first()
    .tap();
const act = (name) => tap('[data-action="' + name + '"]');
const sizes = [
  [320, 568],
  [568, 320],
  [360, 740],
  [640, 360],
  [393, 852],
  [812, 375],
  [933, 430],
  [744, 1133],
  [1024, 768],
  [1366, 768],
];
const layout = async (w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
};
const footprint = async (selector) =>
  page.locator(selector).evaluateAll((nodes) =>
    nodes.flatMap((el) => {
      const rect = el.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
      if (hit && el.contains(hit)) return [];
      return [[el.dataset.action, el.dataset.index, hit?.className, innerWidth, innerHeight]];
    }),
  );
try {
  await page.addInitScript(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          sound: false,
          lines: Array.from({ length: 4 }, () => ({ stars: 3, score: 15642, bestWave: 13 })),
          perks: { coins: 3, stone: 3, hearts: 3, time: 3 },
        }),
      ),
    saveKey,
  );
  await page.goto(new URL('../dist/index.html', import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  for (let stage = 0; stage < 4; stage++) {
    await act('campaign');
    await tap('[data-stage="' + stage + '"]');
    for (const [w, h] of sizes) {
      await layout(w, h);
      assert.deepEqual(await footprint('#fight .site,#fight .hud-top button,#fight .hud-bottom button'), []);
      await tap('[data-index="1"]');
      assert.deepEqual(await footprint('.workshop button'), []);
      await act('cancel');
    }
    for (const n of [0, 2]) {
      await tap('[data-index="' + n + '"]');
      await tap('[data-kind="tower"]');
    }
    await tap('[data-index="2"]');
    await act('upgrade');
    for (const [w, h] of sizes) {
      await layout(w, h);
      assert.deepEqual(await footprint('#fight .site'), []);
      await tap('[data-index="2"]');
      assert.deepEqual(await footprint('.inspection button,.workshop .tool'), []);
      if (w === 320 || w === 568) await page.screenshot({ path: folder + stage + '-' + w + '.png', scale: 'css' });
      await act('cancel');
    }
    assert.equal(await page.locator('.site').count(), fields[stage].sites.length);
    await act('pause');
    await act('leave');
    await act('home');
  }
  // Check the pagehide event from a real navigation. Playwright's focus
  // emulation treats background pages as visible even when switching tabs.
  await act('play');
  await tap('[data-stage="3"]');
  await act('call');
  await page.evaluate(() =>
    window.addEventListener('pagehide', () => {
      sessionStorage.setItem('on-hide', document.querySelector('dialog[open]')?.dataset.panel || 'none');
    }),
  );
  await page.reload();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('on-hide')), 'pause');
  assert.deepEqual(errors, []);
  console.log('Verified all four maps, planning and inspection at 10 sizes each, plus navigation auto-pause.');
} finally {
  await browser.close();
}
