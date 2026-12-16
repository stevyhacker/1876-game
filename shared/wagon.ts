import { oval, type Pen } from '../src/art/land.ts';
import { ink, stroke, path, box } from '../v2/src/stone.ts';
export function wagon(c: Pen, d: number, t: number, moving: boolean) {
  const walk = d / 8;
  oval(c, '#341f205c', 10, 0, 79, 14);
  // A pack animal in a four-beat walk, with separate knee and hoof paths.
  for (let j = 0; j < 4; j++) {
    const x = 31 + (j % 2) * 7 + Math.floor(j / 2) * 26,
      angle = walk + (j * Math.PI) / 2;
    const step = (moving ? 8 : 2) * Math.sin(angle),
      lift = moving ? Math.max(0, Math.cos(angle)) * 6 : 0;
    stroke(c, ink, 6, [x, -34, x + step * 0.68 + 3, -17, x + step, -2 - lift, x + step + 3, -1 - lift]);
    stroke(c, j % 2 ? '#cf9757' : '#714533', 3.1, [x, -34, x + step * 0.68 + 3, -17, x + step, -5 - lift]);
  }
  c.save();
  c.translate(0, moving ? 1.6 * Math.cos(walk * 2) : Math.sin(2 * t));
  path(c, 'M26-31Q10-25 15-9L9-16L15-36L25-49Z', '#302327', ink, 2);
  path(c, 'M25-24Q15-37 27-49L58-47L72-64L85-61L94-46L88-41L76-45L68-27L56-23L31-26Z', '#956142', ink, 3);
  path(c, 'M61-49L70-65L67-78L77-66L83-76L82-60L76-60Z', '#342321', ink, 2);
  oval(c, ink, 80, -56, 2.1, 2.4);
  stroke(c, ink, 2, [89, -50, 84, -43, 56, -33, 34, -46, 19, -36]);
  stroke(c, '#f4c86a', 3, [45, -46, 44, -30, 60, -28, 67, -48]);
  stroke(c, ink, 6, [-40, -20, 52, -27]);
  stroke(c, '#a87333', 3, [-40, -20, 52, -27]);
  for (let i = 0; i < 3; i++) {
    const x = -55 + i * 20;
    oval(c, ink, x, -35, 15, 17);
    oval(c, i === 1 ? '#b9572a' : '#e5b16b', x, -35, 13, 15);
    stroke(c, '#593a1e', 2, [x - 8, -46, x + 6, -26]);
  }
  box(c, ink, -73, -35, 76, 22);
  box(c, '#a76532', -70, -32, 70, 15);
  stroke(c, '#dda253', 2, [-69, -27, -3, -27]);
  c.restore();
  for (const x of [-59, -12]) {
    c.save();
    c.translate(x, -12);
    c.rotate(d / 12);
    oval(c, ink, 0, 0, 14, 14);
    oval(c, '#b47339', 0, 0, 11, 11);
    oval(c, '#473226', 0, 0, 9, 9);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI * 0.25);
      stroke(c, '#eebe78', 1.8, [-9, 0, 9, 0]);
    }
    oval(c, ink, 0, 0, 3, 3);
    c.restore();
  }
}
