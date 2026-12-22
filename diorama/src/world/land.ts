import { BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute } from 'three';
import { Carve, clamp, random, turn, stone, herbs, straw, heath, ground, tint } from './carve.ts';
import type { Height, World } from './stage.ts';
export type Point = { x: number; y: number };
export type Path = Point[];
export type Bounds = [number, number, number, number]; // left, back, width, depth
export type Dye = {
  field: number;
  grass: number;
  trail: number;
  loam: number;
  flagstone: number;
  accent: number;
};
export const meadow: Dye = {
  field: 0x75844b,
  grass: 0x9aae44,
  trail: 0xc59a68,
  loam: 0x685138,
  flagstone: 0xb1a68d,
  accent: 0xe9b545,
};
export const karst: Dye = {
  field: 0x647655,
  grass: 0x8f9e52,
  trail: 0xb09476,
  loam: 0x685341,
  flagstone: 0xbba988,
  accent: 0xeda845,
};
export const alpine: Dye = {
  field: 0x687b73,
  grass: 0x639081,
  trail: 0xa99076,
  loam: 0x5b473f,
  flagstone: 0x9f9992,
  accent: 0xc66f35,
};
export const frost: Dye = {
  field: 0xcbd2d7,
  grass: 0xaebcd6,
  trail: 0xb3a697,
  loam: 0x7d726b,
  flagstone: 0xafa69d,
  accent: 0x9e6028,
};
export const autumn: Dye = {
  field: 0x957832,
  grass: 0xc38837,
  trail: 0xc88f5c,
  loam: 0x735738,
  flagstone: 0xb8a286,
  accent: 0xf7c849,
};
const hex = (c: number) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
export const dist = (x: number, z: number, path: Path) => {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const dx = b.x - a.x,
      dz = b.y - a.y;
    const t = clamp(((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1));
    best = Math.min(best, (x - a.x - t * dx) ** 2 + (z - a.y - t * dz) ** 2);
  }
  return Math.sqrt(best);
};
export class Surface {
  readonly paper = document.createElement('canvas');
  readonly c = this.paper.getContext('2d', { alpha: false })!;
  readonly rand: () => number;
  readonly world: World;
  readonly dy: Dye;
  readonly bounds: Bounds;
  readonly y: Height;
  constructor(v: World, rect: Bounds, dy: Dye, seed: number, res = 2048) {
    this.world = v;
    this.bounds = rect;
    this.y = v.groundY;
    this.rand = random(seed);
    this.dy = dy;
    const [x, z, w, h] = rect;
    this.paper.width = res;
    this.paper.height = Math.round((h * res) / w);
    const c = this.c;
    c.scale(this.paper.width / w, this.paper.height / h);
    c.translate(-x, -z);
    c.fillStyle = hex(dy.field);
    c.fillRect(x, z, w, h);
  }
  // Large colour masses, then thousands of small directional strokes.
  meadow(density = 1) {
    const [x, z, w, h] = this.bounds,
      { c, rand: r, dy } = this;
    for (let i = 0; i < 1050 * density; i++) {
      const a = x + r() * w,
        b = z + r() * h,
        size = 29 + r() * 106;
      const col = tint(r() < 0.47 ? dy.grass : r() < 0.6 ? dy.loam : dy.field, 0.6 + r() * 0.68);
      c.fillStyle = hex(col);
      for (let j = 0; j < 8; j++) {
        const d = r() * size,
          t = r() * turn;
        c.globalAlpha = 0.037 + r() * 0.11;
        this.ellipse(
          a + Math.cos(t) * d,
          b + Math.sin(t) * d,
          (0.21 + r() * 0.52) * size,
          (0.16 + r() * 0.3) * size,
          t * 0.22,
        );
      }
    }
    for (let i = 0; i < 14500 * density; i++) {
      c.fillStyle = hex(tint(r() < 0.6 ? dy.grass : dy.field, 0.55 + r() * 0.94));
      c.globalAlpha = 0.12 + r() * 0.24;
      const a = x + r() * w,
        b = z + r() * h;
      this.ellipse(a, b, 1.4 + r() * 8, 1 + r() * 3, r() * 2 - 1);
    }
    c.globalAlpha = 1;
    return this;
  }
  ellipse(x: number, y: number, a: number, b = a, t = 0) {
    const c = this.c;
    c.beginPath();
    c.ellipse(x, y, a, b, t, 0, turn);
    c.fill();
  }
  shade(x: number, z: number, w: number, h = w, alpha = 0.74, col = 0x1e1414) {
    const c = this.c;
    c.save();
    c.translate(x, z);
    c.scale(w, h);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, hex(col));
    grad.addColorStop(0.44, hex(col) + 'b0');
    grad.addColorStop(1, hex(col) + '00');
    c.globalAlpha = alpha;
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  stroke(p: Path, width: number, col: number, alpha = 1) {
    const c = this.c;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.globalAlpha = alpha;
    c.strokeStyle = hex(col);
    c.lineWidth = width;
    c.beginPath();
    for (const k of p) c.lineTo(k.x, k.y);
    c.stroke();
    c.globalAlpha = 1;
  }
  road(p: Path, w: number, stoneRate = 0.25) {
    const { c, rand: r, dy } = this;
    this.stroke(p, w * 1.68, dy.loam, 0.16);
    this.stroke(p, w * 1.36, dy.trail, 0.23);
    this.stroke(p, w * 1.03, dy.loam, 0.47);
    this.stroke(p, w * 0.91, dy.trail, 0.82);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        l = Math.hypot(a.x - b.x, a.y - b.y);
      const t = Math.atan2(b.y - a.y, b.x - a.x);
      c.save();
      c.translate(a.x, a.y);
      c.rotate(t);
      for (let j = 0; j < l * 0.45; j++) {
        const dist = r() * l,
          k = r() - 0.5;
        c.globalAlpha = 0.09 + 0.28 * r();
        c.fillStyle = hex(tint(r() > 0.23 ? dy.trail : dy.loam, 0.74 + r() * 0.52));
        this.ellipse(dist, k * w * 1.19, 5 + r() * 21, 2 + r() * w * 0.166, r() - 0.5);
      }
      for (let j = 0; j < l * 0.48; j++) {
        const dist = r() * l,
          k = (r() - 0.5) * 1.41;
        c.globalAlpha = 0.13 + 0.39 * r();
        c.fillStyle = hex(tint(r() > 0.36 ? dy.loam : dy.flagstone, 0.78 + r() * 0.72));
        this.ellipse(dist, w * k, 0.5 + r() * 3, 0.43 + r() * 1.33, r() - 0.5);
      }
      // Worn irregular flags, laid across the road in staggered courses.
      for (let d = 4; d < l - 5; d += 8 + r() * 6) {
        if (r() > stoneRate) continue;
        for (let z = -w * 0.41 + r() * 6; z < w * 0.36; z += w * (0.2 + r() * 0.14)) {
          if (r() < 0.28) continue;
          this.flagstone(
            d,
            z,
            6 + r() * 5,
            w * (0.14 + r() * 0.16),
            tint(dy.flagstone, 0.81 + 0.31 * r()),
            0.39 + r() * 0.37,
          );
        }
      }
      c.restore();
    }
  }
  flagstone(x: number, z: number, w: number, h: number, col: number, alpha = 1) {
    const { c, rand: r } = this;
    c.save();
    c.translate(x, z);
    c.rotate(r() * 0.3 - 0.15);
    c.scale(w, h);
    c.globalAlpha = alpha;
    const face = () => {
      c.beginPath();
      c.moveTo(-0.47, -0.22);
      c.lineTo(-0.29, -0.45);
      c.lineTo(0.33, -0.43);
      c.lineTo(0.49, -0.13);
      c.lineTo(0.42, 0.28);
      c.lineTo(0.18, 0.45);
      c.lineTo(-0.28, 0.39);
      c.lineTo(-0.46, 0.15);
      c.closePath();
      c.fill();
    };
    c.translate(0.05, 0.09);
    c.fillStyle = hex(tint(col, 0.51));
    face();
    c.translate(-0.07, -0.16);
    c.fillStyle = hex(tint(col, 1.19));
    face();
    c.translate(0.02, 0.08);
    c.fillStyle = hex(col);
    face();
    c.restore();
  }
  // Keep neighboring tiles watertight. Compute smooth normals from the same
  // elevation function used for mouse picks, decals and actors' feet.
  finish(step = 14, bedding?: Height) {
    const {
      bounds: [a, b, w, d],
      world,
      y,
    } = this;
    world.landscape(this.paper, a, b, w, d);
    const cols = Math.ceil(w / step),
      rows = Math.ceil(d / step);
    const pos: number[] = [],
      norm: number[] = [],
      paint: number[] = [],
      indices: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const x = a + (w * i) / cols,
          z = b + (d * j) / rows;
        const k = j * (cols + 1) + i;
        const dx = y(x - 2, z) - y(x + 2, z),
          dz = y(x, z - 2) - y(x, z + 2),
          m = Math.hypot(4, dx, dz);
        pos.push(x, y(x, z) - (bedding?.(x, z) ?? 0), z);
        norm.push(dx / m, 4 / m, dz / m);
        paint.push(255, 255, 255, ground);
        if (i < cols && j < rows) indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    g.setAttribute('paint', new Uint8BufferAttribute(paint, 4, true));
    g.setIndex(indices);
    world.fixed(g);
  }
  sow(allow: (x: number, z: number) => boolean, density = 1) {
    const {
      bounds: [x0, z0, width, depth],
      world,
      y,
      rand: r,
      dy,
    } = this;
    // Tile small geometry so only the visible parts of the meadow are drawn.
    for (let x1 = x0; x1 < x0 + width; x1 += 320)
      for (let z1 = z0; z1 < z0 + depth; z1 += 320) {
        world.fixed((g) => {
          for (let i = 0; i < 46 * density; i++) {
            const cx = x1 + r() * 320,
              cz = z1 + r() * 320;
            if (!allow(cx, cz)) continue;
            const col = tint(r() < 0.27 ? dy.accent : dy.grass, 0.65 + r() * 0.55);
            const flower = r() < 0.17;
            const radius = 9 + r() * 26;
            this.shade(cx, cz, radius * 1.5, radius, 0.18);
            for (let k = 0; k < 4 + r() * 7; k++) {
              const t = turn * r(),
                d = radius * r();
              const x = cx + d * Math.cos(t),
                z = cz + d * Math.sin(t);
              tuft(g, x, y(x, z) - 0.9, z, 5.2 + r() * 8, col, r, k === 0 && flower);
            }
          }
          for (let i = 0; i < 23 * density; i++) {
            const x = x1 + r() * 320,
              z = z1 + r() * 320;
            if (!allow(x, z)) continue;
            const a = 1.2 + r() ** 3 * 6;
            this.shade(x, z, a * 2.5, a * 2, 0.44);
            g.loft(
              x,
              z,
              [
                [y(x, z) - a * 0.74, a * 1.3, a],
                [y(x, z) + a * 0.54, a * 0.82, a * 0.6, a * 0.3],
              ],
              tint(dy.flagstone, 0.57 + r() * 0.64),
              stone,
              5,
              r() * 4,
              2,
            );
          }
        });
      }
  }
}
export function tuft(
  g: Carve,
  x: number,
  y: number,
  z: number,
  h: number,
  c: number,
  r: () => number,
  flower = false,
) {
  const red = c >> 16,
    green = (c >> 8) & 255;
  const id = (c & 255) > green ? heath : red > green * 1.02 || flower ? straw : herbs;
  const phase = r() * turn;
  const hue = 0.72 + r() * 0.5;
  for (let i = 0; i < 2; i++) {
    const a = phase + 1.49 * i,
      dx = Math.cos(a) * h * 0.742,
      dz = Math.sin(a) * h * 0.742;
    const off = h * 0.267;
    g.frond(
      [x - dx, y, z - dz],
      [x - dx + off, y + h, z - dz],
      [x + dx + off, y + h, z + dz],
      [x + dx, y, z + dz],
      [Math.sin(a) * 0.51, 0.78, -Math.cos(a) * 0.51],
      id,
      hue,
    );
  }
}
