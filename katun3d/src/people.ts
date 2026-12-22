import { Object3D, type Material } from 'three';
import { Brush, P, group, tint, TAU, pi, mix, seed, type V } from './geometry.ts';
import type { Ink } from './ink.ts';

const skin = 0xf1af69,
  hair = 0x321e19,
  cap = 0xc52711,
  lapis = 0x183337,
  brass = 0xeea034,
  cherry = 0x8c1914;
const ivory = 0xffebc1,
  shirt = 0xf3dca3,
  leather = 0x78331a;
const pair = [-1, 1];
function thread(
  b: Brush,
  base: number,
  h: number,
  w: number,
  d: number,
  n: number,
  low = cherry,
  hi = P.gold,
) {
  const z = d + 0.0015;
  b.lathe(
    [
      [base, w, z],
      [base + h * 0.13, w, z],
      [base + h * 0.87, w, z],
      [base + h, w, z],
    ],
    [hi, low, hi],
    24,
  );
  const p = (i: number, y: number): V => [
    Math.sin((i * TAU) / n) * (w + 0.0025),
    base + y * h,
    Math.cos((i * TAU) / n) * (z + 0.0025),
  ];
  for (let i = 0; i < n; i++) {
    b.quad(p(i, 0.5), p(i + 0.5, 0.9), p(i + 1, 0.5), p(i + 0.5, 0.1), hi);
    b.quad(p(i + 0.18, 0.5), p(i + 0.5, 0.74), p(i + 0.82, 0.5), p(i + 0.5, 0.26), low);
  }
}
function bucket(b: Brush) {
  const r = 0.155;
  b.lathe(
    [
      [-0.32, 0.12],
      [-0.13, r],
      [-0.104, r + 0.006],
    ],
    [P.wood, leather],
    12,
    0.26,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    b.rod(
      [0.12 * Math.cos(a), -0.32, 0.12 * Math.sin(a)],
      [r * Math.cos(a), -0.11, r * Math.sin(a)],
      0.004,
      0.005,
      leather,
      4,
    );
  }
  for (const [y, w] of [
    [-0.315, 0.126],
    [-0.24, 0.14],
    [-0.135, 0.161],
  ]) {
    b.join(b.ring(y, w, w, 0, 0, 0, 12), b.ring(y + 0.022, w + 0.002, w + 0.002, 0, 0, 0, 12), lapis);
  }
  b.cap(b.ring(-0.102, r - 0.009, r - 0.009, 0, 0, 0, 12), 0x473223);
  const h: V[] = [];
  for (let j = 0; j <= 10; j++)
    h.push([Math.cos((pi * j) / 10) * r, Math.sin((pi * j) / 10) * 0.16 - 0.12, 0]);
  b.line(h, 0.012, lapis);
}
function face(b: Brush, female: boolean, detail: boolean) {
  const a = female ? 0.95 : 1;
  // Cheeks, jaw and chin follow separate cross sections so the profile also reads in side view.
  b.lathe(
    [
      [-0.147, 0.05 * a, 0.064, 0, 0.05],
      [-0.104, 0.102 * a, 0.111, 0, 0.022],
      [-0.032, 0.135 * a, 0.143, 0, 0.004],
      [0.064, 0.135 * a, 0.149],
      [0.116, 0.107 * a, 0.115],
      [0.154, 0.06, 0.081],
    ],
    [0xc5814e, skin, skin, skin, skin],
    12,
    0.046,
  );
  b.oval(0, 0.048, -0.067, 0.147, 0.151, 0.143, hair, 10, 5);
  for (const s of pair) {
    const x = s * 0.057;
    b.oval(s * 0.131, -0.035, 0, 0.03, 0.043, 0.028, skin, 6, 3);
    b.oval(x, 0.001, 0.137, 0.029, 0.014, 0.009, 0xffe9bd, 7, 3);
    b.oval(x - 0.002, 0.001, 0.144, 0.013, 0.016, 0.007, 0x201b16, 6, 4);
    b.rod([x - 0.031 * s, 0.013, 0.146], [x + 0.036 * s, 0.017, 0.125], 0.004, 0.007, hair, 5);
    b.rod([x - 0.029 * s, 0.036, 0.147], [x + 0.024 * s, 0.048, 0.127], 0.006, 0.01, hair, 5);
    b.rod([x + 0.024 * s, 0.048, 0.127], [x + 0.042 * s, 0.035, 0.115], 0.01, 0.002, hair, 4);
    if (detail) {
      b.oval(x - 0.006, 0.007, 0.15, 0.004, 0.004, 0.004, ivory, 4, 2);
      b.tri(
        [x - 0.014 * s, -0.036, 0.133],
        [x + 0.038 * s, -0.031, 0.119],
        [x + 0.012 * s, -0.06, 0.124],
        0xe6874f,
      );
    }
    if (female) {
      b.rod([s * 0.151, -0.048, 0.016], [s * 0.15, -0.09, 0.022], 0.006, 0.007, P.gold);
      b.oval(s * 0.15, -0.087, 0.024, 0.016, 0.023, 0.012, P.gold, 6, 3);
    }
  }
  b.tri([0, 0.023, 0.147], [-0.024, -0.052, 0.142], [0, -0.048, 0.18], 0xffca82);
  b.tri([0, 0.023, 0.147], [0.024, -0.052, 0.142], [0, -0.048, 0.18], 0xdc8848);
  b.tri([-0.025, -0.05, 0.14], [0.025, -0.05, 0.14], [0, -0.048, 0.18], 0xa74f2f);
  b.line(
    [
      [-0.033, -0.078, 0.135],
      [0, -0.086, 0.144],
      [0.032, -0.078, 0.135],
    ],
    0.005,
    0x8b3622,
    5,
  );
  if (female) {
    // Hair part and red marama, with a knotted nape and a gold selvedge.
    b.rod([0.029, 0.114, 0.118], [-0.093, 0.066, 0.1], 0.038, 0.026, hair);
    b.rod([-0.093, 0.066, 0.1], [-0.125, -0.022, 0.036], 0.029, 0.016, hair);
    b.rod([0.012, 0.114, 0.126], [0.119, 0.025, 0.077], 0.038, 0.014, hair);
    b.lathe(
      [
        [0.063, 0.151, 0.174, 0, -0.019],
        [0.075, 0.156, 0.178, 0, -0.019],
        [0.107, 0.154, 0.175, 0, -0.022],
        [0.161, 0.13, 0.146, 0, -0.039],
        [0.193, 0.082, 0.092, 0, -0.052],
        [0.202, 0.025, 0.041, 0, -0.062],
      ],
      [P.gold, cherry, cap, 0xe63d13, cap],
      14,
      0.15,
    );
    b.oval(0, 0.022, -0.116, 0.168, 0.164, 0.137, cherry, 10, 5);
    b.oval(0, -0.097, -0.19, 0.066, 0.059, 0.058, cap, 7, 3);
    for (const s of pair) {
      b.rod([s * 0.133, 0.086, -0.055], [s * 0.15, -0.074, -0.055], 0.043, 0.029, cap, 6);
      b.rod([s * 0.151, -0.054, -0.061], [s * 0.034, -0.125, -0.205], 0.031, 0.028, cherry, 6);
      b.rod([s * 0.135, 0.066, 0.052], [s * 0.15, -0.05, -0.021], 0.0085, 0.006, P.gold);
    }
  } else {
    b.lathe(
      [
        [0.078, 0.154, 0.168],
        [0.139, 0.154, 0.168],
        [0.15, 0.148, 0.165],
        [0.158, 0.146, 0.16],
      ],
      [P.ink, 0x6b2217, cap],
      14,
    );
    b.oval(0, 0.16, 0, 0.077, 0.005, 0.08, brass, 8, 2);
    for (const s of pair) b.rod([0, -0.064, 0.15], [0.064 * s, -0.095, 0.135], 0.018, 0.009, hair);
  }
}
export function human(parent: Object3D, ink: Ink, woman = true, poster = false, vest = cap, working = false) {
  const root = group(parent),
    body = group(root, 0, 0.88, 0),
    head = group(body, 0, 0.806, 0.018),
    cloth = group(head, 0, -0.082, -0.2);
  const mat = ink.mat.stone,
    b = new Brush(),
    visage = new Brush();
  face(visage, woman, poster);
  visage.mesh(head, mat);
  if (woman) {
    const scarf = new Brush();
    for (const s of pair) {
      const t = s > 0 ? 0.51 : 0.35;
      const edge: V = [s * 0.105, -t, -0.112];
      scarf.quad(
        [s * 0.022, 0.013, 0],
        [s * 0.085, -0.12, -0.071],
        [s * 0.117, -0.33, -0.092],
        [s * 0.01, -0.204, -0.098],
        s > 0 ? cap : cherry,
      );
      scarf.tri([s * 0.01, -0.204, -0.098], [s * 0.117, -0.33, -0.092], edge, s > 0 ? cherry : cap);
      scarf.line(
        [[s * 0.019, -0.013, -0.012], [s * 0.075, -0.13, -0.08], [s * 0.104, -0.318, -0.109], edge],
        0.006,
        brass,
        4,
      );
    }
    scarf.mesh(cloth, mat);
  }
  b.rod([0, 0.495, 0], [0, 0.741, 0.013], 0.101, 0.081, skin, 9);
  b.lathe(
    [
      [-0.064, 0.213, 0.148],
      [0.122, 0.156, 0.133],
      [0.362, 0.193, 0.16, 0, 0.024],
      [0.493, 0.239, 0.137],
      [0.527, 0.154, 0.128],
      [0.578, 0.111, 0.124],
    ],
    [lapis, shirt, ivory, shirt, ivory],
    12,
    0.063,
  );
  // The short crimson jelek is cut open at the chest.
  for (const s of pair) {
    const a: V = [s * 0.034, 0.132, 0.141],
      c: V = [s * 0.158, 0.504, 0.103];
    const top: V = [s * 0.235, 0.483, 0.062],
      d: V = [s * 0.178, 0.12, 0.041],
      e: V = [s * 0.103, 0.345, 0.171];
    b.quad(a, e, top, d, vest);
    b.tri(e, c, top, tint(vest, -0.23));
    b.quad(top, d, [s * 0.165, 0.112, -0.097], [s * 0.229, 0.481, -0.101], tint(vest, -0.23));
    b.line([a, e, c, top, d], 0.013, P.gold);
    for (let i = 0; i < 5; i++)
      b.oval(
        s * (0.075 + i * 0.021),
        0.171 + i * 0.062,
        0.135 + 0.017 * Math.sin(i * 0.77),
        0.014,
        0.014,
        0.009,
        P.gold,
        6,
        2,
      );
  }
  b.quad(
    [-0.165, 0.118, -0.126],
    [0.165, 0.118, -0.126],
    [0.231, 0.473, -0.132],
    [-0.231, 0.473, -0.132],
    tint(vest, -0.21),
  );
  if (woman) {
    const gown: [number, number, number][] = [
      [-0.653, 0.323, 0.306],
      [-0.581, 0.328, 0.313],
      [-0.275, 0.263, 0.224],
      [-0.014, 0.228, 0.179],
      [0.138, 0.165, 0.144],
    ];
    b.lathe(gown, [lapis, ivory, shirt, ivory], 20, 0.19);
    thread(b, -0.646, 0.083, 0.332, 0.315, 19);
    thread(b, -0.547, 0.028, 0.328, 0.305, 19);
    for (let i = -6; i <= 6; i++) {
      const angle = (pi * i) / 10;
      b.tri(
        [0.314 * Math.sin(angle - 0.059), -0.521, 0.297 * Math.cos(angle - 0.059)],
        [0.314 * Math.sin(angle + 0.061), -0.521, 0.297 * Math.cos(angle + 0.061)],
        [0.203 * Math.sin(angle), 0.028, 0.17 * Math.cos(angle)],
        0xc68b4e,
      );
    }
    for (const s of pair)
      b.line(
        [
          [s * 0.173, 0.074, 0.103],
          [s * 0.21, -0.278, 0.153],
          [s * 0.263, -0.55, 0.207],
        ],
        0.012,
        brass,
      );
  } else {
    b.lathe(
      [
        [-0.159, 0.235, 0.16],
        [0.044, 0.194, 0.163],
        [0.126, 0.172, 0.125],
      ],
      lapis,
      10,
    );
  }
  thread(b, 0.014, 0.131, 0.218, 0.182, 14);
  b.oval(0, 0.08, 0.186, 0.059, 0.049, 0.021, brass, 8, 3);
  b.oval(0, 0.08, 0.206, 0.027, 0.027, 0.012, 0x20635c, 6, 3);
  b.mesh(body, mat);
  const legs: Object3D[] = [],
    arms: Object3D[] = [];
  for (const s of pair) {
    const leg = group(root, 0.111 * s, 0.82, 0);
    const boot = new Brush();
    boot.rod([0, -0.008, 0], [0, -0.453, 0.031], woman ? 0.087 : 0.124, woman ? 0.078 : 0.113, lapis, 7);
    boot.rod([0, -0.425, 0.032], [0, -0.768, -0.008], 0.084, 0.065, 0x87431e, 7);
    boot.rod([0, -0.584, 0.016], [0, -0.615, 0.013], 0.085, 0.081, brass, 7);
    boot.oval(0, -0.748, 0.056, 0.095, 0.074, 0.164, leather, 7, 3);
    boot.oval(0, -0.788, 0.056, 0.095, 0.032, 0.164, P.ink, 7, 3);
    boot.rod([0, -0.747, 0.151], [0, -0.699, 0.211], 0.062, 0.012, P.cut, 5);
    boot.mesh(leg, mat);
    legs.push(leg);
    const arm = group(body, 0.217 * s, 0.472, 0);
    const sleeve = new Brush();
    const elbow: V = [s * 0.086, -0.28, 0],
      hand: V = woman && !working && s < 0 ? [-0.125, -0.214, 0.306] : [s * 0.146, -0.545, 0.114];
    const wrist = hand.map((v, i) => mix(elbow[i], v, 0.78)) as V;
    sleeve.rod([0, 0, 0], elbow, 0.095, 0.078, shirt, 8);
    sleeve.oval(0, -0.036, 0, 0.093, 0.106, 0.098, ivory, 7, 4);
    sleeve.oval(...elbow, 0.081, 0.087, 0.087, shirt, 7, 3);
    sleeve.rod(elbow, wrist, 0.086, 0.067, ivory, 7);
    sleeve.rod(wrist, hand, 0.074, 0.068, cherry, 7);
    sleeve.rod(wrist, wrist.map((x, i) => mix(x, hand[i], 0.2)) as V, 0.077, 0.076, brass, 7);
    sleeve.oval(...hand, 0.057, 0.069, 0.06, skin, 8, 4);
    sleeve.oval(hand[0] - 0.031 * s, hand[1] + 0.035, hand[2] + 0.024, 0.032, 0.037, 0.035, skin, 6, 3);
    sleeve.mesh(arm, mat);
    arms.push(arm);
  }
  const crook = group(arms[0], -0.125, -0.214, 0.306);
  if (woman && !working) {
    const shaft = new Brush();
    shaft.rod([0, -1.132, 0], [0, 0.43, 0], 0.021, 0.02, P.bark, 8);
    const curve: V[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i * pi) / 10;
      curve.push([0, 0.427 + 0.111 * Math.sin(a), 0.1 - 0.1 * Math.cos(a)]);
    }
    curve.push([0, 0.365, 0.2]);
    shaft.line(curve, 0.021, P.wood, 7);
    for (const y of [-1.092, 0.346]) shaft.rod([0, y, 0], [0, y + 0.036, 0], 0.024, 0.023, brass);
    shaft.mesh(crook, mat);
  }
  const pail = group(arms[1], 0.18, -0.559, 0.12);
  if (woman && !working) {
    const bucketBody = new Brush();
    bucket(bucketBody);
    bucketBody.mesh(pail, mat);
  }
  function pose(t: number, phase: number, pace: number) {
    const breath = Math.sin(t * 1.84) * 0.009,
      stride = Math.sin(phase) * pace;
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = stride * pair[i] * 0.49 - (poster ? 0.091 * pair[i] : 0);
      legs[i].position.y = 0.82 + Math.max(0, -Math.cos(phase) * pair[i]) * 0.067 * pace;
      arms[i].rotation.x = pair[i] * stride * (woman && !working && i === 0 ? 0.138 : 0.29) + breath * 1.56;
    }
    crook.rotation.x = -0.072 - arms[0].rotation.x + pace * (0.15 + 0.24 * Math.cos(phase));
    crook.position.y = -0.214 + pace * (0.092 + Math.cos(phase) * 0.04);
    pail.rotation.x = -arms[1].rotation.x * 0.46;
    body.position.y = 0.88 + breath + Math.abs(stride) * 0.042;
    body.rotation.y = stride * 0.122;
    body.rotation.x = 0.058 * pace;
    head.rotation.y = Math.sin(t * 0.517) * 0.14 + (poster ? -0.146 : 0);
    head.rotation.x = 0.059 + 0.054 * Math.cos(t * 0.66);
    cloth.rotation.x = 0.3 + Math.sin(t * 4.16) * 0.084 + 0.47 * pace;
    cloth.rotation.y = Math.sin(t * 2.86) * 0.168;
  }
  pose(0, 0, 0);
  return { root, pose };
}
export type Model = ReturnType<typeof human>;

export function animal(parent: Object3D, mat: Material, dog: boolean, index: number, poster = false) {
  const root = group(parent),
    body = group(root, 0, 0.56, 0),
    neck = group(body, 0, 0.063, 0.357);
  const wool = [0xffedb7, 0xe9d195, 0xffdda5, 0xf5e7bb, 0xd9bf8c][index % 5],
    belly = dog ? 0xb05c23 : tint(wool, -0.27);
  const coat = dog ? 0xa64919 : 0x4c3221,
    r = seed(2109 + index);
  const b = new Brush(),
    head = new Brush();
  b.oval(
    0,
    0,
    -0.01,
    dog ? 0.19 : 0.302,
    dog ? 0.226 : 0.298,
    dog ? 0.414 : 0.495,
    dog ? 0x9f4c21 : wool,
    poster ? 12 : 8,
    poster ? 6 : 4,
    0.09,
    r,
  );
  if (!dog) {
    for (let i = 0; i < (poster ? 39 : 12); i++) {
      const ang = i * 2.4,
        z = r() * 0.79 - 0.417,
        d = Math.sqrt(1 - (z / 0.5) ** 2) * 0.88;
      const size = (poster ? 0.096 : 0.112) + r() * 0.056;
      b.oval(
        Math.cos(ang) * d * 0.237,
        Math.sin(ang) * d * 0.229,
        z,
        size,
        size * 0.917,
        size * 1.26,
        Math.sin(ang) < -0.54 ? tint(wool, -0.11) : tint(wool, r() * 0.136),
        poster ? 7 : 5,
        3,
        0.24,
        r,
      );
    }
    b.oval(0, -0.083, -0.479, 0.078, 0.11, 0.071, wool, 6, 3);
  } else {
    b.oval(0, 0.12, 0.015, 0.178, 0.127, 0.339, 0x452a20, 7, 4);
    b.oval(0, -0.028, 0.28, 0.167, 0.204, 0.164, ivory, 7, 3);
  }
  b.mesh(body, mat);
  const tail = group(body, 0, 0.04, -0.33);
  if (dog) {
    const pl = new Brush();
    pl.rod([0, 0, 0], [0, 0.187, -0.277], 0.035, 0.081, coat);
    pl.rod([0, 0.187, -0.277], [0, 0.193, -0.425], 0.083, 0.01, ivory);
    pl.mesh(tail, mat);
  }
  const bell = !dog && index % 3 === 0;
  head.rod([0, -0.085, -0.085], [0, 0.122, 0.107], dog ? 0.149 : 0.161, dog ? 0.139 : 0.122, coat, 8);
  head.oval(0, 0.123, 0.113, 0.156, 0.186, 0.169, coat, 8, 5);
  head.oval(0, dog ? 0.079 : 0.04, 0.237, 0.117, 0.106, 0.133, dog ? ivory : 0x493327, 8, 4);
  head.oval(0, dog ? 0.108 : 0.048, 0.352, 0.066, 0.037, 0.036, P.ink, 7, 3);
  if (!dog) {
    head.oval(0, 0.256, 0.08, 0.158, 0.103, 0.159, wool, 7, 4);
    for (let i = -1; i <= 1; i++) head.oval(i * 0.081, 0.23, 0.193, 0.081, 0.073, 0.086, wool, 6, 3);
  } else head.oval(0, -0.003, 0.291, 0.05, 0.058, 0.026, 0xc9523a, 6, 3);
  for (const s of pair) {
    head.oval(s * 0.098, 0.14, 0.229, 0.028, 0.032, 0.023, P.ink, 7, 3);
    head.oval(s * 0.095, 0.15, 0.246, 0.01, 0.011, 0.01, ivory, 4, 2);
    const ear: V = [s * (dog ? 0.128 : 0.232), dog ? 0.362 : 0.146, 0.049];
    head.rod([s * 0.108, 0.211, 0.1], ear, 0.071, 0.034, coat, 6);
    head.oval(...ear, 0.047, 0.05, 0.04, dog ? P.ink : tint(coat, 0.22), 5, 2);
  }
  if (dog || bell) {
    head.rod([0, 0.005, 0.016], [0, 0.043, 0.057], 0.164, 0.156, cap, 9);
    head.rod([0, -0.069, 0.117], [0, -0.155, 0.124], 0.038, 0.068, brass, 7);
  }
  head.mesh(neck, mat);
  const legs: Object3D[] = [];
  for (const x of pair)
    for (const z of pair) {
      const leg = group(root, x * (dog ? 0.103 : 0.143), 0.396, z * (dog ? 0.254 : 0.284));
      const shaft = new Brush();
      shaft.rod([0, 0, 0], [0, -0.216, z * 0.017], 0.073, 0.043, belly, 6);
      shaft.rod([0, -0.185, z * 0.017], [0, -0.36, 0.009], 0.038, 0.028, dog ? ivory : coat, 5);
      shaft.oval(0, -0.365, 0.027, 0.043, 0.035, 0.057, P.ink, 5, 3);
      shaft.mesh(leg, mat);
      legs.push(leg);
    }
  function pose(t: number, step: number, pace: number) {
    const bob = Math.sin(step);
    body.position.y = 0.56 + Math.abs(bob) * 0.045 * pace + Math.sin(t * 2.7 + index) * 0.009;
    body.rotation.x = 0.053 * pace * Math.sin(step * 2);
    const nibble = dog ? 0.089 : 0.72 + 0.656 * Math.sin(t * 1.71 + index * 4.3) + Math.sin(t * 5.1) * 0.052;
    neck.rotation.x = mix(nibble, 0.286, pace);
    neck.rotation.y = Math.sin(t * 0.91 + index) * 0.27;
    tail.rotation.y = Math.cos(t * 11) * 0.59;
    for (const [i, leg] of legs.entries()) {
      leg.rotation.x = bob * pace * (i === 1 || i === 2 ? -0.66 : 0.66);
    }
  }
  pose(0, 0, 0);
  return { root, pose };
}
