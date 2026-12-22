import { start, shot } from './runner.mjs';
const run = await start();
try {
  for (const spec of process.argv.slice(2).length ? process.argv.slice(2) : ['1280x760']) {
    const [w, h] = spec.split('x').map(Number);
    const p = await run.fresh(w, h, { hasTouch: w < 800 });
    const click = (s) => p.locator(s).first().click();
    const snap = (k) => shot(p, k + spec);
    await p.locator('[data-pc=begin]').waitFor();
    await snap('cover');
    await click('[data-pc=begin]');
    await p.locator('.k-view[data-mode=farm]').waitFor();
    await snap('farm');
    console.log(
      await p
        .locator('[data-plot]')
        .evaluateAll((nodes) =>
          nodes.map((n) => [
            n.ariaLabel,
            Math.round(parseFloat(n.style.left)),
            Math.round(parseFloat(n.style.top)),
            n.hidden,
          ]),
        ),
    );
    await click('.k-switch');
    await p.locator('.k-view[data-mode=walk]').waitFor();
    await snap('walking');
    await p.keyboard.down('w');
    await p.waitForTimeout(1132);
    await p.keyboard.up('w');
    await snap('moved');
    await click('.k-switch');
    await click('[data-pc=build]');
    await snap('build');
    await p.locator('[data-pc="plan:haystack"]').first().click();
    await snap('plan');
    await p.keyboard.press('Enter');
    await snap('placed');
    await p.close();
  }
} finally {
  await run.close();
}
