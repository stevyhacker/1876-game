import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { editions } from './editions.mjs';
import { games } from './expanded.mjs';

const loader = 'https://stevan.bogosavljevic.me/site-analytics.js';
const tracker = readFileSync(new URL('edition-analytics.js', import.meta.url), 'utf8');
const digest = createHash('sha256').update(tracker).digest('base64');

// The expanded games hide their covers for editors and mission selection too.
// Use the playable field, which also exists in the 3D compatibility view.
function expandedPage(html, { slug, game, kind }) {
  const fields = kind === 'mobile'
    ? { odbrana: 'arena', junak: 'game', katun: 'game' }
    : { odbrana: 'o-battle', junak: 'j-field', katun: 'k-game' };
  const field = fields[game];
  assert.ok(field && html.includes('id="' + field + '"'), 'Missing play field for ' + slug);
  if (kind !== 'mobile') {
    // Preserve the game script hash. Allow just the hashed observer, Umami
    // client and its ingest path in addition to the offline security policy.
    const script = /(script-src 'sha256-[A-Za-z0-9+/]{43}=');/;
    assert.ok(script.test(html), 'Missing script digest for ' + slug);
    assert.ok(html.includes('connect-src data: blob:;'));
    html = html
      .replace(script, "$1 'sha256-" + digest + "' https://insights.bizstats.me/script.js;")
      .replace('connect-src data: blob:;', 'connect-src data: blob: https://insights.bizstats.me/api/ingest;');
  }
  const tag = '<script data-game="' + slug + '" data-field="' + field + '">' + tracker + '</script>';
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
