import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../dist/index.html', import.meta.url);
const shots = fileURLToPath(new URL('../dist/shots/', import.meta.url));
await mkdir(shots, { recursive: true });
const phone = process.argv.includes('phone'),
  short = process.argv.includes('short');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const p = await browser.newPage({
  viewport: phone ? { width: 390, height: 844 } : { width: 1220, height: 730 },
  isMobile: phone,
  hasTouch: phone,
  locale: 'en-US',
});
const errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
p.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text());
    console.log(m.text().slice(0, 255));
  }
});
p.setDefaultTimeout(60000);
const snap = async (n) => {
  await p.screenshot({ path: shots + (phone ? 'mobile-' : 'desk-') + n + '.jpg', quality: 92 });
  console.log(n);
};
const tap = async (s) => (phone ? p.locator(s).tap() : p.locator(s).click());
const go = async (id) => tap('[data-go=' + id + ']');
const frame = () =>
  p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
try {
  await p.goto(root.href);
  await p.evaluate(() => document.fonts.ready);
  await frame();
  await snap('menu');
  await go('language');
  assert.match(await p.locator('.primary').innerText(), /Trkaj/);
  await go('language');
  await go('stable');
  await go('ride1');
  await frame();
  await snap('vranac');
  await go('audio');
  await go('audio');
  if (phone) await go('race');
  else {
    await p.locator('[data-go=race]').focus();
    await p.keyboard.press('Enter');
  }
  await p.locator('.hud').waitFor();
  await snap('grid');
  if (phone) await tap('[data-ride=right]');
  else await p.keyboard.press('a');
  if (phone) await go('pause');
  else await p.keyboard.press('p');
  await go('resume');
  await p.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 15);
  if (phone) await tap('[data-ride=jump]');
  else {
    await p.keyboard.down('Shift');
    await p.keyboard.press('Space');
  }
  await frame();
  await snap('running');
  if (!short) {
    const box = await p.locator('[data-ride=jump]').boundingBox();
    await p.locator('[data-ride=jump].ready').waitFor({ timeout: 110000 });
    if (phone) await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    else await p.keyboard.press('Space');
    await frame();
    await snap('fence');
    if (!phone) await p.keyboard.up('Shift');
    await p.locator('.sheet').waitFor({ timeout: 420000 });
    await snap('finish');
    assert.match(await p.locator('.sheet').innerText(), /Clean jumps [1-9]/);
    const before = await p.locator('.sheet').innerText();
    await go('replay');
    await p.locator('[data-go=results]').waitFor();
    await frame();
    await snap('jump');
    if (phone) await go('results');
    await p.locator('.sheet').waitFor();
    assert.equal(await p.locator('.sheet').innerText(), before);
    await p.reload();
    await go('ghost');
    await go('best');
    await frame();
    assert.match(await p.locator('.rank').innerText(), /2/);
    await snap('ghost');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
