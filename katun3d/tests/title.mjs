import { start, shot } from './runner.mjs';
const run = await start();
try {
  for (const spec of process.argv.slice(2).length ? process.argv.slice(2) : ['1152x720']) {
    const [w, h] = spec.split('x').map(Number);
    const p = await run.fresh(w, h, { reducedMotion: 'reduce' });
    await shot(p, 'cover' + spec);
    console.log(await p.locator('#k-world').evaluate((c) => [c.width, c.height]));
    await p.close();
  }
} finally {
  await run.close();
}
