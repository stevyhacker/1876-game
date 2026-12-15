// One offline file for an ordinary browser, including art, type and sound.
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const common = { bundle: true, minify: true, write: false, target: ['safari15.4', 'chrome100', 'firefox100'] };
const [js, css, template, icon] = await Promise.all([
  build({ ...common, entryPoints: ['src/main.ts'], format: 'iife', loader: { '.svg': 'text' } }),
  build({ ...common, entryPoints: ['src/style.css'], loader: { '.woff2': 'dataurl' } }),
  readFile('index.html', 'utf8'),
  readFile('assets/barjak.svg'),
]);
const fonts = ['vollkorn', 'source-sans-3'];
const licenses = await Promise.all(
  fonts.map((name) => readFile(`node_modules/@fontsource-variable/${name}/LICENSE`, 'utf8')),
);
const html = template
  .replace('./assets/barjak.svg', `data:image/svg+xml;base64,${icon.toString('base64')}`)
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/src\/style\.css"\s*\/?>/,
    () => `<style>${css.outputFiles[0].text}</style>`,
  )
  .replace(
    /<script\s+type="module"\s+src="\.\/src\/main\.ts"\s*><\/script>/,
    () => `<script>${js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`,
  )
  .replace(
    '</body>',
    () => `<script type="text/plain" id="font-licenses">\n${licenses.join('\n')}</script>\n</body>`,
  );
if (
  !html.includes('<script>') ||
  !html.includes('<style>') ||
  !html.includes('data:image/svg+xml;base64,') ||
  /<script[^>]+src=|<link[^>]+rel="stylesheet"/i.test(html) ||
  /url\((?!['"]?(?:data:|#))/i.test(css.outputFiles[0].text)
) {
  throw new Error('Offline build has a missing or external asset. Check the HTML entry points.');
}
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log(`dist/index.html · ${Math.round(Buffer.byteLength(html) / 1024)} KiB · offline`);

// Sharing bots fetch a separate image. Playing the game only needs the HTML.
const card = 'vucji-do-1876.png';
if (process.argv.includes('--share-card')) {
  const { renderCard } = await import('./share-card.mjs');
  await mkdir('public', { recursive: true });
  await renderCard('public/' + card);
}
await copyFile('public/' + card, 'dist/' + card);
