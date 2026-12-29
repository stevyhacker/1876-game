// Katun 3D normally streams its score. Embed the exact local build for file://,
// including the notices, fonts and a script digest in place of its same-origin rule.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { expandedAssets, games } from './expanded.mjs';

const read = (file, format) => readFileSync(new URL('../katun3d/dist/' + file, import.meta.url), format);
export function katun(dir, page) {
  const assetFile = dir ? (name, format) => readFileSync(join(dir, name), format) : read;
  const asset = (_, name, ext) =>
    'data:' + (ext === 'mp3' ? 'audio/mpeg' : 'font/woff2') + ';base64,' + assetFile(name, 'base64');
  const inline = (name) => assetFile(name, 'utf8').replace(/\.\/(media-\w+\.(mp3|woff2))(?:\?inline)?/g, asset);
  const js = inline('game.js'),
    css = inline('game.css');
  const digest = createHash('sha256').update(js).digest('base64');
  assert.doesNotMatch(js, /<\/script/i);
  assert.doesNotMatch(css, /<\/style/i);
  const html = (page ?? read('index.html', 'utf8'))
    .replace('href="./eagle.svg"', 'href="data:image/svg+xml;base64,' + assetFile('eagle.svg', 'base64') + '"')
    .replace("script-src 'self';", "script-src 'sha256-" + digest + "';")
    .replace(/<link rel="stylesheet" href="\.\/game\.css[^"]*">/, () => '<style>' + css + '</style>')
    .replace(/<script src="\.\/game\.js[^"]*"><\/script>/, () => '<script>' + js + '</script>');
  assert.match(html, /id="three-license"/);
  assert.ok(html.includes("script-src 'sha256-" + digest + "'"));
  assert.ok(html.includes('data:audio/mpeg;base64,') && html.includes('data:font/woff2;base64,'));
  assert.doesNotMatch(html, /\.\/media-\w+\.|<script[^>]* src=|site-analytics\.js|insights\.bizstats\.me/);
  return Buffer.from(html);
}
export function portable() {
  const assets = expandedAssets();
  assets.set('katun-3d.html', katun());
  assets.set('katun-3d.jpg', read('katun-3d.jpg'));
  const groups = [
    ['Odbrana', 'odbrana', 'Tri straže'],
    ['Posljednji junak', 'posljednji-junak', 'Glasnik'],
    ['Katun 1876', 'katun', 'Prvo ljeto'],
  ];
  const row = groups
    .map(([name, base, story]) => {
      const edition = (kind, label, content, style) => {
        const slug = base + '-' + kind;
        assert.ok(assets.has(slug + '.html'), slug);
        return `<a class="${style}" href="${slug}.html" aria-label="${name} · ${label}">${content}</a>`;
      };
      const play = (dimension) => `<span class="play">Igraj ${dimension}</span>`;
      const demo = base !== 'katun';
      return `<article>
        <span class="art"><img width="1200" height="630" src="${base}-3d.jpg" alt=""></span>
        <div class="launches">
          <h3>${name}</h3>
          ${edition('3d', 'Igraj 3D', play('3D'), 'three')}
          ${edition('pc', 'Igraj 2D za računar', play('2D'), 'pc')}
          ${edition('mobile', 'Igraj 2D na dodir', '<span class="alternate">Na dodir</span>' + play('2D'), 'touch')}
        </div>
        <div class="choices${demo ? '' : ' pc'}">
          <b>${story}</b>
          ${edition('pc-demo', 'Demo 2D', 'Demo 2D', 'pc')}
          ${demo ? edition('3d-demo', 'Demo 3D', 'Demo 3D', 'demo') : ''}
        </div>
      </article>`;
    })
    .join('');
  const race = '<article><span class="art"><img width="1200" height="630" src="galop-3d.jpg" alt=""></span>' +
    '<div class="launches"><h3>Galop</h3><a class="three" href="galop-3d.html"><span class="play">Igraj 3D</span></a>' +
    '<a href="galop.html"><span class="play">Igraj 2D</span></a></div></article>';
  const html = '<section><h2>Proširena izdanja</h2><div class="row">' + row + race + '</div></section>';
  assert.equal(new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).size, games.length + 2);
  return { assets, html };
}
