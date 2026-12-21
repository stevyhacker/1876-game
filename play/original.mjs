import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { editions } from './editions.mjs';
import { prepareWebAssets } from './web-assets.mjs';

export function deployOriginal(slug) {
  const edition = editions.slice(0, 3).find(entry => entry.slug === slug);
  assert.ok(edition);
  process.chdir(fileURLToPath(new URL(edition.dir + '/', import.meta.url)));
  const worker = slug + '-1876';
  const files = ['index.html', edition.card || slug + '.png'].sort();
  assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).name, worker);
  assert.deepEqual(readdirSync('dist').sort(), files);
  const url = 'https://' + worker + '.stevyhacker.workers.dev/';
  assert.ok(readFileSync('dist/index.html', 'utf8').includes('rel="canonical" href="' + url + '"'));
  const config = prepareWebAssets([['index.html', slug]]);
  assert.equal(config.name, worker);
  assert.ok(!config.domains?.length && !config.routes?.length);
  console.log('Checked ' + worker + ' · ' + files.join(', '));
  if (process.argv.includes('--publish') && !process.argv.includes('--dry-run')) {
    execFileSync('cf', ['deploy', '--prebuilt', '--message', edition.name + ' · 1876'], { stdio: 'inherit' });
  }
}
