import { start, shot } from './runner.mjs';
import assert from 'node:assert/strict';
const run = await start(),
  p = await run.fresh(1366, 800),
  tag = process.env.HARDWARE ? 'pcgpu' : 'browser';
const click = (k) => p.locator(`[data-pc="${k}"]:visible`).first().click();
const sel = (k) => p.locator(k).first();
const press = (k) => p.keyboard.press(k),
  pause = (n) => p.waitForTimeout(n);
const snap = (k) => shot(p, tag + '-' + k);
async function drag(x, y, toX, toY, button = 'left') {
  await p.mouse.move(x, y);
  await p.mouse.down({ button });
  await p.mouse.move(toX, toY, { steps: 9 });
  await p.mouse.up({ button });
  await pause(586);
}
const center = async (target) => {
  const r = await target.boundingBox();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
try {
  await click('slot:3');
  await p.locator('.k-view').waitFor();
  await pause(635);
  const world = await center(sel('.k-view'));
  const home = sel('[data-plot][aria-label=Home]');
  const before = await center(home);
  await drag(before.x, before.y, before.x + 138, before.y - 45);
  if (await sel('.k-cue').isVisible()) await p.mouse.click(before.x + 177, before.y + 19);
  const after = await center(home);
  console.log('Moved', before, after);
  assert.ok(Math.hypot(before.x - after.x, before.y - after.y) > 46, 'drag home');
  await click('build');
  await click('plan:pine');
  await p.mouse.move(after.x, after.y);
  await snap('invalid');
  await p.mouse.click(after.x, after.y);
  assert.ok(await sel('.k-cue').isVisible(), 'reject collisions');
  await p.mouse.click(before.x, before.y + 21);
  await sel('.k-cue').waitFor({ state: 'hidden' });
  await pause(2935);
  await snap('built');
  await drag(world.x - 69, world.y + 29, world.x - 340, world.y - 123);
  await snap('orbit');
  // An orbit changes both coordinates. A house near the pivot can have a
  // small horizontal delta, particularly when the pitch changes in the drag.
  const rotated = await center(home);
  console.log('Orbit', after, rotated);
  assert.ok(Math.hypot(rotated.x - after.x, rotated.y - after.y) > 55, 'orbit moved the house on screen');
  await drag(world.x, world.y, world.x - 83, world.y - 58, 'right');
  await p.mouse.wheel(0, -320);
  await pause(445);
  assert.notEqual(await p.locator('[data-pc=fit]').innerText(), '100%');
  await press('0');
  await pause(683);
  await press('v');
  await p.locator('.walking').waitFor();
  await press('j');
  await pause(174);
  await snap('jump');
  await press('h');
  await pause(295);
  assert.equal(await sel('.k-top').isVisible(), false);
  await p.mouse.move(114, 183);
  await snap('vista');
  await press('h');
  await press('v');
  await click('season:2');
  await sel('.k-changing').waitFor({ state: 'detached' });
  await p.locator('.k-switch').click();
  await snap('autumn');
  await press('v');
  await click('season:3');
  await sel('.k-changing').waitFor({ state: 'detached' });
  await press('v');
  await snap('snow');
  await click('pause');
  await click('home');
  await p.reload();
  await click('begin');
  const restored = await center(home);
  console.log('Restored', restored);
  assert.ok(Math.abs(restored.x - after.x) < 3, 'relocation persisted');
  await click('season:0');
  await sel('.k-changing').waitFor({ state: 'detached' });
  await click('pace:4');
  await press('v');
  await pause(7361);
  await snap('twilight');
  await pause(4144);
  await snap('night');
  console.log(
    'Relocate, collision, build, orbit, pan, zoom, walk, jump, photo view, all seasons and reload passed',
  );
} catch (err) {
  await snap('error');
  console.log((await p.locator('body').innerText()).slice(0, 455));
  throw err;
} finally {
  await run.close();
}
