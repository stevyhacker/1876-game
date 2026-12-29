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
