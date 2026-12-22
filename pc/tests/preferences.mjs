import { start } from './ui.mjs';
import { all, edition } from '../scripts/edition.mjs';
import assert from 'node:assert/strict';

const list = process.argv.slice(2);
for (const sku of list.length ? list : all) {
  const { demo, game } = edition(sku);
  const { click, by, page, press, shot, end } = await start(sku, {
    width: demo ? 1024 : 1440,
    height: demo ? 640 : 810,
    target: 'preferences',
    locale: demo ? 'sr-Latn-ME' : 'en-US',
  });
  const remap = async (code, key) => {
    await click('remap:' + code);
    await press(key);
  };
  const label = (key) => by('remap:' + key).innerText();
  const volume = async (type, key) => page.locator('[data-level="' + type + '"]').press(key);
  try {
    // Reset the backing stores as on a display device change. Exercise the
    // restoration path without resizing the window or navigating away.
    const recovered = await page.evaluate(async () => {
      const landscape = document.querySelector('#cover canvas.panorama');
      const foreground = document.querySelector('#cover canvas.wind');
      const small = document.createElement('canvas');
      small.width = 72;
      small.height = 48;
      const probe = small.getContext('2d', { willReadFrequently: true });
      const sample = () => {
        probe.clearRect(0, 0, small.width, small.height);
        probe.drawImage(foreground, 0, 0, small.width, small.height);
        const painted = probe
          .getImageData(0, 0, small.width, small.height)
          .data.some((v, i) => i % 4 === 3 && v > 64);
        const c = landscape.getContext('2d');
        return [
          painted,
          c.getImageData(12, 12, 1, 1).data[3],
          c.getImageData(landscape.width * 0.54, landscape.height * 0.85, 1, 1).data[3],
        ];
      };
      const before = sample();
      for (const plate of [landscape, foreground]) {
        plate.width = plate.width;
        plate.dispatchEvent(new Event('contextrestored'));
      }
      const cleared = sample();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return [before, cleared, sample()];
    });
    assert.deepEqual(recovered, [
      [true, 255, 255],
      [false, 0, 0],
      [true, 255, 255],
    ]);
    console.log(sku, 'restored both cover layers after a simulated display reset.');
    // Observe the signal sent to Web Audio. No speakers or microphone required.
    await page.evaluate(() => {
      const data = (window.audioQA = { effects: 0, track: null, level: () => 0 });
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration > 0) data.effects++;
        return start.apply(this, args);
      };
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (...args) {
        if (this instanceof MediaElementAudioSourceNode) data.track = this.mediaElement;
        if (args[0] === this.context.destination) {
          const meter = this.context.createAnalyser();
          connect.call(this, meter);
          const buf = new Float32Array(meter.fftSize);
          data.level = () => {
            meter.getFloatTimeDomainData(buf);
            return Math.max(...buf);
          };
        }
        return connect.apply(this, args);
      };
    });
    await click('settings');
    await page.waitForFunction(
      () => window.audioQA.track?.currentTime > 1.6 && window.audioQA.level() > 0.0001,
    );
    const seconds = await page.evaluate(() => window.audioQA.track.duration);
    assert.ok(seconds > 15);
    await volume('music', 'Home');
    await volume('effects', 'Home');
    await page.waitForTimeout(1250);
    const peak = () => page.evaluate(() => window.audioQA.level());
    assert.ok((await peak()) < 0.00005, 'Muted master mix');
    const count = () => page.evaluate(() => window.audioQA.effects);
    const before = await count();
    await click('bindings');
    await press('Escape');
    assert.equal(await count(), before);
    await click('settings');
    await volume('effects', 'End');
    await click('bindings');
    await page.waitForFunction((n) => window.audioQA.effects > n, before);
    const fx = await count();
    assert.ok(fx > before);
    await shot('bindings');
    await remap('Space', 'z');
    assert.equal(await label('Space'), 'Z');
    const target = game === 'katun' ? 'KeyI' : game === 'odbrana' ? 'KeyQ' : 'KeyW';
    await remap(target, 'z');
    assert.equal(await label('Space'), target.at(-1));
    assert.equal(await label(target), 'Z');
    await remap('Space', 'Escape');
    assert.equal(await label('Space'), target.at(-1));
    await click('defaults');
    assert.equal(await label('Space'), 'Space');
    await remap('Space', 'z');
    if (game === 'junak') await remap('ArrowRight', 'l');
    await press('Escape');
    if (!demo) {
      await click('achievements');
      assert.equal(await page.locator('.p-die').count(), game === 'odbrana' ? 12 : 10);
      await shot('medals');
      await press('Escape');
    }
    await page.reload();
    await click('settings');
    await click('bindings');
    assert.equal(await label('Space'), 'Z');
    await press('Escape');
    if (game === 'odbrana') {
      await click('campaign');
      await click('launch:story');
      await click('pad:0');
      await press('1');
      assert.equal(await by('send').locator('kbd').textContent(), 'Z');
      await press('Space');
      assert.match(await page.locator('#o-wave').innerText(), /^0/);
      await press('z');
      await page.waitForTimeout(500);
      assert.match(await page.locator('#o-wave').innerText(), /^1/);
    } else if (game === 'katun') {
      await click('begin');
      await press('z');
      await shot('remapped');
      assert.match(await by('clock').getAttribute('class'), /chosen/);
      await press('z');
      assert.doesNotMatch(await by('clock').getAttribute('class'), /chosen/);
      await click('goal:0');
    } else {
      await click('begin');
      await click('join');
      await click('play:0');
      const read = () => page.evaluate(() => JSON.parse(window.game1876.mirror['junak.pc.1.campaign']));
      const prev = await read();
      await page.keyboard.down('l');
      await press('z');
      await page.waitForTimeout(570);
      await page.keyboard.up('l');
      await press('Escape');
      const now = await read();
      assert.equal(now.dashId, 1);
      assert.ok(now.ally.hero.x > prev.ally.hero.x + 40);
    }
    console.log(sku, 'music playback', seconds.toFixed(2), 's, mute, effect, rebind and restore passed');
  } catch (e) {
    await shot('failure');
    throw e;
  } finally {
    await end();
  }
}
