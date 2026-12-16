import { fit } from '../../src/art/cover.ts';
import { oval, poly, surface, type Pen } from '../../src/art/land.ts';
import { clamp, lerp, random, smooth, TAU } from '../../src/math.ts';
import { stroke, ink } from '../../v2/src/stone.ts';
import { tree, horizon, palettes, meadow, boulders } from '../../shared/country.ts';
import { fence, house } from '../../shared/homestead.ts';
import { roads, type Valley, type Lane } from './valleys.ts';

export type Spot = { x: number; y: number };
export type Board = {
  c: Pen;
  ground: HTMLCanvasElement;
  w: number;
  h: number;
  top: number;
  end: number;
  sky: number;
  z: number;
  small: boolean;
  left: number;
  width: number;
  centre: number;
  span: number;
  start: number;
  breadth: number;
  v: Valley;
  seed: number;
};
type Safe = { top: number; bottom: number; left: number; right: number };
// Rotating a screen changes the projection only. The distance along each
// path, the fronts, the player commands and the crossing stay in sync.
export function atlas(canvas: HTMLCanvasElement, v: Valley, seed: number, w: number, h: number, pad: Safe) {
  const width = w - pad.left - pad.right,
    top = pad.top,
    end = h - pad.bottom,
    height = end - top;
  const small = w / h < 1.05;
  const z = clamp(Math.min(width / (small ? 408 : 1090), height / (small ? 565 : 445)), 0.44, 1.65);
  const sky = top + height * (small ? 0.125 : 0.12);
  const start = small ? end - height * 0.11 : pad.left + width * 0.098;
  const span = small ? height * 0.716 : width * 0.804;
  const centre = small ? pad.left + width * 0.5 : top + height * 0.563;
  const breadth = small ? width : height * 0.89;
  const c = fit(canvas, w, h, 1.65);
  const g = surface(w, h, c.getTransform().a);
  const board: Board = {
    c,
    ground: g.canvas,
    w,
    h,
    top,
    end,
    sky,
    z,
    small,
    left: pad.left,
    width,
    centre,
    span,
    start,
    breadth,
    v,
    seed,
  };
  land(g, board);
  return board;
}
export function project(b: Board, at: number, offset: number): Spot {
  const along = b.start + ((b.span * at) / 100) * (b.small ? -1 : 1);
  return b.small ? { x: b.centre + offset, y: along } : { x: along, y: b.centre + offset };
}
export function position(b: Board, lane: Lane, at: number): Spot {
  const t = clamp(at / 100);
  const dir = lane ? 1 : -1;
  const bend = smooth(Math.min(t, 1 - t) / 0.24);
  const shape = 0.032 * Math.sin(t * TAU * 2) * (lane ? -1 : 1) + 0.021 * Math.sin(t * TAU * 3 + b.seed);
  const separation = (b.small ? 0.145 : 0.105) + bend * (b.small ? 0.126 : 0.146);
  return project(b, at, dir * b.breadth * (separation + bend * shape));
}
export function post(b: Board, lane: Lane, at: number, d: number) {
  const p = position(b, lane, at),
    offset = d * (lane === 0 ? -1 : 1);
  return { x: p.x + (b.small ? offset : 0), y: p.y + (!b.small ? offset : 0) };
}
export function road(b: Board, lane: Lane, a = 0, end = 100) {
  const points: number[] = [];
  for (let i = 0; i <= 72; i++) {
    const p = position(b, lane, lerp(a, end, i / 72));
    points.push(p.x, p.y);
  }
  return points;
}
export function camp(b: Board, side: number) {
  return project(b, side === 1 ? -1 : 101, 0);
}
export function command(b: Board, lane: Lane, enemy = false) {
  const a = enemy ? 97 : 3;
  return project(b, a, (lane ? 1 : -1) * b.breadth * (b.small ? 0.343 : 0.323));
}
export function pick(b: Board, x: number, y: number): Lane {
  return (b.small ? x : y) < b.centre ? 0 : 1;
}
export const wet = (b: Board) => b.v.goal !== 'towers' && b.v.goal !== 'siege';
export function stream(b: Board, q: number) {
  const first = position(b, 0, 50),
    second = position(b, 1, 50);
  const key = b.small ? 'x' : 'y';
  const t = (q - first[key]) / (second[key] - first[key]);
  return project(b, 50 + Math.sin(t * TAU) * 2.2 + Math.sin(t * TAU * 2) * 1.16, q - b.centre);
}
function river(c: Pen, b: Board) {
  const { w, h, z, sky } = b;
  const pts: number[] = [];
  const length = b.small ? w : h;
  c.save();
  c.beginPath();
  c.rect(0, sky, w, h - sky);
  c.clip();
  for (let i = 0; i <= 125; i++) {
    const { x, y } = stream(b, (length * i) / 125);
    pts.push(x, y);
  }
  for (const [width, col] of [
    [69, '#46463580'],
    [63, '#d2b66b'],
    [56, '#3f4835'],
    [52, '#214757'],
    [47, '#327580'],
    [37, '#489498'],
    [24, '#68b0a3'],
  ] as const)
    stroke(c, col, width * z, pts);
  const r = random(93);
  for (let i = 0; i < 290; i++) {
    const a = length * r(),
      { x, y } = stream(b, a);
    const dl = z * (r() - 0.5) * 46;
    const ox = b.small ? 0 : dl,
      oy = b.small ? dl : 0;
    oval(c, r() > 0.35 ? '#e6ffd072' : '#153f4642', x + ox, y + oy, z * (1 + 3 * r()), z * (0.3 + 1.2 * r()));
    if (i % 8 === 0) {
      const side = r() > 0.5 ? 1 : -1;
      oval(
        c,
        '#343d3459',
        x + (b.small ? 0 : 25 * z * side),
        y + (b.small ? 25 * z * side : 0),
        6 * z,
        3 * z,
      );
      oval(
        c,
        '#d6b371',
        x + (b.small ? 0 : 25 * z * side),
        y + (b.small ? 25 * z * side : 0) - 1.6 * z,
        4.9 * z,
        2.5 * z,
      );
    }
  }
  c.restore();
}
function bridge(c: Pen, b: Board, lane: Lane) {
  const { x, y } = position(b, lane, 50),
    a = position(b, lane, 43),
    d = position(b, lane, 57);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(d.y - a.y, d.x - a.x));
  c.scale(b.z, b.z);
  c.lineCap = 'butt';
  stroke(c, '#1c283a70', 54, [-45, 4, 48, 4]);
  stroke(c, ink, 54, [-47, 0, 47, 0]);
  for (let j = -44; j <= 44; j += 8) {
    stroke(c, ink, 9, [j, -25, j, 25]);
    stroke(c, j % 3 === 0 ? '#c57c39' : '#e5a452', 7, [j, -25, j, 25]);
    stroke(c, '#ffdf8a', 1.5, [j + 2, -25, j + 2, 25]);
  }
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    stroke(c, ink, 5, [-48, side * 22, 48, side * 22]);
    stroke(c, '#fed078', 2, [-48, side * 22, 48, side * 22]);
    for (const i of [-44, 0, 44]) {
      oval(c, ink, i, side * 22, 4.5, 4.5);
      oval(c, '#bd6b32', i - 0.6, side * 22 - 0.6, 3.2, 3.2);
      oval(c, '#ffda88', i - 0.9, side * 22 - 1.1, 2.7, 1.9);
    }
  }
  c.restore();
}
function land(c: Pen, b: Board) {
  const { w, h, z, sky, v, small } = b,
    palette = palettes[v.tone],
    r = random(164 + 73 * b.seed);
  const snow = v.tone === 4;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  horizon(c, w, sky, palette, 579 + 47 * b.seed, v.tone !== 1);
  meadow(c, w, sky, h, palette, r, z);
  const dots: Spot[] = [];
  for (const lane of roads) for (let j = 0; j <= 100; j += 2) dots.push(position(b, lane, j));
  const clear = (x: number, y: number, rad: number) => {
    if (y < sky - 26 * z || dots.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < (rad + 31 * z) ** 2))
      return false;
    if (wet(b)) {
      const p = stream(b, small ? x : y);
      if (Math.hypot(x - p.x, y - p.y) < rad + 30 * z) return false;
    }
    for (const sign of [1, -1]) {
      const p = camp(b, sign);
      if (Math.hypot(x - p.x, y - p.y) < rad + 73 * z) return false;
    }
    return true;
  };
  // Furrows and low limestone walls along the edges of the valley.
  for (let i = 0; i < 52; i++) {
    const x = r() * w,
      y = sky + r() * (h - sky);
    if (!clear(x, y, 37 * z)) continue;
    c.save();
    c.translate(x, y);
    c.rotate(r() * 0.8 - 0.42);
    c.scale(z, z);
    poly(c, snow ? '#ffffff34' : '#86653542', [-46, 0, 10, -24, 65, -8, 4, 17]);
    for (let j = 0; j < 8; j++) {
      stroke(c, snow ? '#37504940' : '#71522d67', 3, [-41 + j * 6, 1 - j * 2.9, 5 + j * 7, 13 - j * 2.88]);
      stroke(c, '#fce98e80', 1.8, [-40 + j * 6, 1 - j * 2.9, 6 + j * 7, 13 - j * 2.88]);
    }
    if (i % 3 === 0) fence(c, -39, 12, 73, 10, 6, true);
    c.restore();
  }
  if (wet(b)) river(c, b);
  else {
    // Mark the two passes through the low dry walls.
    const cross = small ? w : h;
    for (let ix = 0; ix < cross; ix += z * 14) {
      const p = project(b, 49 + Math.sin(ix / z / 69) * 2, ix - b.centre);
      if (clear(p.x, p.y, 8 * z)) boulders(c, p.x, p.y, 18 * z, palette, r);
    }
  }
  for (const lane of roads) {
    const pts = road(b, lane);
    for (const [col, width] of [
      ['#45352045', 63],
      ['#dbb36877', 59],
      ['#c39252', 52],
      [snow ? '#d4b681' : '#d6a95f', 49],
      [snow ? '#edd096' : '#e7bd79', 41],
    ] as const)
      stroke(c, col, width * z, pts);
    for (let i = 0; i < 385; i++) {
      const at = r() * 100,
        ox = (r() - 0.5) * 52 * z,
        { x, y } = post(b, lane, at, ox);
      oval(c, r() > 0.43 ? '#fff2b28a' : '#8a542554', x, y, (0.65 + r() * 2.8) * z, (0.32 + r() * 0.86) * z);
    }
    if (wet(b)) bridge(c, b, lane);
  }
  // Place tall scenery after the roads. Reserve the road itself, the
  // crossings and both camps, including room for animated silhouettes.
  const props: { x: number; y: number; size: number; kind: number }[] = [];
  for (let i = 0; i < 470; i++) {
    const x = w * r(),
      y = sky + (h - sky) * r();
    const size = (0.5 + r() * 0.64) * z,
      kind = i < 8 ? 2 : r() < (v.tone === 1 ? 0.78 : 0.49) ? 1 : 0;
    const radius = size * (kind === 2 ? 52 : kind ? 25 : 20);
    if (
      !clear(x, y - size * (kind ? 25 : 7), radius) ||
      props.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < (radius * 0.85 + a.size * 14) ** 2)
    )
      continue;
    props.push({ x, y, size, kind });
  }
  for (const { x, y, size, kind } of props.sort((a, d) => a.y - d.y)) {
    if (kind === 2) house(c, v.tone === 3 ? 'barn' : 'home', x, y, size * 0.84, snow);
    else if (kind) tree(c, x, y, (48 + 40 * r()) * size, palette, r, snow || r() > 0.48);
    else boulders(c, x, y, (20 + 34 * r()) * size, palette, r);
  }
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#101c26a8');
  shade.addColorStop(0.128, '#101c2600');
  shade.addColorStop(0.73, '#13141800');
  shade.addColorStop(1, '#08131cbe');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
}
