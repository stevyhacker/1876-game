import { chromium, webkit, firefox } from 'playwright';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';

export async function run(app, fn, options = {}) {
  if (process.platform === 'darwin') throw Error('Use a remote runner for browser tests');
  const name = process.argv[2] || 'chromium',
    type = { chromium, webkit, firefox }[name];
  const engine = await type.launch(name === 'chromium' ? { channel: 'chrome' } : {});
  const folder = 'proof/' + app + '-' + name;
  await mkdir(folder, { recursive: true });
  const server = createServer(async (req, res) => {
    if (req.url === '/') {
      res.setHeader('Content-Type', 'text/html; charset=UTF-8');
      res.end(await readFile(fileURLToPath(new URL('../dist/' + app + '/index.html', import.meta.url))));
    } else {
      res.writeHead(204).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const page = await engine.newPage({
    hasTouch: true,
    isMobile: name !== 'firefox',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    ...options,
  });
  const issues = [];
  page.setDefaultTimeout(6500);
  page.on('pageerror', (err) => {
    console.log('Page error', err.message, err.stack?.slice(0, 220));
    issues.push(err.message);
  });
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) console.log('console', msg.text().slice(0, 160));
  });
  const snap = async (id) => {
    await page.waitForTimeout(260);
    await page.screenshot({ path: folder + '/' + id + '.png', timeout: 6000 });
  };
  const tap = async (selector) => page.locator(selector).first().tap();
  const rotate = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(310);
  };
  try {
    await fn({ origin, page, snap, tap, rotate, folder, name });
    assert.deepEqual(issues, []);
    console.log('PASS', app, name);
  } catch (error) {
    await snap('failure').catch(() => {});
    console.error((await page.locator('body').innerText()).slice(0, 600));
    throw error;
  } finally {
    await engine.close();
    server.close();
  }
}
