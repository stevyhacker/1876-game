import { mod } from '../math.ts';
import type { Pen, Point } from './land.ts';

// The fabric is a lengthwise mesh. Cross, border, embroidery and hems all
// follow the same wind field, including the ripples along the free edge.
export function banner(c: Pen, x: number, y: number, width: number, height: number, time: number, large = false) {
  const t = mod(time * 2.2, Math.PI * 2);
  const W = Math.abs(width);
  c.save();
  c.translate(x, y);
  if (width < 0) c.scale(-1, 1);
  const sample = (u: number, v: number): Point => {
    const s = u * 7.6 - t + v * 1.5;
    const curl = Math.sin(s) * 0.095 + Math.cos(s * 2 - 0.65) * 0.037;
    return [
      W * (u + u * (0.065 * Math.sin(s - 0.9) + 0.077 * (1 - v))),
      height * (v + u * (curl + (large ? -0.67 : -0.14)) + (0.48 - v) * Math.sin(s + 1) * u * 0.13),
    ];
  };
  function patch(col: string, knots: Point[], divisions = 5) {
    c.fillStyle = col;
    c.beginPath();
    for (let j = 0; j < knots.length; j++) {
      const p = knots[j],
        next = knots[(j + 1) % knots.length];
      for (let k = 0; k < divisions; k++) {
        const a = k / divisions,
          b = 1 - a;
        const [px, py] = sample(p[0] * b + next[0] * a, p[1] * b + next[1] * a);
        if (!k && !j) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
    }
    c.closePath();
    c.fill();
  }
  const cloth = (left: number, top: number, right: number, bottom: number, col: string, n = 12) =>
    patch(
      col,
      [
        [left, top],
        [right, top],
        [right, bottom],
        [left, bottom],
      ],
      n,
    );
  const red = '#c22418',
    cream = '#ffebbf';
  cloth(0, 0, 1, 1, red, 26);
  cloth(0.014, 0.018, 0.98, 0.98, cream, 26);
  cloth(0.072, 0.085, 0.921, 0.913, red, 26);
  patch('#ed4220', [
    [0.074, 0.092],
    [0.91, 0.092],
    [0.66, 0.12],
    [0.43, 0.13],
    [0.56, 0.14],
    [0.074, 0.19],
  ]);
  patch('#a61b18', [
    [0.065, 0.86],
    [0.41, 0.82],
    [0.21, 0.81],
    [0.86, 0.76],
    [0.93, 0.83],
    [0.93, 0.91],
    [0.08, 0.92],
  ]);
  // Flared arms and the red Н.I from the Cetinje company colour.
  patch(cream, [
    [0.418, 0.18],
    [0.582, 0.18],
    [0.548, 0.33],
    [0.54, 0.437],
    [0.611, 0.422],
    [0.722, 0.375],
    [0.722, 0.625],
    [0.611, 0.578],
    [0.54, 0.563],
    [0.548, 0.67],
    [0.582, 0.82],
    [0.418, 0.82],
    [0.452, 0.67],
    [0.46, 0.563],
    [0.39, 0.578],
    [0.278, 0.625],
    [0.278, 0.375],
    [0.39, 0.422],
    [0.46, 0.437],
    [0.452, 0.33],
  ]);
  for (const u of [0.459, 0.486, 0.53]) cloth(u, 0.46, u + 0.012, 0.54, '#a02a1f', 2);
  cloth(0.459, 0.49, 0.487, 0.505, '#a02a1f', 2);
  cloth(0.513, 0.526, 0.524, 0.54, '#a02a1f', 1);
  cloth(0.523, 0.46, 0.55, 0.47, '#a02a1f', 2);
  cloth(0.523, 0.53, 0.55, 0.54, '#a02a1f', 2);
  const n = large ? 64 : 14;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      light = Math.sin(u * 7.6 - t + 0.3);
    c.globalAlpha = 0.02 + 0.44 * light * light;
    const start = u + 0.052 * Math.cos(t);
    patch(
      light > 0 ? '#541423' : '#ff7930',
      [
        [Math.min(1, Math.max(0, start)), 0],
        [Math.min(1, Math.max(0, start + 1.06 / n)), 0],
        [Math.min(1, u + 1.06 / n), 1],
        [u, 1],
      ],
      3,
    );
  }
  c.globalAlpha = 0.42;
  patch('#6d1320', [
    [0, 0],
    [0.27, 0.33],
    [0.08, 0.08],
    [0.29, 0.2],
    [0.02, 0.04],
  ]);
  patch('#68121c', [
    [0, 1],
    [0.44, 0.59],
    [0.15, 0.761],
    [0.59, 0.38],
    [0.09, 0.65],
    [0, 0.73],
  ]);
  patch('#741920', [
    [0.15, 0.99],
    [0.43, 0.79],
    [0.6, 0.77],
    [0.37, 0.84],
  ]);
  c.restore();
}
