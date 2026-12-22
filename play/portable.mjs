// Katun 3D normally streams its score. Embed the exact local build for file://,
// including the notices, fonts and a script digest in place of its same-origin rule.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expandedAssets, games } from './expanded.mjs';

const read = (file, format) => readFileSync(new URL('../katun3d/dist/' + file, import.meta.url), format);
function katun() {
  const asset = (_, name, ext) =>
    'data:' + (ext === 'mp3' ? 'audio/mpeg' : 'font/woff2') + ';base64,' + read(name, 'base64');
  const inline = (name) => read(name, 'utf8').replace(/\.\/(media-\w+\.(mp3|woff2))(?:\?inline)?/g, asset);
  const js = inline('game.js'),
    css = inline('game.css');
  const digest = createHash('sha256').update(js).digest('base64');
  assert.doesNotMatch(js, /<\/script/i);
  assert.doesNotMatch(css, /<\/style/i);
  const html = read('index.html', 'utf8')
    .replace('href="./eagle.svg"', 'href="data:image/svg+xml;base64,' + read('eagle.svg', 'base64') + '"')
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
      const edition = (kind, text) => {
        const slug = base + '-' + kind;
        assert.ok(assets.has(slug + '.html'), slug);
        return '<a href="' + slug + '.html" aria-label="' + name + ' · ' + text + '">' + text + '</a>';
      };
      return (
        '<article><a href="' +
        base +
        '-3d.html"><span class="art"><img width="1200" height="630" src="' +
        base +
        '-3d.jpg" alt="' +
        name +
        '"></span><span class="caption">' +
        name +
        '<span class="play">Igraj 3D</span></span></a>' +
        '<div class="choices">' +
        edition('pc', 'PC 2D') +
        edition('mobile', 'Na dodir') +
        '</div>' +
        '<div class="choices"><b>' +
        story +
        '</b>' +
        edition('pc-demo', 'Demo 2D') +
        (base === 'katun' ? '' : edition('3d-demo', 'Demo 3D')) +
        '</div></article>'
      );
    })
    .join('');
  const html = '<section><h2>Proširena izdanja</h2><div class="row">' + row + '</div></section>';
  assert.equal(new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).size, games.length + 1);
  return { assets, html };
}
