// Exercise the actual ZIP received by a player using local URLs and no network.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { editions } from '../editions.mjs';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a remote runner for browser checks.');
const engine = process.env.ENGINE || 'chromium';
const archive = fileURLToPath(new URL('dist/1876-igre.zip', import.meta.url));
const expected = ['index.html', ...editions.flatMap(({ slug }) => [slug + '.html', slug + '.png'])];
assert.deepEqual(
  execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n').sort(),
  expected.sort(),
);
const dir = fileURLToPath(new URL('../../.artifacts/preview/play/', import.meta.url));
await mkdir(dir, { recursive: true });
const browser = await { chromium, webkit, firefox }[engine].launch(
  engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
);
const files = await mkdtemp(join(tmpdir(), '1876-offline-'));
try {
  execFileSync('unzip', ['-q', archive, '-d', files]);
  const home = pathToFileURL(join(files, 'index.html')).href;
  const issues = [];
  const p = await browser.newPage({
    offline: true,
    hasTouch: true,
    isMobile: engine !== 'firefox',
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(6200);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) issues.push(r.url());
  });
  p.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text());
  });
  await p.goto(home);
  await p.evaluate(() => document.fonts.ready);
  const games = [...editions.slice(3), ...editions.slice(0, 3)];
  assert.deepEqual(
    await p.locator('main a').evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
    games.map((g) => g.slug + '.html'),
  );
  for (const [width, height] of [
    [1280, 790],
    [768, 1024],
    [568, 320],
    [320, 568],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    await p.waitForFunction(() => document.querySelector('canvas').width === innerWidth);
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.images].every((i) => i.naturalWidth === 1200 && i.naturalHeight === 630),
      ),
    );
    if (engine === 'chromium')
      await p.screenshot({ path: dir + engine + '-' + width + '.jpg', quality: 91, fullPage: true });
  }
  for (const { name, slug } of games) {
    const link = p.locator('a[href="' + slug + '.html"]');
    await link.tap();
    await p.waitForURL(pathToFileURL(join(files, slug + '.html')).href);
    const play = p.locator('#cover [data-action=play]');
    await play.waitFor();
    assert.ok((await p.title()).toLowerCase().includes(name.toLowerCase()), slug + ' — ' + (await p.title()));
    await play.tap();
    await p.locator('#cover').waitFor({ state: 'hidden' });
    await p.locator('#game canvas:visible,#fight canvas:visible,.racing canvas:visible').first().waitFor();
    assert.deepEqual(issues, [], slug);
    await p.goBack();
    await p.locator('main a').first().waitFor();
  }
  assert.deepEqual(issues, []);
  console.log(engine, 'PASS · gallery, local artwork, six offline launches and returns');
} finally {
  await browser.close();
  await rm(files, { recursive: true, force: true });
}
