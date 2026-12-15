// The portfolio header and its link preview are two camera views of the same valley.
import { random } from '../src/math.ts';
import { banner } from '../src/art/banner.ts';
import { elevation, flock, oval, pine, poly, ridge, sky, skyline, sun, village, wash } from '../src/art/land.ts';
import { ink, stroke, watchtower } from '../v2/src/stone.ts';
import type { Pen, Point } from '../src/art/land.ts';

const inks = [
  ['#c8a889', '#efcf95', '#b39783', '#fff1c7'],
  ['#8c9590', '#e9bc85', '#728083', '#ffe0a7'],
  ['#48616a', '#ad9674', '#344e59', '#f6cf90'],
  ['#344c4c', '#81724b', '#263e43', '#d7ac6d'],
  ['#162d37', '#3a4743', '#112732', '#696545'],
];
const profiles = [
  [54, 62, 72, 78, 75, 77, 76, 72, 69, 60, 47, 51, 28, 49, 57, 45, 35, 41, 25],
  [65, 70, 80, 75, 83, 89, 82, 78, 70, 74, 65, 47, 53, 66, 55, 60, 51, 34, 24],
  [65, 82, 83, 88, 84, 88, 91, 88, 81, 75, 71, 77, 70, 72, 63, 67, 66, 57, 52],
  [78, 84, 88, 96, 97, 92, 93, 91, 92, 84, 76, 79, 83, 80, 71, 79, 77, 75, 70],
  [84, 90, 96, 99, 99, 99, 97, 94, 94, 91, 90, 86, 90, 78, 70, 73, 79, 81, 75],
];

export function panorama(c: Pen, w: number, h: number, view: 'wide' | 'narrow' | 'share') {
  const mobile = view === 'narrow', card = view === 'share';
  const r = random(1876);
  const tx = w * (mobile ? .776 : .806), ty = h * (mobile ? .818 : .735);
  const scale = h * (mobile ? .00087 : card ? .00126 : .00134);
  sky(c, w, h, ['#f4ca8d', '#fbe6ba', '#ffe8b9', '#f9ba6e'], 194, .35);
  sun(c, tx - 123 * scale, ty - 201 * scale, scale * 191, '#fff2c8', '#ffcf758c');
  for (const [i, profile] of profiles.entries()) {
    const line = skyline(profile.map((level, j): Point => {
      const y = mobile ? level * .62 + 29 : level;
      return [w * j / (profile.length - 1), h * y / 100];
    }), (i < 3 ? 50 : 23) * h / 480, 990 + i);
    ridge(c, line, h, inks[i], 132 + i);
    if (i > 1) {
      for (let k = 0; k < w / 5; k++) {
        const x = r() * w;
        pine(c, x, elevation(line, x) + 8, 6 + r() * (i - 1) * 10, inks[i][2], r);
      }
    }
    if (i === 3) {
      const x = w * (mobile ? .36 : card ? .49 : .572);
      village(c, x, elevation(line, x) + (card ? -16 : 1), h * (mobile ? .001 : card ? .00122 : .00148), false);
    }
  }
  c.save();
  c.translate(tx, ty);
  c.scale(scale, scale);
  stroke(c, ink, 6, [0, -307, 0, -451]);
  stroke(c, '#b97535', 2, [-2, -316, -2, -452]);
  oval(c, ink, 0, -452, 5, 5);
  watchtower(c);
  banner(c, 3, -444, 198, 113, 1.2);
  poly(c, ink, [-350, 140, -253, 64, -195, 47, -149, 8, -73, 17, 1, -6, 111, -19,
    165, -4, 311, 115, 422, 340, -372, 340]);
  poly(c, '#a6723e', [-247, 64, -195, 46, -149, 8, -73, 17, 2, -6, 113, -18, -23, 14,
    -99, 38, -146, 30, -159, 39, -181, 66, -217, 76, -202, 59]);
  poly(c, '#ffda8c', [-240, 59, -195, 46, -149, 8, -83, 16, -147, 17, -170, 40]);
  for (let i = 0; i < 26; i++) {
    const x = 82 + r() * 295;
    pine(c, x, 28 + (x - 82) * .57, 70 + r() * 145, '#122631', r, '#526045');
  }
  c.restore();
  for (let k = 0; k < 42; k++) {
    const right = k % 2;
    const dx = r() * w * (right ? .135 : .105);
    const reach = (1 - dx / (w * .16)) * (.23 + .44 * r()) * h;
    pine(c, right ? w - dx : dx, h + 10, reach * (right ? 1 : .6), '#122731', r, '#445244');
  }
  flock(c, w * (mobile ? .54 : card ? .66 : .59), h * (mobile ? .45 : card ? .18 : .27), h / 865, .93, '#263d43');
  c.fillStyle = wash(c, h * .84, h, ['#0f202900', '#142631b8', '#122530']);
  c.fillRect(0, h * .84, w, h * .16);
}
