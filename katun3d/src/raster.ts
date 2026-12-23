import {
  ShaderMaterial,
  Frustum,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Vector3,
} from 'three';
import { clamp, Finish, seed } from './geometry.ts';
import type { GroundWash } from './surfaces.ts';

// Same camera, meshes, articulated rigs and depth test on machines where the
// browser denies a GL context. A painter's sort would fail at the river and
// behind the cottage walls. Draw into a bounded depth buffer instead.
export class Raster {
  private pen: CanvasRenderingContext2D;
  private frame!: ImageData;
  private w = 0;
  private h = 0;
  private shade!: Uint32Array;
  private depth!: Float32Array;
  private base!: Uint32Array;
  private baseDepth!: Float32Array;
  private baseKey = '';
  private salt = Float32Array.from({ length: 32768 }, seed(614));
  private screen = new Matrix4();
  private projection = new Matrix4();
  private bounds = new Frustum();
  private transform = new Matrix4();
  private instance = new Matrix4();
  private vertices = new Float32Array(0);
  private outside = new Uint8Array(0);
  private sun = new Vector3();
  private cam!: PerspectiveCamera;
  private cloud = 0;
  private fog = 0.004;
  private fogStart = 17;
  private near = 0.09;
  private ground: GroundWash;
  constructor(canvas: HTMLCanvasElement, ground: GroundWash) {
    this.ground = ground;
    this.pen = canvas.getContext('2d', { alpha: false })!;
  }
  size(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.pen.canvas.width = w;
    this.pen.canvas.height = h;
    this.frame = this.pen.createImageData(w, h);
    this.shade = new Uint32Array(w * h);
    this.depth = new Float32Array(w * h);
    this.base = new Uint32Array(w * h);
    this.baseDepth = new Float32Array(w * h);
    this.baseKey = '';
  }
  private sky(direction: Vector3, radius: number) {
    const v = direction.clone().applyQuaternion(this.cam.quaternion.clone().invert());
    const proj = this.cam.projectionMatrix.elements,
      rot = this.cam.matrixWorld.elements;
    const dx = 2 / (proj[0] * this.w),
      a = -1 / proj[0],
      b = 1 / proj[5];
    const light = 1 - 0.5 * radius * radius;
    for (let y = 0; y < this.h; y++) {
      const yy = b * (1 - (2 * y) / this.h);
      for (let x = 0; x < this.w; x++) {
        const xx = a + dx * x,
          inv = 1 / Math.sqrt(1 + xx * xx + yy * yy),
          horizon = clamp((rot[1] * xx + rot[5] * yy - rot[9]) * inv);
        const dot = (v.x * xx + v.y * yy - v.z) * inv;
        const n = this.salt[(y * 13 + Math.floor(x / 35)) & 32767] - 0.5;
        const tone = clamp(horizon * 2.53);
        const amber = Math.max(0, dot) ** 12;
        const gray = this.cloud;
        const r = 208 - 146 * tone + 86 * amber + gray * 53 + n * 4,
          g = 234 - 48 * tone + 17 * amber + n * 3,
          blue = 230 + 11 * tone - amber * 29 - gray * 9;
        this.shade[y * this.w + x] =
          dot > light && gray < 0.66
            ? 0xffc9f9ff
            : 0xff000000 | Math.min(255, r) | (Math.min(255, g) << 8) | (blue << 16);
      }
    }
  }
  // The screen-space reciprocal depth is linear across a perspective triangle.
  private triangle(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    c: number,
  ) {
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(this.w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(this.h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (x0 > x1 || y0 > y1) return;
    const ex = bx - ax,
      ey = by - ay,
      fx = cx - ax,
      fy = cy - ay;
    const area = ex * fy - ey * fx;
    if (Math.abs(area) < 0.027) return;
    const au = fy / area,
      av = -ey / area,
      bu = -fx / area,
      bv = ex / area;
    const zi = bz - az,
      zj = cz - az;
    for (let y = y0; y <= y1; ++y) {
      let u = (x0 + 0.5 - ax) * au + (y + 0.5 - ay) * bu,
        v = (x0 + 0.5 - ax) * av + (y + 0.5 - ay) * bv;
      for (let i = y * this.w + x0, end = y * this.w + x1; i <= end; ++i, u += au, v += av) {
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const z = az + u * zi + v * zj;
        if (z <= this.depth[i]) continue;
        this.depth[i] = z;
        this.shade[i] = c;
      }
    }
  }
  private clipped(i: number, j: number, k: number, color: number) {
    const v = this.vertices,
      pts: number[][] = [];
    for (const [a, b] of [
      [i, j],
      [j, k],
      [k, i],
    ]) {
      const za = v[a + 2],
        zb = v[b + 2];
      if (za >= this.near) pts.push([v[a] / za, v[a + 1] / za, 1 / za]);
      if (za >= this.near !== zb >= this.near) {
        const f = (this.near - za) / (zb - za);
        pts.push([
          (v[a] + (v[b] - v[a]) * f) / this.near,
          (v[a + 1] + (v[b + 1] - v[a + 1]) * f) / this.near,
          1 / this.near,
        ]);
      }
    }
    for (let n = 2; n < pts.length; n++) {
      const a = pts[0],
        b = pts[n - 1],
        d = pts[n];
      this.triangle(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], color);
    }
  }
  // The GPU uses a transparent rim on each puff. Integrate the soft density
  // directly in screen space here to avoid opaque facets in chimney smoke.
  private smoke(world: Matrix4, radius: number) {
    const v = this.screen.multiplyMatrices(this.projection, world).elements;
    if (v[15] <= this.near) return;
    const depth = 1 / v[15];
    const cx = (1 + v[12] * depth) * this.w * 0.5;
    const cy = (1 - v[13] * depth) * this.h * 0.5;
    const r =
      this.h * 0.5 * this.cam.projectionMatrix.elements[5] * world.getMaxScaleOnAxis() * radius * depth;
    if (r < 0.5) return;
    const left = Math.max(0, Math.floor(cx - r)),
      right = Math.min(this.w, Math.ceil(cx + r));
    for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(this.h, cy + r); y++) {
      const dy = ((y + 0.5 - cy) / r) ** 2;
      for (let x = left; x < right; x++) {
        const i = y * this.w + x;
        if (depth < this.depth[i]) continue;
        const density = 1 - dy - ((x + 0.5 - cx) / r) ** 2;
        if (density <= 0) continue;
        const a = 0.52 * density * density,
          b = 1 - a,
          rgb = this.shade[i];
        this.shade[i] =
          0xff000000 |
          ((rgb & 255) * b + 232 * a) |
          ((((rgb >> 8) & 255) * b + 229 * a) << 8) |
          ((((rgb >> 16) & 255) * b + 216 * a) << 16);
      }
    }
  }
  private model(m: Mesh, world: Matrix4) {
    const geo = m.geometry,
      index = geo.index?.array,
      pos = geo.attributes.position.array,
      color = geo.attributes.pigment?.array;
    if (!index || !color) return;
    const defines = m.material instanceof ShaderMaterial ? m.material.defines : {};
    if (defines.SMOKE && geo.boundingSphere) return this.smoke(world, geo.boundingSphere.radius);
    const matrix = this.screen.multiplyMatrices(this.projection, world).elements;
    if (this.vertices.length < pos.length) {
      this.vertices = new Float32Array(pos.length);
      this.outside = new Uint8Array(pos.length);
    }
    const v = this.vertices,
      skip = this.outside,
      w = this.w * 0.5,
      h = this.h * 0.5;
    // Keep homogeneous screen coordinates until after near-plane clipping.
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2];
      const px = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
      const py = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
      const d = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
      v[i] = (px + d) * w;
      v[i + 1] = (d - py) * h;
      v[i + 2] = d;
      skip[i] =
        (d < this.near ? 16 : 0) |
        (px < -d ? 1 : 0) |
        (px > d ? 2 : 0) |
        (py < -d ? 4 : 0) |
        (py > d ? 8 : 0);
    }
    const a = world.elements,
      cam = this.cam.position,
      light = this.sun;
    const flat = defines.FLAT,
      earth = defines.EARTH;
    const finish = geo.attributes.finishId?.array;
    const gray = this.cloud;
    for (let n = 0; n < index.length; n += 3) {
      const i = index[n] * 3,
        j = index[n + 1] * 3,
        k = index[n + 2] * 3;
      if (skip[i] & skip[j] & skip[k]) continue;
      const z1 = v[i + 2],
        z2 = v[j + 2],
        z3 = v[k + 2],
        p = 1 / z1,
        q = 1 / z2,
        r = 1 / z3;
      const ax = v[i] * p,
        ay = v[i + 1] * p,
        bx = v[j] * q,
        by = v[j + 1] * q,
        cx = v[k] * r,
        cy = v[k + 1] * r;
      const cut = (skip[i] | skip[j] | skip[k]) & 16;
      if (!cut && Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) < 0.22) continue;
      const ex = pos[j] - pos[i],
        ey = pos[j + 1] - pos[i + 1],
        ez = pos[j + 2] - pos[i + 2];
      const fx = pos[k] - pos[i],
        fy = pos[k + 1] - pos[i + 1],
        fz = pos[k + 2] - pos[i + 2];
      const nx = ey * fz - ez * fy,
        ny = ez * fx - ex * fz,
        nz = ex * fy - ey * fx;
      const x = a[0] * nx + a[4] * ny + a[8] * nz,
        y = a[1] * nx + a[5] * ny + a[9] * nz,
        z = a[2] * nx + a[6] * ny + a[10] * nz;
      const wx = a[0] * pos[i] + a[4] * pos[i + 1] + a[8] * pos[i + 2] + a[12];
      const wy = a[1] * pos[i] + a[5] * pos[i + 1] + a[9] * pos[i + 2] + a[13];
      const wz = a[2] * pos[i] + a[6] * pos[i + 1] + a[10] * pos[i + 2] + a[14];
      const inv =
        ((cam.x - wx) * x + (cam.y - wy) * y + (cam.z - wz) * z > 0 ? 1 : -1) /
        Math.sqrt(x * x + y * y + z * z + 1e-16);
      const dot = (x * light.x + y * light.y + z * light.z) * inv;
      const day = clamp(0.17 + dot) * (1 - gray * 0.53);
      const surface = finish?.[index[n]];
      const glow = surface === Finish.lamp || surface === Finish.embers;
      let sun = glow ? 1.26 : flat ? 1 : 0.57 + 0.557 * day + 0.082 * inv * y;
      if (earth) {
        // Terrain vertices are already in world space.
        const u = (pos[i] + pos[j] + pos[k]) / 3;
        const v = (pos[i + 2] + pos[j + 2] + pos[k + 2]) / 3;
        sun *= 1 - 0.59 * this.ground.shadeAt(u, v);
      }
      const fog = clamp(((z1 + z2 + z3) / 3 - this.fogStart) * this.fog, 0, 0.679);
      const f = ((1 - fog) * sun) / 3;
      const red = (color[i] + color[j] + color[k]) * f * (1.02 - gray * 0.093) + fog * 181;
      const green = (color[i + 1] + color[j + 1] + color[k + 1]) * f + fog * 214 + (1 - day) * 6;
      const blue =
        (color[i + 2] + color[j + 2] + color[k + 2]) * f * (1.07 - day * 0.15) + fog * 239 + (1 - day) * 14;
      // Like the GPU colour buffer, alpha records which surfaces dim at dusk.
      const c =
        (glow ? 0 : 0xff000000) |
        Math.min(255, red) |
        (Math.min(255, green) << 8) |
        (Math.min(255, blue) << 16);
      if (cut) this.clipped(i, j, k, c);
      else this.triangle(ax, ay, p, bx, by, q, cx, cy, r, c);
    }
  }
  private render(parent: Object3D) {
    parent.updateMatrixWorld();
    parent.traverseVisible((m) => {
      if (!(m instanceof Mesh) || (m.frustumCulled && !this.bounds.intersectsObject(m))) return;
      // Outside the meadow the individual blades are much smaller than a
      // pixel on the software canvas. Group them by cell before culling.
      if (m.material instanceof ShaderMaterial && m.material.defines.LEAF) {
        const bounds = m.geometry.boundingSphere;
        if (bounds && bounds.center.distanceToSquared(this.cam.position) > 32 * 32) return;
      }
      if (m instanceof InstancedMesh)
        for (let j = 0; j < m.count; j++) {
          m.getMatrixAt(j, this.instance);
          this.model(m, this.transform.multiplyMatrices(m.matrixWorld, this.instance));
        }
      else this.model(m, m.matrixWorld);
    });
  }
  draw(
    cam: PerspectiveCamera,
    env: Object3D,
    props: Object3D,
    actors: Object3D,
    cast: Object3D,
    light: Vector3,
    direction: Vector3,
    radius: number,
    cloud: number,
    fog: number,
    planningOffset: number,
    refresh: boolean,
    dusk: number,
  ) {
    this.cam = cam;
    this.near = cam.near;
    this.sun.copy(light);
    this.cloud = cloud;
    this.fogStart = 17 + planningOffset;
    this.fog = fog * (planningOffset > 0 ? 0.68 : 1);
    this.projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.bounds.setFromProjectionMatrix(this.projection);
    const key = [
      ...this.projection.elements.map((n) => n.toFixed(5)),
      Math.round(cloud * 9),
      Math.round(this.fog * 500),
      this.fogStart.toFixed(2),
    ].join(',');
    if (refresh || key !== this.baseKey) {
      this.depth.fill(0);
      this.sky(direction, radius);
      this.render(env);
      this.render(props);
      this.base.set(this.shade);
      this.baseDepth.set(this.depth);
      this.baseKey = key;
    } else {
      this.shade.set(this.base);
      this.depth.set(this.baseDepth);
    }
    this.render(actors);
    this.render(cast);
    const data = this.frame.data,
      depth = this.depth,
      w = this.w;
    for (let i = 0; i < depth.length; i++) {
      const z = depth[i],
        c = this.shade[i],
        diff = Math.max(depth[i - 1] || 0, depth[i + 1] || 0, depth[i + w] || 0, depth[i - w] || 0);
      const edge = diff > z * 1.093 + 0.0008 ? 0.864 : 1;
      const n = (this.salt[i & 32767] - 0.5) * 3;
      const night = c >>> 24 ? dusk : 0;
      data[i * 4] = (c & 255) * edge * (1 - night * 0.55) + n;
      data[i * 4 + 1] = ((c >> 8) & 255) * edge * (1 - night * 0.438) + n;
      data[i * 4 + 2] = ((c >> 16) & 255) * edge * (1 - night * 0.24) + night * 20 + n;
      data[i * 4 + 3] = 255;
    }
    this.pen.putImageData(this.frame, 0, 0);
  }
}
