import type { Material, Object3D } from 'three';
import { Brush, group, P, smooth, TAU, type V } from './geometry.ts';

export const skin = 0xf6ab7b,
  hair = 0x361d27,
  cap = 0xd1282b,
  lapis = 0x123654,
  brass = 0xffb643,
  cherry = 0x9b1927,
  ivory = 0xffefd4,
  shirt = 0xffe8c8,
  leather = 0x75332a;

// Cross sections give a round forehead, projecting cheekbones and a small, forward
// chin. Lock the hair and embroidery to the same head frame in every camera.
export function portrait(parent: Object3D, mat: Material, woman: boolean, fine: boolean) {
  const head = group(parent, 0, 0.779, 0.014);
  const b = new Brush(),
    eyes = new Brush();
  const sides = [-1, 1];
  const n = fine ? 22 : 12;
  const wide = woman ? 1 : 1.058;
  b.lathe(
    [
      [-0.171, 0.034, 0.044, 0, 0.079],
      [-0.155, 0.078, 0.091, 0, 0.046],
      [-0.105, 0.122, 0.127, 0, 0.019],
      [-0.055, 0.147, 0.151, 0, 0.007],
      [-0.027, 0.151, 0.154, 0, 0.003],
      [0.024, 0.15, 0.148, 0, 0],
      [0.082, 0.153, 0.147, 0, -0.005],
      [0.154, 0.113, 0.113, 0, -0.006],
      [0.178, 0.075, 0.08],
    ],
    [0xd27059, 0xf3a172, skin, 0xffb182, 0xfab087, skin, 0xe19472],
    n,
  );
  b.oval(0, 0.042, -0.046, 0.169, 0.177, 0.164, hair, n, 7);
  for (const s of sides) {
    b.oval(s * 0.144, -0.039, -0.002, 0.032, 0.048, 0.029, 0xea855b, 8, 4);
    if (woman) {
      b.rod([s * 0.151, -0.075, 0.021], [s * 0.151, -0.11, 0.026], 0.009, 0.006, brass);
      b.oval(s * 0.151, -0.113, 0.025, 0.013, 0.017, 0.013, 0x21bbbd, 7, 4);
    }
    // Separate lash, sclera, iris and two catchlights. Their common pivot
    // permits a quick close and a slower open without deforming the cheeks.
    const x = 0.061 * s;
    eyes.oval(x, 0.003, 0.143, 0.036, 0.024, 0.011, 0x582436, 12, 5);
    eyes.oval(x, -0.001, 0.146, 0.034, 0.021, 0.0125, 0xfff4de, 12, 5);
    eyes.oval(x - s * 0.002, 0.001, 0.156, 0.0176, 0.0207, 0.008, 0x261624, 10, 5);
    eyes.oval(x - s * 0.002, -0.006, 0.162, 0.0141, 0.0129, 0.004, 0x93522b, 10, 4);
    eyes.oval(x - s * 0.002, 0.002, 0.164, 0.0114, 0.0157, 0.004, 0x211425, 10, 4);
    eyes.oval(x - 0.006, 0.01, 0.169, 0.0058, 0.0063, 0.0037, 0xfffefa, 7, 3);
    if (fine) eyes.oval(x + 0.008, -0.009, 0.168, 0.003, 0.003, 0.003, 0xffd892, 5, 3);
    eyes.line(
      [
        [s * 0.033, 0.009, 0.156],
        [s * 0.052, 0.02, 0.159],
        [s * 0.076, 0.018, 0.153],
        [s * 0.093, 0.01, 0.145],
        [s * 0.103, 0.015, 0.133],
      ],
      woman ? 0.0046 : 0.0033,
      hair,
      5,
    );
    const brow: V[] = [
      [s * 0.029, 0.026, 0.151],
      [s * 0.046, 0.036, 0.151],
      [s * 0.071, 0.04, 0.143],
      [s * 0.09, 0.038, 0.134],
      [s * 0.106, 0.03, 0.119],
    ];
    for (let i = 1; i < brow.length; i++)
      b.rod(brow[i - 1], brow[i], i < 3 ? 0.0083 : 0.007, i < 3 ? 0.0083 : i === 3 ? 0.007 : 0.0024, hair);
    if (fine)
      for (const [x, y, z] of [
        [0.082, -0.057, 0.133],
        [0.097, -0.048, 0.124],
        [0.104, -0.059, 0.118],
      ])
        b.oval(x * s, y, z, 0.0038, 0.0029, 0.0038, 0xc25b45, 5, 3);
    // Tapered temple locks and a loose curl over the edge of the kerchief.
    b.lathe(
      [
        [-0.125, 0.003, 0.003, s * 0.139, 0.081],
        [-0.078, 0.018, 0.024, s * 0.139, 0.069],
        [-0.031, 0.022, 0.036, s * 0.143, 0.061],
        [0.04, 0.039, 0.058, s * 0.131, 0.052],
        [0.111, 0.055, 0.066, s * 0.101, 0.033],
      ],
      [0x6e3227, 0x49222a, hair, 0x55212a],
      10,
    );
  }
  b.lathe(
    [
      [-0.079, 0.008, 0.008, 0, 0.156],
      [-0.072, 0.022, 0.022, 0, 0.162],
      [-0.061, 0.021, 0.023, 0, 0.166],
      [-0.04, 0.014, 0.021, 0, 0.152],
      [0.005, 0.011, 0.015, 0, 0.138],
    ],
    [0xbd5845, 0xf2956c, 0xffb889, skin],
    10,
  );
  b.oval(0, -0.108, 0.146, 0.022, 0.008, 0.005, 0xe57066, 10, 4);
  b.line(
    [
      [-0.042, -0.093, 0.139],
      [-0.026, -0.1, 0.145],
      [0, -0.102, 0.151],
      [0.026, -0.1, 0.145],
      [0.042, -0.091, 0.139],
    ],
    0.0042,
    0x702536,
    6,
  );
  if (woman) {
    b.lathe(
      [
        [-0.047, 0.152, 0.131, 0, -0.067],
        [0.015, 0.181, 0.164, 0, -0.037],
        [0.097, 0.182, 0.183, 0, -0.018],
        [0.161, 0.166, 0.166, 0, -0.023],
        [0.195, 0.129, 0.144, 0, -0.014],
        [0.22, 0.072, 0.094, 0, -0.015],
        [0.225, 0.027, 0.056, 0, -0.016],
      ],
      [0x7b1a2b, cherry, cap, 0xe83728, 0xee3d2a, cap],
      n,
    );
    b.lathe(
      [
        [-0.049, 0.01, 0.02, 0, -0.247],
        [-0.014, 0.131, 0.131, 0, -0.096],
        [0.06, 0.159, 0.159, 0, -0.045],
        [0.1, 0.164, 0.16, 0, -0.01],
      ],
      hair,
      n,
    );
    const seam: V[] = [],
      edge: V[] = [],
      gold: V[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * Math.PI * 1.01;
      seam.push([
        0.178 * Math.sin(a),
        0.038 + 0.052 * Math.cos(a) + 0.012 * Math.sin(a * 3),
        0.171 * Math.cos(a) - 0.003,
      ]);
      edge.push([0.18 * Math.sin(a), 0.085 + 0.029 * Math.cos(a), 0.182 * Math.cos(a) - 0.009]);
      gold.push([0.181 * Math.sin(a), 0.068 + 0.035 * Math.cos(a), 0.181 * Math.cos(a) - 0.006]);
    }
    b.line(seam, 0.022, hair, 7);
    b.line(edge, 0.016, cap, 7);
    b.line(gold, 0.0047, brass, 6);
    for (const s of sides) {
      const curl: V[] = [
        [0.016 * s, 0.083, 0.161],
        [0.048 * s, 0.065, 0.157],
        [0.081 * s, 0.053, 0.143],
        [0.119 * s, 0.032, 0.114],
        [0.14 * s, -0.023, 0.093],
        [0.138 * s, -0.071, 0.094],
      ];
      for (let i = 1; i < curl.length; i++)
        b.rod(
          curl[i - 1],
          curl[i],
          0.022 - 0.003 * (i - 1),
          i === curl.length - 1 ? 0.002 : 0.022 - 0.003 * i,
          0x55212b,
          9,
        );
    }
    // Embroidered rosette on one side of the wrap.
    b.oval(-0.117, 0.118, 0.128, 0.041, 0.042, 0.021, cherry, 9, 4);
    for (let i = 0; i < 6; i++)
      b.oval(
        -0.117 + 0.025 * Math.sin((i * TAU) / 6),
        0.118 + 0.025 * Math.cos((i * TAU) / 6),
        0.147,
        0.011,
        0.011,
        0.008,
        brass,
        7,
        3,
      );
    b.oval(-0.117, 0.118, 0.158, 0.014, 0.015, 0.01, 0x13a5a9, 8, 5);
    b.oval(0, -0.059, -0.186, 0.103, 0.103, 0.081, hair, 12, 6);
    b.oval(0, -0.089, -0.223, 0.072, 0.052, 0.055, cherry, 12, 5);
  } else {
    b.lathe(
      [
        [0.051, 0.168, 0.171],
        [0.069, 0.183, 0.182],
        [0.127, 0.185, 0.19],
        [0.142, 0.177, 0.179],
        [0.153, 0.124, 0.123],
      ],
      [hair, P.ink, cherry, cap],
      16,
    );
    b.oval(0, 0.154, 0, 0.074, 0.005, 0.078, brass, 12, 3);
    for (const s of sides) {
      b.rod([0, -0.081, 0.163], [0.045 * s, -0.095, 0.151], 0.016, 0.019, hair, 8);
      b.rod([0.045 * s, -0.095, 0.151], [0.079 * s, -0.089, 0.134], 0.019, 0.004, hair, 8);
    }
  }
  b.mesh(head, mat);
  head.scale.x = wide;
  const lids = eyes.mesh(head, mat, 0, -0.013);
  return {
    head,
    blink(t: number) {
      const phase = (t + 1.33) % 4.67;
      const close = smooth((phase - 3.54) / 0.059) * (1 - smooth((phase - 3.614) / 0.106));
      lids.scale.y = 1 - close * 0.916;
    },
  };
}
