import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';
import { expandedAssets, games } from './expanded.mjs';
import { editions } from './editions.mjs';
import { prepareWebAssets } from './web-assets.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const cf = (...args) => execFileSync('cf', args, { stdio: 'inherit' });
const pages = editions.map(({ slug }) => [slug + '.html', slug]);
const prepared = prepareWebAssets(pages, expandedAssets());
assert.deepEqual(prepared, config.worker);
assert.equal(prepared.name, 'igre-1876');
assert.deepEqual(prepared.domains, ['play.bogosavljevic.me']);
console.log('Checked ' + (pages.length + games.length) + ' editions for ' + prepared.domains[0]);
if (process.argv.includes('--publish') && !process.argv.includes('--dry-run')) {
  cf('deploy', '--prebuilt', '--message', 'Crna Gora 1876 · sve igre i izdanja');
}
