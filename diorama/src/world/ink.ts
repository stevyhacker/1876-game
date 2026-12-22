import { turn, clamp } from './carve.ts';
import type { World } from './stage.ts';
export type Point = { x: number; y: number };
export const gold = '#ffda72',
  aqua = '#92f3ff',
  danger = '#ff6541',
  ink = '#14121d';
export function path(c: CanvasRenderingContext2D, d: string, fill: string, outline?: string, w = 2) {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = w;
    c.stroke(p);
  }
}
export class Ink {
  readonly c: CanvasRenderingContext2D;
  readonly v: World;
  constructor(canvas: HTMLCanvasElement, v: World) {
    this.v = v;
    this.c = canvas.getContext('2d')!;
    this.resize();
  }
  resize() {
    const { v, c } = this;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4800000 / (v.w * v.h)));
    c.canvas.width = Math.round(v.w * ratio);
    c.canvas.height = Math.round(v.h * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  reset() {
    this.c.clearRect(0, 0, this.v.w, this.v.h);
  }
  at(q: Point, h = 0) {
    return this.v.xy(q.x, this.v.groundY(q.x, q.y) + h, q.y);
  }
  line(a: Point, b: Point, color: string, width: number) {
    const { c } = this;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    this.stroke(color, width);
  }
  stroke(color: string, width: number) {
    this.c.strokeStyle = color;
    this.c.lineWidth = width;
    this.c.stroke();
  }
  spot(x: number, y: number, r: number, color: string) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fillStyle = color;
    c.fill();
  }
  ring(x: number, y: number, r: number, color: string, width: number, t = 1) {
    if (t <= 0) return;
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + turn * clamp(t));
    this.stroke(color, width);
  }
  // Ground rings follow the relief along the entire path, including on slopes.
  circle(
    p: Point,
    r: number,
    color: string,
    width: number,
    fraction = 1,
    fill = '',
    start = -Math.PI / 2,
    altitude = 2,
  ) {
    if (fraction <= 0) return;
    const { c, v } = this;
    const y = v.groundY(p.x, p.y);
    if (!v.visible(p.x, y, p.y, r + altitude + 4)) return;
    c.beginPath();
    const n = Math.max(6, Math.ceil(clamp(r, 26, 84) * fraction));
    for (let j = 0; j <= n; j++) {
      const t = start + (j / n) * turn * fraction,
        x = p.x + r * Math.cos(t),
        z = p.y + r * Math.sin(t);
      const a = v.xy(x, v.groundY(x, z) + altitude, z);
      c.lineTo(a.x, a.y);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (width) this.stroke(color, width);
  }
  aimed(p: Point, r: number, color: string, fill: string, a: number, arc: number) {
    const { c, v } = this;
    const b = this.at(p, 3);
    c.beginPath();
    c.moveTo(b.x, b.y);
    for (let j = 0; j <= 14; j++) {
      const t = a + (j / 14 - 0.5) * arc,
        x = p.x + r * Math.cos(t),
        z = p.y + r * Math.sin(t);
      const q = v.xy(x, v.groundY(x, z) + 3, z);
      c.lineTo(q.x, q.y);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    this.stroke(color, 1.7);
  }
  meter(x: number, y: number, length: number, scale: number, color: string, height = 4) {
    const c = this.c;
    c.fillStyle = '#0e101bdd';
    c.fillRect(x - length / 2 - 1.4, y - 1.4, length + 2.8, height + 2.8);
    c.fillStyle = color;
    c.fillRect(x - length / 2, y, length * clamp(scale), height);
    c.fillStyle = '#ffffff50';
    c.fillRect(x - length / 2, y, length * clamp(scale), height * 0.24);
  }
  trail(points: Point[], offset: number, color: string, width: number) {
    const { c } = this;
    c.beginPath();
    for (const p of points) {
      const q = this.at(p, offset);
      c.lineTo(q.x, q.y);
    }
    this.stroke(color, width);
  }
  prompt(p: Point, h: number, tone: string, draw: (c: CanvasRenderingContext2D) => void, pulse = 0) {
    const { c } = this;
    const { x, y } = this.at(p, h);
    c.save();
    c.translate(x, y - pulse);
    c.shadowColor = '#160e14c9';
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    path(c, 'M0 -16Q14 -16 14 -3Q14 6 0 19Q-14 6 -14 -3Q-14 -16 0 -16Z', '#201f2c', tone, 1.54);
    c.shadowColor = 'transparent';
    c.translate(0, -2);
    draw(c);
    c.restore();
  }
  // Weather is anchored to the camera, leaving every hazard silhouette legible.
  weather(climate: string, t: number, low = false) {
    const {
      c,
      v: { w, h },
    } = this;
    const rain = climate === 'rain',
      snow = climate === 'snow',
      wind = climate === 'wind',
      mist = climate === 'mist';
    if (!rain && !snow && !wind && !mist) return;
    const speed = low ? 0 : t,
      area = clamp((w * h) / 1000000, 0.31, 1.83);
    const n = Math.floor((rain ? 490 : snow ? 246 : wind ? 51 : 22) * area);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const d = 0.5 + ((i * 0.1617) % 1);
      const x =
        ((i * 331.8 + Math.sin(i * 743) * 99 + (rain ? 227 : snow ? 42 : wind ? 120 : 18) * d * speed + 140) %
          (w + 24)) -
        12;
      const y = ((i * 193.131 + (rain ? 872 : snow ? 47 : wind ? 16 : 6) * d * speed + 58) % (h + 36)) - 18;
      if (rain) {
        c.moveTo(x, y);
        c.lineTo(x + 3.71 * d, y + 14.8 * d);
      } else if (wind) {
        c.save();
        c.translate(x, y + Math.sin(i + speed * 3) * 16);
        c.rotate(i + speed * 3);
        c.fillStyle = i % 3 ? '#dfab49c4' : '#b862288c';
        c.fillRect(-3 * d, -d, 5 * d, 2 * d);
        c.restore();
      } else {
        this.spot(
          x + 13 * Math.sin(i + speed * 1.48),
          y,
          d * (snow ? 2.14 : 1.14),
          snow ? '#fffef5ae' : '#f3ce8b9d',
        );
      }
    }
    if (rain) this.stroke('#c2e9ff5e', 1.07);
  }
}
