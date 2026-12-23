import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dioramaEdition, edition } from '../../pc/scripts/edition.mjs';
import metadata from '../package.json' with { type: 'json' };
import { Carve, pose, random, banner } from '../src/world/carve.ts';
import { colors, brazier, Hearths, supplyCart, wheel } from '../src/world/forge.ts';
import { cottage, keep } from '../src/world/masonry.ts';
import { outcrop, boulder, fir, rowan } from '../src/world/highlands.ts';
import { Brook } from '../src/world/brook.ts';
import * as rank from '../src/world/ranks.ts';
import { grindstone, smithy } from '../src/world/workshop.ts';
import { face, coat, colorsByCoat, weapon } from '../src/world/wardrobe.ts';

const games = ['junak', 'odbrana'];
const fingerprint = (blob, encoding = 'hex') => createHash('sha256').update(blob).digest(encoding);
test('each native edition owns a distinct profile and executable', () => {
  const ids = [],
    files = [];
  for (const game of games)
    for (const suffix of ['', '-demo'])
      for (const kind of [edition, dioramaEdition]) {
        const entry = kind(game + suffix);
        ids.push(entry.sku);
        files.push(entry.exe);
      }
  for (const list of [ids, files]) assert.equal(new Set(list).size, list.length);
  assert.throws(() => dioramaEdition('katun'));
});
for (const game of games)
  for (const id of [game, game + '-demo']) {
    test(id + ' is sealed for offline play with the right scenario catalog', async () => {
      const text = (k) => readFile(new URL('../dist/' + id + '/' + k, import.meta.url), 'utf8');
      const info = JSON.parse(await text('build.json'));
      const html = await text('index.html');
      const { sha256, sources, ...meta } = info;
      assert.deepEqual(meta, dioramaEdition(id));
      assert.equal(meta.version, metadata.version);
      assert.ok(html.includes('v' + metadata.version), 'The displayed 3D version must match its package');
      assert.equal(fingerprint(html), sha256);
      const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
      assert.equal(scripts.length, 1);
      assert.ok(html.includes("script-src 'sha256-" + fingerprint(scripts[0][1], 'base64') + "'"));
      assert.match(html, /default-src 'none'/);
      assert.match(html, /data:audio\//);
      assert.match(html, /woff2/);
      assert.match(html, /three-license/);
      assert.doesNotMatch(html, /<(?:script|link)[^>]* (?:src|href)=|url\(["']?https?:/i);
      assert.ok(sources.includes('diorama/src/' + game + '/scene.ts'));
      assert.ok(!sources.some((x) => x.includes('/tests/')), 'test-only hooks shipped');
      if (game === 'junak') {
        assert.ok(sources.includes('pc/junak/duel.ts'));
        assert.equal(sources.includes('pc/junak/trial.ts'), info.demo);
        for (const k of ['pc/junak/catalog.ts', 'mobile/junak/chronicle.ts', 'v5/src/trails.ts'])
          assert.equal(sources.includes(k), !info.demo, k);
      } else {
        assert.equal(sources.includes('pc/odbrana/demo.ts'), info.demo);
        for (const k of ['mobile/odbrana/catalog.ts', 'pc/odbrana/expeditions.ts', 'pc/odbrana/editor.ts'])
          assert.equal(sources.includes(k), !info.demo, k);
      }
    });
  }

function inspect(make) {
  const g = new Carve();
  make(g);
  const n = g.count;
  const mesh = g.done();
  assert.equal(mesh.index.count, n * 3);
  assert.ok(n > 0 && mesh.boundingSphere.radius > 0);
  for (const key of ['position', 'normal', 'paint']) {
    const a = mesh.getAttribute(key);
    assert.ok(a.array.every(Number.isFinite), key);
    assert.equal(a.count, mesh.getAttribute('position').count);
  }
  assert.ok(mesh.index.array.every((i) => i < mesh.getAttribute('position').count));
  mesh.dispose();
  return mesh;
}
test('wind coordinates and hearth anchors follow the parent model', () => {
  const f = new Hearths();
  const mesh = inspect((g) => {
    g.at(pose(10, 3, 5, Math.PI / 2, 0, 0, 2), () => {
      f.at(g, 1, 2, 3, 'torch');
      colors(g);
    });
    assert.deepEqual(g.point(9, 2, -1), [9, 2, -1]);
  });
  assert.deepEqual(f.vents[0].p.map(Math.round), [16, 7, 3]);
  const attr = mesh.getAttribute('paint').array;
  const u = new Set(),
    v = new Set();
  for (let i = 0; i < attr.length; i += 4)
    if (attr[i + 3] === banner) {
      u.add(attr[i]);
      v.add(attr[i + 1]);
    }
  for (const k of [u, v]) assert.ok(k.has(0) && k.has(255));
});
test('scenery, weapons and all outfit meshes have finite vertices and valid indices', () => {
  const f = new Hearths(),
    r = random(1876);
  for (const make of [brazier, wheel, supplyCart, (g) => cottage(g, f, r), (g) => keep(g, f, r, true)])
    inspect(make);
  for (const label of Object.keys(colorsByCoat))
    for (const high of [true, false]) {
      inspect((g) => face(g, label, high));
      inspect((g) => coat(g, label, high));
    }
  for (let n = 0; n < 3; n++) inspect((g) => weapon(g, n));
});

test('compact silhouettes, workshop fittings and fractured rock have valid geometry', () => {
  const f = new Hearths(),
    r = random(55);
  for (const make of [
    rank.shoe,
    (g) => rank.leg(g, 0x332f30),
    (g) => rank.arm(g, 0x764e44),
    (g) => rank.cuff(g, 0x263548),
    (g) => grindstone(g, r, f),
    (g) => smithy(g, f, r),
    (g) => rowan(g, 125, r),
    (g) => fir(g, 150, r),
    (g) => fir(g, 150, r, true),
    (g) => boulder(g, r, 55, 73),
    (g) => outcrop(g, r, 79, 38, 48),
  ])
    inspect(make);
  for (const label of Object.keys(colorsByCoat)) {
    const small = inspect((g) => {
      rank.head(g, label);
      rank.tunic(g, label);
    });
    const detailed = inspect((g) => {
      face(g, label, false);
      coat(g, label, false);
    });
    assert.ok(small.index.count < detailed.index.count * 0.56, 'tactical geometry budget for ' + label);
    for (const mesh of [small, detailed]) mesh.computeBoundingBox();
    assert.ok(Math.abs(small.boundingBox.max.y - detailed.boundingBox.max.y) < 2);
  }
  for (let i = 0; i <= 2; i++) inspect((g) => rank.weapon(g, i));
});
test('bridges carry feet above water, away from the ford wading drops below it', () => {
  for (const horizontal of [false, true]) {
    const xz = (u, t) => (horizontal ? [t, u] : [u, t]);
    const b = new Brook({
      line: (t) => 10 + t * 0.06,
      height: (t) => -10 + t * 0.013,
      radius: 37,
      seed: 6,
      horizontal,
    });
    b.road(
      [
        [-107, 0],
        [112, 0],
      ].map(([u, t]) => {
        const [x, y] = xz(u, t);
        return { x, y };
      }),
      61,
      true,
    );
    const h = b.terrain(() => 13);
    assert.ok(h(...xz(10, 0)) > -10);
    assert.ok(h(...xz(16, 100)) < -9);
    assert.ok(b.bed(...xz(16, 100)) > 16);
    assert.equal(h(...xz(262, 100)), 13);
    assert.equal(b.bed(...xz(262, 100)), 0);
    assert.ok(b.near(...xz(16, 100)));
    assert.ok(!b.near(...xz(-200, 100)));
  }
});
