import { clamp } from '../../src/math.ts';
import { edge, type Point, type Run } from './field.ts';

export class Camera {
  w: number;
  h: number;
  scale: number;
  focus: number;
  depth: number;
  x = 0;
  y = 0;
  shakeX = 0;
  shakeY = 0;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.focus = h * 0.564;
    this.depth = h * 1.2;
    this.scale = Math.max(0.62, w / 1240, h / 965, Math.min(w / 515, h / 575));
  }
  follow(s: Run, dt: number, low: boolean) {
    const t = dt === 0 ? 1 : 1 - Math.exp(-dt * 9);
    const w = this.w / this.scale,
      h = this.h / this.scale;
    const tx = clamp(s.hero.x + clamp(s.hero.vx * 0.17, -43, 43), -edge.x + w * 0.271, edge.x - w * 0.271);
    const ty = clamp(s.hero.y + clamp(s.hero.vy * 0.15, -34, 34), -edge.y + h * 0.29, edge.y - h * 0.18);
    this.x += (tx - this.x) * t;
    this.y += (ty - this.y) * t;
    const shake = low ? 0 : Math.max(0, s.hit - 0.13) * 24;
    this.shakeX = shake * Math.sin(s.now * 88);
    this.shakeY = shake * Math.cos(s.now * 74);
  }
  point(x: number, y: number) {
    const d = (y - this.y) * this.scale * 0.677;
    const z = 1 / (1 - Math.min(0.94, d / this.depth));
    return {
      x: this.w * 0.5 + this.shakeX + (x - this.x) * this.scale * z,
      y: this.focus + this.shakeY + d * z,
      s: this.scale * z,
    };
  }
  locate(pos: Point) {
    return this.point(pos.x, pos.y);
  }
  // Closed inverse of the camera projection. Pointer input and the ground
  // sampler use the same transform, even when the camera leans into a dash.
  pick(u: number, v: number) {
    const z = Math.max(0.18, 1 + (v - this.focus - this.shakeY) / this.depth);
    return {
      x: this.x + (u - this.w * 0.5 - this.shakeX) / (z * this.scale),
      y: this.y + (v - this.focus - this.shakeY) / (0.677 * z * this.scale),
    };
  }
}
