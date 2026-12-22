import { Vector3, DynamicDrawUsage, type Material, type Object3D } from 'three';
import { Brush, P, TAU, pi, mix, smooth, type V } from './geometry.ts';
import { hair, lapis, leather, cherry, brass, shirt, skin, ivory, cap } from './portrait.ts';

export const pair = [-1, 1];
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
export function bucket(b: Brush) {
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
  b.cap(b.ring(-0.102, r - 0.009, r - 0.009, 0, 0, 0, 12), 0x28717a);
  const h: V[] = [];
  for (let j = 0; j <= 10; j++)
    h.push([Math.cos((pi * j) / 10) * r, Math.sin((pi * j) / 10) * 0.16 - 0.12, 0]);
  b.line(h, 0.012, lapis);
}

export function jacket(parent: Object3D, mat: Material, woman: boolean, vest: number) {
  const b = new Brush();
  b.lathe(
    [
      [0.48, 0.124, 0.094, 0, 0.01],
      [0.533, 0.079, 0.076, 0, 0.002],
      [0.655, 0.074, 0.07, 0, 0.019],
    ],
    [0xe59068, skin],
    13,
  );
  // The fitted red jelek wraps around the white shirt. Trace the actual
  // opening with two gold cords so the trim never disappears inside the chest.
  const sections = [
    [-0.03, 0.185, 0.151, 0.002, 0.197],
    [0.147, 0.16, 0.118, 0, 0.16],
    [0.25, 0.178, 0.138, 0.012, 0.315],
    [0.353, 0.213, 0.166, 0.021, 0.482],
    [0.435, 0.215, 0.151, 0.016, 0.713],
    [0.487, 0.216, 0.12, 0.004, 0.888],
    [0.511, 0.193, 0.105, 0.002, 0.85],
    [0.537, 0.11, 0.084, 0, 0.81],
  ];
  const rows: V[][] = [],
    trim: V[] = [];
  for (const [y, w, d, z, opening] of sections) {
    const n = 28,
      row: V[] = [];
    for (let i = 0; i < n; i++) {
      const a = i <= 6 ? opening * (i / 3 - 1) : opening + ((i - 6) * (TAU - 2 * opening)) / (n - 6);
      row.push([Math.sin(a) * w, y, Math.cos(a) * d + z]);
    }
    rows.push(row);
    trim.push([row[6][0], y, row[6][2] + 0.003]);
  }
  b.surface(rows, (j, i, upper) => {
    if (i < 6) return i === 0 || i === 5 ? 0xe7b99b : ivory;
    if (i === 6 || i === 27) return cherry;
    return j === 5 && !upper ? 0xdd3030 : vest;
  });
  b.cap(rows[rows.length - 1], shirt);
  b.lathe(
    [
      [0.51, 0.115, 0.093],
      [0.549, 0.097, 0.089],
      [0.563, 0.092, 0.081],
    ],
    [ivory, 0xf2bd62],
    14,
  );
  for (const s of pair) {
    const gold = trim.map(([x, y, z]): V => [s * x, y, z]);
    b.line(gold, 0.011, brass);
    for (let j = 2; j <= 5; j++) {
      const [x, y, z] = gold[j];
      b.oval(x + s * 0.013, y - 0.026, z + 0.002, 0.014, 0.015, 0.011, 0xffcc54, 7, 4);
      b.oval(x + s * 0.041, y - 0.015, z - 0.024, 0.011, 0.01, 0.01, brass, 7, 3);
    }
  }
  b.line(
    [
      [0, 0.286, 0.178],
      [0, 0.378, 0.19],
      [0, 0.468, 0.158],
      [0, 0.519, 0.114],
    ],
    0.007,
    0xf6c680,
  );
  b.oval(0, 0.393, 0.191, 0.026, 0.032, 0.012, brass, 10, 4);
  b.oval(0, 0.395, 0.201, 0.016, 0.021, 0.009, lapis, 9, 4);
  b.lathe(
    [
      [-0.023, 0.197, 0.151],
      [0.044, 0.192, 0.15],
      [0.083, 0.185, 0.149],
    ],
    [lapis, leather],
    18,
  );
  thread(b, 0.022, 0.101, 0.199, 0.159, 13, woman ? cherry : lapis);
  b.oval(0, 0.074, 0.16, 0.049, 0.054, 0.024, brass, 12, 5);
  b.oval(0, 0.074, 0.179, 0.031, 0.032, 0.014, 0x198b97, 12, 5);
  if (!woman)
    b.lathe(
      [
        [-0.139, 0.235, 0.185],
        [0.025, 0.194, 0.146],
        [0.044, 0.19, 0.15],
      ],
      [vest, cherry],
      16,
    );
  b.mesh(parent, mat);
}

export function scarf(parent: Object3D, mat: Material) {
  const b = new Brush();
  for (const s of pair) {
    const drop = s < 0 ? 0.31 : 0.45;
    const edges: V[] = [];
    let row: V[] = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7,
        width = 0.014 + 0.057 * Math.sin(t * pi * 0.838);
      const points: V[] = [];
      for (const j of [-1, 0, 1]) {
        const x = s * (0.014 + 0.089 * t + j * width);
        const y = -t * drop + j * t * t * 0.035;
        points.push([x, y, -0.068 * Math.sin(pi * t) - 0.043 * t - 0.016 * j * j]);
      }
      if (i)
        for (let j = 0; j < 2; j++) b.quad(row[j], row[j + 1], points[j + 1], points[j], j ? cap : cherry);
      row = points;
      edges.push(points[2]);
    }
    b.line(edges, 0.005, brass, 5);
  }
  return b.mesh(parent, mat, 0, -0.089, -0.234);
}

export function crook(parent: Object3D, mat: Material) {
  const b = new Brush();
  b.rod([0, -1.087, 0], [0, 0.46, 0], 0.021, 0.023, 0x904023, 10);
  b.rod([0, -1.092, 0], [0, -1.028, 0], 0.022, 0.024, brass, 9);
  b.rod([0, -0.117, 0], [0, 0.087, 0], 0.029, 0.029, leather, 9);
  for (const y of [-0.112, -0.088, 0.069, 0.286, 0.316, 0.449])
    b.rod([0, y, 0], [0, y + 0.012, 0], 0.03, 0.03, brass, 9);
  const arc: V[] = [];
  for (let i = 0; i <= 18; i++) {
    const angle = (pi * 1.13 * i) / 18;
    arc.push([0, 0.446 + 0.125 * Math.sin(angle), 0.109 * (1 - Math.cos(angle))]);
  }
  b.line(arc, 0.023, P.wood, 8);
  b.oval(...arc[18], 0.026, 0.032, 0.026, brass, 8, 4);
  return b.mesh(parent, mat);
}

// Links are modelled down the local -Y axis at unit length. Their endpoints
// overlap at the elbow and knee, without leaving a rigid seam on the silhouette.
export function limbs(root: Object3D, mat: Material, s: number, covered: boolean) {
  const coat = new Brush(),
    cuff = new Brush(),
    fingers = new Brush(),
    thigh = new Brush(),
    calf = new Brush(),
    shoe = new Brush();
  coat.lathe(
    [
      [-1.095, 0.061, 0.062],
      [-0.976, 0.074, 0.074],
      [-0.782, 0.068, 0.069],
      [-0.571, 0.079, 0.081],
      [-0.247, 0.099, 0.093],
      [-0.098, 0.094, 0.088],
      [0.085, 0.073, 0.073],
      [0.202, 0.039, 0.039],
    ],
    [0xe8b387, shirt, ivory, shirt, ivory, shirt, ivory],
    12,
  );
  cuff.lathe(
    [
      [-1.035, 0.044],
      [-0.982, 0.056],
      [-0.902, 0.061],
      [-0.841, 0.06],
      [-0.729, 0.062],
      [-0.67, 0.063],
      [-0.602, 0.072],
      [-0.236, 0.08],
      [-0.115, 0.077],
      [0.052, 0.058],
      [0.109, 0.037],
    ],
    [brass, cherry, brass, cap, brass, 0xd8a484, ivory, shirt, ivory, shirt],
    12,
  );
  fingers.oval(0, -0.012, 0, 0.052, 0.061, 0.057, skin, 10, 5);
  fingers.oval(-s * 0.022, 0.016, 0.041, 0.034, 0.032, 0.027, 0xee9064, 8, 4);
  for (let j = 0; j < 3; j++)
    fingers.oval(s * 0.016, -0.032 + j * 0.021, 0.034, 0.041, 0.014, 0.027, skin, 6, 3);
  if (!covered)
    thigh.lathe(
      [
        [-1.14, 0.071],
        [-0.858, 0.098],
        [-0.387, 0.122],
        [-0.135, 0.116],
        [0.084, 0.089],
      ],
      lapis,
      10,
    );
  calf.lathe(
    [
      [-1.053, 0.051],
      [-0.915, 0.064],
      [-0.782, 0.061],
      [-0.471, 0.083],
      [-0.345, 0.092],
      [-0.284, 0.093],
      [-0.161, 0.083],
      [0.014, 0.078],
      [0.109, 0.07],
    ],
    [hair, leather, leather, 0x90442b, brass, leather, lapis, lapis],
    10,
  );
  shoe.lathe(
    [
      [-0.087, 0.072, 0.128, 0, 0.049],
      [-0.069, 0.083, 0.149, 0, 0.06],
      [-0.042, 0.082, 0.145, 0, 0.061],
      [-0.004, 0.079, 0.123, 0, 0.034],
      [0.043, 0.065, 0.078, 0, 0.012],
      [0.076, 0.062, 0.071],
    ],
    [hair, 0x4c2931, 0x944931, leather, 0x642a27],
    12,
  );
  for (let i = 0; i < 3; i++)
    shoe.line(
      [
        [-0.061, 0.004 - i * 0.013, 0.048 + i * 0.04],
        [0, 0.047 - i * 0.014, 0.054 + i * 0.04],
        [0.06, 0.004 - i * 0.013, 0.048 + i * 0.04],
      ],
      0.006,
      0xe99947,
      5,
    );
  return {
    upper: coat.mesh(root, mat),
    lower: cuff.mesh(root, mat),
    palm: fingers.mesh(root, mat),
    thigh: covered ? null : thigh.mesh(root, mat),
    shin: calf.mesh(root, mat),
    foot: shoe.mesh(root, mat),
  };
}

export type Leg = { hip: V; knee: V; ankle: V };
export function skirt(root: Object3D, mat: Material) {
  const b = new Brush();
  const levels = [
    [-0.665, 0.339, 0.296],
    [-0.576, 0.33, 0.294],
    [-0.487, 0.32, 0.283],
    [-0.368, 0.297, 0.252],
    [-0.213, 0.254, 0.209],
    [-0.087, 0.22, 0.172],
    [0.013, 0.2, 0.157],
    [0.056, 0.177, 0.144],
  ];
  const fabric = levels.map(([y, w, d]) =>
    b.ring(y, w, d, 0, 0, 0, 48).map(([x, h, z], i): V => {
      const pleat = 1 + (i % 3 === 0 ? -0.075 : 0.013) * smooth(-y * 6);
      return [x * pleat, h, z * pleat];
    }),
  );
  b.surface(fabric, (i, j, upper) =>
    i === 0 && !upper ? 0xe6b47b : j % 3 === 0 && i !== 6 ? 0xf2c4a0 : ivory,
  );
  thread(b, -0.665, 0.078, 0.342, 0.305, 23);
  thread(b, -0.568, 0.018, 0.337, 0.298, 20, cap, brass);
  b.cap(fabric[0], 0x512338);
  const mesh = b.mesh(root, mat);
  const positions = mesh.geometry.getAttribute('position');
  if ('setUsage' in positions) positions.setUsage(DynamicDrawUsage);
  const base = positions.array.slice();
  // Bind every vertex at a given height to the same pair of leg segments.
  // This includes the gold stitching so the border never tears from the cloth.
  const rings = new Map<number, number[]>();
  for (let i = 0; i < base.length; i += 3) {
    const y = base[i + 1];
    if (!rings.has(y)) rings.set(y, []);
    rings.get(y)!.push(i);
  }
  const rows = [...rings].map(([y, indices]) => ({
    y,
    indices,
    weight: smooth((0.038 - y) / 0.398),
    hem: smooth((0.02 - y) / 0.69),
  }));
  const project = (leg: Leg, y: number) => {
    const [a, b] = y > leg.knee[1] ? [leg.hip, leg.knee] : [leg.knee, leg.ankle];
    return mix(a[2], b[2], Math.max(0, Math.min(1, (a[1] - y) / (a[1] - b[1] || 0.0001))));
  };
  const pos = positions.array;
  mesh.geometry.boundingSphere!.radius += 0.54;
  return (hip: Vector3, legs: Leg[], flow: number, twist: number, lift: number) => {
    mesh.position.copy(hip);
    for (const { y, indices, weight, hem } of rows) {
      // Lift the hem on the rotating hip, letting the weight of the border
      // lag behind. Keep enough drape at the waist to avoid a hard knee corner.
      const dh = Math.min(1, -y / 0.612) * lift;
      const left = project(legs[0], hip.y + y + dh),
        right = project(legs[1], hip.y + y + dh);
      // Keep a continuous drape from the raised knee to the ankle. Allow
      // extra depth over the toe box and the rolled heel at the hem.
      const z0 = Math.max(legs[0].ankle[2], legs[1].ankle[2]);
      const z1 = Math.min(legs[0].ankle[2], legs[1].ankle[2]);
      const front = Math.max(left, right),
        back = Math.min(left, right);
      const advance = 0.72 * front + 0.28 * z0,
        trail = 0.72 * back + 0.28 * z1;
      const ahead = 0.244 * Math.tanh(Math.max(0, advance - 0.045) * 3.5);
      const rear = 0.226 * Math.tanh(Math.max(0, -trail - 0.022) * 3.3);
      for (const i of indices) {
        const x = base[i],
          z = base[i + 2],
          forward = smooth((z + 0.219) / 0.438);
        pos[i] = x + hem * flow + twist * z;
        pos[i + 1] = y + dh + hem * (flow * x + 0.021 * twist * z);
        pos[i + 2] = z + weight * ((ahead + rear) * forward - rear) - x * twist;
      }
    }
    positions.needsUpdate = true;
  };
}
