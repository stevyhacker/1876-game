import { clamp, lerp } from '../../src/math.ts';

export interface Point {
  x: number;
  y: number;
}
export type Pair = [number, number];
export const pt = (x: number, y: number): Point => ({ x, y });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const mix = (a: Point, b: Point, t: number) => pt(lerp(a.x, b.x, t), lerp(a.y, b.y, t));
export const WIDTH = 1000,
  HEIGHT = 600;
type Marker = Point & { d: number };
export type Foot = Point & { road: number; d: number };

// Round switchbacks once and measure the same line for walking, drawing and orders.
export class Road {
  dots: Marker[] = [];
  length = 0;
  constructor(points: Pair[]) {
    const nodes = points.map(([x, y]) => pt(x, y));
    const add = (p: Point) => {
      const last = this.dots.at(-1);
      if (last) {
        const d = distance(p, last);
        if (d < 0.001) return;
        this.length += d;
      }
      this.dots.push({ ...p, d: this.length });
    };
    add(nodes[0]);
    for (let i = 1; i < nodes.length - 1; i++) {
      const knot = nodes[i],
        prev = nodes[i - 1],
        next = nodes[i + 1];
      const bend = Math.min(94, 0.48 * distance(knot, prev), 0.48 * distance(knot, next));
      const start = mix(knot, prev, bend / distance(knot, prev));
      const end = mix(knot, next, bend / distance(knot, next));
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        add(mix(mix(start, knot, t), mix(knot, end, t), t));
      }
    }
    add(nodes.at(-1)!);
  }
  at(d: number, offset = 0): Point {
    let lo = 0,
      hi = this.dots.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (this.dots[mid].d <= d) lo = mid;
      else hi = mid;
    }
    const a = this.dots[lo],
      b = this.dots[hi],
      span = b.d - a.d;
    const f = clamp((d - a.d) / span),
      side = offset / span;
    return pt(lerp(a.x, b.x, f) - (b.y - a.y) * side, lerp(a.y, b.y, f) + (b.x - a.x) * side);
  }
  closest(p: Point): Marker {
    let best = Infinity,
      d = 0;
    for (let i = 1; i < this.dots.length; i++) {
      const a = this.dots[i - 1],
        b = this.dots[i],
        dx = b.x - a.x,
        dy = b.y - a.y;
      const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy));
      const r = (p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2;
      if (r < best) {
        best = r;
        d = lerp(a.d, b.d, t);
      }
    }
    return { ...this.at(d), d };
  }
}
export function nearest(roads: Road[], p: Point, margin = 0): Foot {
  let best = Infinity,
    goal: Foot | undefined;
  for (const [road, route] of roads.entries()) {
    const d = clamp(route.closest(p).d, margin, route.length - margin);
    const spot = route.at(d);
    const delta = distance(p, spot);
    if (delta < best) {
      best = delta;
      goal = { ...spot, road, d };
    }
  }
  return goal!;
}

export type Troop = 'line' | 'scout' | 'guard' | 'horse' | 'standard' | 'chief';
export type Group = [road: number, kind: Troop, count: number, gap?: number, delay?: number];
export interface Wave {
  title: string;
  groups: Group[];
}
export const wave = (title: string, ...groups: Group[]): Wave => ({ title, groups });
interface Field {
  name: string;
  roman: string;
  when: string;
  aim: string;
  after: string;
  money: number;
  roads: Road[];
  sites: Point[];
  start: Point;
  waves: Wave[];
}
export function field(
  name: string,
  roman: string,
  when: string,
  aim: string,
  after: string,
  money: number,
  roads: Pair[][],
  sites: Pair[],
  start: Pair,
  waves: Wave[],
): Field {
  return {
    name,
    roman,
    when,
    aim,
    after,
    money,
    roads: roads.map((nodes) => new Road(nodes)),
    sites: sites.map(([x, y]) => pt(x, y)),
    start: pt(...start),
    waves,
  };
}

// Each entry is a separate front. Joined roads share the last control points,
// so both detachments visibly follow the same path to the defending flag.
const village: Pair[] = [
  [0, 306],
  [140, 302],
  [227, 142],
  [422, 115],
  [467, 262],
  [323, 435],
  [439, 510],
  [639, 478],
  [647, 229],
  [772, 166],
  [846, 304],
  [974, 306],
];
const bridge: Pair[] = [
  [480, 318],
  [620, 318],
  [698, 470],
  [836, 425],
  [832, 280],
  [973, 248],
];
const bivouac: Pair[] = [
  [676, 300],
  [782, 320],
  [854, 169],
  [969, 171],
];
const summit: Pair[] = [
  [710, 325],
  [778, 198],
  [861, 312],
  [976, 313],
];

export const fields: Field[] = [
  field(
    'Grahovo',
    'I',
    'Početak jula 1876.',
    'Sačuvaj prilaz selu.',
    'S Grahova su crnogorski bataljoni krenuli prema Hercegovini. Na putu su im se pridružili hercegovački ustanici.',
    225,
    [village],
    [
      [248, 286],
      [365, 209],
      [133, 413],
      [484, 385],
      [292, 529],
      [557, 152],
      [733, 335],
      [752, 498],
    ],
    [808, 248],
    [
      wave('Izvidnica', [0, 'line', 7, 1.18]),
      wave('U trku', [0, 'line', 4], [0, 'scout', 6, 0.68]),
      wave('Zbijeni redovi', [0, 'line', 9, 0.57], [0, 'guard', 2, 1.1], [0, 'scout', 4]),
      wave('Garda', [0, 'guard', 3], [0, 'line', 6, 0.63], [0, 'guard', 2], [0, 'scout', 5, 0.51]),
      wave(
        'Pod barjakom',
        [0, 'standard', 1],
        [0, 'guard', 4, 0.84],
        [0, 'line', 10, 0.48],
        [0, 'scout', 7, 0.58],
        [0, 'guard', 2],
      ),
    ],
  ),
  field(
    'Bišina',
    'II',
    'Jul 1876.',
    'Zadrži oba prilaza mostu.',
    'Poslije neuspjeha kod Bišine, nedaleko od Nevesinja, Sjeverni odred povukao se prema crnogorskoj granici.',
    285,
    [
      [[0, 146], [167, 134], [293, 269], [322, 107], [441, 125], ...bridge],
      [[0, 469], [148, 467], [230, 330], [324, 505], [455, 465], ...bridge],
    ],
    [
      [148, 249],
      [331, 356],
      [379, 226],
      [272, 537],
      [594, 197],
      [595, 438],
      [741, 325],
      [839, 539],
      [846, 125],
    ],
    [562, 318],
    [
      wave('Dvije staze', [0, 'line', 7, 1.08], [1, 'line', 7, 1, 1.5]),
      wave('Brza smjena', [1, 'scout', 8, 0.75], [0, 'guard', 3, 1.6, 0.8], [0, 'line', 5]),
      wave('Prvi konjanici', [0, 'horse', 3, 1.9], [1, 'line', 10, 0.76, 0.8], [0, 'scout', 6, 0.68]),
      wave(
        'Prolaz kroz šumu',
        [1, 'standard', 1],
        [0, 'guard', 5, 1.25],
        [1, 'line', 11, 0.64],
        [0, 'horse', 3, 1.15],
      ),
      wave(
        'S obje strane',
        [0, 'horse', 5, 1.05],
        [1, 'guard', 5, 1.15],
        [1, 'scout', 9, 0.48],
        [0, 'line', 8, 0.6],
      ),
      wave(
        'Preko mosta',
        [1, 'guard', 5, 0.95],
        [0, 'standard', 1],
        [0, 'line', 12, 0.6],
        [1, 'horse', 5, 1],
        [0, 'guard', 4],
        [1, 'scout', 5],
      ),
    ],
  ),
  field(
    'Vrbica',
    'III',
    '27. jul 1876. · Predveče',
    'Odbrani logor prije svitanja.',
    'Uoči bitke crnogorski borci i hercegovački ustanici okupili su se kod sela Vrbice. Osmanska vojska stigla je u Bileću.',
    315,
    [
      [[0, 184], [178, 162], [267, 366], [466, 382], [421, 129], [595, 126], ...bivouac],
      [[0, 460], [201, 481], [295, 272], [394, 205], [521, 493], [702, 482], ...bivouac],
    ],
    [
      [113, 303],
      [271, 158],
      [365, 304],
      [378, 491],
      [535, 256],
      [592, 372],
      [692, 134],
      [801, 444],
      [911, 308],
    ],
    [696, 301],
    [
      wave('U sumrak', [0, 'line', 7, 0.76], [1, 'scout', 7, 0.84, 0.85], [0, 'guard', 2]),
      wave(
        'Noćna straža',
        [1, 'guard', 5, 1.2],
        [0, 'horse', 4, 1.55],
        [1, 'line', 6, 0.75],
        [0, 'scout', 5, 0.6],
      ),
      wave(
        'Osmanski barjaci',
        [0, 'standard', 1],
        [1, 'standard', 1, 1, 2],
        [0, 'line', 10, 0.62],
        [1, 'line', 11, 0.58],
        [0, 'horse', 3],
      ),
      wave('Konjica', [1, 'horse', 6, 1.18], [0, 'guard', 6, 1.12], [0, 'scout', 8, 0.48], [1, 'horse', 3, 0.92]),
      wave(
        'Među borovima',
        [0, 'line', 14, 0.53],
        [1, 'guard', 6, 1.07, 1],
        [0, 'standard', 2, 1.3],
        [1, 'horse', 5, 1.08],
        [0, 'guard', 4],
      ),
      wave(
        'Pred zoru',
        [0, 'guard', 6, 0.84],
        [1, 'horse', 6, 1.4],
        [1, 'scout', 10, 0.48],
        [0, 'horse', 4, 0.87],
        [0, 'guard', 4],
      ),
      wave(
        'Napad na logor',
        [1, 'guard', 5, 0.9],
        [0, 'standard', 2, 1.6],
        [0, 'guard', 7, 0.84],
        [1, 'standard', 1],
        [1, 'line', 12, 0.48],
        [0, 'horse', 6, 0.99],
        [1, 'horse', 5, 0.96],
      ),
    ],
  ),
  field(
    'Vučji do',
    'IV',
    '28. jul 1876. · Jutro',
    'Izdrži osam talasa i sačuvaj barjak.',
    'Na Vučjem dolu crnogorska vojska i hercegovački ustanici pod vođstvom knjaza Nikole odnijeli su pobjedu. Velji rat trajao je do 1878. godine.',
    365,
    [
      [[0, 112], [170, 105], [310, 247], [363, 99], [609, 122], ...summit],
      [[0, 306], [168, 309], [327, 432], [479, 238], [569, 308], ...summit],
      [[0, 499], [179, 503], [284, 392], [452, 496], [621, 482], ...summit],
    ],
    [
      [126, 209],
      [129, 406],
      [280, 96],
      [314, 305],
      [428, 188],
      [509, 383],
      [578, 223],
      [705, 502],
      [820, 410],
      [878, 142],
    ],
    [730, 282],
    [
      wave(
        'Tri pravca',
        [0, 'line', 7, 1.09],
        [1, 'line', 6, 0.97, 2.1],
        [2, 'scout', 7, 0.83, 1],
        [1, 'guard', 2],
      ),
      wave(
        'Prvi pritisak',
        [0, 'scout', 6, 0.8],
        [1, 'guard', 5, 1.3],
        [2, 'horse', 5, 1.28, 0.92],
        [0, 'line', 6, 0.7],
        [1, 'scout', 5, 0.68],
      ),
      wave(
        'Na visoravni',
        [0, 'guard', 6, 1.23],
        [1, 'standard', 2, 1.8],
        [1, 'line', 9, 0.69],
        [2, 'line', 10, 0.83],
        [0, 'horse', 3],
      ),
      wave(
        'Konjanici iz doline',
        [0, 'horse', 6, 1.27],
        [1, 'horse', 5, 1.06, 1.65],
        [2, 'horse', 6, 1.06, 3.2],
        [1, 'guard', 5],
      ),
      wave(
        'Zastave u dimu',
        [2, 'standard', 2, 1.25],
        [2, 'line', 12, 0.58],
        [1, 'guard', 7, 1.05],
        [0, 'line', 10, 0.67],
        [1, 'horse', 4],
        [0, 'guard', 4],
      ),
      wave(
        'Juriš garde',
        [0, 'guard', 7, 1.03],
        [1, 'guard', 6, 1.12, 0.7],
        [2, 'guard', 6, 1.08, 1],
        [0, 'scout', 8, 0.51],
        [1, 'horse', 6, 0.8],
        [2, 'line', 6, 0.59],
      ),
      wave(
        'Obruč',
        [0, 'standard', 2],
        [1, 'horse', 7, 1.19],
        [2, 'standard', 2, 1.3],
        [0, 'guard', 7, 0.91],
        [2, 'guard', 7, 0.91],
        [1, 'line', 10, 0.48],
        [0, 'horse', 5, 1.3],
        [2, 'horse', 5, 1.1],
      ),
      wave(
        'Zapovjednik',
        [0, 'guard', 5, 1.17],
        [1, 'line', 7, 0.67],
        [2, 'guard', 5, 1.2],
        [1, 'chief', 1, 1, 1.2],
        [0, 'horse', 6, 1.1],
        [2, 'standard', 1],
        [2, 'horse', 5, 1.15],
        [1, 'guard', 7, 0.85],
        [2, 'scout', 7, 0.57],
        [0, 'line', 10, 0.49],
      ),
    ],
  ),
];

export const troops: Record<
  Troop,
  { name: string; hp: number; speed: number; reward: number; cost: number; hit: number; info: string }
> = {
  line: { name: 'Pješak', hp: 65, speed: 65, reward: 9, cost: 1, hit: 9, info: 'Napreduje u velikim grupama.' },
  scout: {
    name: 'Izviđač',
    hp: 43,
    speed: 108,
    reward: 7,
    cost: 1,
    hit: 6,
    info: 'Brz i lak. Zvonik ga usporava.',
  },
  guard: {
    name: 'Gardista',
    hp: 170,
    speed: 49,
    reward: 14,
    cost: 2,
    hit: 18,
    info: 'Otporniji na kule. Zadrži ga kod gradine.',
  },
  horse: {
    name: 'Konjanik',
    hp: 123,
    speed: 121,
    reward: 13,
    cost: 2,
    hit: 21,
    info: 'Juri prema barjaku. Zaustavi ga pojačanjem.',
  },
  standard: {
    name: 'Barjaktar',
    hp: 152,
    speed: 55,
    reward: 15,
    cost: 2,
    hit: 12,
    info: 'Ubrzava obližnje osmanske jedinice.',
  },
  chief: {
    name: 'Zapovjednik',
    hp: 1990,
    speed: 46,
    reward: 110,
    cost: 20,
    hit: 64,
    info: 'Ako se probije do barjaka, bitka je izgubljena.',
  },
};

export function schedule(wave: Wave) {
  const timers: number[] = [];
  const events: { road: number; kind: Troop; time: number }[] = [];
  for (const [road, kind, count, gap = 0.91, delay = 0] of wave.groups) {
    timers[road] = (timers[road] ?? 0) + delay;
    for (let i = 0; i < count; i++) {
      events.push({ road, kind, time: timers[road] });
      timers[road] += gap;
    }
  }
  return events.sort((a, b) => a.time - b.time);
}

export function nextWave(stage: number, n: number): Wave {
  const field = fields[stage];
  if (n < field.waves.length) return field.waves[n];
  const sequence: Troop[] = [
    'line',
    'horse',
    'guard',
    'standard',
    'scout',
    'guard',
    'line',
    'horse',
    'guard',
    'standard',
    'horse',
  ];
  const groups: Group[] = [];
  const round = n - field.waves.length;
  for (let road = 0; road < field.roads.length; road++) {
    for (let i = 0; i < 4; i++) {
      const kind = sequence[(round * 3 + road * 2 + i + stage) % sequence.length];
      groups.push([road, kind, kind === 'standard' ? 2 : kind === 'line' ? 10 : 6, 0.69, 0.2 * road]);
    }
  }
  if (round % 4 === 3) groups.push([round % field.roads.length, 'chief', 1]);
  return wave('Beskrajna straža', ...groups);
}
