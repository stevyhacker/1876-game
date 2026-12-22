import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const { page, click, press, shot, by, end } = await start('odbrana');
try {
  await click('campaign');
  await click('launch:story');
  await click('pad:0');
  await press('1');
  await press('Escape');
  await click('home');
  const saves = () =>
    page.evaluate(() =>
      Object.fromEntries(
        Object.entries(localStorage).filter(([k, v]) => v.includes('"config"') && k.includes('pc1876')),
      ),
    );
  const before = await saves();
  assert.equal(Object.keys(before).length, 1);
  await click('editor');
  await shot('editor');
  const rename = page.locator('#o-mapname');
  await rename.fill('Sokolov krš');
  await press('Enter');
  await click('edit-addroad');
  await click('edit-addroad');
  assert.ok(await by('edit-addroad').isDisabled());
  const canvas = page.locator('#o-chart'),
    r = await canvas.boundingBox();
  const pointer = (x, y) => page.mouse.move(r.x + (x * r.width) / 1440, r.y + (y * r.height) / 810);
  await pointer(721, 155);
  await page.mouse.down();
  await pointer(758, 198);
  await page.mouse.up();
  await click('edit-tab:3');
  await click('edit-addwave');
  await click('edit-addunit:0');
  await shot('waves');
  await click('edit-undo');
  await click('edit-redo');
  await click('edit-tab:0');
  await page.locator('[data-prop=weather]').selectOption('rain');
  const out = page.waitForEvent('download');
  await click('edit-export');
  const file = await out;
  const data = JSON.parse((await (await file.createReadStream()).toArray()).join(''));
  assert.equal(data.weather, 'rain');
  assert.equal(data.roads.length, 4);
  assert.equal(data.waves.length, 6);
  assert.equal(data.name, 'Sokolov krš');
  assert.ok(Math.abs(data.roads[0].nodes[5][0] - 758) < 2);
  await click('edit-new');
  await click('edit-library');
  await shot('library');
  await click('edit-open:0');
  await click('edit-play');
  await shot('custom');
  await click('pad:1');
  await press('1');
  await press('Space');
  await page.waitForTimeout(250);
  await press('Escape');
  await click('editor');
  await press('Escape');
  assert.deepEqual(await saves(), before);
  await page.reload();
  await click('editor');
  assert.equal(await rename.inputValue(), 'Sokolov krš');
  await click('edit-new');
  const pending = page.waitForEvent('filechooser');
  await click('edit-load');
  const chooser = await pending;
  await chooser.setFiles(await file.path());
  await page.waitForFunction(() => document.querySelector('#o-mapname').value === 'Sokolov krš');
  await click('edit-tab:2');
  await shot('sites');
  console.log('Editor file roundtrip, edits, reload, playtest and isolation passed');
} finally {
  await end();
}
