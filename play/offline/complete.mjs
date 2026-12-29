// Run on a browser runner. No profile, server or network required for the ZIP.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { editions } from '../editions.mjs';
import { games } from '../expanded.mjs';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a remote browser runner.');
const win = process.platform === 'win32';
const tmp = await mkdtemp(join(tmpdir(), '1876-collection-'));
const dir = fileURLToPath(new URL('../../.artifacts/library/', import.meta.url));
const archive = fileURLToPath(new URL('dist/complete/1876-browser-games.zip', import.meta.url));
const expected = [
  ...editions.map((e) => ({ ...e, kind: 'classic' })),
  ...games,
  { slug: 'katun-3d', game: 'katun', kind: '3d' },
];
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (win ? 'msedge' : 'chrome'),
  args: win ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader'],
});
const live = process.argv.includes('--live');
try {
  await mkdir(dir, { recursive: true });
  const issues = [];
  if (!live) {
    const names = execFileSync(win ? 'tar.exe' : 'unzip', [win ? '-tf' : '-Z1', archive], {
      encoding: 'utf8',
    })
      .trim()
      .split(/\r?\n/);
    assert.deepEqual(
      names.sort(),
      [
        'index.html',
        ...expected.map((g) => g.slug + '.html'),
        ...editions.map((g) => g.slug + '.png'),
        'odbrana-3d.jpg',
        'posljednji-junak-3d.jpg',
        'katun-3d.jpg',
        'galop-3d.jpg',
      ].sort(),
    );
    if (win) execFileSync('tar.exe', ['-xf', archive, '-C', tmp]);
    else execFileSync('unzip', ['-q', archive, '-d', tmp]);
  }
  const home = live ? 'https://stevan.bogosavljevic.me/games/' : pathToFileURL(join(tmp, 'index.html')).href;
  // Desktop 2D links are hidden on coarse pointers, even in landscape.
  // Exercise each primary button with its intended input device.
  async function gallery(hasTouch) {
    const p = await browser.newPage({
      offline: !live,
      reducedMotion: 'reduce',
      locale: 'en-US',
      hasTouch,
      extraHTTPHeaders: { DNT: '1' },
    });
    p.setDefaultTimeout(win ? 26000 : 60000);
    if (live) {
      await p.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
    }
    p.on('pageerror', (e) => issues.push(e.message.slice(0, 150)));
    p.on('console', (e) => {
      if (
        (e.type() === 'error' && !live) ||
        /GL_INVALID_|GL_OUT_OF_MEMORY|WebGL: too many errors/.test(e.text())
      ) {
        if (issues.length < 15) issues.push(e.text().slice(0, 160));
      }
    });
    p.on('request', (req) => {
      if (!live && /^https?:/.test(req.url())) issues.push(req.url().slice(0, 100));
    });
    p.on('response', (res) => {
      if (res.status() >= 400 && new URL(res.url()).hostname.endsWith('bogosavljevic.me'))
        issues.push(res.url() + ' ' + res.status());
    });
    await p.goto(home, { waitUntil: 'domcontentloaded' });
    return p;
  }
  const desktop = await gallery(false);
  const touch = await gallery(true);
  for (const [width, p] of [
    [320, touch],
    [375, touch],
    [844, touch],
    [740, desktop],
    [1024, desktop],
    [1366, desktop],
  ]) {
    await p.setViewportSize({ width, height: 810 });
    await p.evaluate(() =>
      Promise.all([...document.querySelectorAll('main img:not([loading=lazy])')].map((i) => i.decode())),
    );
    await p.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
    await p.evaluate(() => document.fonts.ready);
    const groups = p.locator(live ? '.featured .versions' : 'article .launches');
    assert.equal(await groups.count(), 4);
    for (const group of await groups.all()) {
      const buttons = group.locator('.play:visible');
      const labels = live ? ['Play 3D', 'Play 2D'] : ['Igraj 3D', 'Igraj 2D'];
      assert.deepEqual(await buttons.allTextContents(), labels);
      const [a, b] = await Promise.all((await buttons.all()).map((btn) => btn.boundingBox()));
      assert.ok(Math.abs(a.width - b.width) < 1 && a.height === b.height && a.height >= 44);
      assert.ok(Math.abs(a.y - b.y) < 1 && b.x > a.x + a.width);
      const link = await buttons.nth(1).locator('..').getAttribute('href');
      assert.ok(link.endsWith(live ? '/galop' : 'galop.html') || link.endsWith((p === touch ? '-mobile' : '-pc') + (live ? '' : '.html')), link);
    }
    if (!live) await p.screenshot({ path: join(dir, width + '.jpg'), quality: 85, fullPage: true });
  }
  for (const { slug, kind, game } of expected) {
    const phone = kind === 'mobile';
    const p = phone || kind === 'classic' ? touch : desktop;
    await p.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1200, height: 725 });
    const urls = await p.locator('main a').evaluateAll((links) => links.map((a) => a.href));
    const pc = (id) =>
      p
        .locator('[data-pc="' + id + '"]:visible')
        .first()
        .click();
    const action = (id) =>
      p
        .locator('[data-action="' + id + '"]:visible')
        .first()
        .tap();
    const url = live
      ? slug === 'katun-3d'
        ? 'https://katun.bogosavljevic.me/'
        : 'https://play.bogosavljevic.me/' + slug
      : pathToFileURL(join(tmp, slug + '.html')).href;
    assert.equal(urls.filter((a) => a === url).length, 1, slug);
    try {
      const link = p.locator('main a').nth(urls.indexOf(url));
      if (kind !== 'classic' && !slug.endsWith('-demo')) {
        assert.equal(await link.isVisible(), true, slug);
        assert.match(await link.innerText(), kind === '3d' ? /(?:Play|Igraj) 3D/i : /(?:Play|Igraj) 2D/i);
      } else if (!(await link.isVisible())) {
        await link.locator('xpath=ancestor::details').locator('summary').click();
      }
      await link.click();
      await p.waitForURL(url, { waitUntil: 'domcontentloaded' });
      if (kind === 'classic') {
        await action('play');
        await p
          .locator('#game canvas:visible,#fight canvas:visible,.racing canvas:visible')
          .first()
          .waitFor();
      } else if (game === 'galop') {
        await p.locator('[data-go=race]').click();
        await p.locator('.hud').waitFor();
      } else if (phone) {
        await action('play');
        if (game === 'odbrana') await action('start:story');
        await p.locator('#cover').waitFor({ state: 'hidden' });
      } else {
        if (kind === '3d') {
          if (game === 'katun') await p.locator('#k-world').waitFor();
          else {
            if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').click();
            await p.locator('#cover canvas.d-stage').waitFor();
          }
        }
        if (game === 'odbrana') {
          await pc('campaign');
          await pc('launch:story');
          await p.locator('#o-gold:visible').waitFor();
        } else if (game === 'junak') {
          await pc('begin');
          // The hosted 3D game starts a new solo player directly in Grahovo.
          // The offline edition and demos still open the campaign first.
          if (live && slug === 'posljednji-junak-3d') {
            await p.locator('#j-field:visible, [data-pc="play:0"]:visible').first().waitFor();
          }
          if (!(await p.locator('#j-field').isVisible())) await pc('play:0');
          await p.locator('[data-pc=pause]:visible').first().waitFor();
          if (kind === '3d') await p.keyboard.press('j');
        } else {
          await pc('begin');
          await p.locator('[data-pc=build]:visible').first().waitFor();
        }
      }
      assert.ok(await p.title());
      await p.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
      );
      if (kind === '3d' && !['galop','katun'].includes(game)) {
        const glError = await p
          .locator('.d-stage:visible')
          .first()
          .evaluate((c) => c.getContext('webgl2')?.getError());
        assert.equal(glError, 0, 'WebGL draw errors in ' + slug);
      }
      console.log('Playing', slug);
    } catch (e) {
      issues.push([
        slug,
        e.message.slice(0, 200),
        (
          await p
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(0, 100),
      ]);
      console.log('Failed', slug, issues.at(-1));
    }
    await p.screenshot({ path: join(dir, slug + '.jpg'), quality: 81, timeout: 60000 });
    await p.goto(home, { waitUntil: 'domcontentloaded' });
  }
  assert.deepEqual(issues, []);
  console.log('Verified', live ? 'live links' : 'offline ZIP', expected.length, 'editions');
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}
