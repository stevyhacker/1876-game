import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { games, expandedAssets } from './expanded.mjs';
import { editions } from './editions.mjs';
import { webPage } from './web-assets.mjs';

const files = expandedAssets();
test('classic URLs, playable editions and standalone stories stay distinct', () => {
  const extra = ['odbrana', 'posljednji-junak', 'katun'].flatMap((base) =>
    ['pc', 'pc-demo', 'mobile', ...(base === 'katun' ? [] : ['3d', '3d-demo'])].map((t) => base + '-' + t),
  );
  extra.push('galop-3d');
  assert.deepEqual(games.map((g) => g.slug).sort(), extra.sort());
  const all = [...editions, ...games].map((g) => g.slug).concat('katun-3d');
  assert.equal(new Set(all).size, 21);
  assert.equal(all.filter((slug) => slug.endsWith('-demo')).length, 5);
  assert.equal(files.size, 17);
  assert.ok(!files.has('katun-3d.html'));
  for (const { slug } of editions) assert.ok(!files.has(slug + '.html'));
});
test('each 3D card is a 1200 × 630 JPEG', () => {
  for (const name of ['odbrana-3d', 'posljednji-junak-3d', 'galop-3d']) {
    const data = files.get(name + '.jpg');
    assert.equal(data.readUInt16BE(0), 0xffd8);
    let pos = 2;
    while (pos < data.length && ![0xffc0, 0xffc2].includes(data.readUInt16BE(pos))) {
      assert.equal(data[pos], 0xff);
      pos += 2 + data.readUInt16BE(pos + 2);
    }
    assert.deepEqual([data.readUInt16BE(pos + 7), data.readUInt16BE(pos + 5)], [1200, 630]);
  }
});
for (const { slug, image, directory, sku, title } of games) {
  test(slug + ' has share metadata without changes to the game or its policies', () => {
    const page = files.get(slug + '.html').toString();
    const raw = readFileSync(
      new URL('../' + directory + '/dist/' + sku + '/index.html', import.meta.url),
      'utf8',
    );
    const url = 'https://play.bogosavljevic.me/';
    for (const tag of [
      'rel="canonical" href="' + url + slug + '"',
      'property="og:url" content="' + url + slug + '"',
      'property="og:image" content="' + url + image + '"',
      'name="twitter:image" content="' + url + image + '"',
      '<title>' + title + '</title>',
    ])
      assert.equal(page.split(tag).length, 2, tag);
    const card = files.get(image) ?? readFileSync(new URL('dist/' + image, import.meta.url));
    if (image.endsWith('.png')) assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [1200, 630]);
    assert.equal(page.slice(page.indexOf('<body')), raw.slice(raw.indexOf('<body')));
    assert.deepEqual(
      page.match(/<meta[^>]*Content-Security-Policy[^>]*>/gi),
      raw.match(/<meta[^>]*Content-Security-Policy[^>]*>/gi),
    );
    assert.doesNotMatch(page, /site-analytics\.js|insights\.bizstats\.me|<script[^>]*\ssrc=/);
  });
  test(slug + ' measures only the web copy and preserves the original game script', () => {
    const portable = files.get(slug + '.html').toString();
    const web = webPage(portable, slug);
    const tags = [...web.matchAll(/<script async src="https:\/\/stevan\.bogosavljevic\.me\/site-analytics\.js" data-game="([^"]+)" data-field="([^"]+)" referrerpolicy="no-referrer"><\/script>/g)];
    assert.equal(tags.length, 1);
    const [tag, game, field] = tags[0];
    assert.equal(game, slug);
    assert.ok(portable.includes('id="' + field + '" hidden'));
    assert.throws(() => webPage(web, slug), /already added/);
    let expected = portable;
    if (directory !== 'mobile') {
      expected = expected
        .replace('; style-src', ' https://stevan.bogosavljevic.me/site-analytics.js https://insights.bizstats.me/script.js; style-src')
        .replace('connect-src data: blob:;', 'connect-src data: blob: https://insights.bizstats.me/api/ingest;');
      assert.throws(() => webPage(portable.replace('connect-src', 'other'), slug));
    }
    assert.ok(web.replace(tag, '') === expected, 'Only the loader and its two CSP directives may change');
  });
}
