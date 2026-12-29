import { desktop3D, standalone, desktopIcon, separate } from './standalone.mjs';
import { build } from 'esbuild';
import { writeFile, readFile, copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { pc, root, settings, edition } from './edition.mjs';

export async function catalog(sku) {
  const js = await build({
    ...settings(sku),
    entryPoints: ['pc/core/medals.ts'],
    platform: 'node',
    format: 'esm',
  });
  const { awards } = await import(
    'data:text/javascript;base64,' + Buffer.from(js.outputFiles[0].contents).toString('base64')
  );
  return awards[edition(sku).game];
}
export async function host(sku, ids, out, diorama = false) {
  const resolveEdition = diorama ? desktop3D : edition;
  const info = resolveEdition(sku);
  const renderer = diorama ? join(root, 'diorama', 'dist', sku) : join(pc, 'dist', sku);
  const { title, game, version, demo } = info;
  const config = settings(sku, resolveEdition),
    html = join(renderer, 'index.html');
  const solo = diorama && separate(sku) ? await standalone(sku) : null;
  if (!solo) {
    const data = JSON.parse(await readFile(join(renderer, 'build.json'), 'utf8'));
    if (
      data.sku !== info.sku ||
      data.version !== version ||
      data.sha256 !==
        createHash('sha256')
          .update(await readFile(html))
          .digest('hex')
    )
      throw Error('Renderer missing or changed. Build ' + sku + ' first.');
  }
  const medals = demo || game === 'galop' ? [] : (await catalog(sku)).map((m) => m[0]);
  const options = {
    ...config,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    external: ['electron'],
    minify: true,
    metafile: true,
    define: {
      ...config.define,
      __STEAM__: String(!!ids),
      __IDS__: JSON.stringify(ids),
      __MEDALS__: JSON.stringify(medals),
      __EDITION__: JSON.stringify(info),
    },
  };
  const [compiled, bridge] = await Promise.all(
    ['main', 'preload'].map((name) => build({ ...options, entryPoints: ['pc/host/' + name + '.cjs'] })),
  );
  if (
    demo &&
    Object.keys(compiled.metafile.inputs).some(
      (k) => k.includes('/odbrana/catalog') || k.includes('/odbrana/expeditions'),
    )
  )
    throw Error('Full-game content in demo host');
  await mkdir(out, { recursive: true });
  await Promise.all([
    writeFile(join(out, 'main.cjs'), compiled.outputFiles[0].contents),
    writeFile(
      join(out, 'package.json'),
      JSON.stringify({
        name: 'game-1876-' + info.sku,
        productName: title,
        version,
        private: true,
        main: 'main.cjs',
      }),
    ),
    writeFile(join(out, 'preload.cjs'), bridge.outputFiles[0].contents),
    solo ? writeFile(join(out, 'index.html'), solo.html) : copyFile(html, join(out, 'index.html')),
    copyFile(desktopIcon(info), join(out, 'icon.png')),
  ]);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  for (const sku of process.argv.slice(2)) await host(sku, null, join(pc, 'dist', 'host', sku));
