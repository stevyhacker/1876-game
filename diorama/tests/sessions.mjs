import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const win = process.platform === 'win32';
const browser = await chromium.launch({
  channel: win ? 'msedge' : undefined,
  headless: true,
  args: win ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader'],
});
const errors = [];
await mkdir('proof', { recursive: true });
const id = process.argv[2] ?? 'junak';
const url = pathToFileURL('diorama/dist/' + id + '/index.html').href;
async function fresh(width, height, hasTouch, locale = 'en-US') {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch, locale, isMobile: hasTouch });
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 360));
  });
  p.on('request', (req) => {
    if (!/^(file|data|blob):/.test(req.url())) errors.push(req.url().slice(0, 100));
  });
  return p;
}
function controls(page) {
  const find = (k) =>
    page
      .locator(
        'dialog[open] [data-pc="' +
          k +
          '"]:visible, body:not(:has(dialog[open])) [data-pc="' +
          k +
          '"]:visible',
      )
      .first();
  const click = (k) => find(k).click({ timeout: 16000 });
  const shot = async (k) => {
    await page.waitForTimeout(380);
    await page.screenshot({ path: 'proof/' + id + '-' + k + '.jpg', type: 'jpeg', quality: 94 });
  };
  return { find, click, shot };
}
async function touch() {
  const p = await fresh(844, 390, true, 'sr-Latn-ME');
  const { find, shot } = controls(p);
  await p.goto(url);
  if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').click();
  await shot('touchTitle');
  await find(id === 'junak' ? 'begin' : 'campaign').tap();
  await shot('touchAtlas');
  if (id === 'odbrana') {
    await find('launch:story').tap();
    await shot('touchMove');
    await find('pad:0').tap();
    await shot('touchMarket');
    await find('build:0').tap();
    await find('send').tap();
    await p.waitForTimeout(680);
    const cdp = await p.context().newCDPSession(p);
    const gesture = (type, coords = []) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: coords.map(([x, y], id) => ({ id: id + 1, x, y })),
      });
    await gesture('touchStart', [
      [231, 190],
      [345, 187],
    ]);
    await gesture('touchMove', [
      [187, 190],
      [389, 198],
    ]);
    await gesture('touchMove', [
      [160, 192],
      [420, 198],
    ]);
    await gesture('touchEnd');
    await shot('touchZoom');
    const scale = await find('fit').innerText();
    assert.ok(parseInt(scale) > 120, 'Unexpected magnification ' + scale);
    await find('fit').tap();
    assert.equal((await find('fit').innerText()).trim(), '100%');
    await find('pause').tap();
    await find('home').tap();
    await p.reload();
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('phonePortrait');
    await find('resume:story').tap();
    await shot('portraitGame');
    assert.match(await p.locator('#o-wave').innerText(), /^1/);
    await find('pad:0').tap();
    await shot('portraitFort');
    await p.locator('.o-fort').waitFor({ state: 'visible', timeout: 5000 });
    await find('pad:3').tap();
    await shot('portraitMarket');
    await find('build:1').tap();
    await find('pause').tap();
    await find('home').tap();
    await find('campaign').tap();
    await shot('portraitMap');
    await find('launch:story').waitFor();
    console.log('Touch build, wave, pinch, fit, save, rotation, restored tower and portrait build', scale);
  }
  if (id === 'junak') {
    await find('play:0').tap();
    const cdp = await p.context().newCDPSession(p);
    const signal = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ id: 1, x, y }] : [] });
    await p.waitForTimeout(430);
    await signal('touchStart', 195, 195);
    await signal('touchMove', 238, 205);
    await p.waitForTimeout(396);
    await shot('touchMove');
    await signal('touchEnd');
    await find('pause').tap();
    const hero = await p.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']).hero);
    assert.ok(hero.travel > 20, 'touch did not move: ' + hero.travel);
    console.log('Touch movement', hero.travel);
    await find('closeDesk').tap();
    await p.locator('.d-next').tap();
    await p.waitForTimeout(367);
    await find('pause').tap();
    const run = await p.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
    assert.ok(run.hero.travel > hero.travel + 10);
    await find('home').tap();
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('phonePortrait');
    await find('campaign').tap();
    await shot('portraitMap');
    await find('play:0').tap();
    await find('replace:campaign:0:0').tap();
    await shot('portraitGame');
    await find('pause').tap();
    await find('orders').tap();
    await shot('portraitOrders');
  }
  await p.close();
}
async function practice() {
  const p = await fresh(1280, 720, false);
  const { click, shot, find } = controls(p);
  const saved = async (key) => p.evaluate((key) => window.game1876.mirror['junak.pc.1.' + key], key);
  await p.goto(url);
  if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').click();
  await click('begin');
  await click('play:0');
  await p.waitForTimeout(600);
  await click('pause');
  await click('home');
  const campaign = await saved('campaign');
  assert.equal(JSON.parse(campaign).quest.id, 0);
  await shot('resumeTitle');
  await click('practice');
  await p.waitForTimeout(600);
  await click('pause');
  const snapshot = JSON.parse(await saved('practice'));
  assert.equal(snapshot.quest.id, 1);
  await click('settings');
  await Promise.all([p.waitForEvent('load'), p.locator('#p-modal [data-pc=language]').click()]);
  await find('closeDesk').waitFor();
  await click('closeDesk');
  await click('pause');
  await click('home');
  assert.equal(await saved('campaign'), campaign, 'practice overwrote the campaign');
  assert.ok(JSON.parse(await saved('practice')).now >= snapshot.now);
  await p.reload();
  await click('practice');
  await p.waitForTimeout(500);
  await click('pause');
  await click('home');
  await click('begin');
  await click('pause');
  assert.equal(JSON.parse(await saved('campaign')).quest.id, 0);
  await p.close();
  console.log('Practice and campaign survived a language change and reload independently.');
}
async function restoreGraphics() {
  const p = await fresh(1104, 670, false);
  const { click, shot } = controls(p);
  await p.goto(url);
  if (await p.locator('#enable-3d').isVisible()) await p.locator('#enable-3d').click();
  if (id === 'junak') await click('practice');
  else {
    await click('campaign');
    await click('launch:story');
  }
  await p.waitForTimeout(450);
  const check = await p.evaluate(async () => {
    const c = document.querySelector('.d-stage');
    const gl = c.getContext('webgl2');
    const ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) return 'unavailable';
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve('timeout'), 14000);
      c.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 230), {
        once: true,
      });
      c.addEventListener(
        'webglcontextrestored',
        () => {
          clearTimeout(timer);
          resolve('restored');
        },
        { once: true },
      );
      ext.loseContext();
    });
  });
  if (check !== 'unavailable') {
    assert.equal(check, 'restored');
    await click('closeDesk');
    await shot('restored');
    assert.ok(
      await p.evaluate(() => {
        const c = document.querySelector('.d-stage');
        const gl = c.getContext('webgl2');
        const px = new Uint8Array(4);
        gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return !gl.isContextLost() && px[0] + px[1] + px[2] > 25;
      }),
    );
  }
  console.log('WebGL recovery', check);
  await p.close();
}
async function classic() {
  const p = await fresh(1112, 680, false);
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith('webgl') ? null : get.call(this, kind, ...args);
    };
  });
  await p.goto(url);
  await p.locator('#classic').click();
  const { click, shot } = controls(p);
  await click(id === 'junak' ? 'begin' : 'campaign');
  await click(id === 'junak' ? 'play:0' : 'launch:story');
  await shot('fallback');
  assert.equal(await p.locator('canvas.d-stage').count(), 0);
  await p.close();
  console.log('Opt-in classic view without WebGL passed.');
}
try {
  if (id === 'junak') {
    await practice();
  }
  await touch();
  await restoreGraphics();
  await classic();
} finally {
  console.log(errors);
  await browser.close();
  assert.deepEqual(errors, []);
}
