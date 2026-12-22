import { build } from 'esbuild';
import { notices } from '../../scripts/notices.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const apps = { odbrana: 'Odbrana', katun: 'Katun', junak: 'Posljednji junak' };
const selected = process.argv.slice(2);
const root = fileURLToPath(new URL('../', import.meta.url));
const common = {
  absWorkingDir: root,
  bundle: true,
  write: false,
  target: ['safari15.4', 'chrome100'],
  minify: true,
};
const licenses = await notices();
for (const app of selected.length ? selected : Object.keys(apps)) {
  if (!Object.hasOwn(apps, app)) throw Error('Unknown edition ' + app);
  const [js, css] = await Promise.all([
    build({
      ...common,
      entryPoints: [app + '/main.ts'],
      format: 'iife',
      loader: { '.svg': 'text', '.wav': 'dataurl', '.mp3': 'dataurl' },
    }),
    build({ ...common, entryPoints: [app + '/style.css'], loader: { '.woff2': 'dataurl' } }),
  ]);
  const html = `<!doctype html>
<html lang="cnr-Latn"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"/>
<meta name="theme-color" content="#101b24"/>
<title>${apps[app]} · 1876</title><style>${css.outputFiles[0].text}</style>
</head><body><main id="app"></main><script>${js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>
${licenses}</body></html>`;
  if (
    /<script[^>]+src=|<link[^>]+rel="stylesheet"|url\(['"]?https?:/i.test(html) ||
    !html.includes('data:audio/')
  )
    throw Error('Unexpected external resource or no audio in ' + app);
  const out = root + 'dist/' + app;
  await mkdir(out, { recursive: true });
  await writeFile(out + '/index.html', html);
  console.log('mobile/dist/' + app + '/index.html · ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB');
}
