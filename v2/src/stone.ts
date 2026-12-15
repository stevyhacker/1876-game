import { poly } from '../../src/art/land.ts';
import type { Pen, Seed } from '../../src/art/land.ts';
import { random, lerp } from '../../src/math.ts';

export const ink = '#15242d',
  bone = '#ffdfa1',
  rust = '#b22b19';
export function stroke(c: Pen, col: string, width: number, dots: number[]) {
  c.lineWidth = width;
  poly(c, col, dots, false);
}
export function path(c: Pen, d: string, fill: string, line = '', width = 1.2) {
  const shape = new Path2D(d);
  c.fillStyle = fill;
  c.fill(shape);
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(shape);
  }
}
export function box(c: Pen, col: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
export function halo(c: Pen, x: number, y: number, r: number, light: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(1, light.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// Random lengths and broken arrises keep each bed of limestone distinct.
export function masonry(c: Pen, w: number, h: number, size: number, r: Seed, shade = false, fine = false) {
  const palette = shade
    ? ['#63584d', '#70624e', '#524e48', '#444647', '#373e41', '#474948', '#9b784d']
    : ['#fed68e', '#f5ca80', '#eeb673', '#de9e5b', '#ffdfa0', '#ffdfa0', '#e3a666'];
  const seam = shade ? '#222d32' : '#a36440';
  box(c, seam, 0, -h, w, h);
  c.save();
  c.beginPath();
  c.rect(0, -h, w, h);
  c.clip();
  let row = 0;
  for (let y = -h; y < 0; ) {
    const bh = size * (0.8 + r() * 0.48);
    for (let x = -size * r(); x < w; ) {
      const bw = size * (1.1 + r() * 2.2);
      const cut = 0.16 * size * r(),
        joint = size * (fine ? 0.047 : 0.095);
      const u = x + bw - joint,
        v = y + bh - joint;
      const color = palette[Math.floor(r() * (palette.length - 0.6))];
      poly(c, color, [
        x + cut,
        y + cut * 0.3,
        u - cut,
        y,
        u,
        y + cut,
        u - 0.2 * cut,
        v - cut,
        u - cut * 1.2,
        v,
        x + cut * 0.4,
        v - cut * 0.35,
        x,
        v - cut,
        x,
        y + cut,
      ]);
      if (r() < 0.62)
        poly(c, shade ? '#c7996250' : '#ffeabaaf', [
          x + cut,
          y + cut * 0.3,
          u - cut,
          y,
          x + cut * 0.6,
          y + 0.06 * size,
          x + 0.06 * size,
          y + bh * 0.6,
        ]);
      if (fine) {
        for (let j = 0; j < 3; j++) {
          const sx = x + r() * bw,
            sy = y + bh * r(),
            a = 0.7 + r() * 2.5;
          poly(c, r() < 0.5 ? '#15242d48' : '#ffe8aa66', [
            sx,
            sy,
            sx + a,
            sy - 0.8,
            sx + a * 0.56,
            sy + 0.19,
            sx - 0.7,
            sy + 0.62,
          ]);
        }
        if (r() < 0.26)
          for (let j = 0; j < 6; j++) {
            const sx = x + 2 + j * 1.9;
            poly(c, shade ? '#18232a8d' : '#77473277', [sx, v, sx + bh * 0.46, v - r() * bh * 0.75, sx + 1, v]);
          }
      }
      x += bw;
    }
    if (fine) box(c, shade ? '#d69a6066' : '#fff3b58c', row++ % 2 ? 0 : w - size * 1.2, y, size * 1.2, bh * 0.94);
    y += bh;
  }
  c.restore();
}

function arch(c: Pen, x: number, y: number, w: number, h: number, side = false) {
  c.save();
  c.translate(x, y);
  c.scale(w / 24, h / 48);
  const light = side ? '#9b734d' : '#ffecaf';
  path(c, 'M-16 2V-35C-15-59 15-58 16-35V2Z', side ? '#242e32' : '#8b5536', ink, 1.1);
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.45;
    c.save();
    c.translate(0, -35);
    c.rotate(a);
    poly(c, i === 3 ? light : side ? '#765d45' : '#dfa258', [-2.7, -12, -3.4, -18, 2.8, -18, 2.4, -11]);
    c.restore();
  }
  path(c, 'M-12 0V-35C-11-52 11-52 12-35V0Z', ink);
  path(c, 'M-12 0V-33Q-10-43-5-43L-6-5H11L12 0Z', side ? '#a65a29' : '#5d4030');
  poly(c, side ? '#4d4640' : '#af713e', [-14, 1, 15, 1, 17, 6, -14, 8]);
  box(c, light, -17, -2, 34, 4);
  stroke(c, ink, 2.25, [-17, 2, 17, 2, 16, 5]);
  c.restore();
}

// Hip roof cut in two ink plates. Tile courses converge on the ridge.
function cap(c: Pen) {
  poly(c, ink, [-120, -251, -20, -332, 19, -333, 117, -260, 102, -249, 25, -266, -98, -242]);
  const panels = [
    [-118, -256, 24, -273, -10, -331, 18, -332],
    [24, -273, 118, -257, 18, -332, 20, -332],
  ];
  for (const [i, [ax, ay, bx, by, tx, ty, ux, uy]] of panels.entries()) {
    const sample = (u: number, v: number) => [
      lerp(lerp(ax, bx, u), lerp(tx, ux, u), v),
      lerp(lerp(ay, by, u), lerp(ty, uy, u), v),
    ];
    poly(c, i ? '#6e281f' : '#c63b1b', [ax, ay, bx, by, ux, uy, tx, ty]);
    for (let k = 0; k < 8; k++) {
      const v = k / 8,
        top = v + 0.125;
      const n = 18 - k * 2;
      for (let j = 0; j < n; j++) {
        const a = j / n,
          b = (j + 1) / n;
        poly(c, i ? (j % 3 ? '#291f24' : '#472126') : j % 2 ? '#8a2d19' : '#a82e17', [
          ...sample(a, v),
          ...sample(b, v),
          ...sample(a + 0.36 / n, top),
        ]);
        poly(c, i ? '#b13c1c' : '#f4792a', [
          ...sample(a, v),
          ...sample(a + 0.08 / n, v),
          ...sample(a + 0.8 / n, top),
        ]);
      }
      stroke(c, i ? '#231f26' : '#6d2c22', 1, [...sample(0, v), ...sample(1, v)]);
    }
  }
  stroke(c, ink, 4, [-120, -252, -12, -334, 19, -334, 119, -257]);
  stroke(c, '#ffc66f', 3, [-118, -254, -10, -331, 16, -331, 24, -274]);
  stroke(c, '#ff802f', 2, [-117, -255, 26, -272]);
}

export function watchtower(c: Pen) {
  const r = random(553);
  c.save();
  c.lineJoin = 'round';
  poly(c, ink, [-109, 22, -103, -254, 27, -273, 105, -254, 111, 20]);
  for (const side of [false, true]) {
    const w = side ? 76 : 125;
    c.save();
    if (side) c.transform(1, 0.2, 0.012, 1, 26, -9);
    else c.transform(1, -0.14, -0.011, 1, -101, 9);
    masonry(c, w, 256, 10.4, r, side, true);
    if (side) poly(c, '#101f2be5', [17, 0, 51, -120, 43, -117, 74, -238, 80, -230, 80, 0]);
    else poly(c, '#862e1740', [0, -35, 117, -151, 94, -99, 125, -136, 126, 0, 0, 0]);
    for (let i = 0; i < 2; i++) {
      const y = -154 - i * 70;
      poly(c, ink, [0, y - 4, w, y - 3, w, y + 3, 5, y + 4]);
      box(c, side ? '#86684b' : bone, -2, y - 5, w + 4, 4);
      poly(c, side ? '#12212c70' : '#62342188', [0, y + 2, w, y + 1, w, y + 5, 0, y + 9]);
    }
    box(c, ink, 0, -252, w, 16);
    for (let x = 2; x < w; x += 15) {
      poly(c, ink, [x, -244, x + 12, -243, x + 11, -228, x + 5, -226]);
      poly(c, side ? '#795134' : '#c5662b', [x, -242, x + 9, -243, x + 3, -229]);
      box(c, side ? '#deb064' : '#fbd578', x, -242, 3, 8);
    }
    if (!side) {
      arch(c, 34, -170, 24, 43);
      arch(c, 90, -170, 24, 43);
      for (const x of [19, 98]) {
        box(c, '#fff2b6', x, -109, 9, 25);
        box(c, ink, x, -110, 7, 24);
      }
      arch(c, 62, 1, 33, 69);
      for (let i = 0; i < 7; i++)
        box(c, i % 2 ? '#50352a' : '#71452a', 51 + i * 3, -44 + Math.abs(i - 3) * 2, 2, 44 - Math.abs(i - 3) * 2);
      box(c, ink, 47, -14, 30, 3);
      box(c, ink, 47, -32, 30, 3);
      // Sunlit corner stones and a fissure in the lower storey.
      for (let i = 0; i < 21; i++) box(c, i % 2 ? bone : '#ffe5a1', 0, -233 + i * 10.2, 2 + r() * 6, 8.7);
      stroke(c, '#6f4832', 1.5, [4, -136, 14, -128, 13, -122, 32, -115, 30, -95, 39, -88, 31, -83, 39, -69]);
    } else {
      arch(c, 37, -172, 21, 41, true);
      for (const x of [14, 49]) box(c, ink, x, -119, 7, 24);
      for (let i = 0; i < 68; i++) {
        const x = 8 + r() * 55,
          y = -201 + r() * 187;
        poly(c, '#15242d96', [x, y, x + 14, y - 22, x + 1.55, y]);
      }
    }
    c.restore();
  }
  cap(c);
  c.restore();
}
