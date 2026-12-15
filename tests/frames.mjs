import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

if (process.platform === 'darwin') throw Error('Use the remote browser runner');
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-dev-shm-usage'] });
await mkdir('.artifacts', { recursive: true });
const url = pathToFileURL(resolve('dist/index.html')).href;
const shapes = process.argv.slice(2);
await Promise.all(
  (shapes.length ? shapes : ['1280x800', '390x844', '844x390']).map(async (shape) => {
    const [width, height] = shape.split('x').map(Number);
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1100,
      isMobile: width < 1100,
    });
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') console.log('console:', m.text());
    });
    page.on('pageerror', (err) => console.error('pageerror:', err));
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const shot = async (suffix) => page.screenshot({ path: '.artifacts/' + shape + '-' + suffix + '.png' });
    const action = (name) =>
      page
        .locator('[data-action="' + name + '"]:visible')
        .first()
        .click();
    await page.waitForTimeout(690);
    await shot('cover');
    if (process.env.COVER_ONLY) return page.close();
    for (const name of ['help', 'campaign', 'history']) {
      await action(name);
      await page.waitForTimeout(240);
      await shot(name);
      await page.keyboard.press('Escape');
    }
    await action('play');
    await page.waitForTimeout(1400);
    await shot('run');
    await page.locator('.move.jump.primed').waitFor({ timeout: 15000 });
    await shot('wall');
    await page.keyboard.down('Space');
    await page.waitForTimeout(325);
    await shot('jump');
    await page.keyboard.up('Space');
    await page.locator('.move.attack.primed').waitFor({ timeout: 15000 });
    await shot('guard');
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(174);
    await shot('hit');
    await action('pause');
    await page.waitForTimeout(298);
    await shot('pause');
    await page.close();
  }),
);
await browser.close();
