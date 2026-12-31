// Run on the remote browser runner after building Junak. Use --webgl to
// exercise the raised 3D pin as well as the low-power view.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { hostedAssets } from '../hosted.mjs';

const assets = hostedAssets();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
async function opening(webgl, target, x, y) {
  const touch = target === 'touch';
  const viewport = touch ? { width: 390, height: 810 }
    : webgl ? { width: 820, height: 490 } : { width: 1000, height: 620 };
  const p = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, locale: 'en-US' });
  p.setDefaultTimeout(webgl ? 90000 : 10000);
  p.on('pageerror', (error) => errors.push(error.message));
  // Serve only the built files. Record first actions in this tab, never on Patch.
  await p.route('**/*', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    const body = assets.get(name);
    return body ? route.fulfill({ body, contentType: name === 'index.html' ? 'text/html' : undefined })
      : route.abort();
  });
  await p.addInitScript((webgl) => {
    if (!webgl) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...args);
      };
    }
    window.patch = Object.assign(new EventTarget(), {
      track(name, data) {
        if (name === 'junak_first_action') window.firstAction = data.action;
        if (name === 'junak_first_strike') window.struck = true;
      },
    });
  }, webgl);
  await p.goto('https://game.test/index.html');
  if (await p.locator('#classic').isVisible()) await p.locator(webgl ? '#enable-3d' : '#classic').click();
  await p.locator('.p-byline').waitFor();
  await p.keyboard.press('Enter');
  await p.locator('#j-hud[data-cue="route"] .d-next').waitFor();
  assert.equal(await p.locator('html.accelerated').count(), Number(webgl));
  if (touch) await p.touchscreen.tap(x, y);
  else {
    await p.mouse.move(x, y);
    const cursor = await p.locator('#j-world').evaluate((el) => getComputedStyle(el).cursor);
    assert.equal(cursor, target === 'guard' ? 'crosshair' : 'pointer');
    await p.mouse.click(x, y);
  }
  await p.waitForFunction(() => window.firstAction);
  assert.equal(await p.evaluate(() => window.firstAction), target === 'guard' ? 'cut' : 'route');
  if (target !== 'guard') {
    await p.locator('#j-hud[data-cue="strike"]').waitFor();
    assert.equal(await p.evaluate(() => !!window.struck), false);
    const brief = p.locator('#j-brief b');
    for (let i = 0; i < 10 && !(await brief.innerText()).includes('1/3'); i++) {
      if (touch) await p.locator('[data-pc="cut:1"]').tap();
      else await p.keyboard.press('j');
      await p.waitForTimeout(350);
    }
    assert.match(await brief.innerText(), /1\/3/);
  }
  console.log(webgl ? '3D' : 'Classic', target, 'passed');
  await p.close();
}

try {
  // Screen positions are the rendered targets in the frozen opening frame.
  await opening(false, 'letter', 604, 152);
  await opening(false, 'ring', 640, 184);
  await opening(false, 'guard', 550, 182);
  if (process.argv.includes('--webgl')) {
    await opening(true, 'pin', 532, 120);
    await opening(true, 'guard', 470, 104);
    await opening(true, 'touch', 294, 222);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
