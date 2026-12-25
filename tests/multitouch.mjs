// Run after play:build and mobile:build on a remote Chromium runner.
// Browser-generated pointer/click behavior matters here. Dispatching synthetic
// pointer events would miss the lack of a click for the second contact.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a remote browser runner.');
const engine = process.env.ENGINE ?? 'chrome';
assert.ok(['chrome', 'chromium'].includes(engine), 'Multi-touch emulation requires Chromium or Chrome.');
const browser = await chromium.launch(engine === 'chrome' ? { channel: 'chrome' } : {});
const games = [
  ['dist', '[data-move="jump"]'],
  ['v3/dist', '[data-control="sprint"]'],
  ['v5/dist', '.stick'],
  ['mobile/dist/junak', '.stick'],
];
async function play(dir, control, width, height, single = false) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, offline: true });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const session = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const action = (name) => p.locator(`[data-action="${name}"]:visible`).first();
  const point = async (target, id) => {
    const { x, y, width, height } = await target.boundingBox();
    return { x: Math.round(x + width / 2), y: Math.round(y + height / 2), id };
  };
  try {
    const mobile = dir === 'mobile/dist/junak';
    if (control === '.stick')
      await p.addInitScript((mobile) => {
        window.dashes = 0;
        window.pulses = 0;
        if (mobile)
          window.Native1876 = {
            postMessage(raw) {
              const message = JSON.parse(raw);
              if (message.type === 'haptic' && message.value === 'soft') window.pulses++;
            },
          };
        document.addEventListener('click', (e) => {
          if (e.target.closest('[data-action="dash"]')) window.dashes++;
        });
      }, mobile);
    await p.goto(new URL('../' + dir + '/index.html', import.meta.url).href);
    await action('play').tap();
    const first = p.locator(control);
    await first.waitFor();
    const checkDash = async () => {
      assert.equal(await p.evaluate(() => window.dashes), 1, 'one action per press');
      if (mobile) assert.equal(await p.evaluate(() => window.pulses), 1, 'one haptic per press');
    };
    if (mobile) await p.evaluate(() => { window.pulses = 0; });
    if (single) {
      // Use a fresh profile. Reloading a paused game also restores its cooldown.
      const dash = await point(action('dash'), 1);
      assert.equal(await action('dash').getAttribute('aria-disabled'), 'false');
      await touch('touchStart', dash);
      await p.locator('.ability.dash[aria-disabled="true"]').waitFor();
      await touch('touchEnd', dash);
      await checkDash();
      await touch('touchStart', dash);
      await touch('touchEnd', dash);
      await checkDash();
      assert.deepEqual(errors, []);
      console.log('Immediate single press OK', dir);
      return;
    }
    const held = await point(first, 1);
    const second = async (target, during) => {
      const other = await point(target, 2);
      await touch('touchStart', held, other);
      if (during) await during();
      // CDP takes the contact to lift, not the one staying on the screen.
      await touch('touchEnd', other);
    };
    await touch('touchStart', held);
    if (control === '.stick') {
      held.x += 38;
      await touch('touchMove', held);
      assert.equal(await action('dash').getAttribute('aria-disabled'), 'false');
      await second(action('dash'), () => p.locator('.ability.dash[aria-disabled="true"]').waitFor());
      assert.equal(await p.locator('.stick.active').count(), 1);
      await checkDash();
    } else if (dir === 'v3/dist') {
      await second(p.locator('[data-control="jump"]'));
      assert.deepEqual(
        await p.locator('[data-control].down').evaluateAll((buttons) => buttons.map((b) => b.dataset.control)),
        ['sprint'],
      );
    }
    await second(action('pause'));
    await p.locator('dialog[open]').waitFor();
    assert.equal(await p.locator('.stick.active, [data-control].down').count(), 0);
    await touch('touchEnd', held);
    assert.deepEqual(errors, []);
    console.log('Two-thumb controls OK', dir, width, height);
  } finally {
    await p.close();
  }
}
try {
  for (const [dir, control] of games) {
    await play(dir, control, 390, 844);
    await play(dir, control, 844, 390);
    if (control === '.stick') await play(dir, control, 390, 844, true);
  }
} finally {
  await browser.close();
}
