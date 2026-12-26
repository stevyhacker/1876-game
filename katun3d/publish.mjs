import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const cf = (...args) => execFileSync('cf', args, { stdio: 'inherit' });
const target = 'katun.bogosavljevic.me';
const expected = ['index.html', '404.html', 'game.js', 'game.css', 'katun-3d.jpg', 'eagle.svg', '_headers'];
const digest = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const files = readdirSync('dist').sort();
for (const f of expected) assert.ok(files.includes(f), 'Missing game asset ' + f);
for (const f of files) {
  assert.ok(
    expected.includes(f) || /^media-[A-Z0-9]{8}\.(mp3|wav|woff2)$/.test(f),
    'Unexpected file in public assets: ' + f,
  );
  assert.ok(lstatSync('dist/' + f).isFile(), 'Refusing non-file ' + f);
}
assert.equal(files.filter((f) => f.endsWith('.mp3')).length, 1);
assert.equal(files.filter((f) => f.endsWith('.woff2')).length, 4);
assert.equal(config.worker.name, 'katun-1876-3d');
assert.deepEqual(config.worker.domains, [target]);
assert.equal(config.worker.workersDev, false);
const index = readFileSync('dist/index.html', 'utf8');
assert.ok(index.includes('data-game="katun-3d"'), 'Run npm run build:web before deployment');
assert.ok(files.some((name) => name.endsWith('.wav')), 'Expected separate gameplay audio');
assert.ok(index.includes('https://' + target + '/katun-3d.jpg'));
assert.ok(index.includes('id="three-license"') && index.includes('id="font-licenses"'));
const folder = '.cloudflare/output/v1/workers/default/';
cf('deploy', 'dist', '--dry-run');
const prepared = JSON.parse(readFileSync(folder + 'worker.config.json', 'utf8'));
assert.deepEqual(prepared, config.worker);
assert.deepEqual(readdirSync(folder + 'assets').sort(), files);
for (const file of files) assert.equal(digest('dist/' + file), digest(folder + 'assets/' + file), file);
console.log('Verified the isolated Katun 3D release for ' + target + ' (' + files.length + ' files)');
if (process.argv.includes('--publish') && !process.argv.includes('--dry-run')) {
  cf('deploy', '--prebuilt', '--message', 'Katun 1876 · 3D');
}
