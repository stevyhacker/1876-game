import { start, shot } from './runner.mjs';
import assert from 'node:assert/strict';
const run = await start();
const p = await run.fresh(1144, 720, { reducedMotion: 'no-preference' });
const snap = async (id) => shot(p, 'trail-' + id);
const call = p.locator('.k-bells');
const pause = (ms) => p.waitForTimeout(ms);
const total = async (k) => Number(await p.locator('[data-stock=' + k + ']').innerText());
try {
  await p.locator('.trail-start').click();
  await p.locator('.walking').waitFor();
  await p.mouse.move(623, 182);
  await snap('start');
  if (process.argv.includes('frozen')) await p.locator('[data-pc=clock]').click();
  const hay = await total('hay');
  for (let i = 0; i < 4; i++) {
    console.log('Going', i, await call.innerText());
    await call.click();
    await p.mouse.move(621, 302);
    await pause(220);
    if (i === 2) {
      await pause(3700);
      await snap('bridge');
    }
    for (let j = 0; j < 280; j++) {
      if (!(await call.isVisible())) break;
      const s = await call.innerText();
      if (s.includes(i + 1 + '/3') || (i === 2 && s.includes('Return'))) break;
      if (j > 3 && !s.includes('Stop')) {
        console.log('Route stopped', await call.innerText());
        if (i !== 3 || j >= 150) throw Error('Trail blocked');
        await call.click();
      }
      await pause(166);
    }
    if (i < 3) await snap('found' + i);
  }
  await call.waitFor({ state: 'hidden', timeout: 20000 });
  await snap('reward');
  assert.ok((await total('hay')) >= hay + 3, 'hay reward');
  await p.locator('[data-pc=pause]').click();
  await p.locator('dialog [data-pc=home]').click();
  await p.reload();
  await p.locator('.trail-start').click();
  await p.locator('.walking').waitFor();
  assert.equal(await call.isVisible(), false, 'completed search must persist');
  await snap('restored');
  console.log('Lost lambs, escort across bridge, reward and save passed');
} catch (err) {
  console.log(await call.textContent().catch(() => ''));
  await snap('failure');
  throw err;
} finally {
  await run.close();
}
