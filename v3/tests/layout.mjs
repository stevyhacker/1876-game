// Independent layout smoke test. The campaign test establishes real unlocks.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote browser runner.');
const url = process.env.GAME_URL || new URL('../dist/index.html', import.meta.url).href;
const path = fileURLToPath(new URL('../../.artifacts/v3-layout/', import.meta.url));
await mkdir(path, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
page.setDefaultTimeout(4500);
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844, 47, 34, 0],
  [430, 932, 59, 34, 0],
  [568, 320],
  [640, 360],
  [667, 375],
  [844, 390, 0, 21, 47],
  [932, 430, 0, 21, 59],
  [540, 720],
  [600, 580],
  [744, 744],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1680, 720],
];
async function size([width, height, top = 0, bottom = 0, padding = 0]) {
  await page.setViewportSize({ width, height });
  await page.evaluate(
    async ([t, b, p]) => {
      const props = { '--safe-top': t, '--safe-bottom': b, '--safe-left': p, '--safe-right': p };
      for (const [name, n] of Object.entries(props)) document.documentElement.style.setProperty(name, n + 'px');
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    [top, bottom, padding],
  );
}
async function inspect(section) {
  const errors = await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const hit = [];
    for (const b of root.querySelectorAll('button:not(:disabled)')) {
      const { x, y, width: w, height: h } = b.getBoundingClientRect();
      if (!w || !h) continue;
      const point = document.elementFromPoint(x + w / 2, y + h / 2);
      if (
        !b.contains(point) ||
        x < -0.5 ||
        x + w > innerWidth + 0.5 ||
        y < -0.5 ||
        y + h > innerHeight + 0.5 ||
        h < 41 ||
        w < 41
      ) {
        hit.push([b.dataset.action || b.dataset.control, [x, y, w, h].map(Math.round)]);
      }
    }
    const groups =
      selector === '#cover'
        ? [
            ['.mast', '.start', 'nav'],
            ['.crest', '.tools button:first-child', '.tools button:last-child'],
          ]
        : [
            ['.place', '.distance', '.settings'],
            ['.vitals', '.reins', '.spurs'],
          ];
    for (const group of groups)
      for (const [idx, first] of group.entries())
        for (const second of group.slice(idx + 1)) {
          const a = root.querySelector(first).getBoundingClientRect(),
            b = root.querySelector(second).getBoundingClientRect();
          if (
            Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
            Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1
          )
            hit.push([first, second, 'overlap']);
        }
    const large = document.querySelector(selector + ' canvas');
    if (large.clientWidth !== innerWidth || large.clientHeight !== innerHeight) hit.push(['canvas size']);
    return hit;
  }, section);
  if (errors.length) {
    const { width, height } = page.viewportSize();
    issues.push({ width, height, section, errors });
    await page.screenshot({ path: path + section.slice(1) + '-' + width + 'x' + height + '.png' });
  }
}
const act = (name) =>
  page
    .locator('[data-action="' + name + '"]:visible')
    .first()
    .tap();
try {
  await page.goto(url);
  await page.locator('#cover h1').waitFor();
  for (const s of sizes) {
    await size(s);
    await inspect('#cover');
  }
  for (const panel of ['stable', 'tracks', 'help']) {
    await act(panel);
    for (const s of sizes) {
      await size(s);
      const report = await page.locator('.sheet').evaluate((node) => [node.clientWidth, node.scrollWidth]);
      if (report[1] - report[0] > 1) issues.push([s, panel, 'horizontal overflow', report]);
    }
    await act('close');
  }
  await act('play');
  for (const s of sizes) {
    await size(s);
    await inspect('.racing');
  }
  assert.deepEqual(issues, []);
  console.log(
    'Title, three menus and race controls passed at ' +
      sizes.length +
      ' viewport sizes including safe-area insets.',
  );
} finally {
  await browser.close();
}
