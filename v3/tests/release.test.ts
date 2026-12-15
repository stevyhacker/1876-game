import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('The horse racing page, Cloudflare project, Open Graph and X all use the V3 address and artwork', () => {
  const project = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(project.name, 'galop-1876');
  const base = 'https://' + project.name + '.stevyhacker.workers.dev/';
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const art = readFileSync(new URL('../public/galop.png', import.meta.url));
  const labels = new Map(
    Array.from(html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g), (m) => [m[1], m[2]]),
  );
  assert.match(html, /lang="cnr-Latn"/);
  assert.ok(html.includes('rel="canonical" href="' + base + '"'));
  assert.equal(labels.get('og:url'), base);
  assert.equal(labels.get('og:title'), 'Galop · Crna Gora 1876');
  assert.equal(labels.get('twitter:card'), 'summary_large_image');
  for (const part of ['title', 'description', 'image', 'image:alt']) {
    assert.ok(labels.get('og:' + part));
    assert.equal(labels.get('og:' + part), labels.get('twitter:' + part));
  }
  assert.equal(labels.get('og:image'), base + 'galop.png');
  assert.equal(labels.get('og:image:secure_url'), base + 'galop.png');
  assert.equal(art.toString('hex', 0, 8), '89504e470d0a1a0a');
  const dimensions = [art.readUInt32BE(16), art.readUInt32BE(20)];
  assert.deepEqual(dimensions, [1200, 630]);
  assert.deepEqual(dimensions, [Number(labels.get('og:image:width')), Number(labels.get('og:image:height'))]);
  assert.ok(art.length < 300 * 1024);
});
