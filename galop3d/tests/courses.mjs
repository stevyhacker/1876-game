import { chromium } from 'playwright';
import { Race } from '../../v3/src/race.ts';
import { jumpCue } from '../../v3/src/race.ts';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const root = new URL('../dist/index.html', import.meta.url);
const shots = fileURLToPath(new URL('../dist/shots/', import.meta.url));
await mkdir(shots, { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, locale: 'en-US' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.setDefaultTimeout(60000);
  await p.goto(root.href);
  const click = (cmd) => p.locator('[data-go=' + cmd + ']').click();
  for (let course = 1; course < 4; course++) {
    const g = new Race(course, 2);
    while (!g.player.finish && g.elapsed < 150) {
      if (jumpCue(g.player, g.next, g.track) === 'ready') g.jump();
      g.boost = g.player.energy > 40;
      g.step();
    }
    const run = { time: g.player.finish, mount: 2, frames: g.trace.frames };
    await click('ghost');
    await p
      .locator('input[type=file]')
      .setInputFiles({
        name: 'ride.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ version: 1, course, run })),
      });
    await p.locator('.hud').waitFor();
    await p.waitForFunction(
      () => Number(document.querySelector('#speed').textContent) > 18,
      {},
      { timeout: 90000 },
    );
    await p.screenshot({ path: shots + 'ride-' + course + '.jpg', quality: 92 });
    if (course === 1 && process.argv.includes('bridge')) {
      await p.waitForFunction(() => parseInt(document.querySelector('#left').textContent) < 530, null, {
        timeout: 300000,
      });
      await p.screenshot({ path: shots + 'bridge.jpg', quality: 92 });
    }
    assert.match(await p.locator('.route').innerText(), new RegExp(g.track.name));
    await click('pause');
    await click('home');
    console.log('Imported race', g.track.name);
  }
  await click('cup');
  await click('champ');
  assert.match(await p.locator('.rank').innerText(), /6/);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
