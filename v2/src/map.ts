import { clamp } from '../../src/math.ts';
import { HEIGHT, pt, WIDTH } from './field.ts';
import type { Point } from './field.ts';

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
  world?: { width: number; height: number };
}
// Only the ground is reprojected. Faces, trees, flags and towers remain
// upright, while an order always lands on the same measured stretch of road.
export class Atlas {
  width: number;
  height: number;
  portrait: boolean;
  left: number;
  top: number;
  sx: number;
  sy: number;
  u: number;
  constructor(w: number, h: number, inset: Insets) {
    this.width = w;
    this.height = h;
    const portrait = (this.portrait = w / h < 0.91);
    const pad = portrait ? clamp(w * 0.025, 7, 24) : clamp(w * 0.036, 18, 86);
    this.left = inset.left + pad;
    this.top = inset.top + (portrait ? clamp(h * 0.04, 22, 46) : -Math.min(12, h * 0.022));
    const bottom = inset.bottom + (portrait ? clamp(h * 0.029, 14, 36) : 0);
    const { width, height } = inset.world ?? { width: WIDTH, height: HEIGHT };
    this.sx = Math.max(0.1, (w - inset.left - inset.right - 2 * pad) / (portrait ? height : width));
    this.sy = Math.max(0.1, (h - this.top - bottom) / (portrait ? width : height));
    this.u = clamp(Math.sqrt(this.sx * this.sy), 0.49, Math.min(this.sx, this.sy) * 1.31 + 0.06);
  }
  screen(p: Point) {
    return pt(this.left + this.sx * (this.portrait ? p.y : p.x), this.top + this.sy * (this.portrait ? p.x : p.y));
  }
  world(p: Point) {
    const x = (p.x - this.left) / this.sx,
      y = (p.y - this.top) / this.sy;
    return this.portrait ? pt(y, x) : pt(x, y);
  }
  facing(p: { faceX: number; faceY: number }) {
    const dx = this.portrait ? p.faceY : p.faceX,
      dy = this.portrait ? p.faceX : p.faceY;
    return Math.abs(dx) > 0.13 ? Math.sign(dx) : Math.sign(dy) || 1;
  }
  get touch() {
    return Math.max(43, 58 * this.u);
  }
}
