import { random } from '../../src/math.ts';
import { poly, oval, village, pine, type Pen } from '../../src/art/land.ts';
import { stroke, watchtower } from '../../v2/src/stone.ts';
type P = [number, number];
// Paths are illustrated traversals, not geographic boundary or survey data.
const trails: P[][] = [
  [
    [13, 72],
    [25, 44],
    [43, 61],
    [59, 35],
    [74, 56],
    [87, 30],
  ],
  [
    [15, 36],
    [29, 69],
    [47, 48],
    [61, 70],
    [72, 37],
    [88, 56],
  ],
  [
    [13, 64],
    [26, 25],
    [42, 54],
    [56, 73],
    [71, 42],
    [87, 65],
  ],
  [
    [12, 43],
    [29, 71],
    [41, 34],
    [57, 62],
    [71, 25],
    [86, 53],
  ],
  [
    [11, 70],
    [25, 46],
    [41, 64],
    [54, 32],
    [73, 60],
    [87, 25],
  ],
];
export const markers = (ch: number, short: boolean): P[] =>
  short
    ? [
        [17, 66],
        [50, 37],
        [82, 60],
      ]
    : trails[ch % trails.length];
function scratch(c: Pen, x: number, y: number, s: number, tilt: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.rotate(tilt);
  poly(c, '#977549', [-47, 16, -14, -9, 0, -51, 14, -27, 35, 6, 50, 16]);
  poly(c, '#bb985d', [-38, 10, 0, -51, 8, -18, 1, -6, -27, 13]);
  poly(c, '#fbdf9c', [-47, 16, -14, -12, 0, -51, -5, -15, -3, -4, -19, -3]);
  poly(c, '#fff0bb', [-15, -11, 0, -51, 20, -18, 3, -27, 1, -15, -3, -25]);
  for (let i = 1; i <= 6; i++) stroke(c, '#5c4926a6', 1.5, [i * 3 - 4, i * 8 - 49, i * 4 + 9, i * 6 - 25]);
  stroke(c, '#624d37', 1.5, [-48, 16, -15, -13, 0, -51, 12, -35, 40, 10]);
  c.restore();
}
export function paintAtlas(canvas: HTMLCanvasElement, ch: number, short: boolean) {
  const c = canvas.getContext('2d')!,
    r = random(21314 + ch);
  const w = (canvas.width = 1360),
    h = (canvas.height = 884);
  c.lineCap = c.lineJoin = 'round';
  const paper = c.createRadialGradient(680, 408, 70, 580, 480, 930);
  paper.addColorStop(0, '#f6db9f');
  paper.addColorStop(0.67, '#ddba7f');
  paper.addColorStop(1, '#a27345');
  c.fillStyle = paper;
  c.fillRect(0, 0, w, h);
  // Engraved relief, sediment lines and paper fibres.
  for (let i = 0; i < 7; i++) {
    const x = r() * w,
      y = r() * h,
      k = 2 + ~~(r() * 5);
    for (let j = 1; j < 32; j++) {
      c.beginPath();
      for (let a = 0; a <= 201; a++) {
        const rot = (a / 200) * Math.PI * 2,
          radius = 10 * j * (1 + Math.sin(rot * k) * 0.091 + Math.sin(rot * 13) * 0.045);
        c.lineTo(x + radius * Math.cos(rot), y + 0.68 * radius * Math.sin(rot));
      }
      c.strokeStyle = '#7d542521';
      c.lineWidth = 1.1;
      c.stroke();
    }
  }
  const river = new Path2D('M584 -100 C379 80 791 139 611 325 S749 583 510 652 Q432 722 566 1000');
  for (const [line, col] of [
    [52, '#795c3b6a'],
    [46, '#f7da9a'],
    [37, '#54878a'],
    [31, '#81aca0'],
    [3, '#d8e6bf'],
  ] as const) {
    c.lineWidth = line;
    c.strokeStyle = col;
    c.stroke(river);
  }
  if (ch === 7)
    for (let i = 0; i < 42; i++)
      oval(c, '#588b88', 315 + i * 19, 828 + Math.cos(i * 0.3) * 44, 138, 101, 0.2);
  for (let i = 0; i < 8500; i++) oval(c, '#43281516', r() * w, r() * h, r() * 3.4 + 0.3, r() * 1.4 + 0.2);
  const points = markers(ch, short).map(([x, y]) => [(x * w) / 100, (y * h) / 100] as P);
  const room = (x: number, y: number, size: number) =>
    points.every(([a, b]) => Math.hypot(x - a, y - b) > size);
  for (let j = 0; j < 6; j++) {
    const x = r() * w,
      y = r() * h;
    for (let i = 0; i < 20; i++) {
      const a = x + r() * 340 - 150,
        b = y + r() * 170 - 90;
      if (room(a, b, 122)) pine(c, a, b, 14 + r() * 47, '#3e583dc9', r, '#819052');
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 16; i++) {
      const x = j % 2 === 0 ? i * 61 : 730 + i * 51,
        y = j < 2 ? (j ? 138 : 76) : 800 + j * 9;
      const yy = y + Math.cos(i * 0.7 + ch) * 45 + r() * 45;
      if (room(x, yy, 138)) scratch(c, x, yy, (0.5 + r() * 0.85) * (ch === 8 ? 1.44 : 1), r() * 0.4 - 0.2);
    }
  c.save();
  c.globalAlpha = 0.83;
  village(c, 260, 255, 0.74, false);
  c.restore();
  const route = new Path2D();
  route.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i],
      [px, py] = points[i - 1];
    route.bezierCurveTo(px + 111, py - 4, x - 119, y + 9, x, y);
  }
  for (const [line, col] of [
    [22, '#a07342'],
    [17, '#fee6aa'],
    [6, '#93321e'],
  ] as const) {
    c.lineWidth = line;
    c.strokeStyle = col;
    if (line === 6) c.setLineDash([10, 14]);
    c.stroke(route);
  }
  c.setLineDash([]);
  const [lastX, lastY] = points.at(-1)!;
  c.save();
  c.translate(lastX + 37, lastY - 38);
  c.scale(0.39, 0.39);
  watchtower(c);
  c.restore();
  // Compass rose.
  c.save();
  c.translate(115, 130);
  for (let i = 0; i < 16; i++) {
    const y = i % 4 ? (i % 2 ? 31 : 46) : 70;
    c.rotate(Math.PI / 8);
    poly(c, '#61452b', [-8, 0, 0, -y, 8, 0]);
    poly(c, '#ffe8aa', [0, 0, 0, 1 - y, 6, 0]);
  }
  oval(c, '#842d20', 0, 0, 7, 7);
  c.restore();
  for (const d of [12, 18, 25]) {
    c.lineWidth = d === 18 ? 3 : 1;
    c.strokeStyle = '#4e331aa2';
    c.strokeRect(d, d, w - d * 2, h - d * 2);
  }
}
