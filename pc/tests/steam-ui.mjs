// Offline-only bridge contract test. No native driver, account, app IDs or API.
import assert from 'node:assert/strict';
import { start } from './ui.mjs';
import { edition, all } from '../scripts/edition.mjs';

const list = process.argv.slice(2);
for (const sku of list.length ? list : all) {
  const { demo, game } = edition(sku);
  const { by, page, click, press, shot, end } = await start(sku, {
    width: 1366,
    height: 768,
    target: 'client-mock',
  });
  try {
    await page.addInitScript(
      ({ game, demo }) => {
        const actions = [],
          medals = [],
          files = [],
          sent = [];
        const mirror = JSON.parse(sessionStorage.getItem('qa') || '{}');
        window.mock = { actions, medals, files, sent };
        window.highlands = {
          boot: () => ({
            mirror,
            connected: true,
            cloud: true,
            workshop: game === 'odbrana' && !demo,
            store: demo,
          }),
          put: (name, value) => {
            mirror[name] = value;
            sessionStorage.setItem('qa', JSON.stringify(mirror));
          },
          setWindow: (id) => actions.push(id),
          notice: () => {},
          unlock: (id) => medals.push(id),
          exportChart: async (raw) => {
            files.push(JSON.parse(raw));
            return true;
          },
          importChart: async () => JSON.stringify(files[0]),
          library: async () => [
            { id: '9', map: { name: 'broken' } },
            { id: '1', map: { ...files[0], name: 'Vrh' } },
            { id: '2', map: { ...files[0], name: '<bad text>' } },
          ],
          shareChart: async (raw, image, previous) => {
            const thumbnail = new Image();
            thumbnail.src = image;
            await thumbnail.decode();
            sent.push({ map: JSON.parse(raw), width: thumbnail.width, height: thumbnail.height, previous });
            return { id: '91', agreement: !previous };
          },
        };
      },
      { game, demo },
    );
    await page.reload();
    const snapshot = async () => await page.evaluate(() => window.mock);
    if (demo) {
      await click('wishlist');
      assert.deepEqual((await snapshot()).actions, ['store']);
      assert.equal(await by('achievements').count(), 0);
      assert.equal(await by('editor').count(), 0);
      await shot('trial');
      console.log(sku, 'mock parent store action passed');
      continue;
    }
    assert.match(await page.locator('body').innerText(), /Steam Cloud/);
    assert.equal(await by('wishlist').count(), 0);
    if (game === 'katun') {
      await click('begin');
      await click('goal:0');
      await click('pace:4');
      await page.waitForFunction(() => window.mock.medals.includes('FLOCK'));
      await page.reload();
      assert.ok((await snapshot()).medals.includes('FLOCK'));
      await click('achievements');
      assert.ok((await page.locator('.p-medal.won').count()) >= 1);
      console.log('Mocked earned and restored Steam achievements passed.');
    }
    if (game !== 'odbrana') continue;
    await click('editor');
    await click('edit-export');
    await click('edit-library');
    await by('edit-sub:0').waitFor();
    assert.equal(await page.locator('.o-subs button').count(), 1);
    await click('edit-browse');
    await click('edit-sub:0');
    assert.equal(await page.locator('#o-mapname').inputValue(), 'Vrh');
    await click('edit-share');
    assert.ok(await by('edit-upload').isDisabled());
    await press('Escape');
    await click('edit-tab:0');
    await page.locator('[data-prop=weather]').selectOption('rain');
    assert.equal(
      await page.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.maps.1']).list.at(-1).original),
      false,
    );
    await click('edit-new');
    await click('edit-tab:0');
    await page.locator('[data-prop=boss]').selectOption('');
    await page.locator('[data-prop=money]').press('End');
    await click('edit-tab:3');
    for (let n = 0; n < 4; n++) await click('edit-cutwave');
    await click('edit-share');
    await click('edit-terms');
    assert.ok(await by('edit-upload').isDisabled());
    await press('Escape');
    await click('edit-play');
    for (let n = 0; n < 6; n++) {
      await click('pad:' + n);
      await press(n === 1 ? '3' : '1');
    }
    await press('Space');
    await press('f');
    await press('f');
    await by('editor').waitFor({ timeout: 65000 });
    assert.equal(await page.locator('#p-heading').innerText(), 'Victory');
    await click('editor');
    assert.deepEqual((await snapshot()).medals, ['CARTOGRAPHER']);
    for (let n = 1; n <= 2; n++) {
      await click('edit-share');
      await shot('ready');
      assert.ok(await by('edit-upload').isEnabled());
      await click('edit-upload');
      await page.waitForFunction((n) => window.mock.sent.length === n, n);
    }
    const { sent, actions } = await snapshot();
    assert.deepEqual(actions, ['browse', 'terms']);
    assert.equal(sent[0].map.waves.length, 1);
    assert.equal(sent[0].width, 768);
    assert.equal(sent[0].height, 432);
    assert.ok(!sent[0].previous);
    assert.equal(sent[1].previous, '91');
    assert.equal(
      await page.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.maps.1']).list.at(-1).published),
      '91',
    );
    await click('edit-tab:0');
    await page.locator('[data-prop=weather]').selectOption('rain');
    await click('edit-share');
    assert.ok(await by('edit-upload').isDisabled());
    await press('Escape');
    await click('edit-undo');
    assert.equal(
      await page.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.maps.1']).list.at(-1).published),
      '91',
    );
    await click('edit-undo');
    assert.equal(
      await page.evaluate(() => JSON.parse(window.game1876.mirror['odbrana.maps.1']).list.at(-1).published),
      '91',
    );
    await click('edit-redo');
    await click('edit-share');
    assert.ok(await by('edit-upload').isEnabled());
    console.log(
      'Mock Workshop accepted one valid subscription, gated sharing after a real win, verified preview size and item reuse.',
    );
  } catch (e) {
    await shot('failure');
    throw e;
  } finally {
    await end();
  }
}
