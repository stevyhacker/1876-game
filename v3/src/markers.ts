import { oval, poly, surface } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { banner } from '../../src/art/banner.ts';
import { ink, stroke, box, path, halo } from '../../v2/src/stone.ts';
import type { Hurdle } from './courses.ts';
import { LANE } from './courses.ts';
import type { Section } from './road.ts';

const cream = '#ffecb2';
export function horseshoe() {
  const c = surface(200, 200);
  halo(c, 100, 100, 100, '#ffea5ce6');
  halo(c, 100, 100, 76, '#ffb322e6');
  c.translate(100, 100);
  const shoe = 'M-49-48H-18V-30H-24C-50 47 50 47 24-30H18V-48H49V-30H45C76 81-76 81-45-30H-49Z';
  c.lineJoin = 'round';
  c.translate(1, 5);
  path(c, shoe, '#af4317', ink, 10);
  c.translate(-1, -5);
  path(c, shoe, '#f7a514', '#73330f', 4);
  stroke(c, '#ffe374', 5, [-46, -29, -46, -45, -22, -45]);
  stroke(c, '#fff5b0', 5, [23, -45, 47, -45, 47, -31]);
  c.beginPath();
  c.arc(0, 0, 45, 0, Math.PI);
  c.lineWidth = 5;
  c.strokeStyle = '#ffef94';
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 31, 0, Math.PI);
  c.lineWidth = 4;
  c.strokeStyle = '#de6913';
  c.stroke();
  for (let j = -1; j <= 5; j++) {
    const a = (j * Math.PI) / 6;
    const x = 37 * Math.cos(a),
      y = 37 * Math.sin(a);
    oval(c, '#8a3b16', x, y, 3.7, 3.8);
  }
  oval(c, '#8a3b16', -37, -18, 3.7, 3.8);
  oval(c, '#8a3b16', -37, 0, 3.7, 3.8);
  return c.canvas;
}
export function pickup(c: Pen, art: HTMLCanvasElement, p: Section, lane: number, t: number) {
  const { q, y } = p,
    x = p.x + q * LANE * lane;
  const phase = t * 4 + p.at * 2.71;
  const cy = y - q * (1.05 + Math.sin(phase) * 0.1);
  const w = q * (1.81 + 0.48 * Math.cos(t * 3 + p.at)),
    h = 2.26 * q;
  oval(c, '#733a266e', x, y, 0.42 * q, 0.096 * q);
  oval(c, '#ffdc529c', x, y - 0.035 * q, 0.3 * q, 0.06 * q);
  c.drawImage(art, x - w * 0.5, cy - h * 0.5, w, h);
  const glint = phase * 0.75;
  const a = 0.14 + 0.1 * Math.sin(phase);
  const gx = x + Math.cos(glint) * q * 0.65,
    gy = cy + Math.sin(glint) * q * 0.6;
  poly(c, '#fffae1', [
    gx - q * a,
    gy,
    gx - 0.04 * q,
    gy - 0.04 * q,
    gx,
    gy - q * a * 1.48,
    gx + 0.04 * q,
    gy - 0.04 * q,
    gx + q * a,
    gy,
    gx + 0.04 * q,
    gy + 0.04 * q,
    gx,
    gy + q * a * 1.48,
    gx - 0.04 * q,
    gy + 0.04 * q,
  ]);
}

export function hurdle(c: Pen, gate: Hurdle, p: Section) {
  const { q } = p;
  c.save();
  c.translate(p.x, p.y);
  c.scale(q / 100, q / 100);
  const left = (gate.left - 0.49) * LANE * 100,
    right = (gate.right + 0.49) * LANE * 100;
  const width = right - left;
  poly(c, '#341e2969', [left, -3, right, -4, right + 29, 11, left + 23, 12]);
  if (gate.kind === 'water') {
    poly(c, '#6b4a3b', [
      left,
      -26,
      left + 38,
      -58,
      right - 43,
      -59,
      right,
      -33,
      right - 17,
      49,
      right - 56,
      57,
      left + 14,
      40,
    ]);
    poly(c, '#307388', [
      left,
      -28,
      left + 57,
      -51,
      right - 46,
      -53,
      right - 5,
      -34,
      right - 30,
      35,
      right - 79,
      47,
      left + 16,
      36,
    ]);
    poly(c, '#6fbdbe', [
      left,
      -28,
      left + 97,
      -46,
      right - 56,
      -48,
      right - 18,
      -21,
      right - 176,
      -25,
      right - 109,
      4,
      left + 61,
      22,
      left + 115,
      -4,
    ]);
    for (let x = left + 26; x < right - 48; x += 94) {
      const y = Math.sin(x) * 33;
      poly(c, '#ffe8af', [x, y, x + 41, y - 4, x + 66, y, x + 6, y + 2]);
    }
  } else if (gate.kind === 'rail') {
    for (const x of [left, right, left + width * 0.5]) {
      pathPost(c, x, 107);
    }
    box(c, ink, left - 5, -53, width + 10, 17);
    box(c, '#915336', left, -50, width, 9);
    box(c, '#e8aa52', left, -50, width, 3);
    box(c, ink, left - 6, -94, width + 12, 35);
    const n = gate.right - gate.left + 1;
    for (let i = 0; i < n; i++) {
      const x = left + (width / n) * i;
      const w = width / n;
      box(c, '#921d17', x, -90, w, 27);
      box(c, '#e9381f', x, -90, w, 18);
      for (const z of [x, x + 0.5 * w]) {
        poly(c, cream, [z + 2, -90, z + w * 0.25, -90, z + w * 0.25 + 15, -63, z + 17, -63]);
        poly(c, '#d1a067', [z + 12, -72, z + w * 0.25 + 10, -72, z + w * 0.25 + 15, -63, z + 17, -63]);
      }
      box(c, '#ffd563', x, -90, w, 3);
      oval(c, '#5b2d28', x + 7, -75, 3, 3);
    }
  } else {
    for (let i = gate.left; i <= gate.right; i++) {
      c.save();
      c.translate(i * LANE * 100, 0);
      path(c, 'M-98 0L-102-85-79-108 77-108 99-87 100 0Z', '#bd6e23', ink, 5);
      path(c, 'M-99-85L-76-106 77-105 95-86 85-78-84-78Z', '#ffdd72');
      path(c, 'M-97-82H94L93-49 69-31 65-44 24-26 30-38-65-30-48-37-94-23Z', '#e6a539');
      for (let k = 0; k < 29; k++) {
        const x = -90 + k * 6.4,
          y = -88 + (k % 8) * 9;
        stroke(c, k % 4 ? '#f7ca54' : '#834525', 3.2, [x, y + 8, x + Math.cos(k) * 16, y - 8]);
      }
      for (const x of [-55, 55]) {
        stroke(c, ink, 11, [x * 0.85, -106, x, -81, x, 0]);
        stroke(c, '#a33315', 7.5, [x * 0.85, -106, x, -81, x, 0]);
        stroke(c, '#ffd57a', 2, [x * 0.85 - 2, -106, x - 2, -81, x - 2, 0]);
      }
      c.restore();
    }
  }
  for (const x of [left, right]) {
    pathPost(c, x, 137);
    const side = x < 0 ? -1 : 1;
    poly(c, ink, [x, -142, x + side * 55, -120, x, -101]);
    poly(c, '#f0381d', [x, -137, x + side * 42, -120, x, -108]);
  }
  c.restore();
}
function pathPost(c: Pen, x: number, h: number) {
  box(c, ink, x - 9, -h, 18, h + 2);
  box(c, '#874429', x - 5, -h + 3, 11, h - 4);
  box(c, '#ffca67', x - 6, -h + 3, 4, h - 3);
  box(c, cream, x - 8, -h + 8, 15, 9);
}

export function arch(c: Pen, p: Section, t: number) {
  const { x, y, q } = p;
  c.save();
  c.translate(x, y);
  c.scale(q / 100, q / 100);
  for (const d of [-1, 1]) {
    pathPost(c, 547 * d, 610);
    banner(c, 555 * d, -601, 158 * d, 97, t);
    oval(c, ink, 547 * d, -607, 12, 12);
    oval(c, '#fcbe52', 547 * d, -609, 8, 8);
    stroke(c, ink, 12, [547 * d, -498, 424 * d, -385]);
  }
  path(c, 'M-555-497Q0-461 555-497L555-383Q0-336-555-383Z', '#9a211b', ink, 7);
  stroke(c, cream, 4, [-550, -486, -233, -474, 0, -470, 233, -474, 550, -486]);
  stroke(c, cream, 4, [-550, -393, -233, -377, 0, -373, 233, -377, 550, -393]);
  c.fillStyle = cream;
  c.textAlign = 'center';
  c.font = '900 86px Vollkorn,serif';
  c.fillText('CILJ', 0, -394);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const x = side * (175 + j * 38);
      const y = -423 - j * 1.84;
      box(c, j % 2 ? cream : ink, x - 19, y - 19, 38, 20);
      box(c, j % 2 ? ink : cream, x - 19, y, 38, 19);
    }
  }
  c.restore();
}
