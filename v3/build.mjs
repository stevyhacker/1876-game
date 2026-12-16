// Isolated static bundle. The root build and its Cloudflare project stay independent.
import { build } from 'esbuild';
import { notices } from '../scripts/notices.mjs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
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
if (!script.outputFiles[0].text.includes('galop-1876:3') || !style.outputFiles[0].text.includes('.racing'))
  throw Error('Unexpected game entry point');
if (
  !html.includes('<script>') ||
  !html.includes('<style>') ||
  /<script[^>]+src=|<link[^>]+rel="stylesheet"/i.test(html)
)
  throw Error('Missing bundled game asset');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('v3/dist/index.html · ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB');
if (process.argv.includes('--card')) {
  const module = await import('./share.mjs');
  await module.render();
}
if (!process.argv.includes('--draft')) await copyFile('public/galop.png', 'dist/galop.png');
