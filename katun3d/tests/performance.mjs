import { start, shot } from './runner.mjs';
const run = await start();
const t0 = Date.now();
try {
  const p = await run.fresh(1600, 960);
  await p.locator('[data-pc=begin]').waitFor();
  console.log(
    'Ready in',
    Date.now() - t0,
    'ms, renderer',
    await p.locator('#k-world').evaluate((n) => {
      const gl = n.getContext('webgl2');
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'private';
    }),
  );
  const measure = async (id) => {
    await p.waitForTimeout(1200);
    console.log(
      id,
      await p.evaluate(async () => {
        const list = [],
          t0 = performance.now();
        let last = t0;
        while (performance.now() - t0 < 4800) {
          await new Promise((ok) => requestAnimationFrame(ok));
          const now = performance.now();
          list.push(+(now - last).toFixed(2));
          last = now;
        }
        list.sort((a, b) => a - b);
        const c = document.querySelector('#k-world');
        return {
          fps: +((1000 * list.length) / (last - t0)).toFixed(1),
          median: list[list.length >> 1],
          p95: list[Math.floor(list.length * 0.95)],
          canvas: [c.width, c.height],
        };
      }),
    );
  };
  await p.locator('[data-pc=begin]').click();
  await p.locator('.k-view[data-mode=farm]').waitFor();
  await measure('farm');
  await p.locator('.k-switch').click();
  await measure('foot');
  await p.keyboard.down('e');
  await measure('orbit');
  await p.keyboard.up('e');
  await shot(p, 'hardware-walk');
} finally {
  await run.close();
}
