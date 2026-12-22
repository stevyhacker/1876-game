// Private build step. No Store API or login. Run on the UI runner.
import { writeFile, readFile, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import assert from 'node:assert/strict';
import { root, all, edition } from '../scripts/edition.mjs';
import { catalog } from '../scripts/host.mjs';
import { sizes } from './formats.mjs';
const args = process.argv.slice(2);
const base = join(root, '.artifacts/steam-kit');
const options = {
  bundle: true,
  write: false,
  absWorkingDir: root,
  loader: { '.svg': 'text', '.woff2': 'dataurl', '.wav': 'empty', '.mp3': 'empty' },
};
const [script, css] = await Promise.all(
  ['ts', 'css'].map((ext) =>
    build({ ...options, entryPoints: ['pc/store/plates.' + ext] }).then((res) => res.outputFiles[0].text),
  ),
);
const browser = await chromium.launch({ headless: true }),
  errors = [];
const page = await browser.newPage({ viewport: { width: 920, height: 430 } });
page.on('pageerror', (e) => {
  console.error(e);
  errors.push(String(e));
});
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 160));
});
page.on('request', (req) => {
  if (!req.url().startsWith('data:')) errors.push(req.url().slice(0, 80));
});
async function make(file, [width, height], fn, data, alpha = false) {
  await page.setViewportSize({ width, height });
  await page.evaluate(fn, data);
  const buffer = await page.screenshot({ path: file, animations: 'disabled', omitBackground: alpha });
  const im = PNG.sync.read(buffer);
  assert.equal(im.width, width);
  assert.equal(im.height, height);
  if (alpha) {
    assert.equal(im.data[3], 0);
    assert.ok(im.data.some((n, i) => i % 4 === 3 && n > 200));
  }
}
async function icons(game, where) {
  const file = join(root, 'mobile/ios/' + game + '.xcassets/AppIcon.appiconset/Icon.png');
  const src = 'data:image/png;base64,' + (await readFile(file)).toString('base64');
  const images = await page.evaluate(async (src) => {
    const original = new Image();
    original.src = src;
    await original.decode();
    const icon = (size, type) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const p = c.getContext('2d');
      p.imageSmoothingQuality = 'high';
      p.drawImage(original, 0, 0, size, size);
      return c.toDataURL('image/' + type, 0.97).split(',')[1];
    };
    return { shortcut: icon(256, 'png'), community: icon(184, 'jpeg') };
  }, src);
  for (const [key, b64] of Object.entries(images))
    await writeFile(join(where, key + (key === 'shortcut' ? '.png' : '.jpg')), Buffer.from(b64, 'base64'));
}
async function achievements(sku, where) {
  const dir = join(where, 'achievements');
  await mkdir(dir, { recursive: true });
  const data = [];
  for (const [id, mne, en, mneDetail, detail] of await catalog(sku)) {
    const paths = {};
    for (const unlocked of [false, true]) {
      const state = unlocked ? 'earned' : 'locked',
        name = id + '-' + state + '.png';
      await make(join(dir, name), [256, 256], (q) => window.stamp(q), { id, unlocked });
      paths[state] = name;
    }
    data.push({
      apiName: id,
      english: { name: en, description: detail },
      montenegrin: { name: mne, description: mneDetail },
      ...paths,
    });
  }
  await writeFile(join(dir, 'definitions.json'), JSON.stringify(data, null, 2) + '\n');
}
try {
  await page.setContent('<!doctype html><meta charset="UTF-8"><body></body>');
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: script });
  for (const sku of args.length ? args : all) {
    const { game, demo } = edition(sku);
    const where = join(base, sku);
    await mkdir(where, { recursive: true });
    await icons(game, where);
    for (const lang of ['en', 'cnr']) {
      const dest = join(where, lang);
      await mkdir(dest, { recursive: true });
      for (const [format, size] of Object.entries(sizes)) {
        const file = join(dest, format + '.png');
        if (format === 'hero' && lang === 'cnr') await copyFile(join(where, 'en/hero.png'), file);
        else
          await make(
            file,
            size,
            (q) => window.plate(q),
            { game, en: lang === 'en', format, demo },
            format === 'logo',
          );
        if (format === 'header') await copyFile(file, join(dest, 'library-header.png'));
      }
    }
    if (!demo) await achievements(sku, where);
    assert.deepEqual(errors, []);
    console.log(sku, 'Store and library images, community icons' + (!demo ? ', achievement plates' : ''));
  }
} finally {
  await browser.close();
}
