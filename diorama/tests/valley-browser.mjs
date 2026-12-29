import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { gameRules } from '../community/rules.mjs';
import { community } from '../community/server.mjs';
import { pathToFileURL } from 'node:url';

const gl = process.argv.includes('--3d');
const { equip, ValleyFront, defend, trial, weekAt, proofOf, encode, template, basic } = await gameRules(true);
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-dev-shm-usage'],
});
const errors = [];
const server = await community();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const home = 'http://127.0.0.1:' + server.address().port + '/';
const url = pathToFileURL('diorama/dist/odbrana/index.html').href;
const weekly = [2, 0, 1, 3]
  .map((s) => defend(equip(trial(weekAt())), s, true, ValleyFront))
  .sort((a, b) => b.hp - a.hp)[0];
const weeklySave = weekly.snapshot();
weeklySave.at -= 3;
weeklySave.moves = weeklySave.moves.filter((m) => m[0] <= weeklySave.at);
const key = 'pc1876.3d.odbrana.full.';
const record = (save) => JSON.stringify({ save, when: Date.now() });
async function open(address, storage = {}, phone = false) {
  const p = await browser.newPage({
    locale: phone ? 'sr-ME' : 'en-US',
    viewport: phone ? { width: 390, height: 820 } : { width: 1120, height: 704 },
    hasTouch: phone,
    isMobile: phone,
  });
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('ERROR', e.message);
  });
  p.setDefaultTimeout(gl ? 90000 : 14000);
  await p.addInitScript(
    ({ gl, storage, key }) => {
      sessionStorage.setItem('1876.classic.odbrana', gl ? '3d' : 'yes');
      if (!gl && location.protocol === 'file:') {
        window.sent = [];
        window.patch = {
          track: (name, data) => {
            window.sent.push({ name, data });
          },
        };
        if (!Object.keys(storage).length)
          Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
      }
      if (gl) {
        // Single-frame stepping for reproducible captures on software WebGL runners.
        let clock = performance.now(),
          queue = [];
        window.requestAnimationFrame = (f) => queue.push(f);
        window.drawOne = () => {
          clock += 50;
          const jobs = queue;
          queue = [];
          jobs.forEach((f) => f(clock));
        };
      }
      for (const [k, v] of Object.entries(storage)) localStorage.setItem(key + k, v);
    },
    { gl, storage, key },
  );
  await p.goto(address);
  await p.waitForSelector('[data-pc="campaign"]', { state: 'attached' });
  return p;
}
const at = (p, id) => p.locator('[data-pc="' + id + '"]:visible').first();
const click = (p, id) =>
  gl ? p.evaluate((cmd) => document.querySelector('[data-pc="' + cmd + '"]').click(), id) : at(p, id).click();
const shot = async (p, id) => {
  if (!process.env.ODBRANA_SHOTS) return;
  await p.screenshot({ path: process.env.ODBRANA_SHOTS + '/' + id + '.png', timeout: 90000 });
};
async function frame(p) {
  await p.evaluate(async () => {
    window.drawOne();
    const v = document.querySelector('canvas.d-stage');
    if (!v) throw Error('No WebGL canvas');
    const ctx = v.getContext('webgl2');
    const pixels = new Uint8Array(4);
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, pixels);
    if (ctx.isContextLost() || ctx.getError() !== ctx.NO_ERROR) throw Error('Bad frame');
    await document.fonts.ready;
  });
}
try {
  if (gl) {
    // Earn upgrades and create a legal tape in the old mill, then restore and target the bridge.
    const b = new ValleyFront(equip(basic()));
    assert.ok(b.act('place', 0, 0) && b.act('raise', 0, 0) && b.act('send'));
    while (!b.over && b.clock < 7200 && b.cash < b.cost(0, 2)) {
      if (!b.skill && b.enemies.length > 3) b.act('skill');
      if (!b.powers.aid && b.enemies.length > 2) b.act('aid', b.hero.x, b.hero.y);
      b.step();
    }
    assert.ok(b.act('raise', 0, 1));
    const p = await open(url, { 'odbrana.pc.1.story': record(b.snapshot()) });
    await click(p, 'resume:story');
    await frame(p);
    await click(p, 'slide');
    await frame(p);
    await frame(p);
    await shot(p, 'valley-aim');
    assert.equal(await p.locator('.o-aim').count(), 1);
    console.log('WebGL tower upgrade and bridge aim rendered');
    await p.close();
    const marker = b.sites[0];
    assert.ok(b.act('slide', marker.x, marker.y));
    for (let j = 0; j < 64; j++) b.step();
    assert.ok(b.blocked);
    const q = await open(url, { 'odbrana.pc.1.story': record(b.snapshot()) }, true);
    await click(q, 'resume:story');
    await frame(q);
    await frame(q);
    await shot(q, 'valley-bridge');
    console.log('Portrait WebGL bridge collapse restored');
    await q.close();
  } else {
    const p = await open(home, {
      'odbrana.pc.1.weekly': record(weeklySave),
      'odbrana.maps.1': JSON.stringify({
        list: [{ chart: template('Žabljak'), proved: true, original: true }],
        active: 0,
      }),
    });
    await click(p, 'resume:weekly');
    await click(p, 'scores');
    await p.locator('#o-alias').fill('Vuk');
    await click(p, 'local-copy');
    const text = await p.locator('#o-code').inputValue();
    assert.deepEqual(text, encode('run', { name: 'Vuk', proof: proofOf(weekly) }));
    await click(p, 'local-post');
    await p.locator('.o-network .o-standing').waitFor();
    await shot(p, 'valley-week');
    await click(p, 'closeDesk');
    await click(p, 'editor');
    await click(p, 'edit-library');
    await click(p, 'edit-exchange');
    await click(p, 'local-copy');
    const map = await p.locator('#o-code').inputValue();
    assert.ok(map.startsWith('1876-map-'));
    await click(p, 'local-post');
    await p.locator('[data-map]').waitFor();
    await p.close();
    const q = await open(home);
    await click(q, 'weekly');
    await click(q, 'scores');
    assert.match(await q.locator('.o-network .o-standing').innerText(), /Vuk/);
    await click(q, 'closeDesk');
    await click(q, 'editor');
    await click(q, 'edit-library');
    await click(q, 'edit-exchange');
    await q.locator('[data-map]').first().click();
    assert.equal(await q.locator('#o-mapname').inputValue(), 'Žabljak');
    await click(q, 'edit-play');
    await q.locator('.o-stage').waitFor();
    await q.close();
    console.log('Two browser profiles exchanged a score and a custom map via the private service');
    const m = await open(
      url,
      { 'odbrana.valley.company.1': JSON.stringify([{ victories: [0, 1, 2], kit: 0 }]) },
      true,
    );
    for (const id of ['company', 'armory', 'equip:2']) await at(m, id).tap();
    await shot(m, 'valley-kit');
    assert.ok(await at(m, 'equip:3').isDisabled());
    await at(m, 'closeDesk').tap();
    await at(m, 'home').tap();
    for (const id of ['campaign', 'launch:story', 'pad:0', 'build:0', 'send']) await at(m, id).tap();
    assert.equal(
      await m.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.pc.1.story']).save.config.kit),
      2,
    );
    await m.waitForFunction(() => window.sent.length > 0);
    const first = await m.evaluate(() => window.sent);
    assert.equal(first.filter((v) => v.name === 'odbrana_first_action').length, 1);
    assert.equal(first[0].data.rules, 'highlands-1');
    assert.equal(first[0].data.input, 'touch');
    await m.close();
    const r = await open(url);
    await click(r, 'weekly');
    await click(r, 'daily');
    await r.locator('.o-dispatch').waitFor();
    assert.match(await r.locator('.o-dispatch').innerText(), /Daily watch/);
    await click(r, 'home');
    await click(r, 'weekly');
    await click(r, 'scores');
    await r.locator('#o-code').fill(text);
    await click(r, 'local-read');
    assert.match(await r.locator('.o-standing').innerText(), /Vuk/);
    await click(r, 'closeDesk');
    await click(r, 'editor');
    await click(r, 'edit-library');
    await click(r, 'edit-exchange');
    await r.locator('#o-code').fill(map);
    await click(r, 'local-read');
    assert.equal(await r.locator('#o-mapname').inputValue(), 'Žabljak');
    await click(r, 'home');
    await click(r, 'campaign');
    await click(r, 'launch:story');
    await click(r, 'pad:0');
    await click(r, 'build:0');
    await click(r, 'send');
    await r.waitForFunction(() => /0:0[1-9]/.test(document.querySelector('.o-counter').textContent));
    assert.deepEqual(await r.evaluate(() => window.sent), []);
    await r.close();
    console.log('Offline map and score codes, phone kit selection and equipped campaign start passed');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
