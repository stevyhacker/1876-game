import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
const [id = 'junak', width = '872', height = '535'] = process.argv.slice(2);
const win = process.platform === 'win32';
const browser = await chromium.launch({
  channel: win ? 'msedge' : undefined,
  headless: true,
  args: win ? ['--enable-gpu'] : ['--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  await mkdir('proof', { recursive: true });
  const page = await browser.newPage({ viewport: { width: +width, height: +height } });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400));
  });
  await page.goto(pathToFileURL('proof/' + id + '-tour.html').href);
  const count = await page.evaluate(() => window.count);
  assert.ok(count > 0);
  let maxError = 0;
  const results = [];
  const contact = await browser.newPage({ viewport: { width: 1120, height: Math.ceil(count / 4) * 176 } });
  await contact.setContent(
    '<style>*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:repeat(4,280px);background:#0e1b23;color:#ffefcc}img{display:block;width:280px;height:156px;object-fit:cover}span{padding-left:6px;font:14px/20px Georgia}</style>',
  );
  for (let i = 0; i < count; i++) {
    const result = await page.evaluate((i) => window.sample(i), i);
    assert.ok(result.diff < 0.7, JSON.stringify([i, result]));
    maxError = Math.max(maxError, result.diff);
    const image = await page.screenshot({
      path: 'proof/' + id + '-' + i + '.jpg',
      type: 'jpeg',
      quality: 91,
    });
    assert.ok(image.length > 18000, 'blank frame ' + i);
    const ok = await page.evaluate(() => {
      const canvas = document.querySelector('.d-stage');
      const gl = canvas.getContext('webgl2');
      return !!gl && !gl.isContextLost() && gl.getError() === 0;
    });
    assert.ok(ok, 'GL error in ' + i);
    await contact.evaluate(
      ({ data, label }) => {
        const item = document.createElement('div');
        item.innerHTML = '<img><span></span>';
        item.firstChild.src = 'data:image/jpeg;base64,' + data;
        item.lastChild.textContent = label;
        document.body.append(item);
      },
      { data: image.toString('base64'), label: i + 1 + ' · ' + result.place + '   ' + result.weather },
    );
    results.push(result);
    if (i % 8 === 7) console.log('checked', i + 1, 'maps');
  }
  await contact.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())));
  await contact.screenshot({ path: 'proof/' + id + '-sheet.jpg', type: 'jpeg', quality: 94 });
  console.log(
    'Rendered',
    count,
    'maps',
    Math.round(maxError * 1000) / 1000,
    'max pick delta',
    Math.round(results.reduce((a, b) => a + b.setupMs, 0) / count),
    'ms average setup and three zoom levels',
  );
} finally {
  await browser.close();
  assert.deepEqual(errors, []);
}
