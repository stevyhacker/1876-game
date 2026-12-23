import { BufferAttribute, BufferGeometry, Mesh, Object3D, type Material } from 'three';

export type V = [number, number, number];
export const TAU = Math.PI * 2,
  pi = Math.PI;
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
export function seed(n: number) {
  let v = n | 0;
  return () => {
    v = (Math.imul(v, 1664525) + 1013904223) | 0;
    return (v >>> 0) / 4294967296;
  };
}
export const choose = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
export const rgb = (a: number, b: number, t: number) => {
  const s = clamp(t),
    f = (n: number) => Math.round(mix((a >> n) & 255, (b >> n) & 255, s)) << n;
  return f(16) | f(8) | f(0);
};
export const tint = (col: number, amount: number) =>
  rgb(col, amount < 0 ? 0x0c2025 : 0xffebae, Math.abs(amount));
export const delta = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: V): V => {
  const d = Math.hypot(...a) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};
export const add = (a: V, b: V, s = 1): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const palette = {
  ink: 0x132329,
  pine: 0x224237,
  pineGold: 0x738137,
  bark: 0x613922,
  wood: 0xad622e,
  cut: 0xecad56,
  slate: 0x525452,
  stone: 0xc5ad84,
  cream: 0xffe2a0,
  bone: 0xfff8d2,
  red: 0xb72a16,
  gold: 0xffbf44,
  blue: 0x1b4650,
  smoke: 0xf2dfb2,
};
export const P = palette;
// A brush can stamp many surfaces into the same mesh. A single byte tells the
// material how to catch light, without adding draw calls or changing pigment.
export const Finish = {
  plain: 0,
  limestone: 1,
  plank: 2,
  post: 3,
  crossbeam: 4,
  tile: 5,
  iron: 6,
  lamp: 7,
  needles: 8,
  fleece: 9,
  embers: 10,
  karst: 11,
} as const;
type Surface = (typeof Finish)[keyof typeof Finish];
export type Ring = [number, number, number?, number?, number?, number?]; // y, rx, rz, cx, cz, phase
// A single indexed draw per sketch. Pigments are authored in display space, including the
// hand-picked shadows and highlights. A zero normal asks the shader for a hard face.
// Soft volumes use three extra bytes per vertex. Indexed wisps and wool share their vertices.
export class Brush {
  finish: Surface = Finish.plain;
  private pos: number[] = [];
  private color: number[] = [];
  private finishes: number[] = [];
  private normal: number[] = [];
  private faces: number[] = [];
  get triangles() {
    return this.faces.length / 3;
  }
  private vertex(p: V, c: number, n?: V) {
    this.finishes.push(this.finish);
    if (n) this.normal.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127));
    else this.normal.push(0, 0, 0);
    this.color.push((c >> 16) & 255, (c >> 8) & 255, c & 255);
    this.pos.push(...p);
    return this.pos.length / 3 - 1;
  }
  tri(a: V, b: V, c: V, col: number, c2 = col, c3 = col) {
    this.faces.push(this.vertex(a, col), this.vertex(b, c2), this.vertex(c, c3));
  }
  quad(a: V, b: V, c: V, d: V, col: number, c2 = col, c3 = col, c4 = col) {
    const i = this.vertex(a, col);
    this.vertex(b, c2);
    this.vertex(c, c3);
    this.vertex(d, c4);
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Boxes are centered on all three axes. The two pairs of walls have independent pigments.
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    ry = 0,
    cap = col,
    side = col,
  ) {
    const co = Math.cos(ry),
      si = Math.sin(ry);
    const at = (a: number, b: number, c: number): V => [
      x + (a * w * co + c * d * si) * 0.5,
      y + b * h * 0.5,
      z + (c * d * co - a * w * si) * 0.5,
    ];
    // Catch a narrow strip of daylight on the arrises of the large timbers, stonework
    // and plaster. Keep the tiny joinery and the hundreds of distant fence rails cheap.
    const edge = Math.min(w, h, d);
    if (edge >= 0.102 && Math.max(w, h, d) > 0.29) {
      const bevel = Math.min(0.039, edge * 0.16);
      const u = 1 - (2 * bevel) / w,
        v = 1 - (2 * bevel) / h,
        t = 1 - (2 * bevel) / d;
      const loop = (y: number): V[] => [
        at(-u, y, 1),
        at(u, y, 1),
        at(1, y, t),
        at(1, y, -t),
        at(u, y, -1),
        at(-u, y, -1),
        at(-1, y, -t),
        at(-1, y, t),
      ];
      const low = loop(-v),
        top = loop(v);
      const corner = rgb(side, col, 0.55);
      this.join(low, top, (i) => (i % 2 ? corner : i % 4 === 0 ? col : side));
      for (const high of [false, true]) {
        const y = high ? 1 : -1,
          ring = high ? top : low,
          flat = high ? cap : side;
        const inner = [at(-u, y, t), at(u, y, t), at(u, y, -t), at(-u, y, -t)];
        this.quad(inner[0], inner[1], inner[2], inner[3], flat);
        for (let j = 0; j < 4; j++) {
          const p = (j + 1) % 4,
            c = rgb(flat, j % 2 ? side : col, 0.4);
          this.quad(ring[2 * j], ring[2 * j + 1], inner[p], inner[j], c, c, flat, flat);
          this.tri(ring[2 * j + 1], ring[2 * p], inner[p], c, c, flat);
        }
      }
      return;
    }
    const a = at(-1, -1, -1),
      b = at(1, -1, -1),
      c = at(1, -1, 1),
      e = at(-1, -1, 1);
    const f = at(-1, 1, -1),
      g = at(1, 1, -1),
      j = at(1, 1, 1),
      k = at(-1, 1, 1);
    this.quad(e, c, j, k, col);
    this.quad(b, a, f, g, col);
    this.quad(a, e, k, f, side);
    this.quad(c, b, g, j, side);
    this.quad(f, k, j, g, cap);
    this.quad(a, b, c, e, side);
  }
  rod(a: V, b: V, r: number, end: number, col: number, n = 6, cap = col, phase = 0) {
    const dir = unit(delta(b, a));
    const u = unit(cross(dir, Math.abs(dir[2]) > 0.96 ? [1, 0, 0] : [0, 0, 1]));
    const v = cross(dir, u);
    const rad = (i: number): V => {
      const angle = (i / n + phase) * TAU;
      return add(
        [u[0] * Math.cos(angle), u[1] * Math.cos(angle), u[2] * Math.cos(angle)],
        v,
        Math.sin(angle),
      );
    };
    const slope = (r - end) / (Math.hypot(...delta(b, a)) || 1),
      base = this.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const p = rad(i),
        side = unit(add(p, dir, slope));
      this.vertex(add(a, p, r), col, side);
      this.vertex(add(b, p, end), col, side);
    }
    for (let i = 0; i < n; i++) {
      const p = base + 2 * i,
        q = base + 2 * ((i + 1) % n);
      if (r > 0) this.faces.push(p, q, p + 1);
      if (end > 0) this.faces.push(p + 1, q, q + 1);
    }
    if (r > 0)
      this.cap(
        Array.from({ length: n }, (_, i) => add(a, rad(i), r)),
        col,
      );
    if (end > 0)
      this.cap(
        Array.from({ length: n }, (_, i) => add(b, rad(i), end)),
        cap,
      );
  }
  line(points: V[], width: number, col: number, n = 6) {
    for (let i = 1; i < points.length; i++) this.rod(points[i - 1], points[i], width, width, col, n);
  }
  ring(y: number, w: number, d = w, x = 0, z = 0, phase = 0, n = 10): V[] {
    return Array.from({ length: n }, (_, i) => [
      x + w * Math.sin((i / n + phase) * TAU),
      y,
      z + d * Math.cos((i / n + phase) * TAU),
    ]);
  }
  join(a: V[], b: V[], col: number | ((i: number) => number), to?: number) {
    const n = a.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        c = typeof col === 'number' ? col : col(i);
      this.quad(a[i], a[j], b[j], b[i], c, c, to ?? c, to ?? c);
    }
  }
  cap(r: V[], col: number) {
    for (let i = 2; i < r.length; i++) this.tri(r[0], r[i - 1], r[i], col);
  }
  // Closed horizontal sections. Share normals across colour seams, even when the
  // surface is offset, tilted or pleated. Do not smooth the top and bottom caps.
  surface(rings: V[][], dye: (band: number, i: number, upper: boolean) => number) {
    const n = rings[0].length;
    const normals = rings.map((row, j) =>
      row.map((_, i) => {
        const across = delta(row[(i + 1) % n], row[(i + n - 1) % n]);
        const up = delta(rings[Math.min(rings.length - 1, j + 1)][i], rings[Math.max(0, j - 1)][i]);
        return unit(cross(across, up));
      }),
    );
    for (let j = 1; j < rings.length; j++) {
      const base = this.pos.length / 3;
      for (let i = 0; i < n; i++) {
        this.vertex(rings[j - 1][i], dye(j - 1, i, false), normals[j - 1][i]);
        this.vertex(rings[j][i], dye(j - 1, i, true), normals[j][i]);
        const k = base + 2 * i,
          l = base + 2 * ((i + 1) % n);
        this.faces.push(k, l, l + 1, k, l + 1, k + 1);
      }
    }
  }
  lathe(rings: Ring[], cols: number | number[], n = 10, facets = 0) {
    const a = rings.map((r) => this.ring(r[0], r[1], r[2], r[3], r[4], r[5], n));
    const c = (i: number) => (typeof cols === 'number' ? cols : cols[Math.min(i, cols.length - 1)]);
    this.surface(a, (i, j) => (facets ? tint(c(i), facets * (((j * 17) % 5) / 4 - 0.45)) : c(i)));
    this.cap(a[0], c(0));
    this.cap(a[a.length - 1], c(a.length - 1));
  }
  oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    col: number,
    n = 7,
    rows = 4,
    jitter = 0,
    rand = seed(22),
  ) {
    const base = this.pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const a = (pi * j) / rows,
        rad = Math.sin(a);
      const ring = this.ring(y - ry * Math.cos(a), rx * rad, rz * rad, x, z, ((j % 2) * 0.32) / n, n);
      if (jitter && j && j < rows)
        for (const p of ring) {
          p[0] += jitter * (rand() - 0.5) * rx;
          p[1] += jitter * (rand() - 0.5) * ry;
          p[2] += jitter * (rand() - 0.5) * rz;
        }
      for (let i = 0; i < n; i++) {
        const point = ring[i];
        this.vertex(
          point,
          col,
          unit([
            (point[0] - x) / (rx * rx || 1),
            (point[1] - y) / (ry * ry || 1),
            (point[2] - z) / (rz * rz || 1),
          ]),
        );
        if (j === 0) continue;
        const k = base + (j - 1) * n + i,
          q = base + (j - 1) * n + ((i + 1) % n);
        if (j > 1) this.faces.push(k, q, k + n);
        if (j < rows) this.faces.push(q + n, k + n, q);
      }
    }
  }
  // Author in local coordinates, then stamp with a rigid transform into the same draw.
  stamp(other: Brush, x: number, y: number, z: number, yaw = 0, s = 1) {
    const co = Math.cos(yaw) * s,
      si = Math.sin(yaw) * s,
      start = this.pos.length / 3;
    for (let i = 0; i < other.pos.length; i += 3) {
      const a = other.pos[i],
        b = other.pos[i + 1],
        d = other.pos[i + 2];
      this.pos.push(x + a * co + d * si, y + b * s, z + d * co - a * si);
      const nx = other.normal[i],
        nz = other.normal[i + 2];
      this.normal.push(
        Math.round((nx * co + nz * si) / (s || 1)),
        other.normal[i + 1],
        Math.round((nz * co - nx * si) / (s || 1)),
      );
      this.color.push(other.color[i], other.color[i + 1], other.color[i + 2]);
      this.finishes.push(other.finishes[i / 3]);
    }
    for (const v of other.faces) this.faces.push(v + start);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('pigment', new BufferAttribute(new Uint8Array(this.color), 3, true));
    g.setAttribute('finishId', new BufferAttribute(new Uint8Array(this.finishes), 1));
    g.setAttribute('normal', new BufferAttribute(new Int8Array(this.normal), 3, true));
    g.setIndex(this.faces);
    g.computeBoundingSphere();
    return g;
  }
  mesh(parent: Object3D, mat: Material, x = 0, y = 0, z = 0, yaw = 0, s = 1) {
    const m = new Mesh(this.geometry(), mat);
    parent.add(m);
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.scale.setScalar(s);
    return m;
  }
}
export const group = (parent: Object3D, x = 0, y = 0, z = 0, yaw = 0, s = 1) => {
  const o = new Object3D();
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  o.scale.setScalar(s);
  parent.add(o);
  return o;
};
export function disposeTree(parent: Object3D) {
  parent.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      if ('dispose' in o && typeof o.dispose === 'function') o.dispose();
    }
  });
  parent.clear();
}
