import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { root } from '../../pc/scripts/edition.mjs';
export function pack(game, page) {
  const dir = join(root,'mobile/dist/'+game+'3d');
  const hash = s => createHash('sha256').update(s).digest('base64');
  const source = page.match(/<script>([\s\S]+)<\/script>/)?.[1];
  assert(source && source.includes('native3') && source.includes('native1876') && source.includes('Privacy policy'));
  const policy = "default-src 'none'; script-src 'sha256-"+hash(source)+"'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src data: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'";
  const css = readFileSync(new URL('style.css',import.meta.url),'utf8');
  const html = page
    .replace(/<link rel="canonical"[^>]*>|<meta property="og:[^>]*>|<meta name="twitter:[^>]*>/g, '')
    .replace(/http-equiv="Content-Security-Policy" content="[^"]+"/, 'http-equiv="Content-Security-Policy" content="'+policy+'"')
    .replace('viewport-fit=cover','viewport-fit=cover,maximum-scale=1')
    .replace('</style>', () => css+'</style>');
  assert(html.includes(policy) && html.includes('three-license') && html.includes('data:audio/') && html.includes('data:font/'));
  assert.doesNotMatch(html, /<script[^>]* src=|\.\/media-\w+\.|insights\.bizstats|site-analytics\.js|https:\/\/patch\.gg\//);
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'index.html'),html);
  console.log(game+'3d',Buffer.byteLength(html),'bytes',hash(html));
}
