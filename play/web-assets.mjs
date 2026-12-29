import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { editions } from './editions.mjs';
import { games, meta } from './expanded.mjs';
import { hostedAssets } from '../diorama/hosted.mjs';

const loader = 'https://stevan.bogosavljevic.me/site-analytics.js';

// The expanded games hide their covers for editors and mission selection too.
// Use the playable field, which also exists in the 3D compatibility view.
function expandedPage(html, { slug, game, kind }) {
  const fields = kind === 'mobile'
    ? { odbrana: 'arena', junak: 'game', katun: 'game' }
    : { odbrana: 'o-battle', junak: 'j-field', katun: 'k-game', galop: 'g-race' };
  const field = fields[game];
  assert.ok(field && html.includes('id="' + field + '"'), 'Missing play field for ' + slug);
  if (kind !== 'mobile') {
    // Preserve the game script hash. Allow only the shared loader, Umami
    // client and its ingest path in addition to the offline security policy.
    const script = /(script-src 'sha256-[A-Za-z0-9+/]{43}=');/;
    assert.ok(script.test(html), 'Missing script digest for ' + slug);
    const connect = /connect-src (?:'self' )?data: blob:;/;
    assert.ok(connect.test(html));
    html = html
      .replace(script, '$1 ' + loader + ' https://insights.bizstats.me/script.js;')
      .replace(connect, (policy) => policy.slice(0, -1) + ' https://insights.bizstats.me/api/ingest;');
  }
  const tag = '<script async src="' + loader + '" data-game="' + slug + '" data-field="' + field +
    '" referrerpolicy="no-referrer"></script>';
  return html.replace('</body>', () => tag + '</body>');
}

export function webPage(html, slug) {
  assert.ok(!html.includes(loader) && !html.includes('insights.bizstats.me'), 'Analytics already added');
  assert.equal(html.split('</body>').length, 2, 'Expected one game body');
  const entry = games.find((e) => e.slug === slug);
  if (entry) return expandedPage(html, entry);
  assert.ok(editions.some((e) => e.slug === slug) || slug === 'katun-3d');
  if (slug === 'katun-3d') {
    assert.ok(html.includes("script-src 'self';") && html.includes("connect-src 'self' data: blob:;"));
    html = html
      .replace(
        "script-src 'self';",
        "script-src 'self' " + loader + ' https://insights.bizstats.me/script.js;',
      )
      .replace(
        "connect-src 'self' data: blob:;",
        "connect-src 'self' data: blob: https://insights.bizstats.me/api/ingest;",
      );
  }
  const tag =
    '<script async src="' + loader + '" data-game="' + slug + '" referrerpolicy="no-referrer"></script>';
  return html.replace('</body>', tag + '</body>');
}

export function junakWebAssets() {
  const entry = games.find((g) => g.slug === 'posljednji-junak-3d');
  const files = hostedAssets();
  const html = files.get('index.html').toString().replace(/<title>[^<]*<\/title>/, () => meta(entry));
  files.delete('index.html');
  files.set(entry.slug + '.html', Buffer.from(webPage(html, entry.slug)));
  return files;
}

// Stage web-only changes separately. dist/ also supplies the portable ZIP.
export function prepareWebAssets(pages, additions = new Map()) {
  mkdirSync('.cloudflare', { recursive: true });
  const stage = mkdtempSync('.cloudflare/web-');
  try {
    cpSync('dist', stage, { recursive: true });
    for (const [name, bytes] of additions) {
      assert.match(name, /^[a-z0-9-]+\.(html|jpg)$/);
      writeFileSync(join(stage, name), bytes, { flag: 'wx' });
    }
    for (const [file, slug] of pages) {
      if (slug === 'posljednji-junak-3d') {
        for (const [name, bytes] of junakWebAssets())
          writeFileSync(join(stage, name), bytes, { flag: name === file ? 'w' : 'wx' });
        continue;
      }
      const path = join(stage, file);
      writeFileSync(path, webPage(readFileSync(path, 'utf8'), slug));
    }
    if (additions.size)
      writeFileSync(join(stage, '_redirects'), '/katun-3d https://katun.bogosavljevic.me/ 302\n', {
        flag: 'a',
      });
    execFileSync('cf', ['deploy', stage, '--dry-run'], { stdio: 'inherit' });
    const output = '.cloudflare/output/v1/workers/default';
    const files = readdirSync(stage).sort();
    assert.deepEqual(readdirSync(output + '/assets').sort(), files);
    for (const file of files) {
      assert.ok(readFileSync(join(stage, file)).equals(readFileSync(join(output, 'assets', file))), file);
    }
    return JSON.parse(readFileSync(output + '/worker.config.json', 'utf8'));
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
