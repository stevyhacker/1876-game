// Isolated static bundle. The root build and its Cloudflare project stay independent.
import { build } from 'esbuild';
import { notices } from '../scripts/notices.mjs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const edition = process.argv[2];
if (!/^v[456]$/.test(edition)) throw Error('Expected an edition directory');
process.chdir(fileURLToPath(new URL('../' + edition + '/', import.meta.url)));
const { name } = JSON.parse(await readFile('package.json', 'utf8'));
const slug = name.replace(/-1876$/, '');
const common = {
  absWorkingDir: process.cwd(),
  bundle: true,
  minify: true,
  write: false,
  target: ['safari15.4', 'chrome100', 'firefox100'],
};
const [script, style, template, icon, legal] = await Promise.all([
  build({
    ...common,
    entryPoints: ['src/main.ts'],
    format: 'iife',
    loader: { '.svg': 'text', '.wav': 'dataurl', '.mp3': 'dataurl' },
  }),
  build({ ...common, entryPoints: ['src/style.css'], loader: { '.woff2': 'dataurl' } }),
  readFile('index.html', 'utf8'),
  readFile('../assets/barjak.svg'),
  notices(),
]);
const html = template
  .replace('../assets/barjak.svg', 'data:image/svg+xml;base64,' + icon.toString('base64'))
  .replace(
    '<link rel="stylesheet" href="./src/style.css" />',
    () => '<style>' + style.outputFiles[0].text + '</style>',
  )
  .replace(
    '<script type="module" src="./src/main.ts"></script>',
    () => '<script>' + script.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace('</body>', () => legal + '</body>');
if (!html.includes('/' + slug + '.png') || !html.includes('id="app"')) throw Error('Unexpected edition');
if (
  !html.includes('<script>') ||
  !html.includes('<style>') ||
  /<script[^>]+src=|<link[^>]+rel="stylesheet"/i.test(html)
)
  throw Error('Missing bundled game asset');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log(edition + '/dist/index.html · ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB');
if (!process.argv.includes('--draft')) await copyFile('public/' + slug + '.png', 'dist/' + slug + '.png');
