import { clamp, lerp, mod, random, smooth, TAU } from '../math.ts';
import type { Pen, Point, Seed } from './land.ts';
import { elevation, oval, poly, surface } from './land.ts';

// Only colours and silhouettes are needed for the armies across the valley.
// Their feet follow the exact same sampled ridge as the rocks in front.
export function distantRanks(c: Pen, edge: Point[], r: Seed) {
  const family = ['#784541', '#643941', '#452e39'];
  for (let j = 0; j < 8; j++) {
    const x = j * 225 + 18;
    const n = 9 + Math.floor(11 * r());
    const facing = j % 2 ? -1 : 1;
    for (let row = 0; row < 3; row++) {
      const color = family[row];
      for (let i = 0; i < n; i++) {
        const ax = x + i * 8.6 + r() * 4;
        const ay = elevation(edge, ax) + 8;
        const h = 22 + 7 * r() + (2 - row) * 6;
        const tilt = facing * (1 + 4 * r());
        const top = ay - h;
        oval(c, color, ax + tilt, top, 2.6, 3.6);
        poly(c, color, [ax - 4, ay, ax + tilt - 3.8, top + 2, ax + tilt + 3, top + 2, ax + 6, ay]);
        poly(c, color, [ax, top + 14, ax + tilt - 6 * facing, top + 1, ax + tilt + 7 * facing, top + 9]);
        const end = ax + facing * (r() * 18 - 5);
        poly(c, color, [ax + 2, top + 13, end, top - 6 - r() * 12, ax + 4, top + 14]);
        if (i % 6 === 1)
          poly(c, '#bd6440', [
            ax - 2 + tilt,
            top - 3,
            ax + 2 + tilt,
            top - 4,
            ax + 3 + tilt,
            top - 2,
            ax - 3 + tilt,
            top - 1,
          ]);
      }
    }
    const fx = x + 27 + r() * 46,
      fy = elevation(edge, fx);
    silk(c, fx, fy + 9, 64 + r() * 22, r() * 6, j % 2 === 0);
  }
}

function silk(c: Pen, x: number, y: number, height: number, t: number, local: boolean) {
  c.save();
  c.translate(x, y);
  const k = height / 74;
  c.scale(k, k);
  c.rotate(-0.085);
  c.fillStyle = '#3c2730';
  c.fillRect(-1, -77, 2, 83);
  c.translate(0, -74);
  const tail = 4 * Math.cos(t),
    crease = 3 * Math.sin(t);
  const red = local ? '#c1381b' : '#99242a';
  const cream = '#ffca7e';
  poly(c, red, [
    0,
    0,
    -16,
    crease,
    -29,
    tail + 1,
    -43,
    tail - 7,
    -40,
    tail + 6,
    -45,
    tail + 18,
    -28,
    tail + 25,
    -15,
    22 + crease,
    0,
    24,
  ]);
  if (local) {
    c.lineWidth = 1.3;
    poly(
      c,
      cream,
      [
        -1,
        1,
        -16,
        crease + 1,
        -29,
        tail + 2,
        -42,
        tail - 5,
        -39,
        tail + 6,
        -43,
        tail + 17,
        -28,
        tail + 24,
        -15,
        21 + crease,
        -1,
        23,
        -1,
        1,
      ],
      false,
    );
    c.translate(-20, 12 + 0.45 * crease);
    poly(c, cream, [-3, -8, 3, -8, 2, -2, 8, -3, 8, 3, 2, 2, 3, 8, -3, 8, -1, 1, -8, 3, -8, -3, -2, -2]);
  } else {
    c.translate(-19, 12 + 0.5 * crease);
    oval(c, cream, 0, 0, 6.5, 6.5);
    oval(c, red, -2, -1, 5, 5);
    poly(c, cream, [-7, -4, -5, 2, -10, -1, -4, -2, -8, 2]);
  }
  c.restore();
}

function smokeStamp() {
  const c = surface(164, 164);
  const r = random(78393);
  const size = 164;
  const im = c.createImageData(size, size);
  const table = Float32Array.from({ length: 128 * 128 }, () => r());
  function noise(x: number, y: number) {
    const ox = Math.floor(x),
      oy = Math.floor(y);
    const tx = smooth(x - ox),
      ty = smooth(y - oy);
    const a = (oy % 128) * 128 + (ox % 128);
    return lerp(lerp(table[a], table[a + 1], tx), lerp(table[a + 128], table[a + 129], tx), ty);
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const f =
        noise(x / 29, y / 29) * 0.41 +
        noise(x / 14, y / 14) * 0.31 +
        noise(x / 7, y / 7) * 0.18 +
        noise(x / 3, y / 3) * 0.1;
      const d = (Math.hypot(x - size * 0.5, y - size * 0.5) * 2) / size;
      const i = (y * size + x) * 4;
      im.data[i] = 54 + 42 * f;
      im.data[i + 1] = 36 + 17 * f;
      im.data[i + 2] = 52 + 6 * f;
      im.data[i + 3] = 235 * clamp((1 - d) * 1.8) * smooth(2 * (f + 0.34 - d * 0.75));
    }
  c.putImageData(im, 0, 0);
  return c.canvas;
}

export class Battle {
  stamp = smokeStamp();
  haze?: Pen;
  // A translucent plume has no hard edges. Draw the rotating, overlapping
  // puffs at a fixed resolution and composite them once at screen density.
  smoke(c: Pen, width: number, offset: number, line: number, k: number, time: number) {
    const w = Math.ceil(width / k);
    const h = 520;
    if (!this.haze || this.haze.canvas.width !== w) this.haze = surface(w, h);
    const haze = this.haze;
    haze.clearRect(0, 0, w, h);
    const first = Math.floor((offset * 0.17 - 355 * k) / 455);
    const last = Math.ceil((offset * 0.17 + width + 150 * k) / 455);
    for (let j = first; j <= last; j++) {
      const origin = (j * 455 - offset * 0.17) / k;
      const cycle = j % 3 === 0 ? 1.2 : 0.86;
      for (let q = 0; q < 13; q++) {
        const t = mod(q * 1.196 + time * 0.54, 3.7) / 3.7;
        const size = (53 + 175 * t) * cycle;
        const x = origin + 182 * t * t + 12 * Math.sin(t * 17 + j);
        const y = h - (52 + 274 * t * cycle);
        if (x + size * 0.5 < 0 || x - size * 0.5 > w || line + k * (y + size * 0.5 - h) < 0) continue;
        haze.save();
        haze.globalAlpha = (0.67 - 0.37 * t) * smooth((1 - t) * 3.5);
        haze.translate(x, y);
        haze.rotate(0.85 * q + t * 1.5);
        haze.drawImage(this.stamp, -size * 0.5, -size * 0.5, size, size);
        haze.restore();
      }
    }
    c.drawImage(haze.canvas, 0, line - h * k, w * k, h * k);
  }

  // A lower, moving rank crosses behind the player and the near ridge.
  company(c: Pen, w: number, offset: number, line: number, k: number, time: number) {
    const s = Math.min(k, 1.23);
    c.save();
    for (let j = 0; j < 3; j++) {
      const allied = j !== 1;
      const direction = allied ? 1 : -1;
      const travel = time * (allied ? 78 : 52) * s;
      const period = 1890 * s;
      const x = mod(219 * s + j * 635 * s - offset * 0.49 + travel * direction, period);
      const color = allied ? '#49313a' : '#372936';
      for (const base of [x - period, x, x + period]) {
        if (base > w + 35 || base + 380 * s < -30) continue;
        c.save();
        c.translate(base, line);
        c.scale(s, s);
        c.globalAlpha = 0.89;
        for (let i = 0; i < 12; i++) {
          const px = 24 * i + 6 * Math.sin(9 * i);
          const py = -8 + Math.sin((px + (offset * 0.48) / s) * 0.01) * 5;
          const phase = time * (allied ? 1.17 : 0.89) * TAU + i * 34;
          const height = 51 + 4 * Math.cos(7.3 * i);
          const high = py - height + 2 * Math.cos(phase * 2);
          if (i === 4) silk(c, px, py, 91, time * 6, allied);
          oval(c, color, px + 3 * direction, high + 3, 4.5, 5.8);
          poly(c, color, [
            px - 7,
            py - 16,
            px - 4 + 3 * direction,
            high + 8,
            px + 5 + 3 * direction,
            high + 7,
            px + 6,
            py - 16,
          ]);
          poly(c, '#b15335', [px - 4, high - 2, px + 6, high - 3, px + 7, high, px - 5, high + 1]);
          const a = Math.sin(phase) * 10;
          for (const sign of [-1, 1]) {
            const u = px + a * sign;
            const v = py - 10 - 6 * Math.max(0, Math.cos(phase) * sign);
            const fx = px + sign * 11 * Math.sin(phase - 1);
            c.lineWidth = 5;
            poly(c, color, [px, py - 21, u + direction * 3, v, fx, py + 2], false);
            c.lineWidth = 4;
            poly(
              c,
              color,
              [px, high + 10, px - sign * a, high + 19, px - sign * a + 8 * direction, high + 14],
              false,
            );
          }
        }
        c.restore();
      }
    }
    c.restore();
  }
}
