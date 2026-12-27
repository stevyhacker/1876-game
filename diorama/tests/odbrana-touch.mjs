// From the repo root on a browser runner. Pass --3d for the live renderer,
// --webkit for WebKit, or neither for rapid layout checks with the fallback.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const safari = process.argv.includes('--webkit');
const three = process.argv.includes('--3d');
const browser = safari
  ? await webkit.launch()
  : await chromium.launch(
      process.platform === 'win32'
        ? { channel: 'chrome', args: ['--enable-gpu'] }
        : { args: ['--enable-unsafe-swiftshader'] },
    );
const sizes = [
  [320, 540],
  [360, 640],
  [400, 780],
  [393, 852, 59, 0, 34],
  [768, 1024],
  [568, 320],
  [620, 350, 0, 47, 21],
  [640, 300],
  [740, 360, 0, 36, 12],
  [834, 300],
  [844, 390, 0, 47, 21],
  [932, 290, 0, 44, 21],
  [1024, 768],
  [525, 275],
  [320, 500, 24, 0, 23],
];
const at = (p, id) => p.locator(`[data-pc="${id}"]:visible`).first();
const moves = (p) =>
  p.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.pc.1.story']).save.moves.map((m) => m[1]));
const center = async (n) => {
  const b = await n.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
const errors = [];
async function check(p, selector, [width, height, top = 0, side = 0, bottom = 0]) {
  const failures = await p.evaluate(
    ({ selector, top, side, bottom }) => {
      const root = document.querySelector(selector);
      const errors = [];
      for (const n of root.querySelectorAll(
        'button, .o-meters, .o-brief, .o-deck, .o-power span, .o-supply',
      )) {
        const r = n.getBoundingClientRect();
        if (!r.width) continue;
        const id = n.dataset.pc || n.className;
        if (
          !n.matches('.o-deck') &&
          (r.left < side - 1 ||
            r.top < top - 1 ||
            r.right > innerWidth - side + 1 ||
            r.bottom > innerHeight - bottom + 1)
        )
          errors.push([id, 'unsafe', r.toJSON()]);
        if (n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2)
          errors.push([id, 'clipped']);
        if (n.matches('button')) {
          if (Math.min(r.width, r.height) < 43.99) errors.push([id, 'small']);
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!n.disabled && !n.contains(hit))
            errors.push([id, 'covered by', hit?.dataset.pc || hit?.className]);
        }
      }
      return errors;
    },
    { selector, top, side, bottom },
  );
  assert.deepEqual(failures, [], selector + ' at ' + width + '×' + height + ' ' + JSON.stringify(failures));
}
async function resize(p, [width, height, top = 0, side = 0, bottom = 0]) {
  await p.evaluate(
    ({ top, side, bottom }) => {
      for (const [edge, px] of Object.entries({ top, right: side, left: side, bottom }))
        document.documentElement.style.setProperty('--safe-' + edge, px + 'px');
    },
    { top, side, bottom },
  );
  await p.setViewportSize({ width, height });
  // Wait for the board, not just CSS. On orientation changes the map is
  // reprojected on the next animation frame after the browser resize event.
  await p.waitForFunction(
    ([w, h]) => {
      const stage = document.querySelector('.o-stage');
      const canvas = stage.querySelector('canvas.action');
      return (
        Math.abs(document.documentElement.clientWidth - w) <= 1 &&
        Math.abs(document.documentElement.clientHeight - h) <= 1 &&
        Math.abs(canvas.width / canvas.height - stage.clientWidth / stage.clientHeight) < 0.02
      );
    },
    [width, height],
  );
}
async function layout(p) {
  const tap = (id) => at(p, id).tap();
  for (const size of sizes) {
    await resize(p, size);
    await check(p, '#o-battle', size);
    // Exercise the widest late-wave labels without changing the save.
    const fits = await at(p, 'brief').evaluate((button) => {
      const name = button.querySelector('b');
      const count = button.querySelector('strong').lastChild;
      const oldName = name.textContent;
      const oldCount = count.textContent;
      name.textContent = navigator.language.startsWith('en') ? 'Encirclement' : 'Posljednji talas';
      count.textContent = ' 32';
      const fits = name.scrollWidth <= name.clientWidth + 1 && button.scrollHeight <= button.clientHeight + 2;
      name.textContent = oldName;
      count.textContent = oldCount;
      return fits;
    });
    assert.ok(fits, 'long wave title clipped at ' + size.join('×'));
    assert.equal(await p.locator('#o-battle kbd:visible').count(), 0);
    assert.equal(await p.locator('.o-power > span:not(.hero-face):visible').count(), 4);
    const stage = await p.locator('.o-stage').boundingBox();
    if (size[0] === 400) assert.ok(stage.height > 610);
    if (size[0] === 834) assert.ok(stage.width > 650);
    await tap('hero');
    assert.equal(await at(p, 'brief').count(), 0, 'wave preview behind aim prompt');
    await check(p, '.o-deck', size);
    await tap('cancel');
    assert.equal(await at(p, 'brief').count(), 1);
    // Check towers on both sides of the road. In very short viewports
    // only the centered sites would disappear underneath the open panel.
    for (const site of ['pad:0', 'pad:8']) {
      await tap(site);
      await at(p, 'build:0').waitFor();
      assert.equal(await p.locator('.o-market button').count(), 8);
      await check(p, '.o-sidebar', size);
      const covered = await p
        .locator('.o-sidebar')
        .evaluate(
          (sheet, [x, y]) => sheet.contains(document.elementFromPoint(x, y)),
          await center(at(p, site)),
        );
      assert.ok(!covered, site + ' hidden at ' + size.join('×'));
      await tap('cancel');
    }
  }
  for (const size of [sizes[0], sizes[3], sizes[9], sizes[10]]) {
    await resize(p, size);
    await tap('pause');
    await p.locator('dialog[open]').evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
    await check(p, 'dialog[open]', size);
    await tap('help');
    const guide = await p.locator('dialog[open]').innerText();
    assert.doesNotMatch(guide, /Space|F11|Right click|mišem/);
    assert.match(guide, /Pinch|prsta/);
    await tap('closeDesk');
    await p.locator('dialog[open] [data-pc="home"]').waitFor();
    await tap('closeDesk');
    assert.equal(await p.locator('dialog[open]').count(), 0);
  }
  await resize(p, sizes[2]);
}
async function open(sku, locale, setup) {
  const p = await browser.newPage({
    viewport: { width: 400, height: 780 },
    locale,
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(three ? 45000 : 9000);
  p.on('pageerror', (e) => errors.push(e.message));
  if (!three)
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith('webgl') ? null : get.call(this, k, ...args);
      };
    });
  if (setup) await p.addInitScript(setup);
  await p.goto(pathToFileURL(`diorama/dist/${sku}/index.html`).href);
  if (!three) await p.locator('#classic').tap();
  else if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').tap();
  return p;
}
async function unavailableStorage() {
  const p = await open('odbrana', 'en-US', () => {
    for (const key of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, key, {
        get() {
          throw new DOMException('Storage denied', 'SecurityError');
        },
      });
  });
  for (const id of ['campaign', 'launch:story', 'pad:0', 'build:0', 'send']) await at(p, id).tap();
  assert.match(await p.locator('#p-notice').textContent(), /only while this game is open/);
  // Buttons worked even when a startup exception prevented the first animation frame.
  await p.waitForFunction(() => /0:0[1-9]/.test(document.querySelector('.o-counter').textContent));
  for (const id of ['pause', 'home', 'resume:story']) await at(p, id).tap();
  assert.match(await p.locator('#o-wave').innerText(), /^1/);
  await at(p, 'pad:0').tap();
  await p.locator('.o-fort').first().waitFor();
  await p.close();
}
async function invalidSave() {
  const p = await open('odbrana', 'en-US', () => {
    const save = { version: 1, config: { mode: 'story', id: 0 }, at: -1, moves: [] };
    localStorage.setItem('pc1876.3d.odbrana.full.odbrana.pc.1.story', JSON.stringify({ when: 1, save }));
  });
  await at(p, 'resume:story').tap();
  assert.match(await p.locator('#p-notice').textContent(), /could not be restored/);
  assert.equal(await p.locator('.o-play .primary').getAttribute('data-pc'), 'campaign');
  await at(p, 'campaign').tap();
  await at(p, 'launch:story').tap();
  await p.locator('.o-stage').waitFor();
  await p.close();
}
async function play(sku, locale) {
  const p = await open(sku, locale);
  const tap = (id) => at(p, id).tap();
  await tap('campaign');
  await tap('launch:story');
  await p.locator('.o-theatre.touch').waitFor();
  await p.evaluate(() => document.fonts.ready.then(() => {}));
  if (three) await p.locator('.o-stage canvas.d-stage').waitFor();
  else await layout(p);
  assert.equal(await at(p, 'send').isDisabled(), true);
  await tap('brief');
  await p.locator('.o-orders .o-unit').first().waitFor();
  await tap('cancel');
  await tap('pad:0');
  await tap('build:0');
  await tap('pad:0');
  await tap('target');
  await tap('raise:0');
  await tap('pad:0');
  assert.equal(await at(p, 'raise:1').isDisabled(), true);
  if (!three) {
    for (const size of sizes) {
      await resize(p, size);
      await check(p, '.o-sidebar', size);
    }
    await resize(p, sizes[2]);
  }
  await tap('sell');
  assert.deepEqual(await moves(p), ['place', 'target', 'raise', 'remove']);
  await tap('pad:0');
  await tap('build:1');
  await tap('pad:0');
  await tap('rally');
  await p.touchscreen.tap(...(await center(at(p, 'pad:0'))));
  assert.equal((await moves(p)).at(-1), 'rally');
  await tap('hero');
  await tap('cancel');
  assert.equal((await moves(p)).at(-1), 'rally');
  await tap('hero');
  await p.touchscreen.tap(170, 231);
  assert.equal((await moves(p)).at(-1), 'hero');
  await tap('send');
  await tap('freeze');
  await p.locator('[data-pc="freeze"].chosen').waitFor();
  await tap('speed');
  assert.equal(await at(p, 'speed').innerText(), '2×');
  await tap('plus');
  assert.equal(await at(p, 'fit').innerText(), '124%');
  await tap('fit');
  await tap('slide');
  await p.touchscreen.tap(30, 420);
  assert.equal((await moves(p)).at(-1), 'send', 'a miss must keep the power ready');
  await at(p, 'cancel').filter({ hasText: /bliže putu|closer to the road/ }).waitFor();
  await tap('cancel');
  if (!safari) {
    const cdp = await p.context().newCDPSession(p);
    const signal = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], i) => ({ id: i + 1, x, y })),
      });
    const pad = await center(at(p, 'pad:0'));
    await signal('touchStart', pad);
    await signal('touchMove', [pad[0] + 36, pad[1]]);
    await signal('touchEnd');
    assert.equal(await p.locator('.o-choice').count(), 0, 'pan opened a site');
    await signal('touchStart', pad, [pad[0] + 75, pad[1]]);
    await signal('touchMove', [pad[0] - 40, pad[1]], [pad[0] + 130, pad[1]]);
    await signal('touchEnd');
    assert.equal(await p.locator('.o-choice').count(), 0, 'pinch opened a site');
    assert.ok(parseInt(await at(p, 'fit').innerText()) > 140);
    await tap('fit');
    await signal('touchStart', await center(at(p, 'aid')));
    await signal('touchMove', [185, 274]);
    await p.locator('.o-aim').waitFor();
    await signal('touchMove', [270, 300]);
    assert.equal((await moves(p)).at(-1), 'send', 'power fired before release');
    await signal('touchCancel');
    assert.equal((await moves(p)).at(-1), 'send');
    await signal('touchStart', await center(at(p, 'slide')));
    await signal('touchMove', [192, 279]);
    await signal('touchMove', await center(at(p, 'skill')));
    await signal('touchEnd');
    assert.equal((await moves(p)).at(-1), 'send', 'power spent outside map');
    await signal('touchStart', await center(at(p, 'aid')));
    await signal('touchMove', [185, 274]);
    await signal('touchEnd');
    await tap('slide');
    // Drag from the bank to the road. Ending on the bank used to work
    // only because the old targeting snapped from anywhere on the map.
    await signal('touchStart', [201, 330]);
    await signal('touchMove', [185, 274]);
    assert.equal((await moves(p)).at(-1), 'aid');
    await signal('touchEnd');
  } else {
    for (const id of ['aid', 'slide']) {
      await tap(id);
      await p.touchscreen.tap(185, 274);
    }
  }
  await tap('skill');
  assert.deepEqual((await moves(p)).slice(-4), ['send', 'aid', 'slide', 'skill']);
  for (const id of ['aid', 'slide', 'skill']) assert.ok(await at(p, id).isDisabled(), id + ' cooldown');
  await resize(p, sizes[9]);
  await check(p, '#o-battle', sizes[9]);
  await tap('hero');
  assert.equal(await at(p, 'brief').count(), 0);
  await tap('cancel');
  await tap('freeze');
  await tap('pause');
  await tap('home');
  await tap('resume:story');
  await p.locator('.o-stage').waitFor();
  assert.match(await p.locator('#o-wave').innerText(), /^1/);
  await tap('pad:0');
  await at(p, 'rally').waitFor();
  await p.close();
  console.log(
    sku,
    locale,
    three ? 'WebGL' : sizes.length + ' sizes',
    'build, target, upgrade, sell, rally, hero, wave, zoom, powers, rotation and resume passed',
  );
}
try {
  await unavailableStorage();
  await invalidSave();
  console.log('Storage denied, in-memory resume and damaged save recovery passed');
  await play('odbrana', 'en-US');
  await play('odbrana-demo', 'sr-Latn-ME');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
