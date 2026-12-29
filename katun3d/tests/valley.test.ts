import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, MeshBasicMaterial, PerspectiveCamera } from 'three';
import { board, plotList, spot, siteAt, type Item, type Season } from '../../v6/src/year.ts';
import { start, travel, safe, simulate } from '../../pc/katun/estate.ts';
import { land, landscape, trail, estateLand, X, Z, point, bridgeZ, river, type Hit } from '../src/land.ts';
import { roads, makePlot } from '../src/buildings.ts';
import { Walker, route, blocked, clearSpace, gap, banks, cameraRange } from '../src/path.ts';
import { Eyes } from '../src/camera.ts';
import { register, rescue, headcount, deliver } from '../src/search.ts';
import { Brush, Finish, seed } from '../src/geometry.ts';
import { GroundWash, reliefTexture } from '../src/surfaces.ts';

// Set the desktop edition switch just like the web bundler.
Object.assign(globalThis, { __DEMO__: false });

test('full desktop campaign, succession and regional legacy scenarios', async () => {
  await import('../../pc/tests/seasons.ts');
});
test('all 18 farm items have complete finite geometry in every season', () => {
  const items: Item[] = [...plotList, 'forest', 'stone', 'grass', 'pasture'];
  assert.equal(new Set(items).size, 18);
  for (const season of [0, 1, 2, 3])
    for (const k of items) {
      const { b, high } = makePlot(land(season, 0), spot(k));
      assert.ok(high > 0 && b.triangles > 90, k);
      const g = b.geometry(),
        pos = g.getAttribute('position'),
        pig = g.getAttribute('pigment');
      assert.equal(pos.count, pig.count);
      const finish = g.getAttribute('finishId');
      assert.equal(finish.count, pos.count);
      assert.ok(finish.array.every((id: number) => Object.values(Finish).some((f) => id === f)));
      assert.ok(pos.array.every(Number.isFinite));
      assert.ok(g.index!.array.every((i: number) => i >= 0 && i < pos.count));
      assert.ok(g.boundingSphere!.radius > 0 && g.boundingSphere!.radius < 9);
      g.dispose();
    }
});
test('stamped joinery retains its own material without changing the parent brush', () => {
  const wall = new Brush(),
    trim = new Brush();
  wall.finish = Finish.limestone;
  wall.tri([0, 0, 0], [1, 0, 0], [0, 1, 0], 0x998844);
  trim.finish = Finish.iron;
  trim.tri([0, 0, 0], [1, 0, 0], [0, 1, 0], 0x4b4b4b);
  trim.finish = Finish.lamp;
  trim.tri([0, 0, 0], [1, 0, 0], [0, 0, 1], 0xffbb44);
  wall.stamp(trim, 1, 2, 3, 0.6, 0.813);
  const g = wall.geometry();
  assert.deepEqual(
    Array.from(g.getAttribute('finishId').array),
    [Finish.limestone, Finish.iron, Finish.lamp].flatMap((f) => [f, f, f]),
  );
  assert.equal(wall.finish, Finish.limestone);
  g.dispose();
});

test('relief is reproducible and plot lighting is removed on relocation', () => {
  const a = reliefTexture(),
    b = reliefTexture();
  assert.deepEqual(a.image.data, b.image.data);
  assert.ok(a.generateMipmaps);
  assert.ok(new Set(a.image.data).size > 160);
  a.dispose();
  b.dispose();
  const ground = new GroundWash();
  ground.pool(31, 4, 2, 3, 0.8, 0.07, 0, 1);
  assert.ok(ground.shadeAt(31, 4) > 0.75);
  assert.equal(ground.shadeAt(207, 4), 0);
  ground.saveValley();
  const stored = ground.map.image.data.slice();
  ground.pool(0, 0, 3, 3, 0.44, 1, 1, 0);
  assert.ok(ground.map.image.data.some((c: number, i: number) => i % 4 === 2 && c > 214));
  assert.ok(ground.shadeAt(0, 0) > 0.4);
  ground.resetPlots();
  assert.equal(ground.shadeAt(0, 0), 0);
  assert.deepEqual(ground.map.image.data, stored);
  ground.clear();
  assert.ok(ground.map.image.data.every((c: number) => !c));
  ground.map.dispose();
});

test('scenery quality never moves a collision or consumes extra layout randomness', () => {
  function sample(software: boolean) {
    const state = start(0);
    const l = estateLand(state);
    const mat = new MeshBasicMaterial();
    const ink = {
      software,
      env: new Group(),
      props: new Group(),
      mat: { stone: mat, leaf: mat, earth: mat, stream: mat, woodland: mat, mountain: mat },
      ground: new GroundWash(),
    } as unknown as import('../src/ink.ts').Ink;
    landscape(ink, l);
    roads(ink, l, state);
    return { hits: l.hits, value: l.rand() };
  }
  const high = sample(false);
  assert.ok(high.hits.length > 100);
  assert.deepEqual(high, sample(true));
});

test('farm fit keeps the starting plots clear of touch controls and cutouts in every valley', () => {
  for (const region of [0, 1, 2]) {
    const state = start(region);
    for (const season of [0, 1, 2, 3] as const) {
      state.season = season;
      const l = estateLand(state);
      const sites = board(state).flatMap((plot, i) => {
        if (!plot) return [];
        const x = X(siteAt(state, i)),
          z = Z(siteAt(state, i));
        const { high } = makePlot(l, plot);
        return [{ x, z, top: l.y(x, z) + high + 0.15, name: plot.kind }];
      });
      assert.ok(sites.length);
      // Dimensions of the map after layout, with the left cutout, the
      // home indicator and any zoom group floating over the map.
      for (const [w, h, left = 0, bottom = 0, zoomHeight = 0] of [
        [320, 397, 0, 0, 50],
        [405, 296, 47, 21],
        [614, 339, 59, 21],
        [659, 246],
        [694, 221, 42, 16],
        [1024, 570, 0, 0, 50],
        [320, 550],
        [393, 726],
        [430, 806],
        [768, 905],
        [540, 570],
      ]) {
        const eye = new Eyes(new PerspectiveCamera(35, w / h, 0.08, 420), l);
        eye.resize({ width: w, height: h, left, bottom, zoomHeight });
        eye.update(0, true);
        for (const site of sites) {
          const p = eye.project(site.x, site.top, site.z, w, h);
          assert.ok(
            p.visible &&
              p.x >= left + 20 &&
              p.x <= w - 20 &&
              p.y >= 20 &&
              p.y <= h - bottom - (h > w ? 60 : zoomHeight + 20),
            `${site.name} in region ${region}, season ${season}, ${w}×${h} at ${p.x}, ${p.y}`,
          );
        }
      }
    }
  }
});

test('desktop placement coordinates round-trip through an orbiting perspective camera', () => {
  const l = land(),
    r = seed(255);
  for (const a of [1.62, 0.61, 2.35]) {
    const cam = new PerspectiveCamera(35, a, 0.09, 420),
      e = new Eyes(cam, l);
    for (let j = 0; j < 13; j++) {
      e.yaw = r() * Math.PI * 2;
      e.tilt = 0.53 + r() * 0.91;
      e.zoom = 0.91 + r() * 0.822;
      e.update(0, true);
      for (let i = 0; i < 33; i++) {
        const p = { x: 150 + Math.floor(r() * 700), y: 133 + Math.floor(r() * 382) };
        const x = X(p),
          z = Z(p);
        const q = e.project(x, l.y(x, z), z, 1138, 692);
        if (!q.visible) continue;
        const hit = e.ground(q.x / 1138, q.y / 692);
        assert.ok(hit);
        assert.deepEqual(point(hit.x, hit.z), p);
      }
    }
  }
});
test('zero-time camera updates do not corrupt the avatar, jumps land and frame rates agree', () => {
  const l = land();
  const walk = (fps: number) => {
    const e = new Eyes(new PerspectiveCamera(35, 1.52, 0.09, 420), l);
    e.person.teleport({ x: 1, z: 4 }, l, []);
    e.toggle(true);
    e.update(0, true);
    assert.ok(Number.isFinite(e.person.pace));
    e.keys.add('KeyW');
    e.person.jump();
    let top = 0;
    for (let i = 0; i < fps * 2; i++) {
      e.update(1 / fps);
      top = Math.max(top, e.person.y - l.y(e.person.x, e.person.z));
    }
    assert.ok(top > 0.6 && top < 0.88);
    assert.ok(Number.isFinite(e.person.pace) && Number.isFinite(e.person.distance));
    assert.ok(Math.abs(e.person.y - l.y(e.person.x, e.person.z)) < 0.0001);
    return e.person;
  };
  assert.ok(gap(walk(30), walk(144)) < 0.06);
});
test('river banks stop a traveller and tap-to-walk crosses at the bridge', () => {
  const l = land();
  const w = new Walker();
  w.teleport({ x: 29, z: -8 }, l, []);
  for (let i = 0; i < 165; i++) w.step(0.02, 1, 0, true, l, []);
  assert.ok(w.x < river(-8) - 2.5);
  const dest = { x: 44.32, z: -6.65 };
  w.go(dest, []);
  let bridge = false;
  for (let i = 0; i < 700; i++) {
    w.step(1 / 44, 0, 0, false, l, []);
    assert.ok(!banks(w.x, w.z));
    if (Math.abs(w.x - river(w.z)) < 0.83) bridge = true;
  }
  assert.ok(bridge);
  assert.ok(gap(w, dest) < 1, 'arrive on the opposite bank');
  assert.ok(route({ x: 0, z: bridgeZ }, dest, []).length > 1);
});
test('a route around a house stays clear and shortens the camera boom near masonry', () => {
  const hits = [{ x: 0, z: 0, rx: 2.1, rz: 1.85, box: true, y: 4 }];
  const l = land(),
    w = new Walker();
  w.teleport({ x: 0, z: 5.12 }, l, hits);
  assert.ok(cameraRange(l, hits, w, 1.6, 0, 0.1, -1, 6) < 3.45);
  assert.ok(!blocked(clearSpace({ x: 0, z: 0 }, hits), hits));
  const dest = { x: 0, z: -6.5 };
  w.go(dest, hits);
  for (let i = 0; i < 420; i++) {
    w.step(0.022, 0, 0, false, l, hits);
    assert.ok(!blocked(w, hits));
  }
  assert.ok(gap(w, dest) < 0.9);
});
test('every starting farm and pasture can reach all three bell locations', () => {
  for (const region of [0, 1, 2])
    for (const season of [0, 1, 2, 3]) {
      const s = start(region);
      s.season = season as Season;
      const l = estateLand(s);
      const material = new MeshBasicMaterial();
      const ink = {
        env: new Group(),
        props: new Group(),
        mat: { stone: material, stream: material, mountain: material, earth: material, leaf: material },
      } as unknown as import('../src/ink.ts').Ink;
      landscape(ink, l);
      roads(ink, l, s);
      const hits: Hit[] = l.hits.slice();
      const center = river(bridgeZ);
      for (const side of [-1, 1]) {
        assert.ok(Math.abs(trail(center + 4.51 * side) - bridgeZ) < 0.05);
        assert.ok(blocked({ x: center + 3.51 * side, z: bridgeZ + 1.214 }, hits));
        assert.ok(!blocked({ x: center + 3.51 * side, z: bridgeZ }, hits));
      }
      board(s).forEach((cell, i) => {
        if (!cell) return;
        const site = siteAt(s, i),
          { rx, rz, high, box } = makePlot(l, cell);
        if (rx)
          hits.push({ x: X(site), z: Z(site) - (cell.kind === 'pen' ? 0.76 : 0), y: high, rx, rz, box });
      });
      const r = seed(s.region * 1167 + s.season * 3769 + 82171 + s.year),
        w = new Walker();
      w.teleport({ x: -5.34, z: 11.31 }, l, hits);
      for (const pos of [
        { x: -4.34, z: 2.41 },
        { x: 18.5 + r() * 6, z: 12.2 + r() * 5.18 },
        { x: 44.36, z: -1.2 - r() * 6 },
        { x: -6.5, z: 8.19 },
      ]) {
        const at = clearSpace(pos, hits, 0.83);
        w.go(at, hits);
        for (let i = 0; i < 1310 && w.target; i++) w.step(0.022, 0, 0, false, l, hits);
        assert.ok(gap(w, at) < 1.8, JSON.stringify({ region, season, pos, actual: [w.x, w.z] }));
      }
    }
});
test('the lamb search persists with a regional save and rewards only once per season', () => {
  const s = start(1),
    hay = s.stock.hay,
    wool = s.stock.wool;
  assert.equal(register(s).found, 0);
  assert.ok(rescue(s, 0));
  assert.ok(!rescue(s, 0));
  assert.ok(!deliver(s));
  const saved = structuredClone(s);
  assert.ok(safe(saved));
  assert.ok(rescue(saved, 2));
  assert.equal(headcount(register(saved).found), 2);
  assert.ok(rescue(saved, 1));
  assert.ok(deliver(saved));
  assert.ok(!deliver(saved));
  assert.equal(saved.stock.hay, hay + 3);
  assert.equal(saved.stock.wool, wool + 2);
  simulate(saved, 1 / 60);
  assert.ok(safe(saved));
  const creative = start(0, true),
    before = creative.stock.hay;
  for (let i = 0; i < 3; i++) rescue(creative, i);
  assert.ok(deliver(creative));
  assert.equal(creative.stock.hay, before);
  assert.ok(travel(creative, 3));
  assert.equal(register(creative).found, 0);
});

test('bridge catch persists, supper requires a safe flock and awards bread only once', async () => {
  const { supper } = await import('../src/search.ts');
  const first = start();
  const bread = first.stock.bread;
  assert.ok(supper(first, 'fish'));
  const s = JSON.parse(JSON.stringify(first));
  assert.ok(safe(s));
  assert.equal(register(s).meal, 'trout');
  assert.ok(!supper(s, 'fish'));
  assert.ok(!supper(s, 'serve'));
  for (let i = 0; i < 3; i++) rescue(s, i);
  deliver(s);
  assert.ok(supper(s, 'serve'));
  assert.ok(!supper(s, 'serve'));
  assert.ok(!supper(s, 'fish'));
  assert.equal(s.stock.bread, bread + 2);
  assert.equal(supper(start(0, true), 'fish'), false);
  s.season = 1;
  assert.equal(supper(s, 'fish'), false);
});
