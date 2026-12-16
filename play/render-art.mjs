// Offline publishing artwork. Reuse the Canvas drawing functions without a DOM.
import { createCanvas, GlobalFonts, Path2D, loadImage } from '@napi-rs/canvas';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { editions } from './editions.mjs';
import { panorama } from './panorama.ts';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
globalThis.Path2D = Path2D;
const dir = '.artifacts/portfolio-art/';
await mkdir(dir, { recursive: true });
for (const [name, alias] of [['vollkorn', 'Vollkorn'], ['source-sans-3', 'Source']]) {
  for (const range of ['latin', 'latin-ext']) {
    const path = 'node_modules/@fontsource-variable/' + name + '/files/' + name + '-' + range + '-wght-normal.woff2';
    if (!GlobalFonts.register(await readFile(path), alias)) throw Error('Missing font ' + name);
  }
}
for (const [view, w, h, scale] of [['wide', 1800, 440, 1.5], ['narrow', 900, 650, 1.5], ['share', 1200, 630, 1]]) {
  const canvas = createCanvas(w * scale, h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  panorama(ctx, w, h, view);
  if (view === 'share') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#922616';
    ctx.font = '700 25px Source';
    ctx.letterSpacing = '6px';
    ctx.fillText('BROWSER GAMES', 382, 115);
    ctx.letterSpacing = '-4px';
    ctx.font = '800 107px Vollkorn';
    ctx.fillStyle = '#152934';
    ctx.fillText('Montenegro', 380, 237);
    ctx.fillStyle = '#a52918';
    ctx.letterSpacing = '6px';
    ctx.fillText('1876', 382, 341);
    ctx.fillRect(156, 313, 89, 2);
    ctx.fillRect(515, 313, 89, 2);
    for (const x of [233, 527]) {
      ctx.save();
      ctx.translate(x, 314);
      ctx.scale(1.4, 1);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    ctx.fillStyle = '#fff0cd';
    ctx.letterSpacing = '1px';
    ctx.font = '600 29px Source';
    ctx.fillText(editions.map((e) => e.name).join('   ·   '), 600, 595, 1080);
    await writeFile(dir + 'share.jpg', canvas.toBuffer('image/jpeg', 95));
  } else {
    await writeFile(dir + view + '.webp', canvas.toBuffer('image/webp', 92));
  }
}
for (const { slug } of editions) {
  const canvas = createCanvas(900, 473);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(await loadImage('play/dist/' + slug + '.png'), 0, 0, canvas.width, canvas.height);
  await writeFile(dir + slug + '.webp', canvas.toBuffer('image/webp', 90));
}
