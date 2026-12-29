// Run on the browser runner. Use the real Umami client but intercept all
// collection requests, including during the live check.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { games, expandedAssets } from './expanded.mjs';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a remote browser runner.');
const live = process.argv.includes('--live');
const webPage = live ? null : (await import('./web-assets.mjs')).webPage;
const assets = live ? null : expandedAssets();
const origin = 'https://play.bogosavljevic.me';
const analytics = 'https://insights.bizstats.me';
const scriptUrl = analytics + '/script.js';
const client = live ? null : await fetch(scriptUrl).then((response) => {
  assert.ok(response.ok);
  return response.text();
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-unsafe-swiftshader'],
});

async function check({ slug, game, kind }, mode = '') {
  const phone = kind === 'mobile';
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 780 },
    hasTouch: phone,
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(30000);
  const url = origin + '/' + slug;
  const errors = [];
  const events = [];
  let scripts = 0;
  const slow = slug === 'odbrana-pc-demo';
  const pending = Promise.withResolvers();
  const optedOut = mode === 'doNotTrack' || mode === 'globalPrivacyControl';
  if (optedOut) await page.addInitScript((key) => {
    Object.defineProperty(navigator, key, { value: key === 'doNotTrack' ? '1' : true });
  }, mode);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(msg.text())) errors.push(msg.text().slice(0, 200));
  });
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (req.isNavigationRequest() && req.url().split('?')[0] === url) {
      if (live) return route.continue();
      const html = webPage(assets.get(slug + '.html').toString(), slug);
      return route.fulfill({ contentType: 'text/html', body: html });
    }
    if (req.url() === 'https://stevan.bogosavljevic.me/site-analytics.js') return route.continue();
    if (slug === 'posljednji-junak-3d' && req.url().startsWith(origin + '/junak-') &&
        /^\/junak-[A-Z0-9]{8}\.(mp3|wav)$/.test(new URL(req.url()).pathname)) return route.continue();
    if (req.url() === scriptUrl) {
      scripts++;
      if (mode === 'blocked') return route.abort();
      if (slow) await pending.promise;
      if (live) return route.continue();
      return route.fulfill({ contentType: 'text/javascript', body: client });
    }
    if (req.url() === analytics + '/api/ingest' && req.method() === 'POST') {
      const event = req.postDataJSON();
      // Junak also sends its own gameplay milestones through this endpoint.
      if (!event.payload.name?.startsWith('junak_')) events.push(event);
      if (slug === 'katun-mobile' && events.length === 1) await pending.promise;
      return route.fulfill({ json: {}, headers: { 'access-control-allow-origin': origin } });
    }
    if (req.url() !== origin + '/favicon.ico') errors.push('Unexpected request ' + req.url().slice(0, 150));
    return route.abort();
  });
  const pc = (action) => page.locator('[data-pc="' + action + '"]:visible').first().click();
  const tap = (action) => page.locator('[data-action="' + action + '"]:visible').first().tap();
  const waitForEvents = async (n) => {
    for (let i = 0; i < 100 && events.length < n && !errors.length; i++) await delay(30);
    assert.deepEqual(errors, []);
    assert.equal(events.length, n, slug + ' ' + mode);
  };
  try {
    const response = await page.goto(url + (live ? '' : '?excluded=yes#private'), { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('script[data-game]').getAttribute('data-game'), slug);
    if (!slow && !optedOut && mode !== 'blocked') await waitForEvents(1);
    if (kind === '3d' && await page.locator('#classic').isVisible()) {
      await page.locator(mode === 'fallback' ? '#classic' : '#enable-3d').click();
    }
    if (phone) {
      await tap('play');
      if (game === 'odbrana') await tap('start:story');
    } else if (game === 'odbrana') {
      if (slug === 'odbrana-pc') {
        await pc('editor');
        await page.locator('#app[data-page="editor"]').waitFor();
        await page.keyboard.press('Escape');
      }
      await pc('campaign');
      await page.locator('[data-pc="launch:story"]').first().waitFor();
      assert.equal(events.length, slow ? 0 : 1);
      await pc('launch:story');
    } else if (game === 'junak') {
      await pc('begin');
      // The hosted first solo mission can go straight to the field.
      if (!await page.locator('#j-field').isVisible()) {
        await page.locator('#j-book').waitFor();
        assert.equal(events.length, 1, 'Atlas counts as gameplay');
        await pc('play:0');
      }
    } else if (game === 'galop') await page.locator('[data-go=race]').click();
    else await pc('begin');
    const field = await page.locator('script[data-game]').getAttribute('data-field');
    if (game === 'galop') {
      // The race marker tracks the live race independently of the HUD's layout.
      await page.locator('.hud').waitFor();
      await page.locator('#' + field + ':not([hidden])').waitFor({ state: 'attached' });
    } else await page.locator('#' + field).waitFor();
    pending.resolve();
    if (optedOut || mode === 'blocked') {
      await delay(100);
      assert.equal(scripts, optedOut ? 0 : 1);
      await waitForEvents(0);
    } else {
      for (let i = 0; i < 100 && events.length < 2; i++) await delay(30);
      assert.equal(events[1]?.payload.name, 'game_start');
      if (slug === 'odbrana-pc') {
        await page.keyboard.press('Escape');
        await pc('home');
        await pc('resume:story');
        await page.locator('#o-gold').waitFor();
      }
      for (let i = 0; i < 80 && events.length < 3; i++) await delay(50);
      assert.equal(scripts, 1);
      assert.deepEqual(events.slice(0, 3).map(({ payload }) => payload.name), [undefined, 'game_start', 'game_time']);
      assert.ok(events.slice(2).every(({ payload }) => payload.name === 'game_time'));
      for (const { type, payload } of events) {
        assert.equal(type, 'event');
        assert.equal(payload.website, 'b79caa10-9e4f-40c5-bf5d-cda3b52af1dd');
        assert.equal(payload.hostname, new URL(origin).hostname);
        assert.equal(payload.tag, slug);
        assert.equal(payload.url, url);
        if (!payload.name) assert.equal(payload.data, undefined);
        else if (payload.name === 'game_start') {
          assert.equal(payload.data.game, slug);
          assert.match(payload.data.play, /^[a-f0-9-]{36}$/);
        } else {
          assert.equal(payload.data.play, events[1].payload.data.play);
          assert.ok(payload.data.seconds > 0);
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log('OK', slug, mode || 'play', events.length);
  } catch (error) {
    console.error(slug, mode, errors.slice(0, 3));
    throw error;
  } finally {
    pending.resolve();
    await page.close();
  }
}

try {
  for (const game of games) await check(game);
  for (const mode of ['doNotTrack', 'globalPrivacyControl', 'blocked'])
    await check(games.find((g) => g.slug === 'odbrana-mobile'), mode);
  await check(games.find((g) => g.slug === 'posljednji-junak-3d'), 'fallback');
} finally {
  await browser.close();
}
