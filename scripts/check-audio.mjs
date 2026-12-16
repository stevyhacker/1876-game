// Run on the remote browser runner after play:build. The probe observes Web
// Audio output, never the microphone. It doesn't depend on game internals.
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { chromium, webkit, firefox } from 'playwright';
import { editions } from '../play/editions.mjs';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use a hosted or remote browser runner.');
const engine = process.env.ENGINE || 'chromium';
const browser = await { chromium, webkit, firefox }[engine].launch(
  engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
);

async function checkUpgrade(p, button) {
  // One earned star in an isolated browser context. Refreshing the talents
  // sheet used to cancel the reward before the delayed notes could sound.
  await p.evaluate(() => {
    localStorage.setItem(
      'odbrana-1876:2',
      JSON.stringify({ lines: [{ stars: 1, score: 1000, bestWave: 4 }] }),
    );
  });
  await p.reload();
  await button('campaign').tap();
  await button('talents').tap();
  await p.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.finishedNotes = 0;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.sampleRate === 24000 && this.buffer.duration > 0.5) {
        const end = (args[0] ?? this.context.currentTime) + this.buffer.duration / this.playbackRate.value;
        this.addEventListener('ended', () => {
          if (this.context.currentTime >= end - 0.025) window.finishedNotes++;
        });
      }
      return start.apply(this, args);
    };
  });
  await p.locator('[data-trait="coins"]').tap();
  await p.waitForFunction(() => window.finishedNotes === 4);
}

function probe() {
  const result = (window.audioMeter = { peak: 0, musicPeak: 0, tracks: 0, samples: [], notes: 0 });
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (...args) {
    const to = connect.apply(this, args);
    const song = this instanceof MediaElementAudioSourceNode;
    if (song) {
      result.tracks++;
      window.song = this.mediaElement;
    }
    if (song || args[0] === this.context.destination) {
      // Measure the accompaniment after its volume control, separately from effects.
      const key = song ? 'musicPeak' : 'peak';
      const meter = this.context.createAnalyser();
      meter.fftSize = 4096;
      const data = new Float32Array(meter.fftSize);
      connect.call(song ? args[0] : this, meter);
      setInterval(() => {
        meter.getFloatTimeDomainData(data);
        for (let i = 0; i < data.length; i++) result[key] = Math.max(result[key], Math.abs(data[i]));
      }, 20);
    }
    return to;
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.sampleRate === 24000) result.samples.push(this.buffer.length);
    else result.notes++;
    return start.apply(this, args);
  };
  const note = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    result.notes++;
    return note.apply(this, args);
  };
}

async function check({ slug }) {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: engine !== 'firefox',
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    offline: true,
  });
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const button = (a) => p.locator('button[data-action="' + a + '"]:visible').first();
  const setting = (a) => p.locator('dialog [data-action="' + a + '"]:visible').first();
  const meter = () => p.evaluate(() => window.audioMeter);
  const reset = () =>
    p.evaluate(() => {
      window.audioMeter.peak = 0;
    });
  const audible = () => p.waitForFunction(() => window.audioMeter.peak > 0.005);
  const expectSwitch = async (a, on) => {
    await setting(a).waitFor();
    assert.equal(await setting(a).getAttribute('aria-pressed'), String(on), a);
  };
  const resume = () => setting(slug === 'vucji-do' ? 'resume' : 'close').tap();
  const start = async (music) => {
    await button('play').tap();
    await audible();
    if (music)
      await p.waitForFunction(() => window.audioMeter.musicPeak > 0.003 && window.song.currentTime > 0.35);
    await button('pause').tap();
    await expectSwitch('sound', true);
    if (music) await p.waitForFunction(() => window.song.paused);
  };
  try {
    await p.addInitScript(probe);
    await p.goto(new URL('../play/dist/' + slug + '.html', import.meta.url).href);
    assert.equal((await meter()).samples.length, 0);
    assert.equal((await meter()).tracks, 0, 'audio loaded before interaction');
    await start(true);
    await expectSwitch('score', true);
    const position = await p.evaluate(() => window.song.currentTime);
    assert.ok(await p.evaluate(() => window.song.loop && window.song.duration > 90), 'short or unlooped song');
    const opening = await meter();
    assert.ok(opening.samples.length, 'missing tap');
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      for (const a of ['sound', 'score']) {
        const b = setting(a);
        await b.scrollIntoViewIfNeeded();
        const fits = await b.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.x >= -1 &&
            r.right <= innerWidth + 1 &&
            r.bottom > 0 &&
            r.top < innerHeight &&
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1
          );
        });
        assert.ok(fits, a + ' control at ' + width + '×' + height);
      }
      if (process.env.SHOTS)
        await p.screenshot({ path: '.artifacts/audio/' + engine + '-' + slug + '-' + width + '.png' });
    }
    assert.equal(await p.evaluate(() => window.song.currentTime), position, 'music advanced on pause');
    await p.evaluate(() => {
      window.song.addEventListener('play', () => (window.resumedAt = window.song.currentTime), { once: true });
    });
    await resume();
    await p.waitForFunction((t) => window.song.currentTime > t + 0.12, position);
    assert.ok((await p.evaluate(() => window.resumedAt)) >= position - 0.05, 'song restarted on resume');

    // Leave room for WebKit's buffered audio when seeking near the loop point.
    await p.evaluate(() => {
      window.song.currentTime = window.song.duration - 2.5;
    });
    await p.waitForFunction(() => window.song.currentTime > window.song.duration - 2.6);
    await p.waitForFunction(() => window.song.currentTime < 4);
    await p.evaluate(() => {
      window.audioMeter.musicPeak = 0;
    });
    await p.waitForFunction(() => !window.song.paused && window.audioMeter.musicPeak > 0.003);
    await button('pause').tap();
    await p.waitForFunction(() => window.song.paused);
    assert.equal((await meter()).tracks, 1, 'song duplicated on resume');
    await setting('score').tap();
    await expectSwitch('score', false);
    await setting('sound').tap();
    await expectSwitch('sound', false);
    await p.waitForTimeout(450);
    await reset();
    const silent = await meter();
    await setting('score').tap();
    await expectSwitch('score', true);
    await setting('score').tap();
    await expectSwitch('score', false);
    await p.waitForTimeout(240);
    const muted = await meter();
    assert.ok(muted.peak < 0.0003, 'muted peak ' + muted.peak);
    assert.equal(muted.samples.length, silent.samples.length, 'effects scheduled while muted');
    await setting('sound').tap();
    await expectSwitch('sound', true);
    await audible();
    assert.ok((await meter()).samples.length > silent.samples.length);
    await p.reload();
    await start(false);
    await expectSwitch('score', false);
    await resume();
    // Require a game-specific cue after the resume click has ended. A working
    // menu alone must not make a disconnected simulation pass the check.
    await p.waitForTimeout(240);
    await reset();
    const before = (await meter()).samples.length;
    const expectCue = async (clip) => {
      const frames = (statSync(new URL('../assets/foley/' + clip + '.wav', import.meta.url)).size - 44) / 2;
      await p.waitForFunction(
        ({ before, frames }) => window.audioMeter.samples.slice(before).includes(frames),
        { before, frames },
        { timeout: 9500 },
      );
    };
    switch (slug) {
      case 'vucji-do':
        await p.keyboard.press('KeyW');
        await expectCue('cloth');
        break;
      case 'odbrana':
        await p.locator('.site[data-index="1"]').tap();
        await p.locator('[data-kind="tower"]').tap();
        await expectCue('knock');
        break;
      case 'galop':
        await p.keyboard.down('Shift');
        await expectCue('hoof1');
        await expectCue('wind');
        await p.keyboard.up('Shift');
        break;
      case 'vojvoda':
        await button('card-vuk').tap();
        await button('send-0').tap();
        await expectCue('knock');
        break;
      case 'posljednji-junak':
        await button('dash').tap();
        await expectCue('cloth');
        break;
      case 'katun':
        await p.locator('[data-plot="12"]').tap();
        await expectCue('straw');
        break;
      default:
        throw Error('Add an audio check for ' + slug);
    }
    await audible();
    const played = await meter();
    assert.equal(played.tracks, 0, 'loaded a song with music off');
    assert.equal(played.notes, 0, 'accompaniment scheduled with music off');
    assert.ok(played.peak < 1, 'clipped output');
    if (slug === 'odbrana') await checkUpgrade(p, button);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, slug, 'effects, soundtrack loop, pause, mute, persistence, mobile controls');
  } catch (e) {
    console.error(
      'FAIL',
      engine,
      slug,
      e.message.slice(0, 560),
      errors,
      await meter().catch(() => 'no meter'),
    );
    process.exitCode = 1;
  } finally {
    await p.close();
  }
}
try {
  for (const game of editions) await check(game);
} finally {
  await browser.close();
}
