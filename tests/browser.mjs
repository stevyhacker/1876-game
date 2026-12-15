// Run on a remote or hosted runner against the actual single-file build.
// Input is driven entirely by visible cues. No hooks into the game state.
import { chromium, firefox, webkit } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

if (process.platform === 'darwin' && !process.env.CI)
  throw Error('Use hosted CI or a remote runner for browser tests.');
const name = process.env.ENGINE ?? 'chrome';
const engine = { chrome: chromium, chromium, firefox, webkit }[name];
const shape = process.env.SIZE ?? (name === 'firefox' ? '1280x720' : '393x852');
const [width, height] = shape.split('x').map(Number);
const touch = name !== 'firefox' && width < 1100;
const base = '.artifacts/' + name + '-' + shape;
await mkdir('.artifacts', { recursive: true });
const browser = await engine.launch(name === 'chrome' ? { channel: 'chrome' } : {});
const url = pathToFileURL(resolve('dist/index.html')).href;
const page = await browser.newPage({
  viewport: { width, height },
  hasTouch: touch,
  isMobile: touch,
  deviceScaleFactor: Number(process.env.DPR ?? '1'),
});
const errors = [];
page.on('pageerror', (err) => {
  errors.push(String(err));
  console.log('Page error', err);
});
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('request', (req) => {
  if (/^https?:/.test(req.url())) errors.push('Unexpected external request');
});
page.setDefaultTimeout(8000);
const hit = async (locator) => (touch ? locator.tap() : locator.click());
const action = async (name) => hit(page.locator('button[data-action="' + name + '"]:visible').first());
const shot = async (label) => page.screenshot({ path: base + '-' + label + '.png', timeout: 5000 });
const dialog = page.locator('dialog[open]');
const progress = async () => page.locator('.route-line').getAttribute('style');
const left = async () => page.locator('.hearts .icon:not(.empty)').count();
const profiles = [];
const report = (msg) => console.log(name, shape, msg);
const checkPage = async () => {
  const bad = await page.evaluate(() =>
    Array.from(document.querySelectorAll('button')).flatMap((el) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || el.closest('dialog')) return [];
      return rect.x < -0.5 || rect.y < -0.5 || rect.right > innerWidth + 0.5 || rect.bottom > innerHeight + 0.5
        ? [el.outerHTML.slice(0, 75)]
        : [];
    }),
  );
  assert.deepEqual(bad, []);
};
const frameStart = async () =>
  page.evaluate(() => {
    const log = (window.frameLog = []);
    let prev = 0;
    const tick = (time) => {
      if (window.frameLog !== log) return;
      if (prev && time > prev) log.push(time - prev);
      prev = time;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
const frameStop = async () =>
  page.evaluate(() => {
    const log = window.frameLog;
    window.frameLog = null;
    const avg = log.reduce((a, b) => a + b, 0) / log.length;
    log.sort((a, b) => a - b);
    return {
      frames: log.length,
      fps: Math.round(1000 / avg),
      p95: +log[Math.floor(log.length * 0.95)]?.toFixed(2),
      density: +(document.getElementById('playfield').width / innerWidth).toFixed(2),
    };
  });

try {
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(710);
  await checkPage();
  await shot('cover');
  await action('sound');
  assert.equal(await page.locator('.tools [data-action="sound"]').getAttribute('aria-pressed'), 'false');
  await page.reload();
  await page.locator('[data-action="play"]').waitFor();
  assert.equal(await page.locator('.tools [data-action="sound"]').getAttribute('aria-pressed'), 'false');
  await action('sound');
  await action('campaign');
  assert.equal(await dialog.locator('.chapter:disabled').count(), 3);
  await action('close');
  await action('history');
  for (let i = 0; i < 4; i++) await action('page-next');
  assert.match(await dialog.textContent(), /Nošnja i barjak/);
  await action('page-prev');
  assert.match(await dialog.textContent(), /28\. jul 1876/);
  await action('page-prev');
  assert.match(await dialog.textContent(), /Glas Crnogorca/);
  assert.equal(await dialog.locator('a[href*="dlib.me"]').count(), 1);
  await action('close');
  await action('help');
  await action('close');
  await action('play');
  await page.waitForTimeout(550);
  await checkPage();
  await action('pause');
  const stopped = await progress();
  await action('help');
  await action('close');
  assert.match(await dialog.textContent(), /Pauza/);
  await action('sound');
  await action('sound');
  assert.equal(await progress(), stopped);
  await action('resume');
  await page.waitForTimeout(245);
  assert.notEqual(await progress(), stopped);
  await action('pause');
  await action('restart');
  if (process.env.FAIL_RETRY) {
    await dialog.waitFor({ timeout: 32000 });
    assert.equal(await left(), 0);
    await page.waitForTimeout(250);
    await shot('lost');
    await action('restart');
    assert.equal(await left(), 4);
  }
  report('Menu, local save, notes, pause and restart OK');
  const levels = process.env.REPLAY ? 8 : 4;
  for (let step = 0; step < levels; step++) {
    const i = step % 4;
    const mode = step >= 4 ? 'heroic-' : '';
    await frameStart();
    const inputs = [];
    const start = Date.now();
    let duelSeen = false;
    await page.waitForTimeout(1120);
    await shot(mode + 'stage-' + (i + 1));
    await checkPage();
    while (Date.now() - start < 125000) {
      const signal = await page.waitForFunction(
        () => {
          if (document.querySelector('dialog[open]')) return 'end';
          const btn = document.querySelector('button.move.primed');
          if (!btn) return false;
          const rect = btn.getBoundingClientRect();
          return {
            x: rect.x + rect.width / 2,
            y: rect.y + rect.height / 2,
            move: btn.dataset.move,
            duel: !document.querySelector('#duel').hidden,
          };
        },
        undefined,
        { timeout: 12000 },
      );
      const info = await signal.jsonValue();
      await signal.dispose();
      if (info === 'end') break;
      if (info.duel && !duelSeen) {
        duelSeen = true;
        await shot(mode + 'duel-' + (i + 1));
      }
      const delay = Number(process.env.REACTION ?? 100);
      if (delay) await page.waitForTimeout(delay);
      if (touch) await page.touchscreen.tap(info.x, info.y);
      else await page.keyboard.press({ attack: 'j', dash: 'Shift', jump: 'Space' }[info.move]);
      inputs.push(info.move[0]);
      await page.waitForFunction(() => !document.querySelector('.move.primed'), undefined, { timeout: 2200 });
    }
    profiles.push(await frameStop());
    await dialog.waitFor();
    await page.waitForTimeout(665);
    await shot(mode + 'result-' + (i + 1));
    const result = await dialog.innerText();
    report({
      stage: i + 1,
      inputs: inputs.join(''),
      hearts: await left(),
      result: result.replaceAll('\n', ' ').slice(0, 110),
      render: profiles.at(-1),
    });
    assert.ok(result.includes(i === 3 ? 'Pobjeda na Vučjem dolu' : 'Poglavlje završeno'), result);
    assert.equal(await dialog.locator('.stars .lit').count(), 3);
    assert.equal(await left(), step >= 4 ? 2 : 4);
    if (step === 0 || step === 3) {
      await action('note');
      assert.match(await dialog.locator('#panel-title').innerText(), step === 0 ? /Grahova/ : /Vučji do/);
      await action('page-next');
      await action('close');
      assert.equal(await dialog.innerText(), result);
    }
    if (step === levels - 1) break;
    if (step === 3) {
      await action('campaign');
      await action('heroic');
      assert.equal(await dialog.locator('.stars .lit').count(), 0);
      await action('stage-0');
    } else if (step === 0) {
      await action('menu');
      await page.reload();
      await page.locator('.start').waitFor();
      assert.match(await page.locator('.start').innerText(), /NASTAVI/i);
      await action('play');
    } else await action('next');
  }
  await action('menu');
  await page.reload();
  await action('campaign');
  assert.equal(await dialog.locator('.stars .lit').count(), 12);
  await page.waitForTimeout(270);
  await shot('ledger');
  await action('heroic');
  assert.equal(await dialog.locator('.stars .lit').count(), levels === 8 ? 12 : 0);
  await action('normal');
  await action('stage-0');
  assert.equal(await left(), 4);
  await action('pause');
  await action('menu');
  assert.deepEqual(errors, []);
  report('PASS');
} catch (error) {
  console.log(name, shape, 'failed', error, errors);
  await shot('failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
