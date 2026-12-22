// Test the exact portable archive using file URLs with no web server.
import { chromium } from 'playwright';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile, readdir, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { all, games, edition, root, pc } from '../scripts/edition.mjs';
import assert from 'node:assert/strict';

const tmp = await mkdtemp(join(tmpdir(), '1876-folder-'));
const proof = join(root, '.artifacts', 'launcher');
const browser = await chromium.launch();
try {
  for (const demos of [false, true]) {
    const file = demos ? '1876-Demos.zip' : '1876-Play.zip';
    const folder = demos ? 'demos' : 'previews';
    const group = demos ? all.filter((sku) => edition(sku).demo) : all;
    const job = spawnSync('unzip', ['-q', join(root, '.artifacts', file), '-d', tmp]);
    assert.equal(job.status, 0);
    const from = join(tmp, folder);
    const permitted = [
      'index.html',
      ...Object.keys(games).flatMap((game) => [game + '-cnr.png', game + '-en.png']),
      ...group.map((sku) => edition(sku).exe + '.html'),
    ];
    assert.deepEqual((await readdir(from)).sort(), permitted.sort());
    for (const sku of group) {
      const renderer = await readFile(join(from, edition(sku).exe + '.html'));
      assert.ok(
        renderer.equals(await readFile(join(pc, 'dist', sku, 'index.html'))),
        sku + ' differs from the build',
      );
    }
    const page = await browser.newPage({ locale: 'en-US' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 200));
    });
    page.on('request', (r) => {
      if (!/^(file|data|blob):/.test(r.url())) errors.push(r.url().slice(0, 90));
    });
    page.setDefaultTimeout(8000);
    const url = pathToFileURL(join(from, 'index.html')).href;
    await mkdir(proof, { recursive: true });
    await page.goto(url);
    assert.equal(await page.locator('a').count(), group.length);
    assert.equal(await page.locator('a.demo').count(), demos ? 0 : 3);
    for (const [width, height] of [
      [1440, 900],
      [1024, 700],
      [1280, 800],
      [375, 800],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      );
      const [w, h] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
      await page.screenshot({
        path: join(proof, (demos ? 'demos-' : 'play-') + width + '.png'),
        fullPage: true,
      });
      assert.ok(w <= width + 2 && (width < 760 || h <= height + 3), 'Overflow ' + [width, height, w, h]);
      await page.locator('button').click();
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const [i, sku] of group.entries()) {
      const { demo, game, exe } = edition(sku),
        n = (demos ? i : Math.floor(i / 2)) + 1;
      await page.goto(url);
      if (i < 2) await page.keyboard.press(((demos ? i === 1 : demo) ? 'Shift+' : '') + 'Digit' + n);
      else
        await page
          .locator('article')
          .nth(n - 1)
          .locator(demo && !demos ? '.demo' : '.run')
          .click();
      await page.waitForURL('**/' + exe + '.html');
      await page
        .locator(game === 'odbrana' ? '[data-pc="campaign"]' : '[data-pc="begin"]')
        .first()
        .click();
      await page
        .locator(
          game === 'odbrana'
            ? '[data-pc="launch:story"]'
            : game === 'katun'
              ? '#k-date'
              : '[data-pc="play:0"]',
        )
        .first()
        .waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('trial')), demo);
      console.log('Launched', sku);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(file, 'validated');
  }
  assert.deepEqual((await readdir(tmp)).sort(), ['demos', 'previews']);
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}
