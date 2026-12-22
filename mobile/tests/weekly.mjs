import { run } from './harness.mjs';
import { defend } from './commander.ts';
import { trial } from '../odbrana/front.ts';
import { weekAt } from '../odbrana/campaign.ts';
import { privateServer } from '../server/private.mjs';
import { once } from 'node:events';
import assert from 'node:assert/strict';

await run('odbrana', async ({ origin, page, snap, tap }) => {
  const { server, summary } = privateServer({ origins: [origin] });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const service = 'http://127.0.0.1:' + server.address().port;
  const click = (action) => tap('section:not([inert]) button[data-action="' + action + '"]:visible');
  try {
    await page.addInitScript((api) => {
      window.sent = [];
      window.Native1876 = {
        postMessage(data) {
          window.sent.push(JSON.parse(data));
        },
      };
      window.game1876 = { store: true, service: api };
      localStorage.setItem('1876.language', '"en"');
    }, service);
    await page.goto(origin);
    await click('map');
    await click('chapter:1');
    await click('buy:campaign');
    assert.ok(await page.evaluate(() => window.sent.some((x) => x.type === 'buy' && x.value === 'campaign')));
    await page.evaluate(() => window.onMountainEvent({ type: 'owned', payload: ['campaign'] }));
    assert.equal(await page.locator('[data-action="buy:campaign"]').count(), 0);
    await click('team');
    await click('face:2');
    await snap('novak');
    await click('face:3');
    await snap('milica');
    await click('week');
    assert.equal(summary().length, 0);
    await click('settings');
    await click('analytics');
    await page.waitForTimeout(220);
    assert.equal(summary()[0].event, 'open');
    await click('back');
    const config = trial(weekAt());
    const played = [2, 0, 1, 3].map((s) => defend(config, s)).find((b) => b.mode === 'won');
    const tape = played.snapshot();
    // Replay real test commands in the packed game from just before victory.
    await page.evaluate(
      (replay) => {
        localStorage.setItem('odbrana:mobile:1:weekly', JSON.stringify(replay));
      },
      { ...tape, at: tape.at - 25, moves: tape.moves.filter((m) => m[0] <= tape.at - 25) },
    );
    await click('home');
    await click('week');
    await click('continue:weekly');
    await page.waitForSelector('[data-action=submit]');
    await snap('victory');
    assert.equal((await fetch(service + '/v1/scores').then((r) => r.json())).scores.length, 0);
    // Drop the first receipt after the real service has verified the result.
    await page.evaluate(() => {
      const original = window.fetch;
      window.fetch = async (url, opt) => {
        const response = await original(url, opt);
        if (String(url).endsWith('/v1/scores') && opt?.method === 'POST') {
          window.fetch = original;
          await response.text();
          throw new TypeError('connection lost after upload');
        }
        return response;
      };
    });
    await click('submit');
    await page.waitForFunction(() =>
      document.querySelector('[data-action=submit]')?.innerText.includes('replay saved'),
    );
    const first = await fetch(service + '/v1/scores').then((r) => r.json());
    assert.equal(first.scores.length, 1);
    await page.reload();
    await click('week');
    await snap('retry');
    await click('submit');
    await page.waitForFunction(() =>
      document.querySelector('[data-action=submit]')?.innerText.includes('Recorded'),
    );
    await page.waitForFunction(() => document.getElementById('scores')?.innerText.includes('★'));
    await snap('score');
    const { scores } = await fetch(service + '/v1/scores').then((x) => x.json());
    assert.deepEqual(scores, first.scores);
    assert.equal(scores[0].score, played.score);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('odbrana:ranking:best'))), null);
    await click('settings');
    await click('analytics');
    await click('back');
    const totals = summary();
    await click('start:weekly');
    await page.waitForTimeout(210);
    assert.deepEqual(summary(), totals);
    console.log(
      'Server verified',
      played.score,
      'points across',
      tape.at,
      'steps',
      summary().map((x) => x.event),
    );
  } finally {
    server.close();
  }
});
