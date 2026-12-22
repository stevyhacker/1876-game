import { start } from '../../pc/tests/ui.mjs';
import assert from 'node:assert/strict';

process.env.PC_DIORAMA = '1';
const { page, press, click, by, end } = await start('junak', { width: 1440, height: 810, locale: 'en-US' });
const held = async (key, n = 4) => {
  await page.keyboard.down(key);
  for (let i = 0; i < n; i++) {
    await page.waitForTimeout(207);
    await page.keyboard.down(key);
  }
  await page.keyboard.up(key);
};
const checkpoint = async () => {
  await press('Escape');
  await by('home').waitFor();
  return page.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
};
const snap = async (key) =>
  page.screenshot({ path: 'proof/junak-' + key + '.jpg', quality: 95, type: 'jpeg' });
try {
  await click('settings');
  await click('bindings');
  await click('remap:KeyJ');
  await press('u');
  await press('Escape');
  await click('begin');
  await click('company:1');
  await click('weapon:2');
  await press('Escape');
  await click('play:0');
  await by('cut:1').waitFor();
  assert.equal(await by('cut:1').locator('kbd').textContent(), 'U');
  await press('j');
  await page.waitForTimeout(585);
  let s = await checkpoint();
  assert.equal(s.duel.attacks, 0);
  assert.equal(s.shots, 0);
  await press('Escape');
  await held('u', 6);
  s = await checkpoint();
  assert.equal(s.duel.attacks, 1, 'Holding the remapped key should produce one strike');
  assert.equal(s.shots, 0);
  await press('Escape');
  await press('k');
  await page.waitForTimeout(42);
  await snap('guard');
  s = await checkpoint();
  assert.equal(s.duel.swing, 'guard');
  await press('Escape');
  await page.locator('[data-pc="unleash:1"].ready').waitFor();
  await press('l');
  await page.waitForTimeout(640);
  s = await checkpoint();
  console.log('after L', s.shots, s.weapon, s.duel);
  assert.equal(s.duel.attacks, 2);
  assert.equal(s.shots, 1);
  console.log('Remap, held key, guard and single shot', s.now, s.duel.attacks, s.shots);
  await click('home');
  await page.reload();
  await click('begin');
  await by('cut:1').waitFor();
  assert.equal(await by('cut:1').locator('kbd').textContent(), 'U');
  s = await checkpoint();
  assert.equal(s.duel.attacks, 2);
  assert.equal(s.shots, 1);
  await click('home');
  await click('campaign');
  await click('join');
  await click('play:0');
  await click('replace:campaign:0:0');
  await by('cut:2').waitFor();
  await press('Comma');
  await page.waitForTimeout(501);
  s = await checkpoint();
  assert.equal(s.duel.attacks, 0);
  assert.equal(s.ally.duel.attacks, 1);
  await press('Escape');
  await press('Period');
  await press('u');
  await snap('coop');
  await page.locator('[data-pc="unleash:2"].ready').waitFor();
  await press('Slash');
  await page.waitForTimeout(551);
  s = await checkpoint();
  assert.equal(s.duel.attacks, 1);
  assert.equal(s.ally.duel.attacks, 2);
  assert.equal(s.ally.duel.swing, 'weapon');
  console.log('Resumed and played co-op with independent keys', s.duel.attacks, s.ally.duel.attacks);
} catch (e) {
  await snap('controls-error');
  throw e;
} finally {
  await end();
}
