// The two standalone 3D renderers have their own entry points. Keep the
// original 2D save slots, diorama demos and Steam catalog unchanged.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { dioramaEdition, root } from './edition.mjs';
import { katun } from '../../play/portable.mjs';
import race from '../../galop3d/edition.json' with { type: 'json' };
import ranch from '../../katun3d/package.json' with { type: 'json' };

export function desktop3D(sku) {
  if (sku === 'galop') return { ...race, game: 'galop', demo: false };
  if (sku === 'katun')
    return {
      game: 'katun',
      sku: 'katun-3d',
      demo: false,
      title: 'Katun 1876 3D',
      exe: 'Katun3D',
      version: ranch.version,
    };
  return dioramaEdition(sku);
}
export const separate = (sku) => sku === 'katun' || sku === 'galop';
export function desktopIcon({ game, sku }) {
  if (game === 'galop') return join(root, 'galop3d/assets/icon.png');
  return join(
    root,
    'mobile/ios',
    (sku === 'katun-3d' ? 'katun3d' : game) + '.xcassets/AppIcon.appiconset/Icon.png',
  );
}
export async function standalone(sku) {
  const info = desktop3D(sku);
  if (!separate(sku)) throw Error('Not a standalone game');
  const dir = join(root, sku + '3d', 'dist');
  const html = sku === 'katun' ? katun() : await readFile(join(dir, 'index.html'));
  const sha256 = createHash('sha256').update(html).digest('hex');
  if (sku === 'galop') {
    const build = JSON.parse(await readFile(join(dir, 'build.json')));
    if (build.sku !== info.sku || build.sha256 !== sha256 || build.version !== info.version)
      throw Error('Rebuild Galop 3D first.');
  }
  if (
    !html.includes('three-license') ||
    !html.includes("script-src 'sha256-") ||
    html.includes('site-analytics.js') ||
    html.includes('insights.bizstats.me')
  )
    throw Error('Requires an offline renderer.');
  return { html, sha256 };
}
