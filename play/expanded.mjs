// Browser builds of the standalone editions. Keep these files separate from
// the original six-game ZIP and copy only the public, self-contained HTML.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const host = 'https://' + config.worker.domains[0];
const series = [
  [
    'odbrana',
    'odbrana',
    'Odbrana',
    'Lead four heroes through 48 tower defense maps, or design your own battlefield.',
    'Three Watches',
    'Build towers and hold the mountain passes.',
  ],
  [
    'junak',
    'posljednji-junak',
    'Posljednji junak',
    'Fight through 24 missions on your own or with a friend on the same keyboard.',
    'The Courier',
    'Carry dispatches, light the beacons and protect your companions.',
  ],
  [
    'katun',
    'katun',
    'Katun 1876',
    'Lead a family across the seasons on three mountain estates.',
    'First Summer',
    'Herd sheep, make cheese and sell the first harvest at market.',
  ],
];
export const games = series.flatMap(([game, base, name, description, episode, mobile]) => {
  const entries = [];
  for (const [kind, directory] of [
    ['pc', 'pc'],
    ['mobile', 'mobile'],
    ['3d', 'diorama'],
  ]) {
    if (kind === '3d' && game === 'katun') continue; // Its original host keeps its own saves.
    for (const demo of kind === 'mobile' ? [false] : [false, true]) {
      const suffix = demo ? '-demo' : '';
      const slug = base + '-' + kind + suffix;
      const format = kind === '3d' ? '3D' : kind === 'pc' ? 'PC' : 'Touch';
      const title = name + ' · ' + format + ' · ' + (demo ? episode : 'Montenegro 1876');
      const body = demo
        ? 'Play ' + episode + ', a free standalone story in ' + name + '.'
        : kind === 'mobile'
          ? mobile
          : kind === '3d' && game === 'junak'
            ? 'Time your strikes and parries across 24 missions, solo or with a friend on the same keyboard.'
            : description;
      entries.push({
        slug,
        game,
        kind,
        directory,
        sku: game + suffix,
        title,
        description: body + ' Play free in English or Montenegrin.',
        image: kind === '3d' ? base + '-3d.jpg' : base + '.png',
      });
    }
  }
  return entries;
});
games.push({
  slug: 'galop-3d', game: 'galop', kind: '3d', directory: 'galop3d', sku: '',
  title: 'Galop 3D · Montenegro 1876',
  description: 'Race five riders through four mountain courses. Breed a champion, clear the fences and race your best ghost in English or Montenegrin.',
  image: 'galop-3d.jpg',
});
export function meta(entry) {
  const { title, description, image, slug } = entry;
  const url = host + '/' + slug;
  const tags = [
    ['description', description],
    ['og:type', 'website'],
    ['og:title', title],
    ['og:description', description],
    ['og:url', url],
    ['og:image', host + '/' + image],
    ['og:image:secure_url', host + '/' + image],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ['og:image:type', image.endsWith('.jpg') ? 'image/jpeg' : 'image/png'],
    ['twitter:card', 'summary_large_image'],
    ['twitter:title', title],
    ['twitter:description', description],
    ['twitter:image', host + '/' + image],
  ];
  return (
    '<title>' +
    title +
    '</title><link rel="canonical" href="' +
    url +
    '">' +
    tags
      .map(([key, value]) => {
        assert.doesNotMatch(value, /["<>&]/);
        return (
          '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + value + '">'
        );
      })
      .join('')
  );
}
export function expandedAssets() {
  const files = new Map();
  for (const entry of games) {
    const { slug, directory, sku, kind, image } = entry;
    const dir = join(root, directory, 'dist', sku);
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    assert.match(html, /data:audio\//);
    assert.match(html, /Permission is hereby granted/);
    assert.match(html, /SIL Open Font License/);
    assert.doesNotMatch(html, /<script[^>]*\ssrc=|sourceMappingURL=|\.env\.local|file:\/\/\/Users\//i);
    if (kind !== 'mobile') {
      const manifest = JSON.parse(readFileSync(join(dir, 'build.json'), 'utf8'));
      assert.equal(manifest.sha256, createHash('sha256').update(html).digest('hex'), slug);
      const code = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
      assert.ok(
        code &&
          html.includes("script-src 'sha256-" + createHash('sha256').update(code).digest('base64') + "'"),
        slug,
      );
    }
    if (image.endsWith('.jpg') && !files.has(image)) {
      const jpg = readFileSync(join(root, 'play/cards', image));
      assert.equal(jpg.readUInt16BE(0), 0xffd8);
      files.set(image, jpg);
    }
    if (kind === '3d') assert.match(html, /three-license/);
    const page = html.replace(/<title>[^<]*<\/title>/, () => meta(entry));
    assert.ok(page.includes('href="' + host + '/' + slug + '"'));
    assert.equal(page.slice(page.indexOf('<body')), html.slice(html.indexOf('<body')));
    assert.equal(files.has(slug + '.html'), false);
    files.set(slug + '.html', Buffer.from(page));
  }
  return files;
}
