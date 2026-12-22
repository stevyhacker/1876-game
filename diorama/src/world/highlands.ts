import {
  Carve,
  turn,
  tint,
  random,
  blend,
  wood,
  stone,
  needles,
  frosted,
  sprig,
  ochre,
  snow,
  type V,
} from './carve.ts';
type Dice = () => number;

// A bent trunk with whorls of individual boughs. Each bough has two
// drooping surfaces and an upturned tip; the high slopes get snow on top.
export function fir(g: Carve, h: number, r: Dice, frozen = false, detail = 1) {
  const lean = (r() - 0.5) * h * 0.17,
    level = 0.82 + r() * 0.32;
  const bark = 0x573d26;
  g.rod([0, -0.07 * h, 0], [lean * 0.43, h * 0.61, 0], 0.032 * h, bark, wood, 0.017 * h, 7);
  g.rod([lean * 0.43, h * 0.59, 0], [lean, h, 0], 0.019 * h, bark, wood, 0.004 * h, 6);
  if (detail)
    for (let i = 0; i < 6; i++) {
      const a = (turn * i) / 6;
      g.rod(
        [0, h * 0.131, 0],
        [Math.cos(a) * h * 0.086, -h * 0.045, Math.sin(a) * h * 0.084],
        h * 0.012,
        bark,
        wood,
        h * 0.024,
        5,
      );
    }
  const count = detail ? 10 : 7;
  for (let j = 0; j < count; j++) {
    const f = j / (count - 1),
      y = h * (0.238 + f * 0.721);
    const n = (detail ? 10 : 8) - Math.round(f * 3),
      phase = r() * turn;
    const scale = (1.07 - 0.68 * f * f) * (0.89 + r() * 0.21);
    for (let i = 0; i < n; i++) {
      const a = phase + (i * turn) / n,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const len = h * 0.293 * scale * (0.59 + r() * 0.51);
      const w = len * (detail ? 0.59 : 0.72);
      const sy = y + h * (r() - 0.5) * 0.087,
        fall = len * (0.394 - f * 0.43 + r() * 0.42);
      const start = lean * (f * 0.82 + 0.132);
      const sample = (t: number, k: number): V => [
        start + dx * t * len - dz * k * w,
        sy - t * fall - Math.sin(t * Math.PI) * len * 0.057 - Math.abs(k) * w * 0.66 + len * t * t * 0.126,
        dz * t * len + dx * k * w,
      ];
      const value = (0.69 + f * 0.32 + r() * 0.24) * level;
      const coat = frozen && (r() < 0.81 || j === count - 1) ? frosted : needles;
      if (detail && i % 2 === 0) g.rod(sample(0, 0), sample(0.87, 0), len * 0.029, bark, wood, 0.21, 4);
      for (const side of [-1, 1]) {
        const normal: V = [dx * 0.59 - dz * side * 0.47, 0.78, dz * 0.59 + dx * side * 0.47];
        const u = side < 0 ? 0 : 0.5;
        g.frond(
          sample(-0.13, side < 0 ? -1 : 0),
          sample(1.12, side < 0 ? -1 : 0),
          sample(1.12, side < 0 ? 0 : 1),
          sample(-0.13, side < 0 ? 0 : 1),
          normal,
          coat,
          value,
          u,
          u + 0.5,
        );
      }
      if (detail) {
        const at = (t: number, s: number): V => {
          const p = sample(t, 0);
          p[1] += w * (s * 0.54 - 0.13);
          return p;
        };
        g.frond(
          at(-0.05, -1),
          at(1, -1),
          at(1, 1),
          at(-0.05, 1),
          [dx * 0.78, 0.59, dz * 0.76],
          needles,
          value * 0.85,
        );
      }
    }
  }
}

function spray(
  g: Carve,
  r: Dice,
  x: number,
  y: number,
  z: number,
  length: number,
  phase: number,
  splay: number,
  mat: number,
  light: number,
) {
  const dx = Math.sin(phase),
    dz = Math.cos(phase);
  const p = (u: number, v: number): V => [
    x + length * (dx * splay * v + dz * u * 0.456),
    y + v * length * (1 - splay * 0.33),
    z + length * (dz * splay * v - dx * u * 0.457),
  ];
  g.frond(p(-1, 0), p(-1, 1), p(1, 1), p(1, 0), [dx * 0.71, 0.72 + r() * 0.15, dz * 0.71], mat, light);
}
export function scrub(g: Carve, r: Dice, size: number, c = 0x687c35, flowers = false) {
  const autumn = c >> 16 > ((c >> 8) & 255) * 1.069;
  const mat = autumn ? ochre : sprig;
  for (let j = 0; j < 10; j++) {
    const a = (turn * j) / 10,
      d = size * r() * 0.62,
      x = d * Math.cos(a),
      z = d * Math.sin(a);
    const s = size * (0.59 + r() * 0.67);
    spray(g, r, x, -size * 0.19, z, s, a, 0.21 + r() * 0.76, mat, 0.76 + r() * 0.42);
    if (flowers && j % 3 === 0) g.round(x, s * 0.61, z, 0.76, 1.07, 0.84, 0xc88e41, stone, 5, 3);
  }
}
export function rowan(g: Carve, h: number, r: Dice, color = 0xb65d21) {
  const bend = h * (r() - 0.5) * 0.18;
  g.rod([0, -0.06 * h, 0], [bend, h * 0.65, 0], h * 0.046, 0x563d2c, wood, h * 0.019);
  for (let j = 0; j < 12; j++) {
    const a = j * 2.399,
      l = h * (0.276 - 0.016 * j);
    const x = Math.cos(a) * l + bend,
      z = Math.sin(a) * l,
      y = h * (0.406 + 0.044 * j);
    g.rod([bend * 0.57, h * (0.271 + 0.024 * j), 0], [x, y, z], h * 0.019, 0x4b3627, wood, h * 0.008, 5);
    for (let k = 0; k < 5; k++) {
      const b = turn * r(),
        d = h * (0.14 + r() * 0.131);
      const tx = x + Math.cos(b) * d * 0.41,
        tz = z + Math.sin(b) * d * 0.38,
        ty = y + r() * d * 0.52;
      g.rod([x, y, z], [tx, ty + d * 0.38, tz], h * 0.009, 0x613d28, wood, h * 0.002, 4);
      for (let q = 0; q < 6; q++)
        spray(
          g,
          r,
          tx,
          ty - d * 0.22,
          tz,
          d,
          b + (q * turn) / 6,
          0.51 + r() * 0.62,
          color >> 16 > ((color >> 8) & 255) ? ochre : sprig,
          0.73 + j * 0.02 + r() * 0.34,
        );
    }
  }
}

export function outcrop(
  g: Carve,
  r: Dice,
  w: number,
  h: number,
  d: number,
  c = 0x8b8a83,
  moss = 0,
  crust = false,
) {
  // Split limestone bedding planes. Facets wrap around the stone, with a
  // beveled sunlit broken edge and a slightly off-level table at the top.
  const n = 6 + Math.floor(r() * 3),
    a = r() * turn,
    lean = (r() - 0.5) * 0.52;
  const u: V[] = [],
    v: V[] = [],
    t: V[] = [],
    k: V[] = [];
  const slope = (r() - 0.5) * 0.49;
  // Fracture a slab along a common tilted bedding plane. Randomise the
  // cut-back at each corner, keeping the large rock's collision footprint.
  // A local stream isolates the rest of the valley from added stone detail.
  const chip = random((a * 1e6) | 0),
    pitch = (chip() - 0.5) * 0.3;
  const tall = h > 18 && w > 12,
    ledge = chip() * 0.23 + 0.39;
  const seam: V[] = [],
    lip: V[] = [],
    inner: V[] = [];
  const start = g.vertexStart;
  const capped = crust ? 0xe2e8ef : moss ? blend(c, moss, 0.39) : tint(c, 1.07);
  for (let i = 0; i < n; i++) {
    const ang = a + (turn * (i + (chip() - 0.5) * 0.38)) / n,
      f = 0.78 + r() * 0.29,
      x = f * Math.cos(ang) * w,
      z = f * Math.sin(ang) * d;
    const y = h * (0.884 + (slope * x) / w + (pitch * z) / d + r() * 0.119);
    const tilt = lean * w,
      split = h * (ledge + ((slope * x) / w + (pitch * z) / d) * 0.71 + 0.092 * (chip() - 0.5));
    const inset = 0.611 + chip() * 0.285,
      taper = inset - 0.036 - chip() * 0.122;
    const drift = 0.48 + chip() * 0.51,
      radius = 0.917 + chip() * 0.115;
    const lower = split - h * (0.031 + chip() * 0.041),
      upper = split + h * 0.023;
    u.push([x, -h * 0.48, z]);
    lip.push([x * radius + tilt * 0.32, lower, z * radius]);
    inner.push([x * (radius - 0.089) + tilt * 0.34, split, z * (radius - 0.09)]);
    seam.push([x * (radius - 0.018) + tilt * 0.38, upper, z * (radius - 0.014)]);
    v.push([
      x * (radius - 0.047) + tilt * 0.63,
      Math.max(y - h * (0.11 + chip() * 0.16), upper + h * 0.043),
      z * radius * 0.964,
    ]);
    t.push([
      x * inset + tilt * drift,
      Math.max(y - h * (0.031 + chip() * 0.061), v[i][1] + h * 0.015),
      z * inset,
    ]);
    k.push([x * taper + tilt * drift, Math.max(y, t[i][1] + h * 0.034), z * taper]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const base = tint(c, 0.69 + r() * 0.32);
    if (tall) {
      g.face(u[i], lip[i], lip[j], u[j], base, stone);
      g.face(lip[i], inner[i], inner[j], lip[j], tint(base, 0.8), stone);
      g.face(inner[i], seam[i], seam[j], inner[j], tint(base, 0.51), stone);
      g.face(seam[i], v[i], v[j], seam[j], tint(base, 0.9 + chip() * 0.26), stone);
    } else g.face(u[i], v[i], v[j], u[j], base, stone);
    g.face(v[i], t[i], t[j], v[j], tint(c, 0.83 + r() * 0.21), stone);
    g.face(t[i], k[i], k[j], t[j], tint(c, 1.05 + r() * 0.14), stone);
  }
  g.cap(k, capped, crust ? snow : stone);
  g.soften(start, lean * w * 0.29, h * 0.38, 0, w, h * 0.7, d, tall ? 0.56 : 0.73);
}
export function boulder(g: Carve, r: Dice, rad: number, h: number, moss = 0, frozen = false) {
  const c = tint(0x8b8884, 0.81 + r() * 0.33);
  outcrop(g, r, rad * 0.81, h * 0.86, rad * 0.697, c, moss, frozen);
  if (rad >= 31) {
    const flake = random(((c & 65535) * 37 + rad * 53 + h * 1.41) | 0);
    const tilt = flake() * turn;
    // The high, pale face and the slumped downhill half of the boulder
    // have different cuts. A dark crevice is left between them.
    for (const side of [-1, 1]) {
      const a = tilt + (side === 1 ? 2.42 : 0);
      g.atPoint(Math.cos(a) * rad * 0.457, -h * 0.037, Math.sin(a) * rad * 0.41, -a + 0.23, () => {
        outcrop(
          g,
          flake,
          rad * (0.31 + flake() * 0.19),
          h * (side === 1 ? 0.63 : 1.1),
          rad * 0.6,
          tint(c, side === 1 ? 0.86 : 1.12),
          moss,
          frozen,
        );
      });
    }
    g.atPoint(Math.cos(tilt) * rad * 0.29, h * 0.487, Math.sin(tilt) * rad * 0.451, tilt, () =>
      scrub(g, flake, rad * 0.21, moss || 0x72784e),
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * turn) / 7,
      sz = rad * (0.16 + r() * 0.26);
    g.atPoint(Math.cos(a) * rad * 0.73, -1, Math.sin(a) * rad * 0.76, a, () => {
      outcrop(
        g,
        r,
        sz,
        h * (0.14 + 0.42 * r()),
        sz * 0.93,
        tint(c, 0.82 + r() * 0.32),
        moss && r() < 0.46 ? moss : 0,
        frozen,
      );
    });
  }
}
// A few fractured ridges fill the space behind the village, through layers of fog.
export function peaks(g: Carve, r: Dice, z: number, y: number, rise: number, far = false) {
  for (let j = -7; j <= 7; j++) {
    const x = j * 243 + r() * 97;
    const h = rise * (0.48 + r() * 0.62);
    g.atPoint(x, y, z + r() * 138, r() * turn, () => {
      const c = far ? 0x637287 : 0x595f69;
      outcrop(g, r, 351, h, 257, c);
      for (let k = 0; k < 5; k++) {
        const a = 0.7 + r() * 3,
          d = 150 + r() * 159;
        g.atPoint(Math.cos(a) * d, 0, Math.sin(a) * d, a, () =>
          outcrop(g, r, 122, h * (0.35 + r() * 0.48), 157, tint(c, 0.84 + r() * 0.32)),
        );
      }
    });
  }
}
