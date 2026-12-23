import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Matrix4,
} from 'three';
import { sabreTip } from './sabre.ts';
import { clamp, lerp } from '../../../src/math.ts';

type Edge = { t: number; tip: Vector3; grip: Vector3; energy: number };
const capacity = 12288;
const attr = (n: number) =>
  new Float32BufferAttribute(new Float32Array(capacity * n), n).setUsage(DynamicDrawUsage);

// A depth-tested silk ribbon swept by the actual steel. It lives in world space,
// so the stroke doesn't stick to the moving camera or shine through a wall.
export class Trails {
  private vertices = attr(3);
  private dye = attr(4);
  private paths = new WeakMap<object, Edge[]>();
  private count = 0;
  readonly mesh = new Mesh(
    new BufferGeometry(),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `
      attribute vec4 dye;
      varying vec4 shade;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        shade = dye;
      }`,
      fragmentShader: `
      varying vec4 shade;
      void main(){
        gl_FragColor = shade;
      }`,
    }),
  );
  constructor() {
    this.mesh.geometry.setAttribute('position', this.vertices);
    this.mesh.geometry.setAttribute('dye', this.dye);
    this.mesh.material.forceSinglePass = true;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  clear() {
    this.count = 0;
  }
  finish() {
    this.mesh.visible = this.count > 0;
    if (!this.count) return;
    for (const attr of [this.vertices, this.dye]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.count * attr.itemSize);
      attr.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, this.count);
  }
  record(key: object, mat: Matrix4, now: number, energy: number, hero: boolean, friendly: boolean) {
    let path = this.paths.get(key);
    if (!path) {
      if (!energy) return;
      this.paths.set(key, (path = []));
    }
    const life = hero ? 0.115 : 0.078;
    while (path.length && (now - path[0].t >= life || path[0].t > now)) path.shift();
    const previous = path[path.length - 1];
    if (energy > 0.01 && previous?.t !== now) {
      const tip = new Vector3(...sabreTip).applyMatrix4(mat);
      if (previous && (now - previous.t > 0.071 || previous.tip.distanceToSquared(tip) > 102 ** 2))
        path.length = 0;
      const grip = new Vector3(0, 5, 0).applyMatrix4(mat);
      if (previous && path.length) {
        // Interpolate the rotating blade about a travelling hand. A straight
        // chord would clip the outer edge into a polygon on a fast cut.
        const a = previous.tip.clone().sub(previous.grip),
          b = tip.clone().sub(grip);
        const arc = a.angleTo(b);
        const segments = Math.min(6, Math.ceil(arc / 0.29));
        if (segments > 1 && arc < Math.PI - 0.04) {
          const s = 1 / Math.sin(arc);
          for (let i = 1; i < segments; i++) {
            const u = i / segments;
            const palm = previous.grip.clone().lerp(grip, u);
            const edge = palm
              .clone()
              .addScaledVector(a, Math.sin(arc * (1 - u)) * s)
              .addScaledVector(b, Math.sin(arc * u) * s);
            path.push({
              t: lerp(previous.t, now, u),
              tip: edge,
              grip: palm,
              energy: lerp(previous.energy, energy, u),
            });
          }
        }
      }
      path.push({ t: now, tip, grip, energy });
    }
    if (path.length < 2) return;
    const alpha = hero ? 0.92 : 0.6;
    const vertex = (p: Edge, band: number) => {
      const fade = clamp(1 - (now - p.t) / life);
      const width = band === 2 ? 0 : (band === 1 ? 0.077 : 0.88) * (0.3 + fade * 0.7);
      const { tip, grip } = p;
      this.vertices.setXYZ(
        this.count,
        lerp(tip.x, grip.x, width),
        lerp(tip.y, grip.y, width),
        lerp(tip.z, grip.z, width),
      );
      this.dye.setXYZW(
        this.count++,
        1,
        band === 2 ? 1 : friendly ? 0.72 : 0.38,
        band === 2 ? 0.82 : friendly ? 0.24 : 0.14,
        fade * fade * alpha * p.energy * (band === 2 ? 1 : band === 1 ? 0.64 : 0),
      );
    };
    for (let i = 1; i < path.length && this.count + 12 <= capacity; i++) {
      const p = path[i - 1],
        q = path[i];
      for (let j = 0; j < 2; j++) {
        vertex(p, j);
        vertex(q, j);
        vertex(p, j + 1);
        vertex(p, j + 1);
        vertex(q, j);
        vertex(q, j + 1);
      }
    }
  }
}
