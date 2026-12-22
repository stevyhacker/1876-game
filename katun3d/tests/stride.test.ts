import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D, MeshBasicMaterial, Mesh, Vector3, DynamicDrawUsage } from 'three';
import { Brush } from '../src/geometry.ts';
import { human, animal } from '../src/people.ts';
import { hoof, between, strideLength } from '../src/stride.ts';
import { Walker } from '../src/path.ts';
import { land } from '../src/land.ts';
import type { Ink } from '../src/ink.ts';

test('planted feet oppose root travel without slipping and meet the swing with equal velocity', () => {
  for (const speed of [1, 2, 3.77, 6.69]) {
    const span = strideLength(speed);
    for (const duty of [0.54, 0.36, 0.21]) {
      const start = hoof(0, duty, span).z;
      for (let i = 0; i <= 40; i++) {
        const phase = (i * duty) / 40;
        const leg = hoof(phase, duty, span);
        assert.ok(Math.abs(leg.z + phase * span - start) < 1e-9);
        assert.ok(Math.abs(leg.lift) < 1e-8);
      }
      for (const value of [0, duty, 1]) {
        const prev = hoof(value - 1e-6, duty, span),
          next = hoof(value + 1e-6, duty, span);
        assert.ok(Math.abs((next.z - prev.z) / 2e-6 + span) < 0.001);
      }
    }
  }
});
test('the jump interrupts footfall cues and produces a single landing across frame rates', () => {
  for (const fps of [30, 60, 90, 144]) {
    const l = land(),
      w = new Walker();
    for (let k = 0; k < fps; k++) w.step(1 / fps, 1, 0, false, l, []);
    assert.ok(w.contacts >= 2 && w.contacts <= 4);
    const before = w.contacts;
    w.jump();
    let flight = 0;
    while (!w.grounded) {
      assert.equal(w.contacts, before);
      w.step(1 / fps, 1, 0, true, l, []);
      const f = w.footing(l);
      flight = Math.max(flight, f.flight);
      assert.ok(w.distance < 12);
    }
    assert.equal(flight, 1);
    assert.equal(w.contacts, before + 1);
    w.step(0.065, 1, 0, true, l, []);
    assert.ok(w.footing(l).compression > 0.8);
    assert.equal(w.contacts, before + 1);
  }
});
test('wrist and ankle links are aligned to their targets', () => {
  const arm = new Object3D();
  between(arm, [0.09, 0.96, -0.1], [-0.097, 0.653, 0.12]);
  assert.ok(arm.localToWorld(new Vector3(0, -1, 0)).distanceTo(new Vector3(-0.097, 0.653, 0.12)) < 1e-6);
});
test('the fitted clothes and flock rigs remain finite through turns, a jump and a stop', () => {
  const mat = new MeshBasicMaterial(),
    parent = new Object3D();
  const l = land(),
    p = new Walker();
  const ink = { mat: { stone: mat, actor: mat } } as unknown as Ink;
  const guide = human(parent, ink),
    herder = human(parent, ink, false);
  const sheep = animal(parent, mat, false, 0),
    dog = animal(parent, mat, true, 0);
  const models = [guide, herder, sheep, dog];
  const hem = guide.root.children.find(
    (o): o is Mesh => o instanceof Mesh && o.geometry.getAttribute('position').usage === DynamicDrawUsage,
  )!;
  const positions = hem.geometry.getAttribute('position');
  const idle = positions.array.slice();
  for (let k = 1; k <= 156; k++) {
    if (k === 47) p.jump();
    const t = k / 60;
    p.step(1 / 60, +(k < 112), +(k > 50 && k < 96), k >= 30, l, []);
    for (const m of models) {
      m.root.position.set(p.x, p.y, p.z);
      m.root.rotation.y = p.yaw;
      m.pose(t, p.distance * 3.167, p.pace, m === guide ? p.footing(l) : undefined);
    }
    parent.updateMatrixWorld();
    if (k === 61) assert.ok(positions.array.some((v, i) => Math.abs(v - idle[i]) > 0.15));
    if (k % 6 === 0) {
      assert.ok(positions.array.every(Number.isFinite));
      parent.traverseVisible((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        if (o instanceof Mesh) assert.ok(o.matrixWorld.determinant() > 0);
      });
    }
  }
});
test('round and flat primitives retain the correct normal convention when stamped', () => {
  const piece = new Brush(),
    out = new Brush();
  piece.tri([0, 0, 0], [1, 0, 0], [0, 1, 1], 0);
  piece.oval(0, 0, 0, 0.4, 0.6, 0.8, 0xab2435);
  piece.rod([0, 0.1, 0.2], [0.6, -0.3, 0.25], 0.25, 0.19, 1);
  out.stamp(piece, 0, 0, 0, 2.056, 0.47);
  const geo = out.geometry(),
    normals = geo.getAttribute('normal');
  assert.equal(normals.count, geo.getAttribute('position').count);
  for (let i = 0; i < normals.count; i++) {
    const length = new Vector3().fromBufferAttribute(normals, i).length();
    assert.ok(length === 0 || Math.abs(length - 1) < 0.019);
    if (i < 3) assert.equal(length, 0);
  }
});
