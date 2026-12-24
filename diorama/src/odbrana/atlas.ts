import { Atlas, type Insets } from '../../../v2/src/map.ts';
import { type Point } from '../../../v2/src/field.ts';
import { clamp, turn, type V } from '../world/carve.ts';
import type { World } from '../world/stage.ts';
import type { Ink } from '../world/ink.ts';

// Keep authored coordinates throughout the simulation. The map can be turned
// on a phone. Scale the depth once to compensate for orthographic foreshortening.
export class Valley extends Atlas {
  readonly v: World;
  readonly span: number;
  readonly depth: number;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly stretch = 1.553;
  private lens: number;
  private size: number;
  private center: number;
  private view: V = [0, 0, 0];
  constructor(v: World, w: number, h: number, inset: Insets, touch = false) {
    super(w, h, inset);
    this.v = v;
    const { width, height } = inset.world ?? { width: 1000, height: 600 };
    this.logicalWidth = width;
    this.logicalHeight = height;
    const rotate = (this.portrait = w / h < 0.936);
    this.span = rotate ? height : width;
    this.depth = (rotate ? width : height) * this.stretch;
    const compact = h < 540;
    const top = touch ? inset.top : compact ? 39 : rotate ? 52 : Math.max(49, h * 0.082),
      btm = touch ? inset.bottom : compact ? 49 : rotate ? 67 : Math.max(63, h * 0.108);
    const margin = rotate ? 0.032 : 0.047;
    const horizontal = (w * (1 - 2 * margin)) / this.span;
    const vertical = Math.max(h * 0.51, h - top - btm) / this.depth;
    this.lens = Math.asin(clamp(vertical / horizontal, 0.526, 0.666));
    this.size = Math.min(horizontal, vertical / Math.sin(this.lens));
    this.center = (top + h - btm) * 0.5;
    this.frame(1, 0, 0);
  }
  frame(mag: number, dx: number, dy: number) {
    this.u = this.sx = this.size * mag;
    this.sy = this.u * this.stretch * Math.sin(this.lens);
    this.view = [
      this.span * 0.5 + ((1 - mag) * this.width * 0.5 - dx) / this.u,
      4,
      this.depth * 0.5 + (this.height * 0.5 - this.center * mag - dy) / (Math.sin(this.lens) * this.u),
    ];
  }
  start(t: number, low: boolean) {
    this.v.start(t, ...this.view, this.u, this.lens, low);
  }
  ground(p: Point): Point {
    return { x: this.portrait ? p.y : p.x, y: this.stretch * (this.portrait ? p.x : p.y) };
  }
  game(x: number, z: number): Point {
    return this.portrait ? { x: z / this.stretch, y: x } : { x, y: z / this.stretch };
  }
  at(p: Point, raise = 0): V {
    const q = this.ground(p);
    return [q.x, this.v.groundY(q.x, q.y) + raise, q.y];
  }
  override screen(p: Point, h = 0) {
    return this.v.xy(...this.at(p, h));
  }
  override world(p: Point) {
    const q = this.v.pick(p.x, p.y);
    return this.game(q.x, q.y);
  }
  direction(dx: number, dy: number) {
    return this.portrait ? Math.atan2(dy, this.stretch * dx) : Math.atan2(dx, this.stretch * dy);
  }
  // Measure in game space first. The visible radius matches b.radius even
  // across the sloping ground, in portrait and at high magnification.
  circle(i: Ink, p: Point, r: number, color: string, w = 2, fill = '', dashes = false, ratio = 1) {
    const c = i.c,
      count = Math.max(18, Math.round(clamp(r, 32, 115) * ratio));
    c.save();
    c.beginPath();
    for (let j = 0; j <= count; j++) {
      const a = -Math.PI / 2 + ((turn * j) / count) * ratio;
      const q = this.screen({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) }, 1.9);
      if (!j) c.moveTo(q.x, q.y);
      else c.lineTo(q.x, q.y);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (dashes) c.setLineDash([6, 6]);
    i.stroke(color, clamp(this.u, 0.8, 1.45) * w);
    c.restore();
  }
}
