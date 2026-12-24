// Black-box first visit on a clean profile. Never read application internals.
import { start, shot } from './runner.mjs';
import { strict as assert } from 'node:assert';
const run = await start();
const host = new URL(run.url).origin;
const name = 'live-' + (process.env.BROWSER || 'chromium');
try {
  const p = await run.fresh(1280, 756);
  const choose = async (id) =>
    p
      .locator('[data-pc="' + id + '"]:visible')
      .first()
      .click();
  const renderer = await p.locator('#k-world').getAttribute('data-renderer');
  console.log('URL', p.url(), 'Renderer', renderer);
  assert.equal(await p.title(), 'Katun 1876 · 3D');
  assert.match(renderer, /^(software|webgl2)$/);
  const score = p.waitForResponse((r) => new URL(r.url()).pathname.endsWith('.mp3') && r.ok(), {
    timeout: 50000,
  });
  await shot(p, name + '-title');
  await p.locator('.trail-start').click();
  await p.locator('.walking').waitFor();
  const follow = p.locator('.k-bells');
  await follow.click();
  await p.mouse.move(18, 48);
  await p.waitForFunction(() => document.querySelector('.k-bells')?.innerText.includes('1/3'), null, {
    timeout: 70000,
  });
  await shot(p, name + '-lamb');
  console.log('Found a lost lamb, score HTTP', (await score).status());
  await p.keyboard.press('v');
  await p.locator('.walking').waitFor({ state: 'hidden' });
  const before = await p.locator('[data-plot].built').count();
  const forest = p.locator('[data-plot][aria-label="Forest"]:visible:not(.waiting)').first();
  await forest.click();
  await choose('build');
  await choose('plan:haystack');
  await p.locator('.k-cue').waitFor();
  await p.keyboard.press('Enter');
  await p.locator('.k-cue').waitFor({ state: 'hidden' });
  const count = () => p.locator('[data-plot].built').count();
  const built = await count();
  assert.ok(built === before + 1, 'placed the hay shed');
  await choose('tasks');
  await shot(p, name + '-farm');
  await choose('pause');
  await p.locator('dialog [data-pc=home]').click();
  const hosts = await p.evaluate(() => [
    ...new Set(
      performance
        .getEntriesByType('resource')
        // The published edition loads the first-party consent check even
        // with Do Not Track set. No tracker or ingest request should follow.
        .filter(
          (r) => /^https?:/.test(r.name) && r.name !== 'https://stevan.bogosavljevic.me/site-analytics.js',
        )
        .map((r) => new URL(r.name).origin),
    ),
  ]);
  assert.deepEqual(hosts, [host]);
  await p.reload();
  await p.locator('.trail-start').click();
  await p.locator('.walking').waitFor();
  await p.locator('.k-bells').filter({ hasText: '1/3' }).waitFor();
  assert.equal(await count(), built, 'saved buildings');
  console.log(
    'New farm, 3D trail, harvest, hay shed and save reload passed. Only game assets and the optional analytics loader were requested.',
  );
} finally {
  await run.close();
}
