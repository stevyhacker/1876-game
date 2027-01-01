// Run from the repo root after building Odbrana 3D. Uses isolated browser profiles.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { gameRules } from '../community/rules.mjs';

const { basic, defend, equip, ValleyFront } = await gameRules(true);
const url = pathToFileURL('diorama/dist/odbrana/index.html').href;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const day = 21000; // Old mill, finish with at least 14 hearts.
const noon = (day) => new Date((day + 0.5) * 86400000);
const errors = [];
const story = 'odbrana.pc.1.story';
const ledger = 'odbrana.valley.watch.1';
const daily = 'odbrana.valley.sortie.1';
const medals = 'odbrana.valley.daily.1';
const scope = 'pc1876.3d.odbrana.full.';
const read = (p, key) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), scope + key);
const at = (p, cmd) => p.locator(`[data-pc="${cmd}"]:visible`).first();
const guide = (p, cmd) => p.locator(`.o-guide[data-pc="${cmd}"]`).waitFor();
const shot = async (p, name) => {
  if (process.env.ODBRANA_SHOTS) {
    await p.waitForTimeout(300);
    await p.screenshot({ path: process.env.ODBRANA_SHOTS + '/watch-' + name + '.jpg', quality: 86 });
  }
};
async function open(phone) {
  const p = await browser.newPage({
    locale: 'en-US',
    viewport: phone ? { width: 390, height: 844 } : { width: 1152, height: 720 },
    hasTouch: phone,
    isMobile: phone,
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(22000);
  await p.clock.setFixedTime(noon(day));
  await p.addInitScript(() => sessionStorage.setItem('1876.classic.odbrana', 'yes'));
  await p.goto(url);
  await at(p, 'mill').waitFor();
  return p;
}
try {
  const p = await open(false);
  const click = (id) => at(p, id).click();
  const press = (key) => p.keyboard.press(key);
  await press('Enter');
  await guide(p, 'pad:0');
  await press('BracketRight');
  await guide(p, 'build:0');
  await press('Digit1');
  await guide(p, 'send');
  await press('Space');
  await press('KeyF');
  await press('KeyF');
  await guide(p, 'pad:0');
  await press('BracketRight');
  await guide(p, 'raise:0');
  await press('KeyU');
  await p.locator('.o-power .o-pennant').waitFor();
  await guide(p, 'send');
  assert.match(await p.locator('.o-message').innerText(), /gold/i);
  assert.equal((await read(p, ledger)).best[0], 1);
  await shot(p, 'sentry');
  await click('pause');
  await click('home');
  await p.reload();
  assert.match(await at(p, 'watch').innerText(), /Sentry/i);
  await click('resume:story');
  await press('KeyF');
  await press('KeyF');
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).patrols.length, scope + ledger);
  await click('pause');
  await click('home');
  const original = await read(p, story);
  assert.deepEqual(original.save.moves.slice(0, 3).map((m) => m[1]), ['place', 'send', 'raise']);
  assert.deepEqual((await read(p, ledger)).patrols, [day]);
  console.log('Keyboard opening, upgrade, first promotion, reload and patrol passed');
  await click('watch');
  await shot(p, 'journal');
  await click('sortie:' + day);
  await click('pad:0');
  await click('build:0');
  await click('pause');
  await click('home');
  await p.reload();
  await click('watch');
  assert.match(await at(p, 'sortie:' + day).innerText(), /continue/i);
  await click('sortie:' + day);
  await guide(p, 'send');
  await click('pause');
  await click('home');
  assert.deepEqual(await read(p, story), original);
  // Replay a real win twice through the last frames. No duplicate watch or patrol.
  const win = defend(equip(basic()), 2, true, ValleyFront);
  assert.ok(win.mode === 'won' && win.hp >= 14);
  const save = win.snapshot();
  save.at -= 3;
  save.moves = save.moves.filter((m) => m[0] <= save.at);
  for (let i = 0; i < 2; i++) {
    await p.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [scope + daily, { day, save }]);
    await p.reload();
    await click('watch');
    await click('sortie:' + day);
    await p.locator('.o-result').waitFor();
    assert.deepEqual(await read(p, story), original);
    assert.equal(await read(p, daily), null);
    assert.deepEqual(await read(p, medals), [day]);
    if (!i) {
      assert.match(await at(p, 'watch').innerText(), /tomorrow/i);
      await shot(p, 'victory');
      await click('watch');
      await p.locator('.o-journal').waitFor();
      await click('closeDesk');
    } else await click('home');
    assert.match(await at(p, 'watch').innerText(), /10\s*\/\s*16/);
  }
  await click('watch');
  await shot(p, 'completed');
  await click('sortie:' + day);
  await click('pause');
  await click('home');
  await click('watch');
  await p.clock.setFixedTime(noon(day + 1));
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await at(p, 'sortie:' + (day + 1)).waitFor();
  assert.match(await p.locator('.o-journal').innerText(), /0\/2/);
  await click('sortie:' + (day + 1));
  assert.equal((await read(p, daily)).save.config.id, 30);
  assert.deepEqual(await read(p, story), original);
  console.log('Independent daily checkpoint, victory, replay and new UTC objective passed');
  await p.close();

  const m = await open(true);
  const tap = (id) => at(m, id).tap();
  for (const [width, height] of [[844, 390], [320, 540], [390, 844]]) {
    await m.setViewportSize({ width, height });
    await shot(m, 'cover-' + width);
    await tap('watch');
    await shot(m, 'journal-' + width);
    await tap('closeDesk');
  }
  await tap('mill');
  for (const cmd of ['pad:0', 'build:0', 'send']) {
    await guide(m, cmd);
    await tap(cmd);
  }
  await tap('speed');
  await tap('speed');
  await m.locator('.o-power .o-pennant').waitFor();
  await shot(m, 'phone');
  assert.equal((await read(m, ledger)).best[0], 1);
  await m.close();

  // Use real saved moves just before the first clear and then before defeat.
  // A loss ends the battle but keeps the best wave across relaunches.
  const q = await open(false);
  const loss = new ValleyFront(equip(basic(42)));
  assert.ok(loss.act('place', 0, 0) && loss.act('send'));
  for (const end of [false, true]) {
    while (!loss.over && (end || !loss.cleared) && loss.clock < 20000) loss.step();
    const tape = loss.snapshot();
    tape.at -= 3;
    await q.evaluate(([key, save]) => localStorage.setItem(key, JSON.stringify({ when: 1, save })),
      [scope + story, tape]);
    await q.reload();
    await at(q, 'resume:story').click();
    if (!end) {
      await q.locator('.o-power .o-pennant').waitFor();
      await at(q, 'pause').click();
      await at(q, 'home').click();
    } else {
      assert.equal(loss.mode, 'lost');
      await q.locator('.o-result').waitFor();
      await at(q, 'campaign').click();
      await q.reload();
    }
    assert.equal((await read(q, ledger)).best[42], 1);
    assert.match(await at(q, 'watch').innerText(), /Sentry/i);
  }
  await q.close();
  console.log('First wave credit retained through defeat and reload');
  assert.deepEqual(errors, []);
  console.log('Portrait and landscape watch, touch opening and first wave passed');
} finally {
  await browser.close();
}
