// Only the release metadata changes. Each original Worker and offline build
// still has its own canonical address and self-contained game.
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';
import { editions } from './editions.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const origin = 'https://' + config.worker.domains[0];
const portfolio = 'https://stevan.bogosavljevic.me/games/';
const license = await readFile('../LICENSE', 'utf8');
const assets = new Map([
  ['_redirects', '/ ' + portfolio + ' 302\n/games ' + portfolio + ' 302\n'],
  ['404.html', await readFile('404.html')],
]);

for (const { dir, slug, card: file = slug + '.png' } of editions) {
  const { name } = JSON.parse(await readFile(dir + '/package.json', 'utf8'));
  const oldBase = 'https://' + name + '.stevyhacker.workers.dev/';
  const source = await readFile(dir + '/dist/index.html', 'utf8');
  assert.ok(source.includes(license), 'Missing MIT notice in ' + slug);
  const song = await readFile('../assets/music/' + slug + '.mp3', 'base64');
  const prefix = 'data:audio/mpeg;base64,';
  assert.equal(source.indexOf(prefix), source.lastIndexOf(prefix), 'More than one soundtrack in ' + slug);
  assert.ok(source.includes(prefix + song), 'Wrong soundtrack in ' + slug);
  assert.equal(source.match(/This Font Software is licensed under the SIL Open Font License/g)?.length, 2);
  const card = await readFile(dir + '/dist/' + file);
  const url = origin + '/' + slug;
  const image = url + '.png';
  const end = source.indexOf('</head>');
  assert.ok(end > 0);
  const head = source.slice(0, end)
    .replaceAll(oldBase + file, image)
    .replaceAll(oldBase + '"', url + '"');
  assert.ok(head.includes('rel="canonical" href="' + url + '"'));
  assert.ok(head.includes('property="og:url" content="' + url + '"'));
  for (const key of ['og:image', 'og:image:secure_url', 'twitter:image']) {
    assert.ok(head.includes('"' + key + '" content="' + image + '"'), slug + ' ' + key);
  }
  assert.ok(!head.includes('.workers.dev'));
  assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [1200, 630]);
  assert.equal(card.toString('hex', 0, 8), '89504e470d0a1a0a');
  assets.set(slug + '.html', head + source.slice(end));
  assets.set(slug + '.png', card);
  console.log(url);
}

await mkdir('dist', { recursive: true });
for (const [name, data] of assets) await writeFile('dist/' + name, data);
assert.deepEqual((await readdir('dist')).sort(), [...assets.keys()].sort(), 'Unexpected files in play/dist');
