import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium, webkit, firefox } from 'playwright';
import { fileURLToPath } from 'node:url';
import { resolve, extname, basename } from 'node:path';
const here = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(here, process.env.KATUN_DIST || 'dist');
export const shots = resolve(here, 'shots');
// Exclude release checks from the production visitor counts, including framed games.
export const optOut = () =>
  Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true });
await mkdir(shots, { recursive: true });
const mime = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
};
export async function start() {
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    try {
      const file = path === '/' ? 'index.html' : basename(path);
      if (file === '.' || file === '..' || (path !== '/' && path !== '/' + file)) throw Error('path');
      const data = await readFile(resolve(root, file));
      res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const type = process.env.BROWSER || 'chromium';
  const browser = await { chromium, firefox, webkit }[type].launch({
    headless: true,
    executablePath: process.env.GAME_BROWSER_PATH || undefined,
    channel: process.env.CHANNEL || undefined,
    args:
      type === 'chromium' && !process.env.HARDWARE
        ? process.env.SOFTWARE
          ? ['--disable-webgl']
          : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
        : [],
  });
  const url = process.env.LIVE || 'http://127.0.0.1:' + server.address().port + '/';
  const errors = [];
  const fresh = async (width = 1180, height = 730, opts = {}) => {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      locale: 'en-US',
      ...opts,
    });
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => {
      console.log('ERROR', e.stack?.slice(0, 1350));
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) console.log(m.type(), m.text().slice(0, 1100));
      if (m.type() === 'error') errors.push(m.text());
    });
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status());
    });
    await p.addInitScript(optOut);
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  return {
    browser,
    url,
    errors,
    fresh,
    close: async () => {
      await browser.close();
      server.close();
      if (errors.length) throw Error(errors.length + ' browser errors');
    },
  };
}
export const shot = async (p, file) => {
  await p.screenshot({ path: resolve(shots, file + '.png'), animations: 'disabled', timeout: 22000 });
  console.log('screenshot', file);
};
