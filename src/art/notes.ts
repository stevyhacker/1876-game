import { random, TAU } from '../math.ts';
import { banner } from './banner.ts';
import { distantRanks } from './battle.ts';
import {
  chapel,
  cottage,
  crag,
  elevation,
  flock,
  oval,
  pine,
  poly,
  ridge,
  skyline,
  village,
  wash,
} from './land.ts';
import type { Pen, Point } from './land.ts';
import { camp } from './scenery.ts';

// Small ink vignettes printed directly on the paper in Zapisi.
const umber = '#603e34';
const ochre = '#c58745';
const ink = '#273744';
const red = '#b82818';
const cream = '#ffebbb';

function regalia(c: Pen) {
  // Black silk rim with an embroidered red crown.
  c.save();
  c.translate(93, 74);
  c.rotate(-0.18);
  oval(c, '#ae815572', 0, 25, 64, 9);
  oval(c, ink, 0, 13, 55, 17);
  c.fillStyle = ink;
  c.fillRect(-55, -18, 110, 32);
  oval(c, ink, 0, -18, 55, 17);
  oval(c, red, 0, -19, 51, 14);
  c.lineWidth = 1.35;
  for (let j = 0; j < 5; j++) {
    c.strokeStyle = '#ffd07c';
    c.beginPath();
    c.ellipse(-8, -18, 37 - 3 * j, 10 - 1.04 * j, 0, 0.37, Math.PI * 1.55);
    c.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 11 - 44;
    const y = 6 - 8 * (x / 44) ** 2;
    poly(c, umber, [x, y - 5, x + 6, y, x + 1, y + 20]);
  }
  c.restore();

  // Red džamadan with double rows of gold braiding.
  c.save();
  c.translate(241, 10);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly(c, ink, [0, 100, -42, 97, -41, 50, -50, 14, -15, 0, 0, 41]);
    poly(c, red, [-2, 97, -39, 95, -38, 48, -46, 15, -17, 3, -2, 44]);
    c.lineWidth = 2;
    for (let j = 0; j < 3; j++) poly(c, cream, [-17 - 3 * j, 5 + 2 * j, -4 - 3 * j, 43, -4 - 3 * j, 95], false);
    for (let j = 0; j < 7; j++) {
      const y = 41 + 7 * j;
      poly(c, '#ffc55c', [-13, y, -35, y - 6, -30, y - 1, -19, y - 1], false);
      oval(c, cream, -31, y - 5, 2, 2);
    }
    poly(c, ochre, [-42, 16, -37, 48, -37, 90, -33, 88, -33, 48]);
    c.restore();
  }
  c.restore();

  c.fillStyle = umber;
  c.fillRect(340, 12, 4, 107);
  poly(c, ochre, [336, 13, 342, 0, 348, 13, 342, 20]);
  banner(c, 342, 28, 113, 81, 1.43);
}

export function illustrate(canvas: HTMLCanvasElement, page: number) {
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  if (page === 4) return regalia(c);
  const r = random(1876 + page);
  const night = page === 2;
  const battle = page === 3;
  c.fillStyle = wash(
    c,
    0,
    128,
    night
      ? ['#414760', '#a1a6a1', '#e89365']
      : battle
        ? ['#f9bc81', '#ffd889', '#c58251']
        : ['#fffefa', '#ffefcb', '#fff4cf'],
  );
  c.fillRect(0, 0, 500, 128);
  if (night) {
    for (let i = 0; i < 74; i++) oval(c, cream, r() * 500, 4 + 64 * r(), 0.7, 0.7);
  }
  oval(
    c,
    night ? '#fffffb' : battle ? '#fff8db' : '#f3c582',
    night ? 355 : 122,
    35,
    night ? 14 : 23,
    night ? 14 : 23,
  );
  const palettes = [
    ['#bb9782', '#fbdda0', '#7a6863', '#fff7da'],
    [night ? '#434463' : '#796255', '#ba9b73', '#484248', '#f4cd84'],
    [night ? '#292a42' : '#3f4844', '#997456', ink, ochre],
  ];
  for (let i = 0; i < 3; i++) {
    const knots: Point[] = [];
    for (let j = 0; j <= 10; j++) {
      const f = i === 2 ? 5 : battle ? 13 : 31;
      knots.push([j * 50, (i === 2 ? 109 : 44 + i * 32) + f * (r() - 0.5) + 8 * Math.cos(j * 1.01 + i)]);
    }
    const edge = skyline(knots, battle ? 9 : 29 - i * 8, page * 177 + i);
    if (i === 2 && battle) {
      c.save();
      const k = 0.298;
      c.scale(k, k);
      distantRanks(
        c,
        edge.map(([x, y]) => [x / k, y / k]),
        r,
      );
      c.restore();
    }
    ridge(c, edge, 130, palettes[i], 342 + i, 0.87);
    if (i === 1 && !battle) {
      for (let j = 0; j < 130; j++) {
        const x = r() * 500;
        pine(c, x, elevation(edge, x) + 8, r() * (page === 1 ? 49 : 18) + 8, palettes[i][2], r);
      }
    }
  }
  if (page === 0) {
    village(c, 206, 93, 0.81, false);
    cottage(c, 328, 92, 0.66, false);
    flock(c, 432, 28, 0.5, 2.1, ink);
  } else if (page === 1) {
    for (let i = 0; i < 16; i++) {
      const x = 42 + r() * 417;
      pine(c, x, 121, 31 + Math.abs(x - 250) * r() * 0.44, ink, r, '#665448');
    }
  } else if (night) camp(c, 187, 112, 2.4, true);
  else if (battle) {
    c.save();
    c.translate(316, 125);
    c.rotate(-0.11);
    c.fillStyle = ink;
    c.fillRect(-2, -110, 4, 115);
    banner(c, 0, -95, -81, 59, 1.3);
    c.restore();
  } else {
    chapel(c, 231, 109);
    pine(c, 140, 122, 77, ink, r, umber);
    pine(c, 331, 115, 54, ink, r, umber);
  }
  for (let i = 0; i < 42; i++)
    crag(c, r() * 500, 126 + r() * 6, 14 + r() * 28, 6 + r() * 14, [ink, umber, ochre], r);
  // Dry brush along the edge of each print.
  c.globalCompositeOperation = 'destination-in';
  const fade = c.createLinearGradient(0, 0, 500, 0);
  for (const x of [0, 0.115, 0.885, 1]) fade.addColorStop(x, x === 0 || x === 1 ? '#0000' : '#000');
  c.fillStyle = fade;
  c.fillRect(0, 0, 500, 128);
  c.fillStyle = wash(c, 0, 128, ['#0000', '#000', '#000', '#000', '#000', '#000', '#000', '#0000']);
  c.fillRect(0, 0, 500, 128);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 140; i++) {
    const x = 250 + Math.cos(r() * TAU) * 245;
    const y = i % 2 ? r() * 8 : 128 - r() * 8;
    oval(c, '#0009', x, y, 7 + r() * 35, 1.2 * r(), -0.03);
  }
}
