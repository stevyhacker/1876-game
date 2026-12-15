import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const cf = (...args) => execFileSync('cf', args, { stdio: 'inherit' });
const output = '.cloudflare/output/v1/workers/default/';
cf('deploy', 'dist', '--dry-run');
const prepared = JSON.parse(readFileSync(output + 'worker.config.json', 'utf8'));
assert.deepEqual(prepared, config.worker);
assert.equal(prepared.name, 'igre-1876');
assert.deepEqual(prepared.domains, ['play.bogosavljevic.me']);
const files = readdirSync('dist').sort();
assert.deepEqual(readdirSync(output + 'assets').sort(), files);
for (const file of files) {
  assert.ok(readFileSync('dist/' + file).equals(readFileSync(output + 'assets/' + file)), file);
}
console.log('Checked ' + files.length + ' files for ' + prepared.domains[0]);
if (process.argv.includes('--publish') && !process.argv.includes('--dry-run')) {
  cf('deploy', '--prebuilt', '--message', 'Vučji do, Odbrana i Galop · Crna Gora 1876');
}
