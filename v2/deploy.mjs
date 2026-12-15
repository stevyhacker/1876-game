// Keep both games live. Resolve the project relative to this script, then
// check the Worker and exact static assets prepared by the Cloudflare CLI.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const project = fileURLToPath(new URL('.', import.meta.url));
process.chdir(project);
const worker = 'odbrana-1876';
const folder = '.cloudflare/output/v1/workers/default';
const files = ['index.html', 'odbrana.png'];
const cf = (...args) => execFileSync('cf', args, { cwd: project, stdio: 'inherit' });
const config = (path) => JSON.parse(readFileSync(path, 'utf8'));
assert.equal(config('package.json').name, worker);
assert.deepEqual(readdirSync('dist').sort(), files);
assert.ok(
  readFileSync('dist/index.html', 'utf8').includes(
    'rel="canonical" href="https://' + worker + '.stevyhacker.workers.dev/"',
  ),
);
cf('deploy', 'dist', '--dry-run');
assert.equal(config(folder + '/worker.config.json').name, worker);
assert.deepEqual(readdirSync(folder + '/assets').sort(), files);
for (const name of files) {
  assert.ok(
    readFileSync('dist/' + name).equals(readFileSync(folder + '/assets/' + name)),
    name + ' differs from the V2 build',
  );
}
console.log('Checked ' + worker + ' · ' + files.join(', '));
if (process.argv.includes('--publish') && !process.argv.includes('--dry-run')) {
  cf('deploy', '--prebuilt', '--message', 'Odbrana · Vučji do 1876 — samostalna igra odbrane');
}
