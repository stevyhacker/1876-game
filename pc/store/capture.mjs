// Unmodified in-game frames. Each run starts empty. Play through the same
// mouse and keyboard controls as a player and never inject save data.
import { start } from '../tests/ui.mjs';
import { edition, all } from '../scripts/edition.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

async function defend({ click, press, page, by, capture }, demo) {
  const chapters = demo ? [0, 1, 2] : [7, 8, 0];
  const play = async (id) => {
    const label = (demo ? ['mill', 'bridge', 'beacon'] : { 0: 'grahovo', 7: 'skadar', 8: 'durmitor' })[id];
    const sites = [0, 1, 0, 2, 3, 0, 4, 0];
    const orders = sites.slice(0, 5).map((v, i) => [i, v + 1, [70, 80, 115, 95, 135][v]]);
    for (const [i, price] of [
      [0, 75],
      [2, 75],
      [3, 125],
      [0, 150],
      [2, 150],
      [3, 195],
      [1, 85],
      [1, 140],
    ])
      orders.push([i, 1, price]);
    const state = () =>
      page.evaluate(() => ({
        cash: +document.querySelector('#o-gold').textContent,
        wave: parseInt(document.querySelector('#o-wave').textContent),
        time: document
          .querySelector('.o-counter')
          .innerText.trim()
          .split(/\s/)[0]
          .split(':')
          .reduce((n, v) => n * 60 + Number(v), 0),
        boss: !!document.querySelector('.o-boss:not([hidden])'),
        live: !document.querySelector('#p-modal').open,
      }));
    async function spend() {
      while (orders.length) {
        const s = await state();
        if (!s.live || s.cash < orders[0][2]) break;
        const [i, digit] = orders.shift();
        // A win can arrive between a bounty and the next purchase.
        try {
          await by('pad:' + i).click({ timeout: 1600 });
        } catch (err) {
          if (!(await state()).live) return;
          throw err;
        }
        await press(String(digit));
        if (await by('cancel').count()) await press('Escape');
      }
    }
    if (!demo) await click('region:' + id);
    await click('launch:story');
    if (await by('fresh:story').isVisible()) await click('fresh:story');
    await spend();
    await press('Space');
    await press('f');
    await press('f');
    const timeout = Date.now() + 180000;
    const sent = new Set();
    while ((await state()).live) {
      assert.ok(Date.now() < timeout, 'Timed out in ' + label);
      await spend();
      const s = await state();
      if (!s.live) break;
      if (s.time > 9 && !sent.has('zoom')) {
        sent.add('zoom');
        await page.mouse.move(726, 495);
        await page.mouse.wheel(0, -300);
        await page.mouse.wheel(0, -300);
        await capture(label + '-advance');
        await press('0');
      }
      if (s.time > 14 && !sent.has('shop')) {
        sent.add('shop');
        await click('pad:0');
        await capture(label + '-fort');
        await press('Escape');
      }
      if ((await by('skill').isEnabled()) && s.wave >= 2) await press('q');
      if (s.wave >= 2 && s.time >= 32 && !sent.has('second')) {
        sent.add('second');
        await capture(label + '-second');
      }
      if (s.wave >= 3 && s.time >= 53 && !sent.has('volleys')) {
        sent.add('volleys');
        await capture(label + '-volley');
        if (!demo) break;
      }
      if (s.boss && !sent.has('boss')) {
        sent.add('boss');
        await capture(label + '-chief', 1050);
        break;
      }
      await page.waitForTimeout(430);
    }
    if (demo && id < 2) {
      await click('following');
    } else if (!demo) {
      if ((await state()).live) await press('Escape');
      await click('home');
      await click('campaign');
    }
  };
  await click('campaign');
  for (const chapter of chapters) await play(chapter);
  if (!demo) {
    await press('Escape');
    await click('editor');
    await click('edit-addroad');
    await click('edit-tab:3');
    await capture('cartographer');
  }
}
async function run(sku, extra = false) {
  const { game, demo } = edition(sku),
    dir = '.artifacts/store-captures/' + sku;
  const qa = await start(sku, { width: 1920, height: 1080, target: 'store-captures' });
  await mkdir(dir, { recursive: true });
  const { page } = qa;
  const taken = new Set();
  const capture = async (name, wait = 150) => {
    if (taken.has(name)) return;
    await page.mouse.move(3, 1076);
    await page.waitForTimeout(wait);
    // A level-up can interrupt the charge while Chromium captures a frame.
    // Keep the previous clean frame until a new action shot is actually ready.
    const combat = game === 'junak' && !['failure', 'tempering', 'gifts'].includes(name);
    const obstructed = () => page.locator('dialog[open], .j-gain, .j-recap').first().isVisible();
    if (combat && (await obstructed())) return;
    const frame = await page.screenshot({ type: 'jpeg', quality: 96 });
    if (combat && (await obstructed())) return;
    await writeFile(dir + '/' + name + '.jpg', frame);
    taken.add(name);
    console.log(sku, name);
    return true;
  };
  try {
    if (extra) {
      await bonus[game]({ ...qa, capture });
      return;
    }
    await scripts[game]({ ...qa, capture }, demo);
    assert.ok(taken.size >= 5, 'Too few frames');
  } catch (e) {
    await capture('failure');
    throw e;
  } finally {
    await qa.end();
  }
}
async function homestead({ click, press, page, by, capture }, demo) {
  const wait = (ms) => page.waitForTimeout(ms);
  const gather = async () => {
    for (const k of ['Forest', 'Rocks', 'Meadow']) {
      for (const p of await page.locator('[data-plot][aria-label="' + k + '"]').all())
        await p.click({ force: true });
    }
    await click('tasks');
  };
  const build = async (kind) => {
    await click('build');
    await click('plan:' + kind);
    await press('Enter');
  };
  const next = async () => {
    await by('next').click({ timeout: 25000 });
    await wait(2400);
  };
  const visit = async (last) => {
    await click('family');
    await click('tab:1');
    await click('visit:0');
    if (last) {
      await click('wedding:0');
      await click('tab:0');
      await capture('family');
    }
    await press('Escape');
  };
  await click('begin');
  await click('pace:4');
  if (!demo) {
    await visit(false);
    await click('flock');
    await click('shear');
    await press('Escape');
  }
  await click('goal:0');
  await gather();
  await click('build');
  await click('plan:haystack');
  await capture('build');
  await press('Enter');
  await click('tasks');
  await capture('spring', 2200);
  await next();
  if (!demo) await visit(false);
  await gather();
  await click('goal:2');
  await build('hut');
  await build('dairy');
  await wait(3300);
  await click('craft');
  await capture('creamery');
  await click('tasks');
  await capture('pasture');
  await click('flock');
  await capture('flock');
  await press('Escape');
  await next();
  if (!demo) {
    await capture('wind');
    await click('weather');
    await click('protect');
  }
  await gather();
  if (!demo) await visit(true);
  await click('market');
  await click('tab:1');
  await capture('trade');
  if (!demo) await page.locator('.k-quotes [data-pc^="sell:"]:enabled').last().click();
  await press('Escape');
  if (demo) {
    await click('market');
    await click('trade:0');
    await press('Escape');
  }
  await build('barn');
  await gather();
  await capture('autumn', 2500);
  if (demo) return;
  await next();
  await capture('winter');
  await click('pause');
  await click('home');
  await click('slot:3');
  await click('pace:4');
  for (const kind of [
    'home',
    'pen',
    'garden',
    'orchard',
    'barn',
    'pine',
    'pine',
    'home',
    'sawmill',
    'spring',
    'fire',
    'pine',
    'wall',
    'home',
    'garden',
    'haystack',
    'quarry',
    'wall',
    'wall',
    'home',
    'pine',
    'home',
    'garden',
    'pine',
    'orchard',
    'home',
    'fire',
    'home',
  ])
    await build(kind);
  await click('tasks');
  await wait(3200);
  await capture('builders');
  await press('h');
  await capture('village');
  await press('h');
  await click('season:3');
  await wait(2600);
  await capture('snow');
  await press('h');
  await capture('snowfield');
}
async function courier({ click, by, page, press, capture }) {
  const wait = (ms) => page.waitForTimeout(ms);
  await click('begin');
  await click('company:1');
  await click('weapon:2');
  await press('Escape');
  let resume = false;
  for (let i = 0; i < 3; i++) {
    if (!(await by('play:' + i).isVisible())) break;
    await click('play:' + i);
    const until = Date.now() + 145000;
    let order = 0;
    while (Date.now() < until) {
      if (await page.locator('.j-recap').isVisible()) break;
      if (await by('card:0').isVisible()) {
        const kind = await page.locator('.j-gain h2').textContent();
        if (kind === 'Evolve your weapon') await capture('tempering');
        else await capture('gifts');
        await press('1');
        continue;
      }
      if (await by('navigate').isVisible()) {
        await click('navigate');
        continue;
      }
      if (Date.now() >= order) {
        await press('m');
        order = Date.now() + 1510;
        if (await by('navigate').isVisible()) await click('navigate');
      }
      const brief = await page.locator('#j-brief b').innerText();
      if (/1\/3/.test(brief)) await capture('mission-' + (i + 1) + '-approach', 240);
      if (/2\/3/.test(brief)) await capture('mission-' + (i + 1) + '-assault', 440);
      if (/chief|flag|exit|pass|escape|ridge/.test(brief))
        await capture('mission-' + (i + 1) + '-rally', 115);
      await wait(150);
    }
    const text = await page.locator('.j-recap h2').innerText();
    if (!/Victory|The courier has arrived/.test(text)) break;
    if (i < 2 && (await by('continue').isVisible())) {
      await click('continue');
      resume = true;
    }
  }
  if (await by('campaign').isVisible()) await click('campaign');
  if (!(await by('join').isVisible())) {
    await press('Escape');
    if (!(await by('join').isVisible())) await click('begin');
  }
  await click('join');
  await click('pin:0');
  await click('play:0');
  await page.keyboard.down('w');
  await page.keyboard.down('ArrowRight');
  await wait(1230);
  await page.keyboard.up('w');
  await page.keyboard.up('ArrowRight');
  await capture('together');
  await press('Space');
  await press('ShiftRight');
  await capture('charge', 110);
  await wait(480);
  await capture('brothers');
  assert.ok(resume, 'Could not complete an opening mission');
}
async function surge({ page, by, press, capture }) {
  const until = Date.now() + 102000;
  const times = [8, 15, 21];
  while (times.length && Date.now() < until) {
    if (await page.locator('.j-recap').isVisible()) break;
    if (await by('card:0').isVisible()) {
      await press('1');
      await page.waitForTimeout(120);
      continue;
    }
    const status = await page.evaluate(() => ({
      time: document.querySelector('#j-time span')?.textContent,
      blocked: !!document.querySelector('dialog[open],.j-gain'),
    }));
    const time = (status.time || '0').split(':').reduce((total, v) => total * 60 + Number(v), 0);
    if (!status.blocked && time >= times[0] && (await capture('endless-' + times[0], 0))) times.shift();
    await page.waitForTimeout(118);
  }
  assert.equal(times.length, 0, 'The endless encounter ended before the selected frame');
}
const bonus = {
  junak: async (qa) => {
    await qa.click('challenges');
    await qa.click('mode:endless');
    await surge(qa);
  },
  katun: async ({ click, capture }) => {
    await click('begin');
    await click('market');
    await click('tab:1');
    await capture('exchange', 440);
  },
};
const scripts = { odbrana: defend, katun: homestead, junak: courier };
const list = process.argv.slice(2);
if (list[0] === '--extras') {
  for (const sku of list.length > 1 ? list.slice(1) : Object.keys(bonus)) await run(sku, true);
} else
  for (const sku of list.length ? list : all) {
    await run(sku);
    if (Object.hasOwn(bonus, sku)) await run(sku, true);
  }
