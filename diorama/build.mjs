import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { root, dioramaEdition, settings } from '../pc/scripts/edition.mjs';
import { notices } from '../scripts/notices.mjs';
import { buildHosted } from './hosted.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const products = ['junak', 'junak-demo', 'odbrana', 'odbrana-demo'];
const native = process.argv[2] === '--native';
const ids = native ? ['junak', 'odbrana'] : process.argv.slice(2);
const licences =
  (await notices()) +
  '<script type="text/plain" id="three-license">' +
  (await readFile(join(dir, 'node_modules/three/LICENSE'), 'utf8')).replaceAll('</script', '<\\/script') +
  '</script>';
for (const id of ids.length ? ids : products) {
  if (!products.includes(id)) throw Error('Unknown 3D edition ' + id);
  const info = dioramaEdition(id);
  const base = settings(id, dioramaEdition);
  const shared = native ? (await import('../mobile/three/settings.mjs')).nativeSettings(base) : base;
  const game = info.game;
  const target = join(dir, 'dist', id);
  // Resolve presentation modules and input adapters for the new camera. The desktop builds keep their own painters.
  const views = new Map([
    ['v2/src/cover.ts', 'odbrana/view.ts'],
    ['mobile/odbrana/art.ts', 'odbrana/view.ts'],
    ['pc/odbrana/scenery.ts', 'odbrana/view.ts'],
    ['pc/junak/input.ts', 'junak/input.ts'],
    ['pc/junak/scene.ts', 'junak/view.ts'],
    ['v5/src/cover.ts', 'junak/view.ts'],
  ]);
  const viewPlugin = {
    name: 'diorama-views',
    setup(b) {
      if (game === 'junak')
        b.onResolve({ filter: /\/navigation\.ts$/ }, (args) => {
          if ([join(root, 'pc/junak/main.ts'), join(root, 'pc/junak/input.ts')].includes(args.importer))
            return { path: join(dir, 'src/junak/orders.ts') };
        });
      b.onResolve({ filter: /\/(scene|cover|input|art|scenery)\.ts$/ }, (args) => {
        const replacement = views.get(
          relative(root, resolve(args.resolveDir, args.path)).split(sep).join('/'),
        );
        if (
          replacement &&
          (args.importer === join(root, 'pc', game, 'main.ts') ||
            (game === 'odbrana' && args.importer === join(root, 'pc', 'odbrana', 'battle.ts')))
        )
          return { path: join(dir, 'src', replacement) };
      });
    },
  };
  const opt = {
    ...shared,
    plugins: [viewPlugin, ...shared.plugins],
    minify: true,
    metafile: true,
    legalComments: 'inline',
    loader: { '.svg': 'text', '.woff2': 'dataurl', '.mp3': 'dataurl', '.wav': 'dataurl' },
    define: { ...shared.define, __DIORAMA__: 'true' },
  };
  const script = {
    ...opt,
    format: 'iife',
    stdin: {
      contents: `import "./pc/core/entry.ts";import {launch} from "./diorama/src/device.ts";launch(()=>import("./pc/${game}/main.ts").then(()=>import("./diorama/src/ui.ts")))`,
      resolveDir: root,
    },
  };
  const [js, css] = await Promise.all([
    build(script),
    build({
      ...opt,
      stdin: {
        contents: `@import "./pc/${game}/style.css"; @import "./diorama/src/style.css"; @import "./diorama/src/${game}/style.css";`,
        loader: 'css',
        resolveDir: root,
      },
    }),
  ]);
  const sources = Object.keys(js.metafile.inputs);
  if (!sources.includes('diorama/src/' + game + '/scene.ts')) throw Error('Missing 3D renderer');
  if (
    info.demo &&
    sources.some((file) =>
      /(?:pc\/junak\/catalog|mobile\/junak\/chronicle|v5\/src\/trails|odbrana\/(catalog|expeditions|editor))\.ts$/.test(
        file,
      ),
    )
  )
    throw Error('Full content in a demo');
  const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const csp =
    "default-src 'none'; script-src 'sha256-" +
    createHash('sha256').update(code).digest('base64') +
    "'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src data: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'";
  const { title } = info;
  const html = `<!doctype html>
<html lang="en" class="diorama"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><title>${title}</title>
<style>${css.outputFiles[0].text}</style></head><body><main id="app"></main>${licences}<script>${code}</script></body></html>`;
  if (
    !html.includes('data:audio/') ||
    !html.includes('woff2') ||
    /<script[^>]+src=|url\(["']?https?:/i.test(html)
  )
    throw Error('Offline bundle incomplete');
  if (native) {
    (await import('../mobile/three/package.mjs')).pack(game, html);
    continue;
  }
  await mkdir(target, { recursive: true });
  await writeFile(join(target, 'index.html'), html);
  await writeFile(
    join(target, 'build.json'),
    JSON.stringify(
      { ...info, title, sha256: createHash('sha256').update(html).digest('hex'), sources },
      null,
      2,
    ),
  );
  console.log(title, Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
  if (id === 'junak') await buildHosted(script, css.outputFiles[0].text, title, licences);
}
