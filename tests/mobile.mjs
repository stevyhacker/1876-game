// Touch behavior and layout on small, notched and rotating screens.
// Run on a remote Linux/CI runner, after the offline build.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

if (process.platform === 'darwin' && !process.env.CI)
  throw Error('Use hosted CI or a remote runner for browser tests.');
const name = process.env.ENGINE ?? 'chrome';
const engine = { chrome: chromium, chromium, webkit }[name];
const browser = await engine.launch(name === 'chrome' ? { channel: 'chrome' } : {});
const url = pathToFileURL(resolve('dist/index.html')).href;
await mkdir('.artifacts', { recursive: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url());
});
page.setDefaultTimeout(4500);
const action = async (name) =>
  page
    .locator('[data-action="' + name + '"]:visible')
    .first()
    .tap();
const shot = async (mode) =>
  page.screenshot({ path: '.artifacts/' + name + '-mobile-' + mode + '.png', scale: 'css' });
const progress = () => page.locator('.route-line').getAttribute('style');
const shape = async (width, height, top = 0, right = 0, bottom = 0, left = right) => {
  await page.setViewportSize({ width, height });
  await page.evaluate(
    ([top, right, bottom, left]) => {
      for (const [side, n] of Object.entries({ top, right, bottom, left }))
        document.documentElement.style.setProperty('--safe-' + side, n + 'px');
    },
    [top, right, bottom, left],
  );
  await page.waitForFunction(
    ([w, h]) => Math.abs(innerWidth - w) < 1 && Math.abs(innerHeight - h) < 1,
    [width, height],
  );
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  // The actionable area of each control must fit inside the usable viewport.
  const problems = await page.evaluate(
    ([t, r, b, l]) => {
      const found = [];
      const buttons = document.querySelector('dialog[open]') ? [] : [...document.querySelectorAll('button')];
      const active = buttons.filter((el) => el.getBoundingClientRect().width > 0);
      for (const el of active) {
        const rect = el.getBoundingClientRect();
        if (
          rect.left < l - 1 ||
          rect.right > innerWidth - r + 1 ||
          rect.bottom > innerHeight - b + 1 ||
          rect.top < t - 1
        )
          found.push(
            'Bounds ' +
              (el.dataset.action ?? el.dataset.move) +
              ' ' +
              [rect.x, rect.y, rect.width, rect.height].map(Math.round).join(' '),
          );
        if (Math.min(rect.width, rect.height) < 39) found.push('Small target ' + el.outerHTML.slice(0, 50));
        for (const next of active.slice(active.indexOf(el) + 1)) {
          const o = next.getBoundingClientRect();
          if (
            Math.min(o.right, rect.right) - Math.max(o.left, rect.left) > 1 &&
            Math.min(o.bottom, rect.bottom) - Math.max(o.top, rect.top) > 1
          )
            found.push('Overlap ' + el.outerHTML.slice(0, 48) + ' ' + next.outerHTML.slice(0, 48));
        }
      }
      return found;
    },
    [top, right, bottom, left],
  );
  assert.deepEqual(problems, [], name + ' ' + width + 'x' + height + ' ' + JSON.stringify(problems));
};
const layouts = [
  [390, 844, 47, 0, 34],
  [320, 568],
  [360, 640, 24],
  [568, 320],
  [844, 390, 0, 47, 21],
  [932, 430, 0, 59, 21],
  [768, 1024, 24, 0, 20],
  [1024, 768, 24, 0, 20],
  [390, 844, 47, 0, 34],
];
try {
  // Measure sound in the browser's own graph, with no microphone or audio capture.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination, ...args) {
      if (destination instanceof AudioDestinationNode) {
        const meter = this.context.createAnalyser();
        connect.call(this, meter);
        window.peak = () => {
          const a = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(a);
          return Math.max(...a.map(Math.abs));
        };
      }
      return connect.call(this, destination, ...args);
    };
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.motes').isVisible(), false);
  for (const layout of layouts) await shape(...layout);
  await action('history');
  for (let i = 0; i < 5; i++) await action('page-next');
  assert.match(await page.locator('.story').innerText(), /Grahovcu/);
  await action('page-next');
  assert.match(await page.locator('#panel-title').innerText(), /Grahova/);
  await action('close');
  await page.waitForFunction(() => window.peak?.() > 0.003);
  await action('sound');
  await page.waitForTimeout(490);
  assert.ok((await page.evaluate(() => window.peak())) < 0.0002);
  await action('sound');
  await page.waitForFunction(() => window.peak?.() > 0.003);
  console.log(name, 'Layout, history, sound and mute OK');
  await shape(568, 320);
  await action('help');
  const sheet = page.locator('.sheet');
  const overflow = await sheet.evaluate((e) => ({
    x: e.scrollWidth - e.clientWidth,
    y: e.scrollHeight - e.clientHeight,
  }));
  assert.ok(overflow.x <= 2, 'unexpected side scroll ' + JSON.stringify(overflow));
  if (overflow.y > 10 && engine === chromium) {
    const session = await page.context().newCDPSession(page);
    const send = (type, y) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 288, y }] : [] });
    await send('touchStart', 248);
    for (let i = 0; i < 10; i++) await send('touchMove', 230 - i * 19);
    await send('touchEnd');
    await page.waitForFunction(() => document.querySelector('.sheet').scrollTop > 0);
    await session.detach();
  }
  await page.locator('.sheet .primary').tap();
  await action('play');
  for (const layout of layouts) await shape(...layout);
  await action('pause');
  const stop = await progress();
  await shape(844, 390, 0, 47, 21);
  await page.waitForTimeout(175);
  assert.equal(await progress(), stop);
  await action('resume');
  await page.waitForTimeout(200);
  assert.notEqual(await progress(), stop);
  await page.keyboard.press('p');
  await action('restart');
  await shape(390, 844, 47, 0, 34);
  await page.touchscreen.tap(125, 374);
  await page.locator('.jump.pressed').waitFor();
  await page.touchscreen.tap(307, 411);
  await page.locator('.attack.pressed').waitFor();
  await page.locator('.jump.pressed').waitFor({ state: 'hidden' });
  await page.locator('.move.dash').tap();
  await page.locator('.move.dash.pressed').waitFor();
  if (engine === chromium) {
    await page.locator('.move.dash.pressed').waitFor({ state: 'hidden' });
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: 66, y: 572, id: 1 },
        { x: 308, y: 562, id: 2 },
      ],
    });
    await page.waitForFunction(() => document.querySelectorAll('.move.pressed').length === 2);
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await session.detach();
    await page.waitForFunction(() => document.querySelectorAll('.move.pressed').length === 0);
  }
  await action('pause');
  await action('menu');
  if (await page.locator('[data-action="fullscreen"]').isVisible()) {
    await action('fullscreen');
    await page.waitForFunction(
      () => !!document.fullscreenElement || document.querySelector('[data-action="fullscreen"]').hidden,
    );
    if (await page.evaluate(() => !!document.fullscreenElement)) {
      await action('fullscreen');
      await page.waitForFunction(() => !document.fullscreenElement);
    }
  }
  console.log(name, 'Touch, rotating mid-run, pause, resume and screen controls OK');
  for (const [completed, title] of [
    [1, 'Bišina'],
    [2, 'Vrbica'],
    [3, 'Vučji do'],
  ]) {
    await page.evaluate((n) => {
      localStorage.setItem('vucji-do:1', JSON.stringify({ sound: false, lines: Array(n).fill({ stars: 1 }) }));
    }, completed);
    await page.reload();
    assert.match(await page.locator('.start').innerText(), /Nastavi/i);
    await action('play');
    assert.ok((await page.locator('#location').textContent()).includes(title));
    assert.ok(await page.locator('#mission').isVisible());
    await page.locator('#prompt:not(.ready):visible').waitFor({ timeout: 8000 });
    assert.match(await page.locator('#prompt').innerText(), /Sačekaj zlatni znak/i);
    assert.ok(await page.locator('#mission').isHidden());
    assert.equal(await page.locator('.move.primed').count(), 0);
    await page.locator('.move.primed').waitFor({ timeout: 8000 });
    assert.ok(await page.locator('#prompt.ready').isVisible());
    assert.ok(await page.locator('#mission').isHidden());
    await page.locator('.move.primed').tap();
    await page.locator('#prompt').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.getElementById('score').textContent !== '0');
    assert.equal(await page.locator('.hearts .empty').count(), 0);
    await action('pause');
    await action('menu');
  }
  console.log(name, 'All later chapters resume without overlapping the first cue');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Disabled storage', 'SecurityError');
      },
    });
    Object.defineProperty(window, 'AudioContext', { value: undefined });
    // Deliver one frame per two refresh cycles for the low-power scenario.
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => request(() => request(callback));
  });
  await page.reload();
  await action('campaign');
  assert.match(await page.locator('.summary').innerText(), /dok je igra otvorena/);
  await action('stage-0');
  await page.locator('#game').waitFor();
  const before = await page.locator('.move.attack').boundingBox();
  await page.waitForFunction(() => document.querySelector('#playfield').width < innerWidth * 1.85);
  assert.deepEqual(await page.locator('.move.attack').boundingBox(), before);
  // Dispatch the browser events in order without backgrounding the test process.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.locator('dialog[data-panel="pause"][open]').waitFor();
  const hiddenProgress = await progress();
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(220);
  assert.equal(await progress(), hiddenProgress);
  await action('resume');
  await page.waitForTimeout(220);
  assert.notEqual(await progress(), hiddenProgress);
  await action('pause');
  await action('menu');
  assert.deepEqual(errors, []);
  console.log(name, 'Unavailable audio, denied storage, reduced frame rate and visibility events OK');
  if (engine === chromium) {
    // A tap lands before 800 ms. A held jump should still be airborne, even if
    // another input mapped to the same action has already been released.
    const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
    await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await p.clock.pauseAt(new Date('2026-01-01T00:00:05Z'));
    await p.goto(url);
    await p.locator('[data-action="play"]:visible').first().evaluate((button) => button.click());
    await p.clock.runFor(160);
    await p.keyboard.down('w');
    await p.keyboard.press('ArrowUp');
    await p.touchscreen.tap(60, 410);
    await p.clock.runFor(800);
    assert.ok(await p.locator('.jump.pressed').isVisible());
    await p.keyboard.up('w');
    await p.clock.runFor(180);
    assert.ok(await p.locator('.jump.pressed').isHidden());
    await p.close();
    console.log(name, 'Mixed touch and keyboard jump holds OK');
  }
} catch (err) {
  console.error(name, err, errors);
  await shot('failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
