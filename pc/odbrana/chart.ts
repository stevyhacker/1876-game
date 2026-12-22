import { distance, pt, type Pair, type Road } from '../../v2/src/field.ts';
import {
  makeStage,
  conditions,
  leaders,
  type Climate,
  type Captain,
  type Stage,
} from '../../mobile/odbrana/campaign.ts';

// The only Workshop interchange format is bounded JSON. Paths, scripts, HTML,
// thumbnails and save data are never read from a contributor's map.
export type Lane = { join: number; nodes: Pair[] };
export type Chart = {
  version: 1;
  name: string;
  terrain: 0 | 2 | 3;
  weather: Climate;
  money: number;
  force: number;
  roads: Lane[];
  waves: string[][];
  boss: Captain | null;
  plots: Pair[] | null;
};
export const width = 1440,
  height = 810;
export const troops = 'lsghf';
export const template = (name: string): Chart => ({
  version: 1,
  name,
  terrain: 0,
  weather: 'sun',
  money: 330,
  force: 110,
  roads: [
    {
      join: 0,
      nodes: [
        [0, 165],
        [270, 164],
        [315, 492],
        [593, 650],
        [746, 426],
        [721, 155],
        [990, 127],
        [1137, 418],
        [1076, 654],
        [1317, 579],
        [1410, 356],
      ],
    },
    {
      join: 2,
      nodes: [
        [0, 649],
        [173, 642],
      ],
    },
  ],
  waves: [
    ['l', 's'],
    ['sl', 'll'],
    ['hg', 'ls'],
    ['lf', 'gl'],
    ['hgl', 'gsh'],
  ],
  boss: 'ram',
  plots: null,
});
export const chartSize = 24576;
const inside = (v: unknown, lo: number, hi: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
function record(row: unknown, keys: string[]): row is Record<string, unknown> {
  return (
    typeof row === 'object' &&
    row !== null &&
    !Array.isArray(row) &&
    Object.keys(row).length === keys.length &&
    keys.every((k) => Object.hasOwn(row, k))
  );
}
const pair = (a: unknown): a is Pair =>
  Array.isArray(a) && a.length === 2 && inside(a[0], 0, width) && inside(a[1], 34, height - 34);
const gap = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const titleOk = (v: unknown): v is string =>
  typeof v === 'string' &&
  v.length >= 1 &&
  v.length <= 42 &&
  /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .,'’()!-]*$/u.test(v);
export function validLayout(roads: Lane[]) {
  if (!Array.isArray(roads) || !inside(roads.length, 1, 4)) return false;
  for (const [i, r] of roads.entries()) {
    if (!record(r, ['join', 'nodes']) || !Array.isArray(r.nodes) || !inside(r.nodes.length, i ? 1 : 3, 18))
      return false;
    if (!inside(r.join, i ? 1 : 0, i ? roads[0].nodes.length - 2 : 0) || !r.nodes.every(pair)) return false;
    if (r.nodes[0][0] !== 0 || (!i && r.nodes.at(-1)![0] !== 1410)) return false;
    const knots = i ? [...r.nodes, roads[0].nodes[r.join]] : r.nodes;
    for (let j = 1; j < knots.length; j++)
      if (gap(knots[j], knots[j - 1]) < 58 || knots[j][0] < 52) return false;
    if (roads.slice(0, i).some((p) => gap(p.nodes[0], r.nodes[0]) < 65)) return false;
  }
  return true;
}
export function clearPlot(roads: Road[], xy: Pair, others: Pair[]) {
  const [x, y] = xy,
    p = pt(x, y);
  return (
    x >= 58 &&
    x <= width - 70 &&
    y >= 70 &&
    y <= height - 62 &&
    !others.some((other) => gap(xy, other) < 112) &&
    distance(roads[0].dots.at(-1)!, p) >= 120 &&
    roads.every((r) => distance(r.closest(p), p) >= 72)
  );
}
export function toStage(c: Chart, id: number, preview = false): Stage {
  const layout = c.roads
    .map(({ join, nodes }, i) => (i ? join + ':' : '') + nodes.map((xy) => xy.join(',')).join(' '))
    .join('|');
  const waves = c.waves
    .map((wave, i) =>
      wave.map((lane, k) => (c.boss && i === c.waves.length - 1 && !k ? 'b' : '') + lane).join('/'),
    )
    .join(' ');
  const m = makeStage(
    [
      c.name,
      c.name,
      c.terrain,
      c.weather,
      c.money,
      layout,
      waves,
      c.boss ?? undefined,
      { width, height, pads: 16, strength: c.force / 100 },
    ],
    id,
  );
  if (c.plots) {
    if (
      !preview &&
      (!inside(c.plots.length, 5, 22) || c.plots.some((p, i) => !clearPlot(m.roads, p, c.plots!.slice(0, i))))
    )
      throw Error('Invalid build sites');
    const sites = c.plots.map(([x, y]) => pt(x, y));
    Object.defineProperty(m, 'sites', { value: sites, enumerable: true });
  }
  if (!preview && m.sites.length < 5) throw Error('Too few sites');
  return m;
}
export function decodeChart(value: unknown): Chart {
  if (
    !record(value, [
      'version',
      'name',
      'terrain',
      'weather',
      'money',
      'force',
      'roads',
      'waves',
      'boss',
      'plots',
    ]) ||
    value.version !== 1 ||
    !titleOk(value.name) ||
    ![0, 2, 3].includes(value.terrain as number) ||
    typeof value.weather !== 'string' ||
    !Object.hasOwn(conditions, value.weather) ||
    !inside(value.money, 100, 950) ||
    !inside(value.force, 60, 280) ||
    !validLayout(value.roads as Lane[]) ||
    !Array.isArray(value.waves) ||
    !inside(value.waves.length, 1, 12) ||
    !(value.boss === null || (typeof value.boss === 'string' && Object.hasOwn(leaders, value.boss))) ||
    !(
      value.plots === null ||
      (Array.isArray(value.plots) && inside(value.plots.length, 5, 22) && value.plots.every(pair))
    )
  )
    throw Error('Invalid map');
  const c = value as Chart;
  for (const wave of c.waves) {
    if (
      !Array.isArray(wave) ||
      wave.length !== c.roads.length ||
      !wave.every((v) => typeof v === 'string' && /^[lsghf]{0,6}$/.test(v)) ||
      !wave.some(Boolean)
    )
      throw Error('Invalid waves');
  }
  toStage(c, 0);
  return c;
}
export function parseChart(text: string): Chart {
  if (typeof text !== 'string' || text.length > chartSize) throw Error('Oversize map');
  return decodeChart(JSON.parse(text));
}
