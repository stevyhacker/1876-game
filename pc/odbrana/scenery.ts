import { clamp, random } from '../../src/math.ts';
import { oval, poly, pine, ridge, skyline, wash, type Pen, type Seed } from '../../src/art/land.ts';
import { path, stroke } from '../../v2/src/stone.ts';
import type { Stage } from '../../mobile/odbrana/campaign.ts';
import type { Palette, TerrainStyle } from '../../v2/src/terrain.ts';
import type { Atlas } from '../../v2/src/map.ts';
import type { Pair, Point } from '../../v2/src/field.ts';

type Swatches = [string, string, string, string, string, string, string];
function palette([sky, peak, field, pines, earth, rock, grass]: Swatches): Palette {
  const swatch = (list: string) => list.split(' ').map((color) => '#' + color);
  return {
    sky: swatch(sky),
    peak: swatch(peak),
    field: swatch(field),
    pines: swatch(pines),
    earth: swatch(earth),
    rock: swatch(rock),
    grass: swatch(grass),
  };
}
const lake = palette([
  '82b6b7 f5d58c f6ca77',
  '53747a b9ceb2 2b555e ffd998',
  '5c835e 85a861 b4b45b 85a150 476e4a',
  '142e34 1c463d 52773b a5b555',
  '714027 ab6337 d5914f ecc279 fce697',
  '334644 778474 d5c998',
  '72843d d9c952 ffd580 569045 2b633f',
]);
const dusk = palette([
  '3e3864 da785a f8bf68',
  '54485f a46751 343b58 f9b578',
  '744637 974632 b8683a a35832 533734',
  '172336 453533 7c603a dd8b41',
  '4a3128 944521 ca7c40 eea96c ffd59b',
  '4c3236 8c5644 d68c61',
  '785137 e68a41 ffce77 9c4f33 564025',
]);
const moon = palette([
  '1d2c47 5b6793 ff9e60',
  '293750 426184 172943 9ac4cc',
  '1e4952 345968 526c66 315558 192e42',
  '071a2a 10283d 15444d 3a665c',
  '19273b 615045 8c6a50 bd9666 f1c77d',
  '17233a 3c4961 77989b',
  '4b7271 6e8c69 d5a963 2a514e 173944',
]);
const alpine = palette([
  '387da1 a0ced5 ffde91',
  '56798c b4bfb5 244060 f8ebcb',
  '39615b 4e7a71 8c9c70 597956 314651',
  '0c2536 163849 285249 68917b',
  '533e32 945636 c48c54 eaba7a ffdf94',
  '2c3949 667585 c6c9b7',
  '526b52 cbc76c f7e8a1 698245 214440',
]);
const ice = palette([
  '356785 9bc7da f2edc9',
  '6288a0 dce8ea 294966 fbf6da',
  '7b98b2 acc7d8 e8e6dd bccfdb 6e8ca4',
  '162f43 193348 457180 91aeb6',
  '50423e 865638 b28052 daa669 f2cf8a',
  '3b475c 748496 fff5e2',
  '83a4be e8f2f4 fdf6ee 96b3bc 657c95',
]);
// Each bank follows the actual tower sites and road geometry in screen
// space. Even a very short window cannot put a building site in the lake.
function obstacles(a: Atlas, s: Stage) {
  const samples = s.sites.map((q) => ({ ...a.screen(q), r: 67 * a.u }));
  for (const road of s.roads) {
    for (let d = 0; d < road.length + 10; d += 10) samples.push({ ...a.screen(road.at(d)), r: 50 * a.u });
  }
  return samples;
}
export function shore(a: Atlas, s: Stage) {
  const { width: w, u } = a;
  const obstaclesHere = obstacles(a, s);
  const horizon = a.top + 7 * u;
  const line: number[] = [];
  const n = Math.ceil(w / Math.max(4, 7 * u));
  for (let i = 0; i <= n; i++) {
    const x = (i * w) / n;
    let y = horizon + (127 + 53 * Math.sin((i / n) * 17 + s.id * 3) + 29 * Math.sin((i / n) * 33)) * u;
    for (const p of obstaclesHere)
      y = Math.min(y, p.y - p.r + Math.max(0, Math.abs(p.x - x) - p.r * 0.8) * 0.59);
    line.push(Math.max(horizon + 8 * u, y));
  }
  const at = (x: number) => line[clamp(Math.round((n * x) / w), 0, n)];
  return { at, horizon, line };
}
function boat(c: Pen, x: number, y: number, u: number, angle: number, night: boolean) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(u, u);
  oval(c, '#0a263e73', 0, 4, 38, 6);
  path(c, 'M-42 -8 Q-8 1 42 -9 L31 1Q3 10 -29 3Z', night ? '#453229' : '#733f22', '#192b33', 2);
  path(c, 'M-40 -8Q-5 -15 41 -9Q0 1 -40 -8', '#3e2b25', '#da8940', 2.3);
  for (const i of [-22, -10, 4, 17]) stroke(c, '#efb654', 2, [i, -10, i + 3, -6]);
  stroke(c, '#f2d585', 1.5, [-16, -12, 12, 10, 20, 11]);
  stroke(c, '#c69254', 2, [3, -7, 20, -21, 28, -23]);
  poly(c, '#b7602c', [-6, -6, -5, -17, 4, -19, 9, -6]);
  oval(c, '#251b1c', 1, -19, 4.4, 4.2);
  oval(c, '#c9351b', 1, -22, 4, 1.9);
  if (night) {
    oval(c, '#ffcb5866', -25, -12, 8, 8);
    oval(c, '#fff2ab', -25, -12, 3, 3);
  }
  c.restore();
}
type Ripples = (c: Pen, time: number) => void;
type Landscape = TerrainStyle & { water?: Ripples };
function skadar(c: Pen, a: Atlas, s: Stage, r: Seed, style: Landscape) {
  const { width: w, u } = a,
    { at, horizon, line } = shore(a, s);
  const night = s.terrain === 2,
    sunset = s.terrain === 3;
  const coast = line.flatMap((y, i) => [(w * i) / (line.length - 1), y + (r() - 0.5) * u * 7]);

  const peaks = skyline(
    Array.from({ length: 26 }, (_, i): Pair => [
      (i * w) / 25,
      horizon - (22 + 18 * Math.cos(i * 1.25) + r() * 27) * u,
    ]),
    16 * u,
    100 + s.id,
  );
  ridge(c, peaks, horizon + 2, style.palette.peak, 192 + s.id, 0.75);
  stroke(c, night ? '#141f2a' : '#625333', 11 * u, coast);
  stroke(c, night ? '#524c45' : '#dfb267', 5 * u, coast);
  c.save();
  c.beginPath();
  c.moveTo(0, horizon);
  c.lineTo(w, horizon);
  for (let i = coast.length - 2; i >= 0; i -= 2) c.lineTo(coast[i], coast[i + 1]);
  c.closePath();
  c.clip();
  const lakeH = horizon + 158 * u;
  c.fillStyle = wash(
    c,
    horizon,
    lakeH,
    night
      ? ['#616896', '#193e5e', '#155572', '#233f55']
      : sunset
        ? ['#fec588', '#748884', '#396979', '#203e57']
        : ['#b9dace', '#5aabb2', '#247888', '#185574'],
  );
  c.fillRect(0, horizon, w, lakeH + 130 * u);
  for (let i = 0; i < 1000; i++) {
    const x = r() * w,
      y = horizon + r() * u * 222;
    const shimmer = Math.abs(x - 0.72 * w) < u * (22 + 49 * r());
    const tint = shimmer ? (night ? '#ace6edb8' : '#ffef9dac') : i % 2 ? '#ceeeef55' : '#0c305d4a';
    oval(c, tint, x, y, (1 + r() * 11) * u, (0.35 + r() * 0.85) * u);
  }
  stroke(c, night ? '#60a9b3' : '#94d3cc', 8 * u, coast);
  stroke(c, night ? '#91bfcb' : '#d2f0c7', 3 * u, coast);
  const moored: Array<{ x: number; y: number; size: number; angle: number }> = [];
  const glints = Array.from({ length: 74 }, () => {
    const x = r() * w;
    return { x, y: horizon + (at(x) - horizon) * (0.14 + r() * 0.66), d: r() * 6.28, v: 0.7 + r() * 1.1 };
  });
  for (let trial = 0; trial < 65 && moored.length < 3; trial++) {
    const x = (0.074 + r() * 0.85) * w;
    const depth = Math.min(at(x - 37 * u), at(x), at(x + 37 * u)) - horizon;
    if (depth < 53 * u || moored.some((prev) => Math.abs(x - prev.x) < w * 0.216)) continue;
    moored.push({
      x,
      y: horizon + depth * 0.62,
      size: Math.min(0.95, depth / (107 * u)) * u,
      angle: (r() - 0.45) * 0.29,
    });
  }
  c.restore();
  style.water = (c, t) => {
    c.save();
    for (const { x, y, d, v } of glints) {
      const phase = d + t * v,
        shine = Math.sin(phase);
      c.globalAlpha = 0.12 + 0.3 * shine ** 2;
      oval(
        c,
        night ? '#b0ebff' : '#fff5cf',
        x + Math.cos(phase) * u * 6,
        y,
        (1 + shine ** 2 * 8) * u,
        0.88 * u,
      );
    }
    c.globalAlpha = 0.9;
    for (const [i, { x, y, size, angle }] of moored.entries()) {
      const phase = t * 1.28 + i * 2;
      boat(
        c,
        x + Math.cos(phase * 0.53) * u * 3,
        y + Math.sin(phase) * u * 1.4,
        size,
        angle + Math.cos(phase) * 0.028,
        night,
      );
    }
    c.restore();
  };
  for (let i = 0; i < 135; i++) {
    const x = r() * w,
      y = at(x);
    if (r() > 0.68) continue;
    const h = (5 + r() * 11) * u;
    for (let j = 0; j < 7; j++) {
      const base = x + u * (j - 3) * 2.3,
        lean = (r() - 0.64) * 14 * u;
      const peak = y - h * (0.5 + r() * 0.95);
      poly(c, night ? (j % 2 ? '#396660' : '#203d45') : j % 2 ? '#a9b847' : '#425934', [
        base - 1.8 * u,
        y + 4 * u,
        base + lean,
        peak,
        base + 1.8 * u,
        y + 4 * u,
      ]);
      if (j === 3) oval(c, night ? '#927258' : '#cc853d', base + lean, peak, 1.22 * u, 3.1 * u, -0.23);
    }
  }
  return (p: Point, radius: number, tall: number) => p.y - tall * u > at(p.x) + radius * 0.6 * u;
}
function heights(c: Pen, a: Atlas, s: Stage, p: Palette, r: Seed) {
  const { width: w, height: h, u } = a;
  const end = a.top + 32 * u,
    night = s.terrain === 2;
  // A high limestone skyline with snow pockets and progressively darker cuts.
  const peaks = [
    0.78, 0.49, 0.65, 0.26, 0.5, 0.08, 0.29, 0.18, 0.57, 0.38, 0.52, 0.1, 0.46, 0.28, 0.52, 0.6, 0.29, 0.55,
    0.73,
  ];
  const points = peaks.map((v, i): Pair => [(i * w) / (peaks.length - 1), end * (v + r() * 0.079)]);
  const line = skyline(points, 17 * u, s.id + 192);
  ridge(c, line, end + 16 * u, p.peak, 47 + s.id, 1.2);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    if (y > end * 0.5) continue;
    const k = (end - y) * 0.64;
    poly(c, night ? '#a3cad1aa' : '#fff6dda9', [
      x - k * 0.57,
      y + k * 0.7,
      x - 0.17 * k,
      y + 0.2 * k,
      x,
      y + 2 * u,
      x + 0.57 * k,
      y + k * 0.65,
      x + 0.26 * k,
      y + 0.51 * k,
      x + 0.2 * k,
      y + 0.61 * k,
      x - 0.05 * k,
      y + 0.27 * k,
      x - 0.28 * k,
      y + 0.61 * k,
      x - 0.32 * k,
      y + 0.47 * k,
    ]);
  }
  // A broken forest edge hides the cut between the peaks and meadow.
  const skirt = skyline(
    Array.from({ length: 24 }, (_, i): Pair => [(i * w) / 23, end + (12 + r() * 14) * u]),
    8 * u,
    s.id + 70,
  );
  const foot = skirt.slice().reverse().flat();
  poly(c, p.pines[1], [0, end - u * 11, w, end - u * 11, ...foot]);
  poly(c, p.pines[0] + '63', [
    0,
    end + 3 * u,
    w,
    end + 3 * u,
    ...foot.map((n, i) => (i % 2 ? n + 5 * u : n)),
  ]);
  for (let i = 0; i < 475; i++) {
    const x = r() * w,
      y = end + (r() - 0.4) * 39 * u;
    pine(c, x, y, (15 + r() * 43) * u, p.pines[i % 2], r, p.pines[2]);
  }
  const frost = s.weather === 'frost';
  for (let i = 0; i < (frost ? 195 : 74); i++) {
    const x = r() * w,
      y = end + r() * (h - end),
      size = (17 + r() * 61) * u;
    const shade = night ? '#bfd6e722' : frost ? '#fefbef80' : '#d4eee639';
    poly(c, shade, [
      x - size,
      y,
      x - size * 0.6,
      y - size * 0.12,
      x,
      y - size * 0.065,
      x + size * 0.6,
      y - size * 0.23,
      x + size,
      y,
      x + size * 0.36,
      y + size * 0.09,
      x - size * 0.34,
      y + size * 0.15,
    ]);
  }
  return (q: Point, _radius: number, tall: number) => q.y - tall * u > end - 7 * u;
}
export function scenery(s: Stage): Landscape | undefined {
  if (s.chapter !== 7 && s.chapter !== 8) return;
  const coast = s.chapter === 7;
  const p =
    s.terrain === 2 ? moon : coast ? (s.terrain === 3 ? dusk : lake) : s.weather === 'frost' ? ice : alpine;
  const look: Landscape = {
    palette: p,
    paint: (c, a) => {
      const r = random(2156 + s.id);
      return coast ? skadar(c, a, s, r, look) : heights(c, a, s, p, r);
    },
  };
  return look;
}
