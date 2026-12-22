import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { settings, pc, edition, all } from './edition.mjs';
import { notices } from '../../scripts/notices.mjs';
const targets = process.argv.slice(2);
const licenses = await notices();
for (const sku of targets.length ? targets : all) {
  const info = edition(sku),
    opt = settings(sku),
    from = 'pc/' + info.game + '/';
  const [js, css] = await Promise.all([
    build({
      ...opt,
      stdin: {
        contents: `import "./pc/core/entry.ts";import "./${from}main.ts"`,
        resolveDir: opt.absWorkingDir,
      },
      metafile: true,
      minify: true,
      format: 'iife',
      loader: { '.svg': 'text', '.mp3': 'dataurl', '.wav': 'dataurl' },
    }),
    build({
      ...opt,
      entryPoints: [from + 'style.css'],
      loader: { '.woff2': 'dataurl', '.svg': 'dataurl' },
      minify: true,
    }),
  ]);
  const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const sha = createHash('sha256').update(code).digest('base64');
  const csp = `default-src 'none'; script-src 'sha256-${sha}'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src data: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${info.title}</title>
<style>${css.outputFiles[0].text}</style></head><body><main id="app"></main>${licenses}<script>${code}</script></body></html>`;
  const includes = Object.keys(js.metafile.inputs);
  if (
    info.demo &&
    info.game === 'odbrana' &&
    includes.some((f) => /odbrana\/(catalog|expeditions|editor)\.ts$/.test(f))
  )
    throw Error('Demo contains full-game levels or workshop code');
  if (
    info.demo &&
    info.game === 'junak' &&
    includes.some((f) => /(mobile\/junak\/chronicle|pc\/junak\/catalog|v5\/src\/trails)\.ts$/.test(f))
  )
    throw Error('Demo contains full campaign');
  if (
    !html.includes('data:audio/') ||
    !html.includes('woff2') ||
    /<script[^>]+src=|url\(["']?https?:/i.test(html)
  )
    throw Error('Incomplete offline build');
  const out = pc + 'dist/' + sku;
  await mkdir(out, { recursive: true });
  await writeFile(out + '/index.html', html);
  await writeFile(
    out + '/build.json',
    JSON.stringify(
      { ...info, sha256: createHash('sha256').update(html).digest('hex'), sources: includes },
      null,
      2,
    ),
  );
  console.log(sku, Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB');
}
