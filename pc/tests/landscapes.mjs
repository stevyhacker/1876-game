import { start } from './ui.mjs';
const { by, click, press, page, shot, end } = await start('odbrana', {
  width: 1366,
  height: 768,
  target: 'landscapes',
});
try {
  for (const ch of [7, 8]) {
    await click('campaign');
    await click('region:' + ch);
    await click('launch:story');
    if (await by('fresh:story').isVisible()) await click('fresh:story');
    await click('pad:0');
    await press('1');
    await press('Space');
    await press('f');
    await shot('chapter-' + ch, 2200);
    await press('Escape');
    await click('home');
  }
  await click('achievements');
  await shot('awards');
} finally {
  await end();
}
