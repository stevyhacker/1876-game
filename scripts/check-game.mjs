// Browser automation belongs on the remote runner, never in the game bundle.
// Use an external animation clock for reproducible campaigns. No game state,
// save slots or application methods are read or edited by the test driver.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { fileURLToPath } from 'node:url';
export async function trial(id, test, settings = {}) {
  if (process.platform === 'darwin' && !process.env.CI)
    throw Error('Use a remote runner for browser checks.');
  const engine = process.env.ENGINE || 'chromium';
  const b = await { chromium, firefox, webkit }[engine].launch(
    engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
  );
  const url = process.env.GAME_URL || new URL('../' + id + '/dist/index.html', import.meta.url).href;
  const folder = fileURLToPath(new URL('../.artifacts/preview/' + id + '/', import.meta.url));
  await mkdir(folder, { recursive: true });
  const p = await b.newPage({
    hasTouch: true,
    isMobile: engine !== 'firefox',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    ...settings,
  });
  const errors = [];
  p.setDefaultTimeout(5500);
  p.on('pageerror', (e) => errors.push(e.stack || e.message));
  p.on('console', (e) => {
    if (e.type() === 'error' && !e.text().includes('favicon.ico')) errors.push(e.text());
  });
  await p.addInitScript(() => {
    let stamp = 1000,
      serial = 0;
    const nativeFrame = window.requestAnimationFrame.bind(window);
    const jobs = new Map();
    window.measureFrames = async (count) => {
      const frames = [];
      let previous = await new Promise(nativeFrame);
      for (let i = 0; i < count; i++) {
        const now = await new Promise(nativeFrame);
        const ms = now - previous;
        previous = now;
        if (document.querySelector('dialog[open]')) break;
        const callbacks = [...jobs.values()];
        jobs.clear();
        stamp += ms;
        for (const f of callbacks) f(stamp);
        if (ms > 0) frames.push(ms);
      }
      frames.sort((a, b) => a - b);
      return {
        frames: frames.length,
        median: frames[Math.floor(frames.length * 0.5)],
        p95: frames[Math.floor(frames.length * 0.95)],
      };
    };
    window.requestAnimationFrame = (f) => {
      jobs.set(++serial, f);
      return serial;
    };
    window.cancelAnimationFrame = (i) => jobs.delete(i);
    window.runFrames = (ms) => {
      const frame = (elapsed) => {
        stamp += elapsed;
        const callbacks = [...jobs.values()];
        jobs.clear();
        for (const f of callbacks) f(stamp);
      };
      frame(0);
      while (ms > 0) {
        const dt = Math.min(ms, 90);
        frame(dt);
        ms -= dt;
      }
    };
  });
  const advance = async (ms = 0) => {
    await p.evaluate((t) => window.runFrames(t), ms);
    assert.deepEqual(errors, []);
  };
  const shot = async (name) =>
    p.screenshot({ path: folder + engine + '-' + name + '.jpg', quality: 92, animations: 'disabled' });
  const el = (sel) => p.locator(sel).first();
  // A modal can repeat a command from the menu under it. The modal is
  // the final child of the stage and is the only interactive surface then.
  const btn = (a) => p.locator('[data-action="' + a + '"]:visible').last();
  const tap = async (a) => {
    await btn(a).tap();
    await advance();
  };
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(
      (size) => {
        const canvas = document.querySelector('#game:not([hidden]) .world, #cover:not([hidden]) .panorama');
        return (
          Math.abs(innerWidth - size[0]) < 2 &&
          Math.abs(innerHeight - size[1]) < 2 &&
          (!canvas || Math.abs(canvas.width / canvas.height - size[0] / size[1]) < 0.012)
        );
      },
      [width, height],
      { polling: 35 },
    );
    await advance();
  };
  const check = async (sel, margin = 2) => {
    const issues = await p.locator(sel).evaluateAll((elements, err) => {
      const problems = [];
      for (const e of elements) {
        const { left, top, right, bottom, width, height } = e.getBoundingClientRect();
        if (!width || !height) continue;
        const label =
          e.dataset.action ||
          e.getAttribute('aria-label') ||
          e.textContent?.trim().slice(0, 16) ||
          e.className;
        if (left < -err || top < -err || right > innerWidth + err || bottom > innerHeight + err)
          problems.push([label, 'bounds', left, top, right, bottom]);
        if (
          e instanceof HTMLButtonElement &&
          !e.disabled &&
          !e.contains(document.elementFromPoint(left + width / 2, top + height / 2))
        )
          problems.push([label, 'obstructed']);
      }
      return problems;
    }, margin);
    if (issues.length)
      throw Error(sel + ' ' + JSON.stringify(p.viewportSize()) + ' ' + JSON.stringify(issues.slice(0, 4)));
  };
  const load = async () => {
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    await advance();
    await el('#cover h1').waitFor();
  };
  try {
    await load();
    await test({ p, el, btn, tap, advance, resize, shot, check, load, engine });
    // Test an embedded/private browser that rejects access to local storage.
    await p.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Unavailable', 'SecurityError');
        },
      });
    });
    await load();
    assert.match(await btn('play').textContent(), /Igraj/);
    await tap('play');
    await advance(140);
    assert.match(await el('.notice').textContent(), /čuvanje|Čuvanje/);
    await tap('pause');
    await tap('home');
    assert.match(await btn('play').textContent(), /Nastavi/);
    await tap('play');
    await advance(320);
    assert.ok(await btn('pause').isVisible());
    assert.deepEqual(errors, []);
    console.log(id, engine, 'PASS');
  } catch (e) {
    console.error(errors.slice(0, 3));
    await shot('failure').catch(() => {});
    throw e;
  } finally {
    await b.close();
  }
}
