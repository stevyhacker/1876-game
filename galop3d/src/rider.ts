import { BufferAttribute, BufferGeometry, Color, Mesh, type Material, type Object3D } from 'three';
import { Brush, group, mix, smooth, TAU, tint, type V } from '../../katun3d/src/geometry.ts';
import { brass, ivory } from '../../katun3d/src/portrait.ts';
import { pair } from '../../katun3d/src/costume.ts';
import skull from '../assets/rider.bin';

// Dan Ulrich's CC0 head crop, baked for Banners. The positions are in
// hundredths of a millimetre. Keep the original normals and cavity shading.
const view = new DataView(skull.buffer, skull.byteOffset, skull.byteLength);
const count = view.getUint16(0, true);
const profiles = [
  // complexion, hair, beard length, cheek width, cap tilt
  [0xd3956b, 0x301b18, 0.036, 1.06, -0.078],
  [0xe4a97c, 0x714128, 0, 0.94, 0.045],
  [0xbe7959, 0x20191a, 0.012, 1.02, 0.112],
  [0xe1ac82, 0x654133, 0.048, 1.08, 0.018],
  [0xc7845d, 0x412426, 0, 0.98, -0.124],
  [0xdb9f77, 0x726258, 0.059, 1, -0.032],
];
function sculpt(skin: number, hair: number, width: number, beard: number) {
  const pos = new Float32Array(count * 3),
    norm = new Float32Array(count * 3),
    dyes = new Float32Array(count * 3);
  const base = new Color(skin),
    lip = new Color(0x883c35),
    dark = new Color(hair),
    dye = new Color();
  for (let i = 0; i < count; i++) {
    const at = 4 + 6 * i,
      n = 4 + count * 6 + i * 4;
    const x = view.getInt16(at, true) * 0.0000112,
      y = (view.getInt16(at + 2, true) - 800) * 0.00001065,
      z = (view.getInt16(at + 4, true) - 3900) * 0.0000108;
    const neck = smooth((-y - 0.084) / 0.049) * smooth((0.111 - z) / 0.049);
    const inset = mix(1, Math.min(1, 0.055 / Math.max(0.001, Math.hypot(x, z))), neck);
    pos.set([x * inset * width, Math.min(y, 0.076), z * inset], i * 3);
    norm.set([view.getInt8(n) / 127, view.getInt8(n + 1) / 127, view.getInt8(n + 2) / 127], 3 * i);
    const cheek = Math.abs(x);
    dye.copy(base).lerp(lip, smooth((z - 0.104) / 0.016) * smooth((0.014 - Math.abs(y + 0.07)) / 0.011));
    const chin = smooth((-y - 0.079 + cheek * 0.25) / 0.024) * smooth((z - 0.014) / 0.049);
    dye
      .lerp(dark, chin * (beard ? 0.93 : 0.22))
      .multiplyScalar(
        (0.36 + (0.64 * view.getUint8(n + 3)) / 255) * (0.72 + 0.28 * smooth((y + 0.131) / 0.122)),
      );
    dye.toArray(dyes, 3 * i);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new BufferAttribute(norm, 3));
  geometry.setAttribute('color', new BufferAttribute(dyes, 3));
  geometry.setIndex(
    new BufferAttribute(
      new Uint16Array(skull.buffer, skull.byteOffset + 4 + count * 10, 3 * view.getUint16(2, true)),
      1,
    ),
  );
  return geometry;
}

export function jockey(torso: Object3D, mat: Material, id: number) {
  const [skin, hair, beard, width, tilt] = profiles[id];
  const head = group(torso, 0, 0.729, 0.026, 0, 1.16);
  head.add(new Mesh(sculpt(skin, hair, width, beard), mat));
  const b = new Brush(),
    eyes = new Brush(),
    hat = new Brush();
  const curls = id ? 11 : 19;
  b.oval(0, -0.002, -0.056, 0.098 * width, 0.106, 0.068, hair, 12, 7);
  for (let j = 0; j < curls; j++) {
    const a = -1.65 + (3.3 * j) / (curls - 1),
      x = 0.086 * Math.sin(a) * width,
      z = -0.095 * Math.cos(a) - 0.008;
    const drop = 0.067 + 0.023 * Math.cos(a) + 0.012 * Math.sin(16 * a);
    b.lathe(
      [
        [-drop - 0.028, 0.002, 0.003, x + 0.008, z - 0.012],
        [-drop, 0.017, 0.015, x, z],
        [-0.025, 0.022, 0.022, x, z],
        [0.049, 0.02, 0.019, x * 0.92, z * 0.89],
      ],
      tint(hair, 0.048 * Math.cos(j * 3)),
      5,
    );
  }
  for (const s of pair) {
    const x = s * 0.036 * width;
    b.oval(x, -0.001, 0.098, 0.022, 0.009, 0.008, 0x673526, 9, 4);
    eyes.oval(x, 0, 0.104, 0.016, 0.0059, 0.004, 0xffe1b8, 9, 4);
    eyes.oval(x, 0.001, 0.107, 0.0064, 0.0067, 0.0028, 0x251b17, 8, 4);
    if (!id) eyes.oval(x - 0.002, 0.003, 0.11, 0.0014, 0.0014, 0.001, ivory, 5, 3);
    b.line(
      [
        [s * 0.014, 0.016, 0.11],
        [x, 0.024, 0.11],
        [s * 0.057, 0.021, 0.097],
        [s * 0.067, 0.013, 0.087],
      ],
      0.0058,
      hair,
      5,
    );
    b.oval(s * 0.011, -0.039, 0.122, 0.005, 0.0025, 0.004, 0x47201a, 6, 4);
    b.rod([s * 0.085, 0.036, 0.051], [s * 0.084, -0.046, 0.048], 0.019, 0.008, hair, 7);
    // The moustache follows the cheek round to the corner of the mouth.
    if (id !== 1) {
      const path: V[] = [
        [s * 0.001, -0.054, 0.124],
        [s * 0.017, -0.056, 0.125],
        [s * 0.035, -0.064, 0.114],
        [s * 0.049, -0.069, 0.097],
        [s * 0.055, -0.061 + tilt * 0.064, 0.092],
      ];
      for (let j = 1; j < path.length; j++)
        b.rod(path[j - 1], path[j], j < 3 ? 0.011 : 0.008, j === 4 ? 0.001 : 0.01, hair, 7);
    }
    if (beard) {
      b.line(
        [
          [s * 0.083, -0.027, 0.049],
          [s * 0.069, -0.076, 0.065],
          [s * 0.047, -0.107, 0.086],
          [0, -0.125, 0.083],
        ],
        0.017,
        hair,
        7,
      );
    }
  }
  if (beard) {
    b.lathe(
      [
        [-0.126 - beard, 0.027, 0.024, 0, 0.085],
        [-0.124, 0.052, 0.046, 0, 0.07],
        [-0.105, 0.057, 0.049, 0, 0.068],
        [-0.08, 0.044, 0.024, 0, 0.084],
      ],
      hair,
      12,
      0.08,
    );
  }
  b.mesh(head, mat);
  const lids = eyes.mesh(head, mat);
  const cap = group(head, 0, 0.052, -0.003);
  cap.rotation.z = tilt;
  cap.rotation.x = -0.065;
  hat.lathe(
    [
      [-0.012, 0.105, 0.123],
      [-0.006, 0.112, 0.126],
      [0.034, 0.112, 0.127],
      [0.046, 0.108, 0.122],
      [0.05, 0.101, 0.118],
    ],
    [0x0f1220, 0x24202a, 0x171624, 0x951725],
    18,
  );
  hat.oval(0, 0.05, 0, 0.105, 0.012, 0.12, 0xb92428, 18, 4);
  const ring = (t: number, y: number): V => [0.1125 * Math.sin(t), y, 0.1275 * Math.cos(t)];
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    hat.quad(ring(a, 0), ring(a + 0.264, 0), ring(a + 0.264, 0.004), ring(a, 0.004), brass);
  }
  hat.oval(0, 0.016, 0.128, 0.014, 0.017, 0.004, brass, 8, 4);
  if (!id) {
    for (let i = 0; i < 5; i++) {
      const z = -0.04 + i * 0.012;
      hat.rod([-0.051, 0.059, z - 0.011], [0.012, 0.06, z + 0.018], 0.0024, 0.0024, brass, 5);
    }
    hat.rod([0.045, 0.059, -0.017], [0.045, 0.059, 0.052], 0.003, 0.003, brass);
    hat.rod([0.026, 0.059, 0.018], [0.064, 0.059, 0.018], 0.003, 0.003, brass);
  }
  hat.mesh(cap, mat);
  return {
    head,
    blink(t: number) {
      lids.scale.y = 1 - 0.97 * smooth((0.085 - Math.abs((t % 3.72) - 1.61)) / 0.066);
    },
  };
}
