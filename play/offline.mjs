// Generate a portable library without touching the redirects on the play domain.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile, rename, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { notices } from '../scripts/notices.mjs';
import { editions } from './editions.mjs';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const out = 'offline/dist/';
const bundle = async (file) =>
  (
    await build({
      absWorkingDir: process.cwd(),
      entryPoints: ['offline/' + file],
      bundle: true,
      minify: true,
      write: false,
      loader: { '.woff2': 'dataurl' },
      target: ['chrome100', 'safari15.4', 'firefox100'],
    })
  ).outputFiles[0].text;
const [js, css, license, icon] = await Promise.all([
  bundle('cover.ts'),
  bundle('style.css'),
  notices(),
  readFile('../assets/barjak.svg', 'base64'),
]);

function section(title, games) {
  const posters = games.map(
    ({ slug, name, genre }) =>
      '<a href="' +
      slug +
      '.html"><span class="art"><img width="1200" height="630" src="' +
      slug +
      '.png" alt="' +
      name +
      '"></span><span class="caption">' +
      genre +
      '<span class="play">Igraj</span></span></a>',
  );
  return '<section><h2>' + title + '</h2><div class="row">' + posters.join('\n') + '</div></section>';
}
const gallery =
  '<!doctype html><html lang="cnr-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#122530"><title>Crna Gora · 1876 · Zbirka igara</title><link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,' +
  icon +
  '"><style>' +
  css +
  '</style></head>' +
  '<body><header><canvas aria-hidden="true"></canvas><h1><small>Zbirka igara</small>Crna Gora <b>1876</b></h1></header><main>' +
  section('Nova izdanja', editions.slice(3)) +
  section('Prve tri igre', editions.slice(0, 3)) +
  '</main><script>' +
  js +
  '</script>' +
  license +
  '</body></html>';
await mkdir(out, { recursive: true });
await writeFile(out + 'index.html', gallery);
const files = editions.flatMap(({ slug }) => [slug + '.html', slug + '.png']);
await Promise.all(files.map((file) => copyFile('dist/' + file, out + file)));
// Write a fresh archive on disk. The embedded songs push the collection
// past the old stdout buffer, and updating an existing ZIP can keep stale files.
const archive = out + '1876-igre.zip';
const temp = '1876-' + randomUUID() + '.zip';
try {
  execFileSync('zip', ['-Xq', temp, 'index.html', ...files], { cwd: out });
  await rename(out + temp, archive);
} finally {
  await rm(out + temp, { force: true });
}
const { size } = await stat(archive);
console.log(
  'play/' +
    out +
    'index.html · ' +
    editions.length +
    ' igara · 1876-igre.zip · ' +
    (size / 1048576).toFixed(2) +
    ' MiB',
);
