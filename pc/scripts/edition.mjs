import path from 'node:path';
import metadata from '../package.json' with { type: 'json' };
import dioramaMetadata from '../../diorama/package.json' with { type: 'json' };
import { fileURLToPath } from 'node:url';
export const pc = fileURLToPath(new URL('../', import.meta.url));
export const root = path.dirname(pc.slice(0, -1));
export const games = {
  odbrana: { title: 'Odbrana — Montenegro 1876', exe: 'Odbrana', demoTitle: 'Three Watches' },
  katun: { title: 'Katun 1876', exe: 'Katun1876', demoTitle: 'First Summer' },
  junak: { title: 'Posljednji junak — The Last Hero', exe: 'PosljednjiJunak', demoTitle: 'The Courier' },
};
export const all = Object.keys(games).flatMap((id) => [id, id + '-demo']);
export function edition(sku) {
  if (!all.includes(sku)) throw Error('Unknown game edition ' + sku);
  const demo = sku.endsWith('-demo'),
    game = sku.split('-')[0],
    g = games[game];
  return {
    game,
    sku,
    demo,
    version: metadata.version,
    title: g.title + (demo ? ' · ' + g.demoTitle + ' Demo' : ''),
    exe: g.exe + (demo ? 'Demo' : ''),
  };
}
// A diorama keeps the corresponding game's rules and content boundary.
// Its identity, native user data and output names must all stay separate.
export function dioramaEdition(sku) {
  const base = edition(sku);
  if (base.game === 'katun') throw Error('Katun 3D uses its own build.');
  return {
    ...base,
    version: dioramaMetadata.version,
    sku: base.game + '-3d' + (base.demo ? '-demo' : ''),
    title:
      (base.game === 'junak' ? 'Posljednji junak 3D' : 'Odbrana 3D') +
      ' · 1876' +
      (base.demo ? ' · Demo' : ''),
    exe: games[base.game].exe + '3D' + (base.demo ? 'Demo' : ''),
  };
}
export function settings(sku, resolveEdition = edition) {
  const { game, demo, version } = resolveEdition(sku);
  return {
    absWorkingDir: root,
    bundle: true,
    write: false,
    target: 'chrome137',
    charset: 'utf8',
    define: {
      __GAME__: JSON.stringify(game),
      __DEMO__: String(demo),
      __BUILD__: JSON.stringify(version),
      __JUNAK_HOSTED__: 'false',
      __PHONE3D__: 'false',
    },
    plugins: [
      {
        name: 'edition-catalog',
        setup(b) {
          if (game === 'junak' && demo) {
            b.onResolve({ filter: /\/(trails|chronicle|catalog)\.ts$/ }, (args) => {
              const file = path.resolve(args.resolveDir, args.path);
              if (
                file === path.join(pc, 'junak/catalog.ts') ||
                file === path.join(root, 'v5/src/trails.ts') ||
                file === path.join(root, 'mobile/junak/chronicle.ts')
              )
                return { path: path.join(pc, 'junak/trial.ts') };
            });
          }
          // Resolve only the content boundary. The demos never bundle hidden full-game maps.
          b.onResolve({ filter: /^\.\/catalog\.ts$/ }, (args) => {
            if (args.importer === path.join(root, 'mobile/odbrana/campaign.ts'))
              return { path: path.join(pc, 'odbrana', demo ? 'demo.ts' : 'expeditions.ts') };
          });
        },
      },
    ],
  };
}
