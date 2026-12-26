// Remote Chromium, with the Patch build on the runner's loopback server.
// Exercise the host API without sending test sessions to a live dashboard.
import { strict as assert } from 'node:assert';
import { start, shot } from './runner.mjs';

const run = await start();
const seen = [];
const errors = [];
const init = (privacy) => {
  window.testEvents = [];
  window.testSounds = [];
  if (privacy === 'dnt') Object.defineProperty(navigator, 'doNotTrack', { value: '1' });
  if (privacy === 'gpc') Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
  const Audio = window.Audio;
  window.Audio = class extends Audio {
    constructor(...params) {
      super(...params);
      window.testSounds.push(this);
    }
  };
  window.cues = 0;
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.duration > 0) window.cues++;
    return start.apply(this, args);
  };
  window.patch = Object.assign(new EventTarget(), {
    quality: 'high',
    track: (key, props) => window.testEvents.push({ key, props }),
  });
};
async function open(privacy, mobile) {
  const p = await run.browser.newPage({
    viewport: mobile ? { width: 390, height: 793 } : { width: 1366, height: 768 },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2.75 : 1,
    locale: 'en-US',
  });
  p.setDefaultTimeout(25000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180));
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  await p.route('**/*', (route) => {
    const url = route.request().url();
    if (!url.startsWith(run.url)) {
      errors.push('Non-local request ' + new URL(url).host);
      return route.abort();
    }
    seen.push(url);
    return route.continue();
  });
  await p.addInitScript(init, privacy);
  await p.goto(run.url);
  await p.locator('.primary.trail-start').waitFor();
  return p;
}
async function quality(p, level, cap) {
  await p.evaluate((quality) => {
    window.patch.quality = quality;
    window.patch.dispatchEvent(new Event('qualitychange'));
  }, level);
  await p.locator('#k-world[data-quality=' + level + ']').waitFor();
  const info = await p.locator('#k-world').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      width: canvas.width,
      css: canvas.clientWidth,
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : canvas.dataset.renderer,
    };
  });
  console.log('Quality', level, info);
  assert.ok(info.width <= info.css * cap + 1);
  if (process.env.HARDWARE) assert.doesNotMatch(info.renderer, /SwiftShader|software|llvmpipe/);
}
try {
  assert.equal(new URL(run.url).hostname, '127.0.0.1');
  const p = await open('none', false);
  assert.equal(seen.filter((n) => /\.mp3|\.wav/.test(n)).length, 0);
  await quality(p, 'high', 1.6);
  await p.keyboard.press('Enter');
  await p.locator('.walking').waitFor();
  await quality(p, 'medium', 1);
  await quality(p, 'low', 0.75);
  await p.keyboard.press('g');
  await p.locator('.k-bells').filter({ hasText: '1/3' }).waitFor();
  await p.waitForFunction(() => window.testSounds.some((a) => a.currentTime > 0 && !a.paused));
  await p.waitForFunction(() => window.cues >= 2);
  await shot(p, 'low-lamb');
  await p.waitForFunction(() => window.testEvents.some((e) => e.key === 'katun_performance_sample'));
  const events = await p.evaluate(() => window.testEvents);
  console.log('Five-second sample', events.find((e) => e.key === 'katun_performance_sample').props);
  assert.ok(events.find((e) => e.key === 'katun_performance_sample').props.play_ms >= 5000);
  assert.equal(new Set(events.map((e) => e.key)).size, events.length);
  assert.equal(events.find((e) => e.key === 'katun_first_action').props.action, 'follow');
  assert.equal(events.find((e) => e.key === 'katun_first_lamb').props.quality, 'low');
  await p.locator('[data-pc=pause]').click();
  await p.locator('dialog [data-pc=home]').click();
  await p.reload();
  await p.locator('.primary[data-pc=begin]').filter({ hasText: 'Continue' }).click();
  await p.locator('.walking .k-bells').filter({ hasText: '1/3' }).waitFor();
  assert.equal(await p.evaluate(() => window.testEvents.some((e) => e.key === 'katun_first_lamb')), false);
  await p.keyboard.press('v');
  await p.locator('[data-mode=farm]').waitFor();
  assert.equal(await p.locator('.k-side').isVisible(), true);
  await p.close();
  for (const mode of ['dnt', 'gpc']) {
    const touch = await open(mode, true);
    await touch.locator('.farm-start').tap();
    await touch.locator('[data-mode=farm]').waitFor();
    await quality(touch, 'low', 0.75);
    await touch.locator('.k-onward').tap();
    await touch.locator('.k-side').waitFor();
    assert.deepEqual(await touch.evaluate(() => window.testEvents), []);
    await touch.close();
  }
  assert.deepEqual(errors, []);
  console.log('Graphics, soundtrack playback, decoded cues, keyboard, touch, continue and opt-outs passed');
} finally {
  await run.close();
}
