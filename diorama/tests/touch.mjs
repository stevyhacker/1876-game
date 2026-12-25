// Run on the browser runner. The layout pass uses the same HUD with the
// fallback painter so it can resize often without reloading the 3D terrain.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const safari = process.argv.includes('--webkit');
const webgl = process.argv.includes('--3d');
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const sizes = [
  [320, 540],
  [360, 640],
  [400, 780],
  [393, 852, 59, 0, 34],
  [768, 1024],
  [568, 320],
  [620, 350, 0, 47, 21],
  [640, 360],
  [740, 360, 0, 36, 12],
  [844, 390, 0, 47, 21],
  [1024, 768],
];
const at = (p, id) => p.locator(`[data-pc="${id}"]:visible`).first();
async function checkPanel(p) {
  const panel = p.locator('dialog[open]');
  await panel.waitFor();
  const bad = await panel
    .locator('button:visible')
    .evaluateAll((buttons) =>
      buttons
        .filter((b) => b.offsetWidth < 44 || b.offsetHeight < 44 || b.scrollWidth > b.clientWidth + 2)
        .map((b) => b.dataset.pc),
    );
  assert.deepEqual(bad, [], 'Small or clipped touch target in dialog');
}
const save = async (p, pause = () => at(p, 'pause').tap()) => {
  await pause();
  await p.locator('dialog[open]').waitFor();
  return p.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
};
async function play(sku, locale, duo = false, accelerated = false) {
  const p = await browser.newPage({
    viewport: { width: 400, height: 780 },
    isMobile: true,
    hasTouch: true,
    locale,
  });
  p.setDefaultTimeout(accelerated ? 45000 : 15000);
  p.on('pageerror', (e) => errors.push(e.message));
  if (!accelerated)
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...args);
      };
    });
  await p.goto(pathToFileURL(`diorama/dist/${sku}/index.html`).href);
  if (!accelerated) await p.locator('#classic').tap();
  else if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').tap();
  await at(p, 'begin').tap();
  if (duo) await at(p, 'join').tap();
  await at(p, 'play:0').tap();
  await p.locator('#j-hud.touch .d-next').waitFor();
  if (accelerated) await p.locator('canvas.d-stage').first().waitFor();
  await p.evaluate(() => document.fonts.ready.then(() => {}));
  return p;
}

async function layout(sku, locale, duo) {
  const p = await play(sku, locale, duo);
  assert.equal(await p.locator('.j-ability').count(), duo ? 10 : 5);
  assert.equal(await p.locator('.d-rest').count(), duo ? 0 : 1);
  assert.equal(await p.locator('#j-hud kbd').count(), 0);
  const par = sku === 'junak-demo' ? '0:25' : '0:24';
  const clock = await p.locator('#j-brief small').innerText();
  assert.match(clock, /\d+:\d\d\s*\/\s*\d+:\d\d$/);
  assert.ok(clock.endsWith(par), clock);
  for (const [width, height, top = 0, side = 0, bottom = 0] of sizes) {
    await p.setViewportSize({ width, height });
    const failures = await p.evaluate(
      async ([top, side, bottom]) => {
        const root = document.documentElement;
        for (const [edge, px] of Object.entries({ top, right: side, bottom, left: side }))
          root.style.setProperty('--safe-' + edge, px + 'px');
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const errors = [],
          boxes = [];
        const hud = document.querySelector('#j-hud');
        for (const el of hud.querySelectorAll('button,.j-player,.d-rest,.j-stamina,#j-growth,#j-message')) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const name = el.id || el.dataset.pc || el.className;
          if (
            r.left < side - 1 ||
            r.top < top - 1 ||
            r.right > innerWidth - side + 1 ||
            r.bottom > innerHeight - bottom + 1
          )
            errors.push([name, 'unsafe', r.toJSON()]);
          if (el.scrollWidth > el.clientWidth + 2) errors.push([name, 'clipped']);
          if (el.matches('button')) {
            if (Math.min(r.width, r.height) < (el.matches('.j-ability') ? 48 : 44))
              errors.push([name, 'small']);
            if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
              errors.push([name, 'covered']);
            if (
              el.matches('.j-ability') &&
              r.top < innerHeight / 2 + 36 &&
              r.left < innerWidth / 2 + 46 &&
              r.right > innerWidth / 2 - 46
            )
              errors.push([name, 'covers hero']);
          }
          for (const [other, q] of boxes)
            if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom)
              errors.push([name, 'overlaps', other]);
          boxes.push([name, r]);
        }
        return errors;
      },
      [top, side, bottom],
    );
    assert.deepEqual(failures, [], [sku, locale, duo, width, height].join(' '));
  }
  await p.setViewportSize({ width: 360, height: 640 });
  await p.locator('#j-radar').tap();
  await p.locator('#j-route').waitFor();
  await checkPanel(p);
  await at(p, 'closeDesk').tap();
  await p.locator('.d-next').tap();
  await p.waitForTimeout(220);
  const state = await save(p);
  assert.ok(state.hero.travel > 0 && state.quest.path.length, 'objective travel failed');
  await checkPanel(p);
  await p.setViewportSize({ width: 568, height: 320 });
  await checkPanel(p);
  await at(p, 'help').tap();
  await checkPanel(p);
  const guide = await p.locator('dialog').innerText();
  assert.doesNotMatch(guide, /WASD|Space|Left click/);
  assert.match(guide, locale === 'en-US' ? /stick/ : /palicu/);
  await p.close();
  console.log(sku, locale, duo ? 'co-op' : 'solo', sizes.length, 'viewports, map, objective and field guide');
}

async function combat() {
  const p = await play('junak', 'en-US', false, webgl);
  const message = p.locator('#j-message');
  assert.match(await message.innerText(), /Drag to move/);
  // Use short encounters. With software WebGL the opening patrol can
  // defeat an idle hero between consecutive automation commands.
  const opening = await save(p);
  const resume = async (changes) => {
    await at(p, 'home').tap();
    await p.evaluate(
      (run) => {
        window.game1876.mirror['junak.pc.1.campaign'] = JSON.stringify(run);
      },
      { ...opening, ...changes },
    );
    await at(p, 'begin').tap();
  };
  await at(p, 'closeDesk').tap();
  assert.equal(await p.locator('#p-hint').isVisible(), false, 'tooltip left on the field after pause');
  await p.evaluate(() => {
    window.taps = [];
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.j-ability');
      if (b) window.taps.push(b.dataset.pc);
    });
  });
  const centre = async (l) => {
    const b = await l.boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const tap = async (id) => p.touchscreen.tap(...(await centre(at(p, id + ':1'))));
  let pauseWhileSteering;
  if (!safari) {
    const cdp = await p.context().newCDPSession(p);
    const signal = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], i) => ({ id: i + 1, x, y })),
      });
    const stick = await centre(p.locator('.d-rest'));
    const left = [stick[0] - 32, stick[1]];
    await signal('touchStart', stick);
    await signal('touchMove', left);
    await signal('touchStart', left, await centre(at(p, 'guard:1')));
    await p.locator('[data-move=guard].held.sweet').waitFor();
    await signal('touchCancel');
    assert.equal(await p.locator('#j-hud .held').count(), 0);
    await p.locator('[data-move=cut].ready').waitFor();
    await signal('touchStart', left);
    const cut = await centre(at(p, 'cut:1'));
    await signal('touchStart', left, cut);
    await p.locator('[data-move=cut].held:not(.ready)').waitFor();
    await p.locator('[data-move=cut].held.ready').waitFor();
    // End only the attack contact. The stick should still be steering
    // when the free thumb taps Pause.
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [{ id: 2, x: cut[0], y: cut[1] }],
    });
    assert.equal(await p.locator('.d-rest.held').count(), 1);
    pauseWhileSteering = async () => {
      await signal('touchStart', left, await centre(at(p, 'pause')));
      await signal('touchEnd');
    };
  } else {
    await tap('cut');
    await p.locator('[data-move=cut]:not(.ready)').waitFor();
  }
  const state = await save(p, pauseWhileSteering);
  assert.equal(await p.locator('#j-hud .held').count(), 0, 'pause must release the stick');
  assert.equal(state.duel.attacks, 1, 'one press should cause just one attack');
  if (!safari) assert.ok(state.hero.travel > 15 && !state.quest.path.length, 'steering while attacking');
  await resume({ power: 100 });
  await p.locator('[data-move=unleash].ready').waitFor();
  await p.locator('[data-action-key="1"].ready').waitFor();
  await tap('unleash');
  await p.locator('[data-move=unleash]:not(.ready)').waitFor();
  await tap('dash');
  await p.locator('[data-action-key="0"]:not(.ready)').waitFor();
  await tap('call');
  await p.locator('[data-action-key="1"]:not(.ready)').waitFor();
  const after = await save(p);
  assert.equal(after.duel.attacks, 1, 'the weapon should add one attack');
  assert.ok(after.dashId > opening.dashId, 'dash never started');
  assert.ok(after.shoutDelay > 0, 'rally never started');
  assert.deepEqual(await p.evaluate(() => window.taps), [
    ...(safari ? [] : ['guard:1']),
    'cut:1',
    'unleash:1',
    'dash:1',
    'call:1',
  ]);
  // Reuse the player's opening checkpoint at each tutorial time. A later
  // injury or mission event can otherwise replace the hint being checked.
  for (const [now, hint] of [
    [7, /Tap Parry on gold, then Strike/],
    [11.2, /Tap Strike on each diamond/],
  ]) {
    await resume({ now });
    await message.filter({ hasText: hint }).waitFor();
    await at(p, 'pause').tap();
  }
  await p.close();
  console.log('Combat taps, one action per press, parry and chain hints passed.');
}
try {
  console.log(browser.browserType().name(), browser.version());
  await layout('junak', 'en-US', false);
  await layout('junak-demo', 'sr-Latn-ME', false);
  await layout('junak', 'sr-Latn-ME', true);
  await combat();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
