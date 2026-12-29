// The downloadable game stays sealed. Patch and play share this separately
// compiled version, with the same campaign, namespace and licensed assets.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

import metadata from './package.json' with { type: 'json' };
export const version = metadata.version;
const dir = fileURLToPath(new URL('dist/junak-hosted/', import.meta.url));
const hash = (bytes, format = 'hex') => createHash('sha256').update(bytes).digest(format);
const media = /^junak-[A-Z0-9]{8}\.(mp3|wav)$/;

export async function buildHosted(script, css, title, licences) {
  const files = {
    name: 'junak-mixer',
    setup(b) {
      b.onResolve({ filter: /\.(wav|mp3)\?inline$/ }, (a) => ({
        path: join(a.resolveDir, a.path.split('?')[0]),
      }));
      // A click and the first sword contacts should sound immediately even
      // when a mobile connection is busy streaming the music.
      b.onLoad({ filter: /\.wav$/ }, async ({ path }) => ({
        contents: await readFile(path),
        loader: /^(tile|swing|iron[123]|thump)\.wav$/.test(basename(path)) ? 'dataurl' : 'file',
      }));
    },
  };
  const result = await build({
    ...script,
    define: { ...script.define, __JUNAK_HOSTED__: 'true', __BUILD__: JSON.stringify(version) },
    plugins: [files, ...script.plugins],
    target: ['es2022', 'safari16'],
    outdir: dir,
    assetNames: 'junak-[hash]',
    loader: { ...script.loader, '.mp3': 'file' },
  });
  const bundle = result.outputFiles.find((f) => f.path.endsWith('.js'));
  const code = bundle.text.replace(/<\/script/gi, '<\\/script');
  const csp =
    "default-src 'none'; script-src 'sha256-" +
    hash(code, 'base64') +
    "'; style-src 'unsafe-inline'; img-src data: blob:; media-src 'self' data: blob:; font-src data:; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'";
  const html = `<!doctype html>
<html lang="en" class="diorama"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title>
<style>${css}</style></head><body><main id="app"><section class="j-loading"><small>Montenegro · 1876</small>Posljednji junak<i></i></section></main>${licences}<script>${code}</script></body></html>`;
  const outputs = new Map([['index.html', html]]);
  for (const { path, contents } of result.outputFiles) {
    if (path === bundle.path) continue;
    const name = basename(path);
    assert.match(name, media);
    assert(code.includes(name));
    outputs.set(name, contents);
  }
  assert.equal([...outputs.keys()].filter((f) => f.endsWith('.mp3')).length, 1);
  await mkdir(dir, { recursive: true });
  const digests = {};
  for (const [name, bytes] of outputs) {
    await writeFile(join(dir, name), bytes);
    digests[name] = hash(bytes);
  }
  await writeFile(join(dir, 'build.json'), JSON.stringify({ version, digests }, null, 2));
  console.log('Junak hosted', version, Math.round(Buffer.byteLength(html) / 1024) + ' KiB at launch');
}

// Consume only the files from this build. Never carry old audio or build
// metadata into a release when building over a previous version.
export function hostedAssets() {
  const manifest = JSON.parse(readFileSync(join(dir, 'build.json'), 'utf8'));
  assert.equal(manifest.version, version);
  const files = new Map();
  for (const [name, expected] of Object.entries(manifest.digests)) {
    assert(name === 'index.html' || media.test(name));
    const bytes = readFileSync(join(dir, name));
    assert.equal(hash(bytes), expected, name);
    files.set(name, bytes);
  }
  assert(files.has('index.html'));
  return files;
}
