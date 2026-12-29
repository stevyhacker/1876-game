import { createHash } from 'node:crypto';
import info from './edition.json' with { type: 'json' };
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { notices } from '../scripts/notices.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const buildAsset = async (entry) => {
  const { outputFiles } = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    write: false,
    minify: true,
    alias: { three: '../katun3d/node_modules/three/build/three.module.js' },
    loader: {
      '.bin': 'binary',
      '.mp3': 'dataurl',
      '.wav': 'dataurl',
      '.woff2': 'dataurl',
      '.svg': 'dataurl',
    },
    target: ['chrome105', 'safari16', 'firefox105'],
  });
  return outputFiles[0].text;
};
const [game, css, legal, horse, rider, three] = await Promise.all([
  buildAsset('src/main.ts'),
  buildAsset('src/style.css'),
  notices(),
  readFile(new URL('assets/horse.txt', import.meta.url), 'utf8'),
  readFile(new URL('assets/rider.txt', import.meta.url), 'utf8'),
  readFile(new URL('../katun3d/node_modules/three/LICENSE', import.meta.url), 'utf8'),
]);
const patch = process.argv.includes('--patch');
const digest = (bytes, format = 'hex') => createHash('sha256').update(bytes).digest(format);
const script = game.replace(/<\/script/gi, '<\\/script');
const csp =
  "default-src 'none'; script-src 'sha256-" +
  digest(script, 'base64') +
  "'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const html = `<!doctype html><html lang="me"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="theme-color" content="#121c27"><link rel="icon" href="data:,">
<title>Galop 3D · Montenegro 1876</title>
<style>${css}</style></head><body><span id="g-race" hidden></span><canvas></canvas><main></main>
<script>${script}</script>
${legal}<script type="text/plain" id="three-license">${three}</script><script type="text/plain" id="horse-credit">${horse}</script><script type="text/plain" id="rider-credit">${rider}</script></body></html>`;
const dir = root + (patch ? '.patch/galop-3d/' : '');
await mkdir(dir + 'dist', { recursive: true });
await writeFile(dir + 'dist/index.html', html);
if (patch) {
  await writeFile(
    dir + 'patch.json',
    JSON.stringify(
      { project: 'stevanbg/galop-3d', version: info.version, channel: 'public', files: 'dist' },
      null,
      2,
    ) + '\n',
  );
} else {
  await writeFile(dir + 'dist/build.json', JSON.stringify({ ...info, sha256: digest(html) }, null, 2) + '\n');
}
console.log(dir + 'dist/index.html', Math.ceil(Buffer.byteLength(html) / 1024), 'KiB');
