import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { settings, pc } from './edition.mjs';

const scripts = { odbrana: 'roads', katun: 'seasons', junak: 'books' };
const cases = process.argv.slice(2);
if (cases.some((title) => !Object.hasOwn(scripts, title)))
  throw new Error('Expected one or more of ' + Object.keys(scripts).join(', '));
for (const [title, test] of Object.entries(scripts)) {
  if (cases.length && !cases.includes(title)) continue;
  for (const id of [title + '-demo', title]) {
    const js = await build({
      ...settings(id),
      entryPoints: ['pc/tests/' + test + '.ts'],
      platform: 'node',
      loader: { '.svg': 'text' },
      format: 'esm',
    });
    const dir = pc + 'dist/test',
      file = dir + '/' + id + '.mjs';
    await mkdir(dir, { recursive: true });
    await writeFile(file, js.outputFiles[0].contents);
    const r = spawnSync(process.execPath, [file], { stdio: 'inherit' });
    if (r.error) throw r.error;
    if (r.status !== 0) process.exitCode = 1;
  }
}
