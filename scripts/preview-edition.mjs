// Run on a Linux browser runner. Stores screenshots outside the working tree.
import { chromium, firefox, webkit } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a remote runner for UI checks.');
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const id = process.argv[2];
assert.ok(/^v[456]$/.test(id));
const card = process.argv.includes('--card'),
  which = process.env.ENGINE || 'chromium';
const directory = '.artifacts/preview/' + id;
await mkdir(directory, { recursive: true });
const type = { chromium, webkit, firefox }[which];
const browser = await type.launch(
  which === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
);
const failures = [];
async function preview(width, height) {
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile && which !== 'firefox',
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  page.on('pageerror', (e) => failures.push(e.message + ' ' + e.stack));
  page.on('console', (e) => {
    if (e.type() === 'error') failures.push(e.text());
  });
  page.setDefaultTimeout(6000);
  const shot = async (name) =>
    page.screenshot({ path: directory + '/' + which + '-' + width + '-' + name + '.jpg', quality: 90 });
  try {
    await page.goto(new URL('../' + id + '/dist/index.html', import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#cover h1').waitFor();
    if (card) {
      const slug = await page
        .locator('[rel=canonical]')
        .getAttribute('href')
        .then((s) => s.split('/').at(-1));
      await page.addStyleTag({
        content:
          '#cover .tools,.start,nav,.motes,.footshade{display:none}#cover{--anchor:26%;--size:494px}#cover .mast{top:31%}#app .grain{opacity:.046}',
      });
      const input = await page.screenshot();
      const png = execFileSync('pngquant', ['--speed', '1', '--nofs', '--strip', '192', '-'], {
        input,
        maxBuffer: 5e6,
      });
      await mkdir(id + '/public', { recursive: true });
      await writeFile(id + '/public/' + slug + '.png', png);
      console.log(slug + '.png', Math.ceil(png.length / 1024) + ' KiB');
      return;
    }
    await shot('cover');
    if (process.argv.includes('--poster')) return;
    const press = async (a) =>
      page
        .locator('[data-action="' + a + '"]:visible')
        .first()
        [mobile ? 'tap' : 'click']();
    await press('play');
    await page.locator('#game').waitFor();
    await page.waitForTimeout(380);
    await shot('game');
    if (id === 'v4') {
      await press('card-vuk');
      await press('send-0');
      await press('card-guard');
      await press('send-1');
      await press('card-band');
      await press('send-0');
      await press('speed');
      await page.waitForTimeout(4390);
      await shot('moving');
    }
    await press('pause');
    await shot('pause');
  } catch (e) {
    failures.push(width + ' ' + e.message);
  } finally {
    await page.close();
  }
}
const sizes = (process.env.SIZES || '1280x720,390x844,667x375,320x568,820x1180')
  .split(',')
  .map((s) => s.split('x').map(Number));
try {
  if (card) await preview(1200, 630);
  else
    for (let k = 0; k < sizes.length; k += 3)
      await Promise.all(sizes.slice(k, k + 3).map((a) => preview(...a)));
} finally {
  await browser.close();
}
assert.deepEqual([...new Set(failures)], []);
console.log(id, which, 'ok');
