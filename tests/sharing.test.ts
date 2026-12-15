import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the static head provides the same title and share image to Open Graph and X crawlers', () => {
  const html = readFileSync('index.html', 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const tags = new Map(
    Array.from(head.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]+)"/g), (m) => [m[1], m[2]]),
  );
  const canonical = new URL(head.match(/<link rel="canonical" href="([^"]+)"/)![1]);
  const image = new URL(tags.get('og:image')!);
  assert.equal(canonical.protocol, 'https:');
  assert.equal(tags.get('og:url'), canonical.href);
  assert.equal(tags.get('og:type'), 'website');
  assert.equal(tags.get('og:title'), head.match(/<title>(.+)<\/title>/)![1]);
  assert.equal(tags.get('og:description'), tags.get('description'));
  assert.equal(tags.get('twitter:card'), 'summary_large_image');
  for (const field of ['title', 'description', 'image', 'image:alt']) {
    assert.ok(tags.get('og:' + field));
    assert.equal(tags.get('twitter:' + field), tags.get('og:' + field));
  }
  assert.equal(image.origin, canonical.origin);
  assert.equal(tags.get('og:image:secure_url'), image.href);
  assert.equal(tags.get('og:image:type'), 'image/png');
  const png = readFileSync('public' + image.pathname);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), Number(tags.get('og:image:width')));
  assert.equal(png.readUInt32BE(20), Number(tags.get('og:image:height')));
});
