// Capture the living title composition without the menu, directly from the game.
import { start, shot, shots } from './runner.mjs';
import { resolve } from 'node:path';
const run = await start();
try {
  const p = await run.fresh(1200, 630, { reducedMotion: 'reduce' });
  console.log('Renderer', await p.locator('#k-world').getAttribute('data-renderer'));
  await p.locator('.dimension').waitFor();
  await p.screenshot({
    style:
      '.p-homefoot,.p-utils,.p-launch{visibility:hidden}.pc .p-imprint{top:7.93%!important}.pc .p-imprint .dimension{font-size:26px!important;margin-top:18px}.pc .p-tint{background:linear-gradient(0deg,#0a1b27b3,transparent 26%)}',
    path: resolve(shots, 'katun-3d.jpg'),
    type: 'jpeg',
    quality: 93,
    animations: 'disabled',
  });
  await p.setViewportSize({ width: 1440, height: 864 });
  await shot(p, 'menu3d');
  await p.locator('[data-pc="begin"]').click();
  await p.mouse.move(11, 141);
  await shot(p, 'farm3d');
  await p.keyboard.press('v');
  await p.keyboard.press('h');
  await p.mouse.move(22, 37);
  await p.waitForTimeout(553);
  await shot(p, 'walk3d');
  await p.keyboard.press('h');
  await p.locator('.k-bells').click();
  await p.mouse.move(9, 225);
  await p.waitForTimeout(496);
  await shot(p, 'rescue3d');
} finally {
  await run.close();
}
