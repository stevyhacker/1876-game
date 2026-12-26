// Exercise actual UI only. On Patch use the CLI's loopback ?test=1 server.
// The hosted website's real client can be tested without sending a hit.
import { strict as assert } from 'node:assert';
import { start, shot } from './runner.mjs';

const mode = process.env.FUNNEL || 'local';
const phone = process.argv.includes('phone');
const run = await start();
const website = 'https://katun.bogosavljevic.me/';
const metrics = new Map();
const sounds = [];
const errors = [];
const tag = 'onboarding-' + mode + (phone ? '-touch' : '-desk');
const p = await run.browser.newPage({
  viewport: phone ? { width: 393, height: 812 } : { width: 1334, height: 768 },
  isMobile: phone,
  hasTouch: phone,
  serviceWorkers: 'block',
  locale: 'en-US',
});
p.setDefaultTimeout(22000);
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200));
});
p.on('request', (req) => {
  if (/\.(wav|mp3)($|[?])/.test(req.url())) sounds.push(req.url().split('/').pop());
});
const frames = () =>
  p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const press = (selector) => (phone ? p.locator(selector).first().tap() : p.locator(selector).first().click());
const command = (name) => press('[data-pc="' + name + '"]:visible');
const follow = async () => {
  if (phone) await press('.k-bells');
  else await p.keyboard.press('g');
};
async function traceWeb(route) {
  const req = route.request();
  const u = new URL(req.url());
  if (u.origin === new URL(website).origin && /^[\/a-z0-9_.-]+$/i.test(u.pathname)) {
    if (process.env.RELEASED) return route.continue();
    const response = await route.fetch({ url: new URL(u.pathname, run.url).href });
    return route.fulfill({ response });
  }
  if (
    ['https://stevan.bogosavljevic.me/site-analytics.js', 'https://insights.bizstats.me/script.js'].includes(
      req.url(),
    )
  )
    return route.continue();
  if (u.origin === 'https://insights.bizstats.me' && u.pathname === '/api/ingest') {
    const headers = {
      'access-control-allow-origin': new URL(website).origin,
      'access-control-allow-methods': 'OPTIONS, POST',
      'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
    };
    if (req.method() === 'POST') {
      const payload = req.postDataJSON()?.payload;
      const key = payload?.name || 'pageview';
      if (metrics.has(key)) errors.push('Duplicate event: ' + key);
      metrics.set(key, payload?.data || {});
    }
    return route.fulfill({ status: 200, headers, json: {} });
  }
  return route.abort();
}

try {
  if (mode === 'web') {
    assert.equal(new URL(run.url).hostname, '127.0.0.1');
    await p.context().route('**/*', traceWeb);
  } else {
    assert.ok(['patch', 'local'].includes(mode));
    assert.ok(['localhost', '127.0.0.1'].includes(new URL(run.url).hostname));
    if (mode === 'patch') assert.equal(new URL(run.url).searchParams.get('test'), '1');
  }
  await p.goto(mode === 'web' ? website : run.url, { waitUntil: 'domcontentloaded' });
  await p.locator('.primary.trail-start').waitFor();
  assert.match(await p.locator('.primary').first().textContent(), /Find the lambs/i);
  assert.equal(await p.locator('.farm-start').innerText(), 'Farm');
  if (mode === 'patch') assert.equal(await p.evaluate(() => typeof window.patch?.track), 'function');
  await p.evaluate(() => document.fonts.ready);
  await shot(p, tag + '-start');
  assert.deepEqual(sounds, [], 'No hosted audio before gameplay');
  if (phone) await press('.primary.trail-start');
  else await p.keyboard.press('Enter');
  await p.locator('.walking .k-bells').waitFor();
  assert.equal(await p.locator('.k-side').isVisible(), false);
  await frames();
  await shot(p, tag + '-walk');
  const hay = () => p.locator('[data-stock=hay]').evaluate((el) => Number(el.textContent));
  const initial = await hay();
  for (const step of ['1/3', '2/3', 'Return', 'reward']) {
    await follow();
    if (step === 'reward') await p.locator('.k-onward').waitFor({ timeout: 45000 });
    else await p.locator('.k-bells').filter({ hasText: step }).waitFor({ timeout: 45000 });
    if (step === '1/3' || step === '2/3') assert.match(await p.locator('.k-bells').innerText(), /Next lamb/);
    console.log('Reached', step);
  }
  assert.ok((await hay()) >= initial + 3);
  assert.ok(
    sounds.some((x) => x.endsWith('.mp3')),
    'song loads in gameplay',
  );
  assert.ok(
    sounds.some((x) => x.endsWith('.wav')),
    'gameplay sounds load on demand',
  );
  await shot(p, tag + '-reward');
  await press('.k-onward');
  await p.locator('[data-mode="farm"]').waitFor();
  await p.locator('.k-side .k-goal').first().waitFor();
  if (phone) assert.ok(await p.locator('.k-expanded').count());
  await shot(p, tag + '-estate');
  if (phone) {
    await press('.k-rate');
    await press('.k-rate');
  } else await command('pace:4');
  for (let n = 0; n < 5; n++) {
    if (phone && !(await p.locator('.k-side').isVisible())) await press('.k-onward');
    const next = p.locator('.k-goal:not(.complete)').first();
    if (!(await next.count())) break;
    const action = await next.getAttribute('data-pc');
    console.log('Goal', action);
    await command(action);
    if (action === 'goal:1') {
      await p.locator('.k-cue').waitFor();
      if (phone) await command('suggest');
      else await p.keyboard.press('Enter');
      await p.locator('.k-cue').waitFor({ state: 'hidden' });
    }
    await p.waitForFunction(
      (id) => document.querySelector('[data-pc="' + id + '"]')?.classList.contains('complete'),
      action,
    );
  }
  await p.locator('[data-pc=next]:enabled').waitFor();
  await command('next');
  await p.locator('.k-changing').waitFor({ state: 'detached' });
  await p.locator('#k-date').filter({ hasText: 'Summer' }).waitFor({ state: 'attached' });
  await frames();
  await shot(p, tag + '-summer');
  if (process.argv.includes('minute')) {
    await p.waitForTimeout(35000);
    if (mode === 'web') {
      for (const interval of [30, 60])
        assert.equal(metrics.get('katun_visible_' + interval + 's')?.found_lamb, true);
    }
  }
  if (mode === 'web') {
    for (let i = 0; i < 25 && !metrics.has('katun_season_advanced'); i++) await p.waitForTimeout(100);
    console.log('Intercepted', [...metrics.keys()].join(' '));
    for (const key of [
      'game_start',
      'katun_menu_ready',
      'katun_start_selected',
      'katun_gameplay_ready',
      'katun_first_action',
      'katun_first_lamb',
      'katun_rescue_complete',
      'katun_farm_view',
      'katun_goal_selected',
      'katun_first_goal',
      'katun_spring_complete',
      'katun_season_advanced',
      'katun_performance_sample',
    ])
      assert.ok(metrics.has(key), key);
    assert.equal(metrics.get('katun_first_action').action, 'follow');
    assert.equal(metrics.get('katun_gameplay_ready').path, 'rescue');
    assert.ok(metrics.get('katun_first_lamb').play_ms > 0);
  }
  assert.deepEqual(errors, []);
  console.log('Opening, audio, reward, farm handoff, spring and ascent passed', tag);
} catch (e) {
  console.error(errors, [...metrics.keys()], (await p.locator('body').innerText()).slice(0, 385));
  await shot(p, tag + '-error');
  throw e;
} finally {
  await run.close();
}
