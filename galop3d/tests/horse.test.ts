import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { Race, hoofPhases } from '../../v3/src/race.ts';

// Resolve the same Three installation that the standalone build uses.
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === 'three')
      return next(
        new URL('../../katun3d/node_modules/three/build/three.module.js', import.meta.url).href,
        context,
      );
    return next(name, context);
  },
});
const { hurdles } = await import('../src/hurdles.ts');
const { racingSkin, thoroughbred } = await import('../src/horse.ts');
const { MeshStandardMaterial, Object3D, Vector3 } = await import('three');
hooks.deregister();
const data = readFileSync(new URL('../assets/bay.bin', import.meta.url));

test('all six coats use valid triangles and normalized joint weights', () => {
  const shades = new Set();
  for (let coat = 0; coat < 6; coat++) {
    const g = racingSkin(data, coat);
    const { position, color, skinWeight, skinIndex } = g.attributes;
    shades.add(color.getX(0));
    assert.equal(position.count, 5840);
    assert.ok(g.index.array.every((i) => i < position.count));
    assert.ok(skinIndex.array.every((i) => i < 22));
    for (let i = 0; i < position.count; i++) {
      const total = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i);
      assert.ok(Math.abs(total - 1) < 0.00001);
    }
    g.dispose();
  }
  assert.equal(shades.size, 6);
});
function fixture() {
  const root = new Object3D();
  const body = new Object3D(),
    bridle = new Object3D();
  const animate = thoroughbred(root, body, bridle, new MeshStandardMaterial(), 0, data);
  const skin = root.children[0],
    rider = new Race(0, 0).player;
  return { animate, skin, rider };
}
test('the loaded hoof stays planted between the audio cue and breakover', () => {
  const { animate, skin, rider } = fixture();
  for (const speed of [9, 14, 19]) {
    rider.speed = speed;
    for (const [i, phase] of hoofPhases.entries()) {
      const foot = skin.skeleton.bones[9 + i * 4].matrixWorld;
      const sole = new Vector3();
      let planted = 0;
      for (let j = 0; j <= 10; j++) {
        const u = j / 100;
        rider.stride = phase + u;
        animate(rider, u, 1, 0, 0);
        sole.set(0, 0, i < 2 ? -0.741 : 0.619).applyMatrix4(foot);
        if (!j) planted = sole.z;
        assert.ok(Math.abs(sole.y) < 0.0001);
        assert.ok(Math.abs(sole.z + u * (3.9 + 0.18 * speed) - planted) < 0.0001);
      }
    }
  }
});
test('the racing mesh stays continuous through takeoff, suspension and landing', () => {
  const { animate, skin, rider } = fixture();
  const v = new Vector3();
  const previous = new Float32Array(skin.geometry.attributes.position.count * 3);
  let maxMotion = 0,
    minY = Infinity;
  rider.speed = 17;
  for (let j = 0; j <= 180; j++) {
    const t = (j - 32) / 120;
    rider.height = Math.max(0, t * (4.78 - 4.905 * t));
    rider.vy = rider.height > 0 ? 4.78 - 9.81 * t : 0;
    rider.stride += (rider.height > 0 ? 0.52 : rider.speed / (3.9 + 0.18 * rider.speed)) / 120;
    const u = Math.min(1, rider.height / 0.7);
    animate(rider, t, 1, u * u * (3 - 2 * u), Math.sin(4 * t));
    for (let k = 0; k < skin.geometry.attributes.position.count; k++) {
      skin.getVertexPosition(k, v);
      minY = Math.min(minY, v.y + rider.height);
      if (j)
        maxMotion = Math.max(
          maxMotion,
          Math.hypot(v.x - previous[3 * k], v.y - previous[3 * k + 1], v.z - previous[3 * k + 2]),
        );
      v.toArray(previous, k * 3);
    }
  }
  assert.ok(minY > -0.04, 'foot below track ' + minY);
  assert.ok(maxMotion < 0.22, 'mesh jumped by ' + maxMotion + ' metres in one simulation step');
});

test('competition and close-up meshes stay within budget and use valid joint weights', () => {
  const mid = readFileSync(new URL('../assets/bay-mid.bin', import.meta.url));
  for (const groom of [true, false]) {
    const g = racingSkin(groom ? data : mid, groom ? 0 : 2, groom);
    const { position, skinIndex, skinWeight } = g.attributes;
    assert.ok(groom ? position.count > 5840 : position.count < 2000);
    assert.ok(g.index.count / 3 <= (groom ? 13000 : 3200));
    assert.ok(g.index.array.every((i) => i < position.count));
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite));
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) - 1) < 0.00001);
    }
    assert.ok(skinIndex.array.every((i) => i < 22));
    g.dispose();
  }
});

test('neither the withers nor the feet snap when the simulation halves speed at the rail', () => {
  const { animate, skin } = fixture();
  const v = new Vector3();
  let largest = 0,
    below = 0;
  for (const phase of hoofPhases) {
    const g = new Race();
    while (g.elapsed < 0) g.step();
    g.pack = [g.player];
    const r = g.player;
    Object.assign(r, { d: g.next.at - 0.16, speed: 18, stride: phase });
    const samples = skin.skeleton.bones.map(() => new Vector3());
    for (let j = 0; j < 94; j++) {
      g.step();
      animate(r, j / 120, 1, 0, 0);
      for (const [i, bone] of skin.skeleton.bones.entries()) {
        if (i !== 0 && (i < 9 || (i - 9) % 4 !== 0)) continue;
        if (i === 0) v.set(0, 1.4, 0.47);
        else v.set(0, 0, i < 17 ? -0.741 : 0.619);
        v.applyMatrix4(bone.matrixWorld);
        if (j) largest = Math.max(largest, v.distanceTo(samples[i]));
        below = Math.min(below, v.y);
        samples[i].copy(v);
      }
    }
    assert.equal(r.misses, 1);
  }
  assert.ok(below > -0.04, 'feet below the track ' + below);
  assert.ok(largest < 0.205, 'displacement in a single tick ' + largest);
});

test('a struck panel stays in its lane and clears for replays, fresh races and ghosts', () => {
  const world = new Object3D();
  const g = new Race();
  const p = g.player;
  const gate = g.next;
  const draw = hurdles(world, g.track, new MeshStandardMaterial());
  const panels = world.children.filter((m) => m.position.z === -gate.at);
  const chunks = world.children.find((m) => m.isInstancedMesh);
  const bent = () => panels.filter((m) => m.rotation.x < -0.1);
  assert.equal(panels.length, 5);
  Object.assign(p, { d: gate.at + 0.7, x: 0, vx: 0, rattle: 0.62, gate: 1 });
  draw(g, p.d, false, false);
  const struck = bent();
  assert.equal(struck.length, 1);
  assert.ok(chunks.visible && chunks.count > 0);
  p.x = 1.65;
  draw(g, p.d, false, true);
  assert.deepEqual(bent(), struck);
  assert.ok(!chunks.visible);
  draw(g, p.d, true, false);
  assert.equal(bent().length, 0);
  assert.ok(!chunks.visible);
  const fresh = new Race();
  draw(fresh, p.d, false, false);
  assert.equal(bent().length, 0);
  const trial = new Race(0, 0, { time: 1, mount: 1, frames: [] });
  Object.assign(trial.pack[1], { d: gate.at + 0.7, x: 0, vx: 0, rattle: 0.62, gate: 1 });
  draw(trial, p.d, false, false);
  assert.equal(bent().length, 0);
  assert.ok(!chunks.visible);
});
