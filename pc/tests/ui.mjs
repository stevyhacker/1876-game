import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
export async function start(sku, options = {}) {
  const { width = 1280, height = 720, locale = 'en-US', target = 'review' } = options;
  const diorama = process.env.PC_DIORAMA === '1';
  const dir = (diorama ? '.artifacts/diorama/' : '.artifacts/') + target;
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    channel: diorama && process.platform === 'win32' ? 'msedge' : undefined,
    args: diorama && process.platform === 'win32' ? ['--enable-gpu'] : [],
  });
  const page = await browser.newPage({ viewport: { width, height }, locale });
  const errors = [],
    requests = [];
  page.setDefaultTimeout(diorama ? 30000 : 6000);
  page.on('pageerror', (e) => {
    console.warn('page error', String(e).slice(0, 180), e.stack?.slice(-300));
    errors.push(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 200));
      console.warn('error', errors.at(-1));
    }
  });
  page.on('request', (req) => {
    if (!/^(file|blob|data):/.test(req.url())) requests.push(req.url().slice(0, 120));
  });
  await page.goto(pathToFileURL(path.resolve(diorama ? 'diorama' : 'pc', 'dist', sku, 'index.html')).href);
  if (diorama) {
    if (await page.locator('#enable-3d').isVisible()) await page.locator('#enable-3d').click();
    await page.locator('#cover canvas.d-stage').waitFor({ state: 'visible' });
    assert.ok(await page.evaluate(() => !!document.querySelector('.d-stage').getContext('webgl2')));
  }
  const shot = async (id, delay = 255) => {
    await page.waitForTimeout(delay);
    const name = sku + '-' + id;
    await page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' });
    console.log(
      name,
      await page.evaluate(() =>
        [...document.querySelectorAll('button:not([hidden]), .p-kicker, h2, h3')]
          .filter(
            (x) => x.offsetWidth && x.scrollWidth > x.clientWidth + 4 && !x.querySelector('svg:not(.icon)'),
          )
          .map((x) => (x.dataset.pc || x.innerText).slice(0, 30))
          .slice(0, 10),
      ),
    );
  };
  const by = (id) =>
    page
      .locator(
        'dialog[open] [data-pc="' +
          id +
          '"]:visible, body:not(:has(dialog[open])) [data-pc="' +
          id +
          '"]:visible',
      )
      .first();
  const click = async (id) => {
    await by(id).click();
  };
  const press = async (key) => page.keyboard.press(key);
  const end = async () => {
    await browser.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
  };
  return { page, browser, by, click, press, shot, errors, requests, end };
}
