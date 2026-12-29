import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { clamp, mix, smooth, TAU, type V } from '../../katun3d/src/geometry.ts';
import { poseSpeed, reaction } from './impact.ts';
import { hoof, joint } from '../../katun3d/src/stride.ts';
import { hoofPhases, type Rider } from '../../v3/src/race.ts';

const back = 0,
  crest = 1,
  poll = 2,
  dock = 3,
  tail = 4,
  tip = 5;
const leg = (i: number) => 6 + 4 * i;
const fade = (x: number, lo: number, hi: number) => smooth((x - lo) / (hi - lo));
const coats = [0xaf5028, 0x393442, 0xe9e1d4, 0x72321e, 0xd18d47, 0x753728];
const manes = [0x301e20, 0x17131c, 0x76737a, 0x21151a, 0xffdf9c, 0x24171e];

// Bind in local metres, facing +Z. The last component of the blend keeps
// the breast and rump from moving with the lower legs on extended strides.
function weights(x: number, y: number, z: number, plume: boolean): [number, number, number, number] {
  if (plume) {
    if (y > 1.33) return [back, dock, 1 - fade(y, 1.33, 1.55), 0];
    const rooted = fade(y, 1.04, 1.22) * fade(z, -0.975, -0.855);
    return y > 0.81 ? [tail, dock, fade(y, 0.81, 1.33), rooted] : [tip, tail, fade(y, 0.4, 0.81), 0];
  }
  if (y > 1.33 && z > 0.26) {
    if (z > 0.975 && y > 1.66) return [crest, poll, fade(z + 0.36 * Math.max(0, 1.87 - y), 1.02, 1.21), 0];
    return [back, crest, fade(y + 0.2 * (z - 0.53), 1.418, 1.775), 0];
  }
  const fore = z > 0.25;
  const i = leg((fore ? 2 : 0) + (x < 0 ? 0 : 1));
  if (y < 0.34) return [i + 3, i + 2, fade(y, 0.132, 0.234), 0];
  if (y < 0.704) return [i + 2, i + 1, fade(y, 0.49, 0.645), 0];
  const edge = fore ? fade(z, 0.39, 0.54) * (1 - fade(z, 0.708, 0.89)) : 1 - fade(z, -0.52, -0.29);
  const side = mix(1, edge * mix(1, fade(Math.abs(x), 0, 0.197), fade(y, 0.75, 1.03)), fade(y, 0.705, 0.89));
  const rigid = 1 - side * (1 - fade(y, 0.82, fore ? 1.294 : 1.398));
  return [i + 1, i, fade(y, 0.755, fore ? 1.015 : 1.042), rigid];
}

// Taper locks along the crest and switch, following the same binding as the
// underlying skin. Both are part of the horse draw, even during a replay.
function locks() {
  const strands: V[][] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 19; i++) {
      const u = i / 18,
        z = 0.58 + u * 0.62,
        y = 1.86 + 0.64 * u - 0.309 * u * u;
      const drop = (side > 0 ? 0.172 : 0.128) + 0.031 * Math.cos(i * 2.5),
        back = 0.13 + 0.027 * Math.cos(i * 4.1);
      strands.push([
        [0, y - 0.012, z],
        [side * 0.028, y + 0.024, z - 0.037],
        [side * 0.071, y - 0.042, z - back * 0.62],
        [side * 0.101, y - drop, z - back],
      ]);
    }
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4,
      x = Math.cos(angle) * 0.093,
      z = Math.sin(angle) * 0.102;
    strands.push([
      [x * 0.7, 0.924, -1.022 + z * 0.6],
      [x, 0.711, -1.025 + z],
      [x, 0.422, -1.069 + z * 0.94],
      [x * 1.25, 0.206 + 0.09 * Math.sin(i * 3.7), -1.139 + z * 0.58],
    ]);
  }
  return strands;
}
const strands = locks();

// Packed Bay Horse from Banners of the Balkans. Stored RGB is sRGB, not
// linear light. Keep the darker muzzle, eyes and socks as the coat changes.
export function racingSkin(data: Uint8Array, coat: number, groom = false) {
  const src = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const n = src.getUint16(0, true);
  const total = n + (groom ? strands.length * 12 : 0);
  const positions = new Float32Array(total * 3),
    normals = new Float32Array(total * 3),
    colors = new Float32Array(total * 3);
  const indices = new Uint8Array(total * 4),
    influence = new Float32Array(total * 4);
  const fur = new Color(coats[coat]),
    hair = new Color(manes[coat]),
    color = new Color();
  const sock = new Color(0xeedfc8);
  for (let i = 0; i < n; i++) {
    const k = 2 + i * 12;
    const x = (src.getInt16(k, true) * 1.26) / 16000;
    const y = (src.getInt16(k + 2, true) * 1.145) / 16000;
    const z = (src.getInt16(k + 4, true) / 16000 + 0.218) * 1.145;
    const plume = Math.abs(x) < 0.161 && z < -0.877 + 0.019 * fade(y, 0.744, 0.95);
    const taper = plume ? 0.57 + 0.43 * fade(y, 0.315, 0.74) : 1;
    positions.set([x * taper, y, (z + 1.012) * taper - 1.012], 3 * i);
    const nx = (src.getInt8(k + 6) * 1.145) / 1.26,
      ny = src.getInt8(k + 7),
      nz = src.getInt8(k + 8);
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.set([nx / len, ny / len, nz / len], 3 * i);
    const [a, b, t, h] = weights(x, y, z, plume);
    indices.set([a, b, back, 0], 4 * i);
    influence.set([(1 - t) * (1 - h), t * (1 - h), h, 0], 4 * i);
    const red = data[k + 9],
      green = data[k + 10],
      blue = data[k + 11];
    const warm = fade(red - blue, 11, 55);
    const light = (red * 0.68 + green * 0.23 + blue * 0.09) / 105;
    const mane = plume || (y > 1.57 && z < 1.31 && Math.abs(x) < 0.115 && y > 1.29 + 0.72 * z);
    color
      .copy(hair)
      .lerp(fur, plume ? 0 : warm)
      .multiplyScalar((mane ? 0.38 : 0.15) + 0.86 * light ** 1.67);
    if (!plume && y < 0.41 && (coat + (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)) % 3 === 0)
      color.lerp(sock, fade(y, 0.088, 0.148) * (1 - fade(y, 0.29, 0.4)) * 0.85);
    if ((coat === 0 || coat === 3) && y > 1.83 && z > 1.4 && Math.abs(x) < 0.046)
      color.lerp(sock, 0.83 * fade(y, 1.85, 2.04) * fade(0.046 - Math.abs(x), 0.002, 0.024));
    color.toArray(colors, 3 * i);
  }
  const baseIndex = new Uint16Array(data.buffer, data.byteOffset + 2 + n * 12);
  const faces = groom ? new Uint16Array(baseIndex.length + strands.length * 54) : baseIndex;
  if (groom) {
    faces.set(baseIndex);
    let v = n,
      element = baseIndex.length;
    for (const [i, path] of strands.entries()) {
      const plume = path[0][2] < 0;
      for (const [k, [x, y, z]] of path.entries()) {
        const [a, b, t, h] = weights(x, y, z, plume);
        for (let j = 0; j < 3; j++) {
          const angle = (j * TAU) / 3 + i * 0.43,
            dx = Math.cos(angle),
            dz = Math.sin(angle);
          const radius = k === 3 ? 0.001 : k === 0 ? 0.012 : 0.02;
          const normY = plume ? 0 : -0.43 * dz;
          positions.set([x + dx * radius, y + normY * radius, z + dz * radius], 3 * v);
          normals.set([dx, normY, dz], 3 * v);
          indices.set([a, b, back, 0], 4 * v);
          influence.set([(1 - t) * (1 - h), t * (1 - h), h, 0], 4 * v);
          color
            .copy(hair)
            .multiplyScalar((0.74 + 0.34 * Math.cos(i * 4.1)) * (j === 0 ? 1.21 : 0.8))
            .toArray(colors, 3 * v);
          if (k) {
            const w = j === 2 ? v - 2 : v + 1;
            faces.set([v - 3, w - 3, v, w - 3, w, v], element);
            element += 6;
          }
          v++;
        }
      }
    }
  }
  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(positions, 3));
  geom.setAttribute('normal', new BufferAttribute(normals, 3));
  geom.setAttribute('color', new BufferAttribute(colors, 3));
  geom.setAttribute('skinIndex', new BufferAttribute(indices, 4));
  geom.setAttribute('skinWeight', new BufferAttribute(influence, 4));
  geom.setIndex(new BufferAttribute(faces, 1));
  return geom;
}

const foreleg: V[] = [
  [0.178, 1.318, 0.731],
  [0.178, 0.96, 0.532],
  [0.178, 0.564, 0.587],
  [0.178, 0.186, 0.553],
  [0.178, 0.067, 0.619],
];
const hindleg: V[] = [
  [0.191, 1.398, -0.609],
  [0.191, 1.009, -0.506],
  [0.191, 0.574, -0.791],
  [0.191, 0.186, -0.8],
  [0.191, 0.067, -0.741],
];
const axis = new Vector3(),
  origin = new Vector3(),
  shift = new Matrix4();
function segment(matrix: Matrix4, base: V, end: V, a: V, b: V) {
  origin.set(...base);
  axis
    .set(...end)
    .sub(origin)
    .normalize();
  const theta = Math.atan2(b[2] - a[2], b[1] - a[1]) - Math.atan2(axis.z, axis.y);
  matrix.makeRotationX(theta);
  const gap = axis.set(...end).sub(origin);
  // Scale only along the bone. The leg keeps its thickness at full reach.
  const len2 = gap.lengthSq();
  const rx = b[0] - a[0],
    ry = b[1] - a[1] - (matrix.elements[5] * gap.y + matrix.elements[9] * gap.z),
    rz = b[2] - a[2] - (matrix.elements[6] * gap.y + matrix.elements[10] * gap.z);
  for (const i of [4, 8]) {
    const w = (i === 4 ? gap.y : gap.z) / len2;
    matrix.elements[i] += w * rx;
    matrix.elements[i + 1] += w * ry;
    matrix.elements[i + 2] += w * rz;
  }
  origin.applyMatrix4(matrix);
  matrix.setPosition(a[0] - origin.x, a[1] - origin.y, a[2] - origin.z);
}

function pivot(matrix: Matrix4, parent: Matrix4, y: number, z: number, pitch: number, yaw: number, roll = 0) {
  matrix.makeRotationX(pitch).multiply(shift.makeRotationY(yaw)).multiply(shift.makeRotationZ(roll));
  matrix
    .setPosition(0, y, z)
    .multiply(shift.makeTranslation(0, -y, -z))
    .premultiply(parent);
}

function stride(i: number, matrices: Matrix4[]) {
  const side = i % 2 ? 1 : -1,
    front = i >= 2;
  const [hip, elbow, knee, ankle, sole] = (front ? foreleg : hindleg).map(([x, y, z]): V => [x * side, y, z]);
  const length = (a: V, b: V) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  const upper = length(hip, elbow),
    lower = length(elbow, knee),
    cannon = length(knee, ankle);
  const rest = Math.atan2(hip[2] - elbow[2], hip[1] - elbow[1]);
  const first = leg(i);
  return (r: Rider, pace: number, air: number, speed: number, hit: ReturnType<typeof reaction>) => {
    const span = 3.9 + 0.18 * speed;
    const duty = mix(0.249, 0.155, fade(speed, 5, 20));
    const step = hoof(r.stride - hoofPhases[i], duty, span);
    const limit = duty * span * 0.5;
    const reach =
      clamp(step.z, -limit, limit) +
      Math.sign(step.z) * 0.092 * Math.tanh(Math.max(0, Math.abs(step.z) - limit) / 0.092);
    // Front feet collect first on takeoff, then reach out for the landing.
    // Hind feet trail over the rail, swinging forward as the back levels.
    const landing = fade(-r.vy, -0.25, 3.87);
    const arc = step.swing * Math.PI;
    const fold = pace * Math.sin(arc) * (1.23 - 1.77 * step.swing);
    const pitch = mix(fold, front ? mix(1.38, -0.23, landing) : mix(0.96, 0.27, landing), air);
    // Only gather feet already in the air. Never pull a planted foot
    // through the dirt while the shoulders check and the hindquarters catch up.
    const gather = front ? 0.156 * hit.check + 0.089 * hit.rebound : 0.118 * hit.rider;
    const lift = step.lift * pace * ((front ? 0.448 : 0.289) + gather);
    const toe =
      sole[2] +
      mix((reach + side * 0.043) * pace, front ? mix(-0.314, 0.47, landing) : mix(-0.47, 0.16, landing), air);
    const y =
      mix(lift, front ? mix(0.685, 0.132, landing) : mix(0.24, 0.44, landing), air) +
      0.088 * Math.abs(Math.sin(pitch));
    const x = sole[0] + side * 0.022 * y;
    const foot = matrices[first + 3].makeRotationX(pitch);
    foot.setPosition(x - sole[0], y + Math.sin(pitch) * sole[2], toe - Math.cos(pitch) * sole[2]);
    const fetlock: V = origin
      .set(...ankle)
      .applyMatrix4(foot)
      .toArray();
    const start: V = origin
      .set(...hip)
      .applyMatrix4(matrices[back])
      .toArray();
    const traction = toe - sole[2];
    start[2] += clamp(traction * (front ? 0.23 : 0.12), -0.13, 0.14);
    const dz = start[2] - fetlock[2];
    start[1] = Math.min(
      start[1],
      fetlock[1] + Math.sqrt(Math.max(0.015, ((upper + lower + cannon) * 0.993) ** 2 - dz * dz)),
    );
    const dy = start[1] - fetlock[1];
    const dist = Math.hypot(dy, dz) || 0.001;
    const center = Math.atan2(dz, dy);
    const sweep = Math.acos(
      clamp((upper ** 2 + dist ** 2 - ((lower + cannon) * 0.997) ** 2) / (2 * upper * dist), -1, 1),
    );
    const aim = rest - 0.62 * traction - (front ? 1.2 : 1.08) * y;
    const angle = clamp(aim, center - sweep, center + sweep);
    const pivot: V = [
      mix(start[0], x, 0.35),
      start[1] - Math.cos(angle) * upper,
      start[2] - Math.sin(angle) * upper,
    ];
    const bend = joint(pivot, fetlock, [0, 0, front ? 1 : -1], lower, cannon);
    segment(matrices[first], hip, elbow, start, pivot);
    segment(matrices[first + 1], elbow, knee, pivot, bend);
    segment(matrices[first + 2], knee, ankle, bend, fetlock);
  };
}

export function thoroughbred(
  root: Object3D,
  body: Object3D,
  bridle: Object3D,
  mat: Material,
  coat: number,
  data: Uint8Array,
  groom = false,
) {
  const skin = new SkinnedMesh(racingSkin(data, coat, groom), mat);
  const bones = Array.from({ length: leg(4) }, () => new Bone());
  const skeleton = new Skeleton(bones);
  // Detached matrices are relative to the horse. The track's slope and
  // lateral lane change are applied once by root, including in shadow passes.
  skin.bindMode = 'detached';
  skin.bind(skeleton, new Matrix4());
  skin.castShadow = !mat.transparent;
  skin.receiveShadow = true;
  skin.frustumCulled = false;
  skin.geometry.addEventListener('dispose', () => skeleton.dispose());
  root.add(skin);
  const p = bones.map((b) => b.matrixWorld);
  const gait = hoofPhases.map((_, i) => stride(i, p));
  bridle.matrixAutoUpdate = false;
  return (r: Rider, t: number, pace: number, air: number, lean: number, hit = reaction(r)) => {
    const phase = r.stride * TAU;
    const breath = Math.sin(t * 1.81 + r.id * 1.73);
    const run = pace * (1 - air);
    body.position.y =
      1.205 +
      0.007 * breath * (1 - pace) +
      run * 0.068 * Math.sin(phase - 0.14) -
      0.091 * hit.check +
      0.028 * hit.rebound -
      0.06 * hit.landing;
    body.rotation.set(
      -0.079 * run * Math.sin(phase + 0.08) -
        0.052 * r.vy * air +
        0.11 * hit.check -
        0.075 * hit.rebound +
        0.051 * hit.landing,
      0,
      0.023 * run * Math.sin(phase) - lean * 0.093,
    );
    body.updateMatrix();
    p[back].copy(body.matrix).multiply(shift.makeTranslation(0, -1.205, 0));
    const extend =
      0.034 * breath * (1 - pace) +
      (0.127 + 0.104 * Math.sin(phase - 2.02)) * run +
      0.25 * air +
      0.145 * hit.check -
      0.192 * hit.rebound +
      0.071 * hit.landing;
    const look = 0.081 * Math.sin(t * 1.13 + r.id) * (1 - pace) - 0.096 * lean;
    pivot(p[crest], p[back], 1.42, 0.505, extend, look);
    pivot(
      p[poll],
      p[crest],
      1.99,
      1.207,
      -0.59 * extend - 0.057 * pace + 0.031 * breath - 0.08 * hit.rider,
      look * 0.42,
    );
    const flick = 0.32 * Math.max(0, Math.sin(t * 1.39 + r.id)) ** 10 + 0.071 * Math.sin(3 * t + r.id);
    pivot(
      p[dock],
      p[back],
      1.46,
      -0.887,
      pace * (0.71 + 0.079 * Math.cos(phase - 2)) + 0.05 * breath + 0.165 * hit.rider,
      0,
      flick - 0.17 * lean,
    );
    pivot(
      p[tail],
      p[dock],
      1.076,
      -1.02,
      0.149 * pace * Math.sin(phase - 2.75) + 0.07 * breath,
      0,
      0.55 * flick - 0.12 * lean,
    );
    pivot(
      p[tip],
      p[tail],
      0.614,
      -1.035,
      0.09 * run * Math.sin(phase - 3.86) - 0.104,
      0,
      0.12 * Math.cos(3 * t + r.id),
    );
    bridle.matrix.copy(body.matrix).invert().multiply(p[poll]);
    bridle.matrixWorldNeedsUpdate = true;
    const speed = poseSpeed(r);
    for (const step of gait) step(r, pace, air, speed, hit);
  };
}
