// Keep the full collection and the three-demo collection in separate folders and archives.
import { readFile, writeFile, mkdir, mkdtemp, rmdir, rename, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { games, root, pc, edition, all } from './edition.mjs';
import assert from 'node:assert/strict';

const parent = join(root, '.artifacts');
const product = {
  odbrana: [
    ['Odbrana', 'Odbrana'],
    ['Tower defence', 'Odbrana puteva'],
    ['48 battles', '48 bitaka'],
    ['Three Watches', 'Tri straže'],
  ],
  katun: [
    ['Katun 1876', 'Katun 1876'],
    ['Village life', 'Život na selu'],
    ['3 estates + creative', '3 imanja i slobodna igra'],
    ['First Summer', 'Prvo ljeto'],
  ],
  junak: [
    ['The Last Hero', 'Posljednji junak'],
    ['Action · 1–2 players', 'Akcija · 1–2 igrača'],
    ['24 missions', '24 zadatka'],
    ['The Courier', 'Glasnik'],
  ],
};
async function bundleGames(demos) {
  const folder = demos ? 'demos' : 'previews';
  const out = join(parent, folder);
  await mkdir(out, { recursive: true });
  const files = ['index.html'];
  const hash = (data) => createHash('sha256').update(data).digest('hex');
  for (const sku of all) {
    if (demos && !edition(sku).demo) continue;
    const source = join(pc, 'dist', sku);
    const renderer = await readFile(join(source, 'index.html'));
    assert.equal(hash(renderer), JSON.parse(await readFile(join(source, 'build.json'))).sha256);
    const name = edition(sku).exe + '.html';
    files.push(name);
    await writeFile(join(out, name), renderer);
  }
  const text = ([en, me]) => `<span lang="en">${en}</span><span lang="cnr">${me}</span>`;
  const covers = [];
  for (const [index, key] of Object.keys(games).entries()) {
    const [title, genre, stats, trial] = product[key],
      target = demos ? key + '-demo' : key,
      name = edition(target).exe;
    const art = [];
    for (const [i, lang] of ['en', 'cnr'].entries()) {
      const image = key + '-' + lang + '.png';
      files.push(image);
      await copyFile(join(parent, 'steam-kit', target, lang, 'vertical.png'), join(out, image));
      art.push(`<img lang="${lang}" src="${image}" alt="${title[i]}" width="748" height="896">`);
    }
    const demoLink = demos
      ? ''
      : `<a class="demo" href="${edition(key + '-demo').exe}.html">Demo<em>✦</em>${text(trial)}</a>`;
    covers.push(`<article><a class="run" href="${name}.html">
   <div class="portrait">${art.join('')}</div>
   <div class="genre"><strong>${text(genre)}</strong><small>${text(demos ? trial : stats)}</small></div>
   <div class="launch"><b><i></i>${text(demos ? ['Play demo', 'Igraj demo'] : ['Play', 'Igraj'])}</b><kbd>${index + 1}</kbd></div>
  </a>${demoLink}</article>`);
  }
  const eagle = (await readFile(join(root, 'src/art/eagle.svg'), 'utf8')).replace(
    'fill="#18272c"',
    'fill="currentColor"',
  );
  const script = `const pick=(lang)=>{
  document.documentElement.lang=lang;
  try{localStorage.setItem('1876.index.lang',lang)}catch{}
};
const old=()=>{try{return localStorage.getItem('1876.index.lang')}catch{return null}};
pick(old()==='cnr'||(!old()&&/^(cnr|sr|bs|hr)(-|$)/.test(navigator.language))?'cnr':'en');
document.querySelector('button').onclick=()=>pick(document.documentElement.lang==='en'?'cnr':'en');
addEventListener('keydown',event=>{
 if(event.altKey||event.metaKey||event.ctrlKey||event.repeat||!/^Digit[123]$/.test(event.code))return;
 event.preventDefault();
 document.querySelectorAll(${demos ? "'.run'" : "event.shiftKey?'.demo':'.run'"})[Number(event.code.slice(-1))-1].click();
});`;
  const digest = createHash('sha256').update(script).digest('base64');
  const css = await readFile(join(pc, 'store', 'previews.css'), 'utf8');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; img-src 'self' file:; base-uri 'none'">
<title>Crna Gora · 1876${demos ? ' · Demo' : ''}</title><style>${css}${demos ? '.run{padding-bottom:1em}' : ''}</style></head><body>
<header><div class="brand">${eagle}<h1>${text(['Montenegro', 'Crna Gora'])} <em>✦</em> 1876</h1></div>
<button type="button">${text(['Crnogorski', 'English'])}</button></header>
<main>${covers.join('')}</main>
<footer><span>${text(['Choose a game', 'Izaberi igru'])} <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>${demos ? '' : ' &nbsp; <span class="dots">·</span> &nbsp; Demo <kbd>Shift</kbd> + <kbd>1–3</kbd>'}</span>
<span><kbd>F1</kbd> ${text(['Guide', 'Vodič'])} &nbsp; <kbd>F11</kbd> ${text(['Fullscreen', 'Cijeli ekran'])}</span></footer>
<script>${script}</script></body></html>`;
  await writeFile(join(out, 'index.html'), html);
  const temp = await mkdtemp(join(parent, 'preview-'));
  const file = demos ? '1876-Demos.zip' : '1876-Play.zip',
    dest = join(temp, file);
  const zip = spawnSync('zip', ['-q', '-X', '-5', dest, ...files.map((f) => folder + '/' + f)], {
    cwd: parent,
    stdio: 'inherit',
  });
  if (zip.error || zip.status !== 0) throw zip.error ?? Error('Play archive failed');
  await rename(dest, join(parent, file));
  await rmdir(temp);
  const bundle = await readFile(join(parent, file));
  await writeFile(join(parent, file + '.sha256'), hash(bundle) + '  ' + file + '\n');
  console.log(file, files.length, 'files', (bundle.length / 1048576).toFixed(1), 'MiB');
}
await bundleGames(false);
await bundleGames(true);
