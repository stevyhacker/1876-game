// Compare the live, public files with the release on disk, including the preview and score.
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';
import config from './cloudflare.config.ts';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const host = 'https://' + config.worker.domains[0] + '/';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const mime = {
  '.css': 'text/css',
  '.js': /^(?:application|text)\/javascript/,
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': /^audio\/(?:x-)?wav(?:e)?$/,
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
};
const index = readFileSync('dist/index.html', 'utf8');
const files = readdirSync('dist').filter((f) => f !== '_headers');
async function get(file) {
  const url =
    file === 'index.html'
      ? host
      : file === '404.html'
        ? host + 'no-such-page'
        : host +
          (file.startsWith('game.')
            ? index.match(new RegExp('(' + file.replace('.', '\\.') + '\\?v=[a-f0-9]+)'))[1]
            : file);
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  const type = res.headers.get('content-type')?.split(';')[0];
  const expected = mime[extname(file)];
  assert.equal(res.status, file === '404.html' ? 404 : 200, 'HTTP status at ' + url);
  if (typeof expected === 'string') assert.equal(type, expected, 'Content-Type at ' + url);
  else assert.match(type, expected, url);
  let received = Buffer.from(await res.arrayBuffer());
  // Cloudflare may stamp four metadata tags in the head for zone-wide search.
  // Only strip those inert tags. No executable bytes or other text are ignored.
  if (file.endsWith('.html')) {
    const page = received.toString();
    const normalized = page.replace(
      /<meta name="agent:(?:instructions|endpoint|method|documentation)" content="[^"<>]*">/g,
      '',
    );
    if (page !== normalized) console.log('Cloudflare search metadata on', file);
    received = Buffer.from(normalized);
  }
  const local = readFileSync('dist/' + file);
  assert.equal(
    digest(received),
    digest(local),
    'Production differs for ' + file + ' (' + received.length + '/' + local.length + ' bytes)',
  );
  if (file === 'index.html') {
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(index.includes('property="og:image" content="' + host + 'katun-3d.jpg"'));
    assert.ok(index.includes('rel="canonical" href="' + host + '"'));
  }
  console.log(res.status, file, type, digest(received).slice(0, 12));
}
await get('index.html');
await Promise.all(files.filter((f) => f !== 'index.html').map(get));
console.log(host, 'matched the complete playable build, error page and preview.');
