import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Uint8BufferAttribute,
  Vector3,
  Euler,
} from 'three';
export { clamp, random, TAU } from '../../../src/math.ts';
export type V = [number, number, number];
export type Ring = [number, number, number, number?, number?]; // height, x/z radii, center offset
export const stone = 0,
  wood = 1,
  metal = 2,
  gilt = 3,
  cloth = 4,
  leaf = 5,
  grass = 6,
  snow = 7,
  lit = 8,
  flame = 9,
  water = 10,
  skin = 11,
  tile = 12,
  ground = 13,
  enamel = 14,
  flag = 15,
  reed = 16,
  bird = 17,
  banner = 18,
  hide = 19,
  hair = 20,
  coal = 21,
  needles = 22,
  frosted = 23,
  sprig = 24,
  ochre = 25,
  herbs = 26,
  straw = 27,
  heath = 28;
export const PI = Math.PI,
  turn = PI * 2;
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export function tint(c: number, d: number) {
  return (
    (Math.min(255, Math.max(0, (c >> 16) * d)) << 16) |
    (Math.min(255, Math.max(0, ((c >> 8) & 255) * d)) << 8) |
    Math.min(255, Math.max(0, (c & 255) * d))
  );
}
export function blend(a: number, b: number, k: number) {
  return (
    (mix(a >> 16, b >> 16, k) << 16) |
    (mix((a >> 8) & 255, (b >> 8) & 255, k) << 8) |
    mix(a & 255, b & 255, k)
  );
}
const p = new Vector3(),
  sc = new Vector3(),
  rot = new Euler(),
  quat = new Quaternion();
export function pose(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new Matrix4().compose(
    p.set(x, y, z),
    quat.setFromEuler(rot.set(rx, ry, rz, 'YXZ')),
    sc.set(sx, sy, sz),
  );
}
export function place(parent: Matrix4, ...args: Parameters<typeof pose>) {
  return pose(...args).premultiply(parent);
}
export function beamPose(from: V, to: V) {
  const delta = new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = delta.length();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  return new Matrix4().compose(
    p.set((from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5, (from[2] + to[2]) * 0.5),
    q,
    sc.set(1, length, 1),
  );
}
const v0 = new Vector3(),
  v1 = new Vector3(),
  v2 = new Vector3(),
  v3 = new Vector3(),
  n = new Vector3(),
  u = new Vector3();
const ident = new Matrix4();
export class Carve {
  private vertices: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private order: number[] = [];
  private cutouts: number[] = [];
  matrix = ident;
  surface = stone;
  get count() {
    return (this.order.length + this.cutouts.length) / 3;
  }
  at(m: Matrix4, f: () => void) {
    const last = this.matrix;
    this.matrix = m.premultiply(last);
    f();
    this.matrix = last;
  }
  atPoint(x: number, y: number, z: number, angle: number, fn: () => void, scale = 1) {
    this.at(pose(x, y, z, angle, 0, 0, scale), fn);
  }
  point(x: number, y: number, z: number): V {
    return p.set(x, y, z).applyMatrix4(this.matrix).toArray() as V;
  }
  get vertexStart() {
    return this.vertices.length;
  }
  // Keep the cut silhouette and the fracture line, rounding the light as
  // it passes over each corner. One baking pass, no extra triangles.
  soften(from: number, x: number, y: number, z: number, w: number, h: number, d: number, amount: number) {
    const [cx, cy, cz] = this.point(x, y, z);
    const span = Math.max(w, h, d);
    const dx = Math.max(w, span * 0.29),
      dy = Math.max(h, span * 0.29),
      dz = Math.max(d, span * 0.29);
    for (let j = from; j < this.vertices.length; j += 3) {
      u.set(
        (this.vertices[j] - cx) / dx,
        (this.vertices[j + 1] - cy) / dy,
        (this.vertices[j + 2] - cz) / dz,
      ).normalize();
      n.fromArray(this.normals, j);
      const k = n.dot(u);
      if (k < 0.01) continue;
      n.lerp(u, amount * Math.min(1, k * 3.6))
        .normalize()
        .toArray(this.normals, j);
    }
  }
  private vertex(a: Vector3, normal: Vector3, c: number, m: number) {
    this.vertices.push(a.x, a.y, a.z);
    this.normals.push(normal.x, normal.y, normal.z);
    this.colors.push(c >> 16, (c >> 8) & 255, c & 255, m);
  }
  face(a: V, b: V, c: V, d: V | null, col: number, mat = this.surface, normal?: V) {
    v0.fromArray(a).applyMatrix4(this.matrix);
    v1.fromArray(b).applyMatrix4(this.matrix);
    v2.fromArray(c).applyMatrix4(this.matrix);
    if (normal) n.fromArray(normal).transformDirection(this.matrix);
    else n.subVectors(v1, v0).cross(u.subVectors(v2, v0)).normalize();
    const i = this.vertices.length / 3;
    this.vertex(v0, n, col, mat);
    this.vertex(v1, n, col, mat);
    this.vertex(v2, n, col, mat);
    this.order.push(i, i + 1, i + 2);
    if (d) {
      v3.fromArray(d).applyMatrix4(this.matrix);
      this.vertex(v3, n, col, mat);
      this.order.push(i, i + 2, i + 3);
    }
  }
  // A cutout on an actual three-dimensional branch or tuft. Store UVs in
  // the paint channels just as for the embroidered standard.
  frond(a: V, b: V, c: V, d: V, normal: V, mat: number, light: number, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    const at = this.colors.length;
    this.face(a, b, c, d, 0, mat, normal);
    const idx = this.order.length - 6;
    for (let j = idx; j < this.order.length; j++) this.cutouts.push(this.order[j]);
    this.order.length = idx;
    for (const [i, x, y] of [
      [0, u0, v0],
      [1, u0, v1],
      [2, u1, v1],
      [3, u1, v0],
    ]) {
      this.colors[at + i * 4] = Math.round(x * 255);
      this.colors[at + i * 4 + 1] = Math.round(y * 255);
      this.colors[at + i * 4 + 2] = Math.round(Math.min(255, light * 185));
    }
  }
  fabric(a: V, b: V, c: V, d: V, u0: number, u1: number, v0: number, v1: number, red: number) {
    // Cloth uses the two colour channels as interpolated stitch coordinates.
    const at = this.colors.length;
    this.face(a, b, c, d, 0, banner);
    for (const [i, u, v] of [
      [0, u0, v0],
      [1, u0, v1],
      [2, u1, v1],
      [3, u1, v0],
    ]) {
      this.colors[at + i * 4] = Math.round(u * 255);
      this.colors[at + i * 4 + 1] = Math.round(v * 255);
      this.colors[at + i * 4 + 2] = red >> 16;
    }
  }
  tri(a: V, b: V, c: V, col: number, mat = this.surface, normal?: V) {
    this.face(a, b, c, null, col, mat, normal);
  }
  cap(r: V[], col: number, mat = this.surface, top = true) {
    for (let i = 1; i < r.length - 1; i++) this.tri(r[0], r[top ? i + 1 : i], r[top ? i : i + 1], col, mat);
  }
  connect(lo: V[], hi: V[], col: number, mat = this.surface) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      if (hi[i] === hi[j]) this.tri(lo[i], hi[i], lo[j], col, mat);
      else this.face(lo[i], hi[i], hi[j], lo[j], col, mat);
    }
  }
  // Connected elliptical sections. The normals follow the continuous surface
  // in model space, including tapers, off-centre profiles and folds.
  sculpt(
    rows: [number, number, number, number?, number?, number?][],
    color: number,
    material: number,
    sides = 12,
    warp?: (point: V, angle: number, row: number) => void,
    caps = 3,
  ) {
    const grid: Vector3[][] = [];
    const first = this.vertices.length / 3;
    for (const [k, [y, w, d, cx = 0, cz = 0]] of rows.entries()) {
      const ring: Vector3[] = [];
      for (let j = 0; j < sides; j++) {
        const a = (turn * j) / sides;
        const q: V = [cx + w * Math.cos(a), y, cz + d * Math.sin(a)];
        if (warp) warp(q, a, k);
        ring.push(new Vector3(...q).applyMatrix4(this.matrix));
      }
      grid.push(ring);
      if ((k === 0 && caps & 1) || (k === rows.length - 1 && caps & 2)) {
        // Caps share positions but retain a hard edge.
        n.subVectors(ring[2], ring[0]).cross(u.subVectors(ring[1], ring[0])).normalize();
        if (!k) n.negate();
        for (const point of ring) this.vertex(point, n, tint(color, rows[k][5] ?? 1), material);
        const base = this.vertices.length / 3 - sides;
        for (let j = 1; j < sides - 1; j++)
          this.order.push(base, base + (k ? j + 1 : j), base + (k ? j : j + 1));
      }
    }
    const index = first + (caps & 1 ? sides : 0) + (caps & 2 ? sides : 0);
    for (let k = 0; k < grid.length; k++) {
      const ring = grid[k],
        top = grid[Math.min(grid.length - 1, k + 1)],
        bottom = grid[Math.max(0, k - 1)];
      const col = tint(color, rows[k][5] ?? 1);
      for (let j = 0; j < sides; j++) {
        const a = (j + 1) % sides,
          b = (j + sides - 1) % sides;
        n.subVectors(top[j], bottom[j]).cross(u.subVectors(ring[a], ring[b])).normalize();
        this.vertex(ring[j], n, col, material);
        if (k === 0) continue;
        const cur = index + k * sides;
        this.order.push(cur + j - sides, cur + j, cur + a, cur + j - sides, cur + a, cur + a - sides);
      }
    }
  }
  round(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    m = skin,
    sides = 10,
    steps = 6,
  ) {
    const rows: Ring[] = [];
    for (let j = 0; j <= steps; j++) {
      const a = (j / steps - 0.5) * 3.04;
      rows.push([y + h * Math.sin(a), w * Math.cos(a), d * Math.cos(a), x, z]);
    }
    this.sculpt(rows, color, m, sides);
  }
  // Polygon cross-sections for tapered, bent and turned pieces.
  loft(x: number, z: number, rows: Ring[], c: number, m = stone, sides = 8, a = 0, caps = 3) {
    let prev: V[] | undefined;
    for (let k = 0; k < rows.length; k++) {
      const [y, w, d, ox = 0, oz = 0] = rows[k];
      const r: V[] = [];
      const peak: V = [x + ox, y, z + oz];
      for (let i = 0; i < sides; i++) {
        const t = (i * turn) / sides + a;
        r.push(w === 0 && d === 0 ? peak : [x + ox + w * Math.cos(t), y, z + oz + d * Math.sin(t)]);
      }
      if (prev) this.connect(prev, r, c, m);
      else if (caps & 1) this.cap(r, c, m, false);
      if (k === rows.length - 1 && caps & 2 && w * d) this.cap(r, c, m);
      prev = r;
    }
  }
  cone(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rt: number,
    c: number,
    m = stone,
    sides = 8,
    caps = 3,
  ) {
    this.loft(
      x,
      z,
      [
        [y, r, r],
        [y + h, rt, rt],
      ],
      c,
      m,
      sides,
      0,
      caps,
    );
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, c: number, m = stone, sides = 9) {
    this.loft(
      x,
      z,
      [
        [-0.96, 0.32],
        [-0.49, 0.88],
        [0.18, 1],
        [0.75, 0.7],
        [1, 0.21],
      ].map(([t, r]) => [y + h * t, r * w, r * d]),
      c,
      m,
      sides,
    );
  }
  private hewn(x: number, y: number, z: number, w: number, h: number, d: number, c: number, b: number) {
    // Hand-dressed limestone. Offset the clipped corners independently, spall
    // their top edges and bed each piece on a darker, recessed course.
    const centre = this.point(x, y, z);
    let seed = ((centre[0] * 3779 + centre[1] * 37199 + centre[2] * 9277 + w * 569 + d * 113) | 0) ^ 95817;
    const r = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      return (seed >>> 0) / 4294967296;
    };
    const X = w * 0.5,
      Z = d * 0.5,
      H = h * 0.5,
      top = y + H,
      bottom = y - H;
    const start = this.vertexStart;
    const bevel = Math.min(X * 0.285, Z * 0.285, H * 0.49, b * 1.24);
    const u: V[] = [],
      v: V[] = [],
      k: V[] = [],
      l: V[] = [];
    for (const [a, p] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const chipped = r() < 0.194;
      const notch = chipped ? 2.34 + r() * 1.77 : 0.49 + r() * 1.12;
      const insetA = Math.min(X * 0.63, bevel * (notch + 0.58 * r()));
      const insetB = Math.min(Z * 0.62, bevel * (notch + 0.49 * r()));
      for (let j = 0; j < 2; j++) {
        const horizontal = (a === p) === (j === 1);
        const dx = horizontal ? insetA : 0,
          dz = horizontal ? 0 : insetB;
        const gap = bevel * (0.31 + r() * 0.54),
          cut = bevel * (chipped ? 1.34 + r() * 0.58 : 0.37 + r() * 0.65);
        u.push([x + a * (X - dx - gap), bottom, z + p * (Z - dz - gap)]);
        v.push([x + a * (X - dx), bottom + gap, z + p * (Z - dz)]);
        k.push([x + a * (X - dx - r() * 0.13), top - cut, z + p * (Z - dz - r() * 0.13)]);
        l.push([x + a * (X - dx - cut * 0.739), top, z + p * (Z - dz - cut * 0.739)]);
      }
    }
    this.cap(u, tint(c, 0.61), stone, false);
    this.connect(u, v, tint(c, 0.69), stone);
    this.connect(v, k, tint(c, 0.948), stone);
    this.connect(k, l, tint(c, 1.09), stone);
    this.cap(l, c, stone);
    this.soften(start, x, y, z, X, H, Z, 0.27);
  }
  block(x: number, y: number, z: number, w: number, h: number, d: number, c: number, m = stone, b = 0) {
    if (m === stone && b > 0.19 && w > 5 && h > 2.71 && d > 4) return this.hewn(x, y, z, w, h, d, c, b);
    const X = w * 0.5,
      Z = d * 0.5,
      H = h * 0.5;
    const rad = Math.min(b * 1.23, X * 0.64, Z * 0.64, H * 0.82);
    const section = (a: number, j: number, q: number, k: number): V[] =>
      k
        ? [
            [x - a + k, j, z - q],
            [x + a - k, j, z - q],
            [x + a, j, z - q + k],
            [x + a, j, z + q - k],
            [x + a - k, j, z + q],
            [x - a + k, j, z + q],
            [x - a, j, z + q - k],
            [x - a, j, z - q + k],
          ]
        : [
            [x - a, j, z - q],
            [x + a, j, z - q],
            [x + a, j, z + q],
            [x - a, j, z + q],
          ];
    const lower = section(X, y - H, Z, rad),
      upper = section(X, y + H - rad, Z, rad);
    this.cap(lower, c, m, false);
    this.connect(lower, upper, c, m);
    if (rad) {
      const crown = section(X - rad * 0.8, y + H, Z - rad * 0.8, rad * 0.48);
      this.connect(upper, crown, tint(c, 1.05), m);
      this.cap(crown, c, m);
    } else this.cap(upper, c, m);
  }
  timber(a: V, b: V, w: number, d: number, c: number, m = wood) {
    this.at(beamPose(a, b), () => this.block(0, 0, 0, w, 1, d, c, m));
  }
  rod(a: V, b: V, w: number, c: number, m = wood, top = w, sides = 6) {
    this.at(beamPose(a, b), () => this.cone(0, -0.5, 0, w, 1, top, c, m, sides));
  }
  // Doubled blades keep a keen reflective edge even at tactical zoom.
  edge(x: number, y: number, z: number, l: number, w: number, curve: number, c: number) {
    const rows = 6;
    for (let i = 0; i < rows; i++) {
      const a = i / rows,
        b = (i + 1) / rows;
      const pt = (t: number, side: number): V => [
        x + (side === 0 ? 0.8 : 0),
        y + t * l,
        z + curve * (t * t - t * 0.23) + side * w * (0.64 + 0.45 * t) * (t === 1 ? 0 : 1),
      ];
      for (const f of [-1, 1])
        this.face(pt(a, f), pt(b, f), pt(b, 0), pt(a, 0), f === -1 ? c : tint(c, 0.73), metal, [
          0.68,
          0,
          0.7 * f,
        ]);
    }
  }
  done() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('paint', new Uint8BufferAttribute(this.colors, 4, true));
    if (this.cutouts.length) {
      if (this.order.length) geometry.addGroup(0, this.order.length, 0);
      geometry.addGroup(this.order.length, this.cutouts.length, 1);
      geometry.setIndex(this.order.concat(this.cutouts));
      this.cutouts = [];
    } else geometry.setIndex(this.order);
    geometry.computeBoundingSphere();
    this.vertices = [];
    this.colors = [];
    this.order = [];
    this.normals = [];
    return geometry;
  }
}
