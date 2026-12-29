import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir, copyFile, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { settings, root, pc } from '../pc/scripts/edition.mjs';
import { notices } from '../scripts/notices.mjs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './cloudflare.config.ts';
import metadata from './package.json' with { type: 'json' };

const here = dirname(fileURLToPath(import.meta.url));
const native = process.argv[2] === '--native';
const base = native ? (await import('../mobile/three/settings.mjs')).nativeSettings(settings('katun')) : settings('katun');
if (process.argv.length > 3 || (process.argv[2] && !['--web', '--patch', '--native'].includes(process.argv[2])))
  throw Error('Choose --web, --patch or no flag for the portable build.');
const channel = native ? 'offline' : process.argv[2]?.slice(2) || 'offline';
const patch = channel === 'patch';
const outdir = join(here, native ? '../mobile/dist/katun-assets' : patch ? '.patch/katun' : '', 'dist');
const baseUrl = 'https://' + config.worker.domains[0] + '/';
const renderer = {
  name: 'katun-three-dimensional',
  setup(b) {
    // The desktop edition marks every cue inline. Only the small UI click
    // needs to be synchronous on the web. Offline still embeds every WAV.
    b.onResolve({ filter: /\.(wav|mp3)\?inline$/ }, (a) => ({
      path: join(a.resolveDir, a.path.split('?')[0]),
    }));
    b.onLoad({ filter: /\.wav$/ }, async ({ path }) => ({
      contents: await readFile(path),
      loader: channel === 'offline' || basename(path) === 'tile.wav' ? 'dataurl' : 'file',
    }));
    b.onResolve({ filter: /\/(view|cover|books|panel|music)\.ts$/ }, (a) => {
      if (a.importer !== join(pc, 'katun/main.ts')) return;
      if (
        [
          './view.ts',
          './books.ts',
          './panel.ts',
          '../../src/game/music.ts',
          '../../v6/src/cover.ts',
        ].includes(a.path)
      )
        return { path: join(here, 'src', basename(a.path)) };
    });
    // Add the browser-only handoff to the desktop controller without
    // editing its source, copying the controller or using browser globals.
    b.onLoad({ filter: /[\\/]pc[\\/]katun[\\/]main\.ts$/ }, async ({ path }) => {
      if (path !== join(pc, 'katun/main.ts')) return;
      const source = await readFile(path, 'utf8');
      return {
        loader: 'ts',
        contents: [
          "import {browserSession as sessionStorage} from '../../katun3d/src/session.ts';",
          source,
          'HomesteadView.afterActivity = (estate) => {',
          '  if (view && s === estate) { harvest(); refresh(); save(); }',
          '};',
        ].join('\n'),
      };
    });
    // The new title shows a living scene, so there is no need to ship the 2D portrait.
    b.onLoad({ filter: /\/planinka\.svg$/ }, () => ({ contents: '', loader: 'text' }));
  },
};
const opts = {
  ...base,
  define: {
    ...base.define,
    __BUILD__: native ? base.define.__BUILD__ : JSON.stringify(metadata.version),
    __KATUN_HOST__: JSON.stringify(channel),
  },
  outdir,
  target: ['es2022', 'safari16'],
  assetNames: 'media-[hash]',
  metafile: true,
  minify: true,
  plugins: [...base.plugins, renderer],
};
const [js, css, licenses, mit] = await Promise.all([
  build({
    ...opts,
    entryPoints: { game: 'katun3d/src/main.ts' },
    format: 'iife',
    loader: { '.svg': 'text', '.mp3': 'file', '.wav': 'dataurl' },
  }),
  build({
    ...opts,
    entryPoints: { game: 'katun3d/src/style.css' },
    loader: { '.woff2': 'file', '.svg': 'dataurl' },
  }),
  notices(),
  readFile(join(here, 'node_modules/three/LICENSE'), 'utf8'),
]);
const modules = Object.keys(js.metafile.inputs);
for (const mod of [
  'pc/katun/main.ts',
  'pc/katun/estate.ts',
  'pc/katun/market.ts',
  'pc/katun/family.ts',
  'katun3d/src/view.ts',
  'katun3d/src/panel.ts',
  'katun3d/src/session.ts',
  'katun3d/src/cover.ts',
]) {
  if (!modules.includes(mod)) throw Error('Expected game module missing: ' + mod);
}
if (modules.some((m) => /^(?:pc\/katun\/view)\.ts$|\.env$|\.p12$/.test(m)))
  throw Error('Unexpected build input');
const outputs = [...js.outputFiles, ...css.outputFiles];
const hash = createHash('sha256');
await mkdir(outdir, { recursive: true });
for (const f of outputs) {
  if (dirname(f.path) !== outdir) throw Error('Unsafe output');
  await writeFile(f.path, f.contents);
  hash.update(f.contents);
}
const files = new Set(outputs.map((f) => basename(f.path)));
for (const f of await readdir(outdir))
  if (/^media-\w+\.(mp3|wav|woff2)$/.test(f) && !files.has(f)) await unlink(join(outdir, f));
const title = 'Katun 1876 · 3D';
const description =
  'Walk the mountain pastures of Montenegro in 1876. Tend your flock, build a family farm and lead it through the seasons. Play free in your browser.';
const preview = !native && !patch && (await readdir(here)).includes('katun-3d.jpg');
if (preview) await copyFile(join(here, 'katun-3d.jpg'), join(outdir, 'katun-3d.jpg'));
const emblem = await readFile(join(root, 'src/art/eagle.svg'), 'utf8');
await writeFile(join(outdir, 'eagle.svg'), emblem);
const v = hash.digest('hex').slice(0, 12);
const csp =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; base-uri 'none'; object-src 'none'; form-action 'none'";
let page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${title}</title>
<link rel="canonical" href="${patch ? 'https://patch.gg/games/stevanbg/katun' : baseUrl}"><link rel="icon" href="./eagle.svg" type="image/svg+xml">
<meta name="description" content="${description}"><meta name="theme-color" content="#143032">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:url" content="${baseUrl}">
<meta property="og:description" content="${description}"><meta name="twitter:card" content="summary_large_image">
${preview ? `<meta property="og:image" content="${baseUrl}katun-3d.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Katun 1876 in 3D. A shepherdess, her flock and the high mountains of Montenegro.">` : ''}
<link rel="stylesheet" href="./game.css?v=${v}"></head>
<body><main id="app"><div class="loading" role="status">KATUN<small>1876 &nbsp; ✦ &nbsp; 3D</small><progress aria-label="Loading Katun"></progress><noscript>Please enable JavaScript to play.</noscript></div></main>
${licenses}<script type="text/plain" id="three-license">${mit}</script>
<script src="./game.js?v=${v}"></script></body></html>`;
if (native) {
  const { katun } = await import('../play/portable.mjs');
  const { pack } = await import('../mobile/three/package.mjs');
  pack('katun', katun(outdir, page).toString());
  process.exit(0);
}
if (channel === 'web') {
  const { webPage } = await import('../play/web-assets.mjs');
  page = webPage(page, 'katun-3d');
}
if (patch) {
  // Patch supplies its own share card and immutable versioned assets.
  page = page.replace(/<meta property="og:[^>]+>/g, '').replaceAll('?v=' + v, '');
  await writeFile(
    join(outdir, '../patch.json'),
    JSON.stringify(
      {
        project: 'stevanbg/katun',
        version: metadata.version,
        channel: 'public',
        files: 'dist',
      },
      null,
      2,
    ) + '\n',
  );
}
await writeFile(join(outdir, 'index.html'), page);
if (!patch) {
  await writeFile(
    join(outdir, '404.html'),
    '<!doctype html><title>Katun 1876</title><a href="/">Katun 1876 · 3D</a>',
  );
  await writeFile(
    join(outdir, '_headers'),
    '/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n  Permissions-Policy: geolocation=(), microphone=(), camera=()\n/media-*\n  Cache-Control: public, max-age=31536000, immutable\n',
  );
}
console.log(
  'Katun 1876 · 3D',
  v,
  outputs.map((f) => basename(f.path) + ' ' + Math.ceil(f.contents.length / 1024) + ' KiB').join(', '),
);
