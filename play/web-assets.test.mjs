import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { editions } from './editions.mjs';
import { webPage } from './web-assets.mjs';

for (const { slug } of editions) {
  test(slug + ' has one web tag and no tracker in the portable game', () => {
    const source = readFileSync(new URL('dist/' + slug + '.html', import.meta.url), 'utf8');
    assert.match(source, /id="cover"/);
    assert.doesNotMatch(source, /site-analytics\.js|insights\.bizstats\.me/);
    const web = webPage(source, slug);
    const tag = '<script async src="https://stevan.bogosavljevic.me/site-analytics.js" data-game="' +
      slug + '" referrerpolicy="no-referrer"></script>';
    assert.equal(web, source.replace('</body>', tag + '</body>'));
    assert.throws(() => webPage(web, slug), /already added/);
  });
}

test('Katun 3D allows only the loader, Umami script and ingest endpoint', () => {
  const policy = "script-src 'self'; connect-src 'self' data: blob:; object-src 'none';";
  const web = webPage('<meta content="' + policy + '"><body></body>', 'katun-3d');
  assert.ok(web.includes("script-src 'self' https://stevan.bogosavljevic.me/site-analytics.js https://insights.bizstats.me/script.js;"));
  assert.ok(web.includes("connect-src 'self' data: blob: https://insights.bizstats.me/api/ingest; object-src 'none';"));
  assert.throws(() => webPage('<body></body>', 'katun-3d'));
});
