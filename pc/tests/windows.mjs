import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const names = { odbrana: 'Odbrana', katun: 'Katun1876', junak: 'PosljednjiJunak' };
const skus = process.argv.slice(2);
const diorama = process.env.PC_DIORAMA === '1';
const target = diorama ? 'Games3D' : 'Games';
await mkdir(target, { recursive: true });
for (const sku of skus) {
  const [game, demo] = sku.split('-');
  assert.ok(Object.hasOwn(names, game) && (!demo || demo === 'demo'));
  const name = names[game] + (diorama ? '3D' : '') + (demo ? 'Demo' : '');
  const file = name + '-windows-x64.zip';
  const sum = createHash('sha256');
  for await (const chunk of createReadStream(file)) sum.update(chunk);
  const digest = sum.digest('hex');
  assert.equal(digest, (await readFile(file + '.sha256', 'utf8')).split(' ')[0]);
  console.log('Verified', sku, digest);
  const result = spawnSync('tar.exe', ['-xf', file, '-C', target], { stdio: 'inherit' });
  if (result.status !== 0) throw result.error ?? Error('Extraction failed');
}
process.env.PACKAGED_ROOT = target;
await import('./native.mjs');
