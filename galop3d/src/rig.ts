import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Mesh,
  Skeleton,
  SkinnedMesh,
  type Material,
  type Object3D,
} from 'three';

// The costume, bridle and tack are rigid pieces. Store each local transform
// in a joint palette so all parts share one colour draw and one shadow draw.
// Pose the hierarchy in mount-local space, separate from the course transform.
export function fitRider(root: Object3D, body: Object3D, material: Material) {
  const parts: Mesh[] = [];
  body.traverse((o) => {
    if (o instanceof Mesh) parts.push(o);
  });
  const joints = parts.map(() => new Bone());
  const n = parts.reduce((count, m) => count + m.geometry.attributes.position.count, 0);
  const skin = new BufferGeometry(),
    indices: number[] = [];
  const ids = new Uint8Array(n * 4),
    weights = new Float32Array(n * 4);
  for (const name of ['position', 'normal', 'color'])
    skin.setAttribute(name, new BufferAttribute(new Float32Array(n * 3), 3));
  let base = 0;
  parts.forEach(({ geometry: g }, i) => {
    for (const name of ['position', 'normal', 'color']) {
      const attr = g.attributes[name],
        out = skin.attributes[name];
      for (let v = 0; v < attr.count; v++) out.setXYZ(base + v, attr.getX(v), attr.getY(v), attr.getZ(v));
    }
    for (let v = 0; v < g.attributes.position.count; v++) {
      ids[4 * (base + v)] = i;
      weights[4 * (base + v)] = 1;
    }
    for (const vertex of g.index!.array) indices.push(base + vertex);
    base += g.attributes.position.count;
  });
  skin.setIndex(indices);
  skin.setAttribute('skinIndex', new BufferAttribute(ids, 4));
  skin.setAttribute('skinWeight', new BufferAttribute(weights, 4));
  const model = new SkinnedMesh(skin, material);
  const skeleton = new Skeleton(joints);
  model.bindMode = 'detached';
  model.bind(skeleton, new Matrix4());
  model.frustumCulled = false;
  model.castShadow = !material.transparent;
  model.receiveShadow = true;
  skin.addEventListener('dispose', () => skeleton.dispose());
  body.removeFromParent();
  root.add(model);
  // Keep only transforms in the off-scene rig, not duplicate vertex buffers.
  const empty = new BufferGeometry();
  for (const part of parts) part.geometry = empty;
  return () => {
    body.updateMatrixWorld(true);
    for (let j = 0; j < parts.length; j++) joints[j].matrixWorld.copy(parts[j].matrixWorld);
  };
}
