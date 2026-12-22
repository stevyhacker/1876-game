import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const [file = 'diorama/dist/junak/index.html', sku = 'junak', width = 1600, height = 900] =
  process.argv.slice(2);
const win = process.platform === 'win32';
const browser = await chromium.launch({
  channel: win ? 'msedge' : undefined,
  headless: true,
  args: win ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  await mkdir('proof', { recursive: true });
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, locale: 'sr-Latn-ME' });
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800));
  });
  await page.addInitScript(() => {
    let t = 0;
    window.samples = [];
    window.choices = 0;
    // Exercise combat through the same first-choice controls as the player.
    if (location.protocol === 'file:')
      setInterval(() => {
        const available = document.querySelector('[data-pc="card:0"]');
        if (available?.getBoundingClientRect().width) {
          available.click();
          window.choices++;
        }
      }, 111);
    function frame(now) {
      if (t) window.samples.push(now - t);
      t = now;
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  });
  const click = async (id) =>
    page
      .locator('[data-pc="' + id + '"]')
      .first()
      .click({ timeout: 20000 });
  async function check(tag, duration = 2800) {
    await page.evaluate(() => (window.samples.length = 0));
    await page.waitForTimeout(duration);
    const x = await page.evaluate(() => {
      const canvas = document.querySelector('.d-stage'),
        gl = canvas.getContext('webgl2'),
        ext = gl.getExtension('WEBGL_debug_renderer_info');
      let list = window.samples;
      const frames = list.length,
        mean = list.reduce((a, b) => a + b, 0) / frames;
      list = list.sort((a, b) => a - b);
      return {
        frames,
        choices: window.choices,
        avgFPS: Math.round(1000 / mean),
        p95: list[Math.floor(0.95 * frames)],
        size: [canvas.width, canvas.height],
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '',
        state: document.body.innerText.slice(0, 72),
      };
    });
    console.log(tag, x);
    await page.screenshot({ path: 'proof/' + sku + '-' + tag + '.jpg', quality: 96, type: 'jpeg' });
    assert.ok(x.frames > 0);
  }
  await page.goto(pathToFileURL(file).href);
  if (await page.locator('#enable-3d').isVisible()) await page.locator('#enable-3d').click();
  await check('title', 1700);
  if (sku === 'junak') {
    await click('practice');
    await page.waitForTimeout(720);
    await check('quiet');
    await page.keyboard.down('a');
    await page.keyboard.down('w');
    await page.keyboard.press('Space');
    await page.waitForTimeout(1380);
    await page.keyboard.up('w');
    await page.waitForTimeout(509);
    await page.keyboard.up('a');
    await page.mouse.move(+width * 0.18, +height * 0.31);
    await page.mouse.click(+width * 0.18, +height * 0.31);
    // Continue pressing physical combat keys while recording frame intervals.
    await page.evaluate(() => {
      const keys = [
        'KeyL',
        'KeyJ',
        'KeyJ',
        'KeyK',
        'KeyJ',
        'KeyJ',
        'KeyL',
        'KeyJ',
        'KeyK',
        'KeyJ',
        'KeyE',
        'KeyJ',
      ];
      let n = 0;
      window.sequence = setInterval(() => {
        if (document.querySelector('dialog[open]') || !document.querySelector('#j-curtain[hidden]')) return;
        const code = keys[n++ % keys.length];
        for (const name of ['keydown', 'keyup'])
          window.dispatchEvent(new KeyboardEvent(name, { code, bubbles: true }));
      }, 418);
    });
    await check('battle', 1630);
    await page.keyboard.press('k');
    // Continue around the forge, through the choke point and into the
    // formation at the first objective. Record actual troops on screen.
    if (await page.locator('#j-brief').isVisible()) {
      await page.keyboard.press('m');
      await click('navigate');
      await page.waitForTimeout(660);
      await check('skirmish', 1850);
      await check('duel', 2730);
      await page.evaluate(() => clearInterval(window.sequence));
    }
  } else {
    await click('campaign');
    await click('launch:story');
    await page.mouse.move(+width * 0.9, +height * 0.6);
    await check('plan', 2200);
    await click('pad:0');
    await click('build:0');
    await click('pad:3');
    await click('build:1');
    await page.keyboard.press('Escape');
    if (await page.locator('[data-pc=home]').isVisible()) await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    await page.keyboard.press('f');
    await page.mouse.move(+width * 0.91, +height * 0.24);
    await check('battle', 4200);
    await page.mouse.move(+width * 0.18, +height * 0.43);
    for (let n = 0; n < 6; n++) await page.mouse.wheel(0, -325);
    await page.mouse.move(+width * 0.83, +height * 0.64);
    await check('zoom', 1950);
  }
} finally {
  console.log('errors', errors);
  await browser.close();
  assert.deepEqual(errors, []);
}
