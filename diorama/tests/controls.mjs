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
// The game limits time accrued in a single slow frame. Observe the action
// and its recovery in the HUD instead of assuming wall time matches play time.
const cue = (button, state) => page.locator('[data-pc="' + button + '"]' + state).waitFor();
const useWeapon = async (player, key) => {
  const action = 'unleash:' + player;
  await cue(action, '.ready');
  await press(key);
  await cue(action, ':not(.ready)');
  await cue('cut:' + player, '.ready');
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
  await page.evaluate(async () => {
    for (let n = 0; n < 5; n++) await new Promise(requestAnimationFrame);
  });
  let s = await checkpoint();
  assert.equal(s.duel.attacks, 0);
  assert.equal(s.shots, 0);
  await press('Escape');
  // Fire before the first patrol reaches Vuk. A hit during the 184 ms
  // wind-up legitimately cancels the shot, even if the input registered.
  await useWeapon(1, 'l');
  s = await checkpoint();
  assert.equal(s.duel.attacks, 1);
  assert.equal(s.shots, 1);
  await press('Escape');
  await cue('cut:1', '.ready');
  await held('u', 6);
  s = await checkpoint();
  assert.equal(s.duel.attacks, 2, 'Holding the remapped key should add one strike');
  assert.equal(s.shots, 1);
  await press('Escape');
  await cue('guard:1', '.ready');
  await press('k');
  await cue('guard:1', '.sweet');
  await snap('guard');
  s = await checkpoint();
  assert.equal(s.duel.swing, 'guard');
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
  await cue('cut:2', ':not(.ready)');
  await cue('guard:2', '.ready');
  s = await checkpoint();
  assert.equal(s.duel.attacks, 0);
  assert.equal(s.ally.duel.attacks, 1);
  await press('Escape');
  await press('Period');
  await press('u');
  await snap('coop');
  await useWeapon(2, 'Slash');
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
