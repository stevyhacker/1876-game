import { join, resolve } from 'node:path';
import { root } from '../../pc/scripts/edition.mjs';
export function nativeSettings(base) {
  const target = join(root, 'pc/core/entry.ts');
  return {
    ...base,
    target: ['es2022', 'safari16', 'chrome109'],
    define: { ...base.define, __PHONE3D__: 'true', __BUILD__: '"1.0.0"' },
    plugins: [...base.plugins, {
      name: 'offline-mobile-host',
      setup(b) {
        b.onResolve({ filter: /entry\.ts$/ }, (a) =>
          resolve(a.resolveDir, a.path) === target ? { path: join(root,'mobile/three/entry.ts') } : undefined);
      },
    }],
  };
}
