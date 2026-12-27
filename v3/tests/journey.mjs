// Drive the public page with two fingers, in real time. Use only the visible
// distance, endurance and jump indicators, plus the authored course maps.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { course } from '../src/courses.ts';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote browser runner.');
const url = process.env.GAME_URL || new URL('../dist/index.html', import.meta.url).href;
const folder = fileURLToPath(new URL('../../.artifacts/v3-journey/', import.meta.url));
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
const p = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  viewport: { width: 390, height: 844 },
});
const events = await p.context().newCDPSession(p);
const tap = (action) =>
  p
    .locator('[data-action="' + action + '"]:visible')
    .first()
    .tap();
const snap = (name) => p.screenshot({ path: folder + name + '.png', scale: 'css' });
p.setDefaultTimeout(5400);
const errors = [];
p.on('pageerror', (e) => errors.push(String(e)));
const points = new Map();
let controls;
async function finger(k, pressed) {
  if (pressed === points.has(k)) return;
  if (pressed) {
    points.set(k, controls[k]);
    await events.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...points.values()] });
  } else {
    // CDP takes the point being lifted on touchEnd.
    await events.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [points.get(k)] });
    points.delete(k);
  }
  const { down, finished } = await p.evaluate(() => {
    const road = document.querySelector('.route-bar');
    return {
      down: [...document.querySelectorAll('[data-control].down')].map((el) => el.dataset.control).sort(),
      finished: road.getAttribute('aria-valuenow') === road.getAttribute('aria-valuemax'),
    };
  });
  if (!finished) assert.deepEqual(down, [...points.keys()].sort());
}
async function button(k) {
  await finger(k, true);
  await p.waitForTimeout(42);
  await finger(k, false);
}
async function ride(idx, trial = false) {
  const track = course(idx);
  assert.equal(await p.locator('.distance b').first().innerText(), track.name);
  const label = trial ? 'record' : 'track-' + idx;
  const start = Date.now();
  let lane = 0,
    jumps = 0,
    lastJump = -1,
    at = 0,
    shot = false;
  await p.waitForTimeout(345);
  await snap(label + '-start');
  // The viewport stays fixed during each race. Measure once per starting
  // grid so layout round trips cannot delay jumps on slower runners.
  controls = await p.locator('[data-control]').evaluateAll((els) =>
    Object.fromEntries(
      els.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        const key = el.dataset.control;
        return [key, { id: key === 'sprint' ? 1 : 2, x: x + width / 2, y: y + height / 2 }];
      }),
    ),
  );
  await finger('sprint', true);
  assert.match(await p.locator('[data-control="sprint"]').getAttribute('class'), /down/);
  const cadence = p.evaluate(
    () =>
      new Promise((resolve) => {
        const times = [];
        let t0 = performance.now(),
          prev = t0;
        function tick(t) {
          if (t > prev) times.push(t - prev);
          prev = t;
          if (t - t0 < 9000) return requestAnimationFrame(tick);
          times.sort((a, b) => a - b);
          resolve({
            fps: Math.round((1000 * times.length) / (t - t0)),
            p95: Math.round(times[Math.floor(0.95 * times.length)]),
          });
        }
        requestAnimationFrame(tick);
      }),
  );
  while (at < track.length) {
    assert.ok(Date.now() - start < 128000, 'Race timeout at ' + at);
    const state = await p.evaluate(() => ({
      at: +document.querySelector('.route-bar').getAttribute('aria-valuenow'),
      energy: +document.querySelector('.energy').getAttribute('aria-valuenow'),
      jump: document.querySelector('[data-control="jump"]').classList.contains('ready'),
      dialog: document.querySelector('dialog[open]')?.dataset.panel,
    }));
    if (state.dialog === 'results') break;
    assert.ok(!state.dialog, 'Unexpected panel ' + state.dialog);
    at = state.at;
    if (state.jump && at - lastJump > 18) {
      await p.waitForTimeout(135);
      await button('jump');
      jumps++;
      lastJump = at;
    }
    const shoe = track.shoes.find((s) => s.at >= at);
    if (shoe && shoe.at - at <= 32 && shoe.lane !== lane && at > 0) {
      const dir = Math.sign(shoe.lane - lane);
      await button(dir > 0 ? 'right' : 'left');
      lane += dir;
    }
    if (at > 2) await finger('sprint', state.energy > (points.has('sprint') ? 7 : 46) || track.length - at < 48);
    if (!shot && at > [98, 314, 47, 1075][idx]) {
      shot = true;
      await snap(label + '-riding');
    }
    await p.waitForTimeout(53);
  }
  await finger('sprint', false);
  await p.locator('dialog[open][data-panel="results"]').waitFor();
  await p.waitForTimeout(330);
  await snap(label + '-result');
  const place = parseInt(await p.locator('.finishers .you b').innerText());
  const time = await p.locator('.total-time strong').innerText();
  console.log(label, { place, time, jumps, elapsed: Math.round((Date.now() - start) / 1000), ...(await cadence) });
  if (!trial) assert.ok(place <= 3, 'Finish outside the podium');
  assert.ok(jumps > 0);
  assert.deepEqual(errors, []);
}
try {
  await p.goto(url);
  await tap('play');
  for (let i = 0; i < 4; i++) {
    if (i) await tap('next');
    await ride(i);
    if (i === 0) {
      await p.setViewportSize({ width: 844, height: 390 });
      await snap('wide-results');
    }
    if (i === 1) await p.setViewportSize({ width: 390, height: 844 });
  }
  await tap('home');
  await p.reload();
  await tap('tracks');
  assert.equal(await p.locator('.itinerary button:not(:disabled)').count(), 4);
  assert.equal(await p.locator('.itinerary .medal').count(), 4);
  assert.equal(await p.locator('.itinerary .pb').count(), 4);
  await p.waitForTimeout(290);
  await snap('unlocked');
  await tap('trial');
  await tap('course');
  assert.match(await p.locator('.caption').innerText(), /rekord/);
  await ride(0, true);
  await tap('full');
  assert.equal(await p.locator('[data-ui="rank"]').count(), 1);
  console.log('Four courses, medals, local records, solo replay and return to the pack verified.');
} finally {
  await browser.close();
}
