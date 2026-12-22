import assert from 'node:assert/strict';
import { probe } from '../../scripts/audio-meter.mjs';
import { run } from './harness.mjs';
for (const app of ['odbrana', 'katun', 'junak']) {
  await run(app, async ({ page, tap, origin }) => {
    const tower = app === 'odbrana';
    const click = (action) =>
      tap(
        tower
          ? `section:not([inert]) button[data-action="${action}"]:visible`
          : `dialog[open] [data-action="${action}"]:visible, #app:not(:has(dialog[open])) [data-action="${action}"]:visible`,
      );
    const close = () => click(tower ? 'back' : 'close');
    const song = () =>
      page.waitForFunction(
        () =>
          window.song &&
          !window.song.paused &&
          window.audioMeter.musicPeak > 0.002 &&
          window.song.currentTime > 0.1,
      );
    const pause = () => page.waitForFunction(() => window.song?.paused);
    const music = () => click(tower ? 'melody' : 'score');
    const options = () => click(tower ? 'settings' : 'options');
    const requests = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:'))
        requests.push(r.url());
    });
    await page.addInitScript(probe);
    await page.addInitScript(() => {
      const mirror = JSON.parse(sessionStorage.getItem('native') || '{}');
      window.game1876 = { mirror };
      window.sent = [];
      window.Native1876 = {
        postMessage: (raw) => {
          const event = JSON.parse(raw);
          if (event.type === 'save') {
            mirror[event.key] = event.value;
            sessionStorage.setItem('native', JSON.stringify(mirror));
          }
          window.sent.push(event.type);
        },
      };
    });
    await page.goto(origin);
    await page.context().setOffline(true);
    assert.equal(await page.evaluate(() => window.audioMeter.tracks), 0);
    await click('play');
    if (tower) await click('start:story');
    await song();
    await page.waitForFunction(() => window.audioMeter.samples.length > 0);
    assert.ok(
      await page.evaluate(
        () => window.song.loop && window.song.duration > 90 && window.audioMeter.peak > 0.001,
      ),
    );
    const position = await page.evaluate(() => window.song.currentTime);
    await page.evaluate(() => window.onMountainEvent({ type: 'suspend' }));
    await pause();
    await page.evaluate(() => window.onMountainEvent({ type: 'resume' }));
    await close();
    await song();
    assert.ok((await page.evaluate(() => window.song.currentTime)) >= position - 0.05);
    await page.evaluate(() => {
      window.song.currentTime = window.song.duration - 2.5;
    });
    await page.waitForFunction(() => window.song.currentTime > window.song.duration - 2.7);
    await page.waitForFunction(() => window.song.currentTime < 4);
    await page.evaluate(() => {
      window.audioMeter.musicPeak = 0;
    });
    await song();
    await click('pause');
    await pause();
    if (tower) await options();
    await music();
    await click('tactile');
    const before = await page.evaluate(() => window.audioMeter.samples.length);
    await close();
    if (tower) await close();
    await page.waitForFunction((n) => window.audioMeter.samples.length > n, before);
    assert.ok(await page.evaluate(() => window.song.paused && window.audioMeter.tracks === 1));
    const readings = await page.evaluate(() => ({
      duration: Math.round(window.song.duration),
      peak: window.audioMeter.peak,
      music: window.audioMeter.musicPeak,
      cues: window.audioMeter.samples.length,
      mirror: window.game1876.mirror['1876.music'],
    }));
    assert.equal(readings.mirror, 'false');
    assert.deepEqual(requests, []);
    console.log(app, JSON.stringify(readings));
    // Evict the browser cache. The fallback host profile retains mixer settings.
    await page.context().setOffline(false);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await options();
    assert.equal(
      await page
        .locator(`[data-action="${tower ? 'melody' : 'score'}"]:visible`)
        .first()
        .innerText()
        .then((t) => t.toLowerCase().trim().endsWith('ne')),
      true,
    );
    const h = await page.evaluate(() => window.sent.filter((type) => type === 'haptic').length);
    assert.equal(h, 0);
    await music();
    await close();
    await song();
  });
}
