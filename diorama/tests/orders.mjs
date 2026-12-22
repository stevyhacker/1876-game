// Bundle the same demo/full catalog, 3D terrain and manual fighting rules as the released game.
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { settings, root } from '../../pc/scripts/edition.mjs';

for (const name of ['junak-demo', 'junak']) {
  const config = settings(name);
  const result = await build({
    ...config,
    platform: 'node',
    format: 'esm',
    entryPoints: ['diorama/tests/combat.mjs'],
    define: { ...config.define, __DIORAMA__: 'true' },
    loader: { '.svg': 'text' },
  });
  const path = join(root, 'proof', name + '-orders.mjs');
  await mkdir(join(root, 'proof'), { recursive: true });
  await writeFile(path, result.outputFiles[0].contents);
  const run = spawnSync(process.execPath, [path], { stdio: 'inherit' });
  if (run.error) throw run.error;
  if (run.status) process.exitCode = 1;
}
