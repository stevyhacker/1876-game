import { start, shot } from './runner.mjs';
import { strict as assert } from 'node:assert';
// Exercise continuous touch motion with Chromium's headless device emulator.
const run = await start();
try {
  const p = await run.fresh(393, 852, { hasTouch: true, isMobile: true });
  const device = await p.context().newCDPSession(p);
  const fingers = async (type, points) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })),
    });
  const fingerUp = () => fingers('touchEnd', []);
  const tap = async (selector) => p.locator(selector).tap();
  await tap('.trail-start');
  await p.locator('.walking .k-stick').waitFor();
  const stick = await p.locator('.k-stick').boundingBox();
  const x = stick.x + stick.width * 0.5,
    y = stick.y + stick.height * 0.5;
  const route = p.locator('.k-bells');
  const before = await route.innerText();
  await fingers('touchStart', [[x, y]]);
  await fingers('touchMove', [[x, y - stick.height * 0.79]]);
  await p.waitForFunction((label) => document.querySelector('.k-bells').innerText !== label, before);
  await shot(p, 'touch-run');
  await fingerUp();
  console.log('Moved using stick', before, await route.innerText());
  await tap('.k-leap');
  await shot(p, 'touch-jump');
  if ((await route.innerText()).includes('0/3')) await route.tap();
  await p.waitForFunction(() => document.querySelector('.k-bells').innerText.includes('1/3'), null, {
    timeout: 45000,
  });
  await p.setViewportSize({ width: 852, height: 393 });
  await p.locator('.walking .k-stick').waitFor();
  await shot(p, 'touch-landscape');
  await tap('.k-switch');
  await p.locator('.k-view[data-mode=farm]').waitFor();
  const zoom = p.locator('[data-pc=fit]');
  const old = await zoom.innerText();
  await fingers('touchStart', [
    [355, 160],
    [457, 160],
  ]);
  for (let i = 1; i <= 6; i++)
    await fingers('touchMove', [
      [355 - 15 * i, 160],
      [457 + 15 * i, 160],
    ]);
  await fingerUp();
  await p.waitForFunction((old) => document.querySelector('[data-pc=fit]').innerText !== old, old);
  const scaled = await zoom.innerText();
  console.log('Farm pinch', old, scaled);
  assert.ok(parseInt(scaled) > parseInt(old));
  await shot(p, 'touch-zoom');
  await zoom.tap();
  await p.setViewportSize({ width: 393, height: 852 });
  await p.waitForFunction(() => document.querySelector('[data-pc=fit]').innerText === '100%');
  await shot(p, 'touch-fitted');
  console.log('Portrait walk, jump, rescue, landscape, pinch and farm fit passed');
} finally {
  await run.close();
}
