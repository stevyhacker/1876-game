import { start, shot } from './runner.mjs';
import { strict as assert } from 'node:assert';
// Exercise continuous touch motion with Chromium's headless device emulator.
const run = await start();
try {
  const p = await run.fresh(852, 393, { hasTouch: true, isMobile: true });
  p.setDefaultTimeout(35000);
  const device = await p.context().newCDPSession(p);
  const fingers = async (type, points) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })),
    });
  const fingerUp = () => fingers('touchEnd', []);
  const tap = async (selector) => p.locator(selector).tap();
  const center = async (selector) => {
    const r = await p.locator(selector).first().boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const swipe = async (from, to) => {
    await fingers('touchStart', [from]);
    await fingers('touchMove', [to]);
    await fingerUp();
  };
  // Walk toward the near edge of the hay meadow from a known spawn.
  // The lamb rescue radius can put Stana on either side of its action range.
  await tap('.trail-start');
  await p.locator('.walking .k-stick').waitFor();
  await p.touchscreen.tap(560, 231);
  const gather = p.locator('.k-near').filter({ hasText: 'Gather' });
  await gather.waitFor();
  const hay = p.locator('[data-stock=hay]');
  const key = await center('.k-stick'),
    interact = await center('.k-near');
  await fingers('touchStart', [key]);
  await fingers('touchStart', [key, interact]);
  await fingerUp();
  await tap('.k-switch');
  assert.ok(Number(await hay.innerText()) > 2, 'use the nearby action while holding the stick');
  console.log('Tap to walk and second-thumb gathering passed');
  await tap('[data-pc=pause]');
  await tap('dialog [data-pc=home]');
  await p.setViewportSize({ width: 393, height: 852 });
  await tap('.trail-start');
  await p.locator('.walking .k-stick').waitFor();
  const stick = await p.locator('.k-stick').boundingBox();
  const x = stick.x + stick.width * 0.5,
    y = stick.y + stick.height * 0.5;
  const route = p.locator('.k-bells');
  const held = p.locator('.k-stick.active');
  const leap = await center('.k-leap');
  const angle = () => route.locator('svg').evaluate((n) => n.style.transform);
  const original = await angle();
  await fingers('touchStart', [[x, y]]);
  await fingers('touchStart', [
    [x, y],
    [265, 372],
  ]);
  await fingers('touchMove', [
    [x, y],
    [183, 372],
  ]);
  await p.waitForFunction((o) => document.querySelector('.k-bells svg').style.transform !== o, original);
  assert.ok(await held.isVisible(), 'camera drag keeps stick active');
  await fingers('touchCancel', []);
  assert.equal(await held.count(), 0, 'cancel releases stick');
  const forward = [x, y - stick.height * 0.51];
  await fingers('touchStart', [forward]);
  await fingers('touchStart', [forward, leap]);
  await p.locator('.k-leap.airborne').waitFor();
  assert.ok(await p.locator('.k-stick.running').isVisible(), 'second finger jumps without dropping movement');
  await fingerUp();
  await p.locator('.k-leap.airborne').waitFor({ state: 'hidden' });
  await fingers('touchStart', [[x, y]]);
  await p.setViewportSize({ width: 852, height: 393 });
  await held.waitFor({ state: 'hidden' });
  await fingerUp();
  await p.setViewportSize({ width: 393, height: 852 });
  await p.locator('.k-stick').waitFor();
  await tap('.k-photo');
  assert.equal(await p.locator('.k-stick').isVisible(), false);
  await tap('.k-return');
  await tap('[data-pc=pause]');
  await tap('.k-pause [data-pc=help]');
  assert.equal(await p.locator('dialog kbd').count(), 0);
  assert.match(await p.locator('dialog').innerText(), /thumb/);
  await tap('dialog .p-title button');
  await tap('dialog .k-pause [data-pc=closeDesk]');
  console.log('Two-thumb camera and jump, cancellation, rotation, photo mode and touch help passed');
  const before = await route.innerText();
  await fingers('touchStart', [[x, y]]);
  await fingers('touchMove', [[x, y - stick.height * 0.79]]);
  await p.waitForFunction((label) => document.querySelector('.k-bells').innerText !== label, before);
  assert.ok(await p.locator('.k-stick.running').isVisible());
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
  const rate = p.locator('.k-rate');
  for (const expected of ['2×', '4×', '1×']) {
    await rate.tap();
    assert.equal(await rate.innerText(), expected);
  }
  const time = p.locator('[data-pc=clock]');
  await time.tap();
  assert.equal(await time.getAttribute('aria-pressed'), 'true');

  const home = '.k-plot[aria-label="Home"]';
  const initial = await center(home);
  const built = () => p.locator('.k-plot.built').count();
  const total = await built();
  const stock = () => p.locator('[data-stock=wood]').innerText().then(Number);
  const wood = await stock();
  const forest = await center('.k-plot[aria-label="Forest"] span');
  await tap('.k-more');
  await p.touchscreen.tap(...forest);
  assert.equal(await p.locator('.k-extra').isVisible(), false);
  assert.equal(await stock(), wood, 'closing More does not gather');
  await p.touchscreen.tap(...forest);
  assert.ok((await stock()) > wood, 'harvesting a resource icon');
  await swipe(initial, [initial[0] + 110, initial[1] + 30]);
  assert.equal(await p.locator('.k-cue').isVisible(), false, 'touch drag orbits over buildings');
  await zoom.tap();
  await p.waitForFunction(
    ({ home, initial }) => {
      const b = document.querySelector(home).getBoundingClientRect();
      return Math.hypot(b.x + b.width / 2 - initial[0], b.y + b.height / 2 - initial[1]) < 2;
    },
    { home, initial },
  );
  // A native compatibility click after a handled touch must not zoom twice.
  await tap('[data-pc=in]');
  await p.waitForFunction(() => document.querySelector('[data-pc=fit]').innerText === '124%');
  await swipe(await center('[data-pc=fit]'), [305, 480]);
  assert.equal(await zoom.innerText(), '124%', 'sliding away cancels reset');
  await tap('[data-pc=out]');
  await p.waitForFunction(() => document.querySelector('[data-pc=fit]').innerText === '100%');
  await tap(home);
  await tap('[data-pc=move]');
  await p.locator('.k-cue').waitFor();
  await tap('.cancel3');
  assert.equal(await built(), total, 'cancelling move keeps the home');
  await tap('.k-primary [data-pc=build]');
  await tap('[data-pc="plan:haystack"]');
  const r = await p.locator(home).boundingBox();
  const resources = await stock();
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height - r.width / 3);
  const confirm = p.locator('.k-place');
  await confirm.waitFor();
  assert.ok(await confirm.isDisabled(), 'occupied site rejected');
  await shot(p, 'touch-blocked');
  await tap('.k-snap');
  await p.locator('.k-cue [data-pc=suggest]').filter({ hasText: 'Auto place' }).waitFor();
  await swipe([185, 422], [113, 394]);
  await confirm.waitFor();
  for (const pos of [
    [108, 409],
    [278, 402],
    [206, 513],
    [158, 351],
  ]) {
    if (await confirm.isEnabled()) break;
    await p.touchscreen.tap(...pos);
  }
  assert.ok(await confirm.isEnabled(), 'finding an open clearing');
  assert.equal(await stock(), resources, 'preview does not spend anything');
  assert.equal(await built(), total);
  await shot(p, 'touch-preview');
  await confirm.tap();
  await p.locator('.k-cue').waitFor({ state: 'hidden' });
  await p.waitForFunction((n) => document.querySelectorAll('.k-plot.built').length === n, total + 1);
  assert.ok((await stock()) < resources);
  console.log(
    'Time, tray dismissal, harvesting, safe drag, move cancellation, blocked and confirmed builds passed',
  );
} finally {
  await run.close();
}
