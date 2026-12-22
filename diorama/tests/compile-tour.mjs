import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { settings } from '../../pc/scripts/edition.mjs';
const id = process.argv[2] ?? 'junak';
const opt = settings(id);
const { outputFiles } = await build({
  ...opt,
  entryPoints: ['diorama/tests/tour-' + id.split('-')[0] + '.ts'],
  define: { ...opt.define, __DIORAMA__: 'true' },
  minify: true,
  format: 'iife',
  loader: { '.mp3': 'dataurl', '.wav': 'dataurl', '.svg': 'text' },
});
await mkdir('proof', { recursive: true });
await writeFile(
  'proof/' + id + '-tour.html',
  `<!doctype html><html><meta charset="utf-8"><style>
html,body{margin:0;background:#192333}canvas{position:absolute;inset:0;width:100%;height:100%}
</style><body><canvas id="overlay"></canvas><script>${outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`,
);
