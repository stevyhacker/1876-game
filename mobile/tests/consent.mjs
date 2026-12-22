import { run } from './harness.mjs';
import { privateServer } from '../server/private.mjs';
import { once } from 'node:events';
import assert from 'node:assert/strict';

for (const app of ['odbrana', 'katun', 'junak']) {
  await run(app, async ({ origin, page, tap }) => {
    const { server, summary } = privateServer({ origins: [origin] });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const api = 'http://127.0.0.1:' + server.address().port;
      const open = () => tap('[data-action="' + (app === 'odbrana' ? 'settings' : 'options') + '"]:visible');
      const consent = () =>
        tap('[data-action="' + (app === 'odbrana' ? 'analytics' : 'consent') + '"]:visible');
      const day = async (n) => {
        await page.evaluate((days) => {
          window.offsetDays = days;
          window.onMountainEvent({ type: 'resume' });
        }, n);
        await page.waitForTimeout(120);
      };
      const totals = () =>
        Object.fromEntries(
          summary().map(({ app: id, event, total }) => {
            assert.equal(id, app);
            return [event, total];
          }),
        );
      await page.addInitScript((service) => {
        window.game1876 = { service };
        window.offsetDays = 0;
        Date.now = () => Date.UTC(2026, 11, 15, 12) + window.offsetDays * 86400000;
      }, api);
      await page.goto(origin);
      await open();
      assert.deepEqual(totals(), {});
      await consent();
      await day(0);
      await day(0);
      assert.deepEqual(totals(), { open: 1 });
      await day(1);
      await day(1);
      assert.deepEqual(totals(), { open: 2, return1: 1 });
      await day(7);
      await day(7);
      assert.deepEqual(totals(), { open: 3, return1: 1, return7: 1 });
      await consent();
      await day(8);
      await page.reload();
      await day(9);
      assert.deepEqual(totals(), { open: 3, return1: 1, return7: 1 });
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('1876.cohort'))), null);
    } finally {
      server.close();
    }
  });
}
