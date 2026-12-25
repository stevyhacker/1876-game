import { clamp, random, TAU } from '../../src/math.ts';
export type Season = 0 | 1 | 2 | 3;
export const seasons = ['Proljeće', 'Ljeto', 'Jesen', 'Zima'];
export const landscape = ['Selo u Kučima', 'Kučka planina', 'Selo u Kučima', 'Selo u Kučima'];
export type Good = 'wood' | 'stone' | 'hay' | 'milk' | 'cheese';
export const supplies: Good[] = ['wood', 'stone', 'hay', 'milk', 'cheese'];
export const names: Record<Good, string> = {
  wood: 'Drvo',
  stone: 'Kamen',
  hay: 'Sijeno',
  milk: 'Mlijeko',
  cheese: 'Sir',
};
export type Cost = Partial<Record<Good, number>>;
export type Kind =
  | 'home'
  | 'hut'
  | 'dairy'
  | 'pen'
  | 'barn'
  | 'haystack'
  | 'sawmill'
  | 'quarry'
  | 'spring'
  | 'orchard'
  | 'pine'
  | 'garden'
  | 'wall'
  | 'fire';
export type Wild = 'forest' | 'stone' | 'grass' | 'pasture';
export type Item = Kind | Wild;
type Plan = { title: string; desc: string; cost: Cost; time: number; goods?: Cost; decor?: boolean };
export const plans: Record<Kind, Plan> = {
  home: {
    title: 'Kuća',
    desc: 'Ognjište porodice u selu. Zimi ovdje naloži vatru.',
    cost: { wood: 7, stone: 8 },
    time: 6,
  },
  hut: {
    title: 'Koliba',
    desc: 'Kamena koliba sa drvenim krovom. Sklonište za ljeto u planini.',
    cost: { wood: 5, stone: 4 },
    time: 5,
  },
  dairy: {
    title: 'Mljekar',
    desc: 'Pravi kolut sira od dvije posude mlijeka na svakih 5 s.',
    cost: { wood: 4, stone: 3 },
    time: 5,
    goods: { cheese: 1 },
  },
  pen: {
    title: 'Tor',
    desc: 'Prima još šest ovaca. Stado se okuplja kraj tora između dvije ispaše.',
    cost: { wood: 4, stone: 1 },
    time: 4,
  },
  haystack: {
    title: 'Sjenik',
    desc: 'Dok si u ovom naselju, dodaje dva snopa na svakih 12 s, osim zimi.',
    cost: { wood: 4, stone: 2 },
    time: 12,
    goods: { hay: 2 },
  },
  barn: {
    title: 'Staja',
    desc: 'Sklanja ovce od snijega. Ovdje ih nahrani zimi.',
    cost: { wood: 7, stone: 5 },
    time: 6,
  },
  sawmill: {
    title: 'Drvarnica',
    desc: 'Dodaje po dva drveta na svakih 12 s.',
    cost: { wood: 5, stone: 2 },
    time: 12,
    goods: { wood: 2 },
  },
  quarry: {
    title: 'Kamenolom',
    desc: 'Donosi po dva kamena na svakih 14 s.',
    cost: { wood: 6, stone: 1 },
    time: 14,
    goods: { stone: 2 },
  },
  spring: {
    title: 'Česma',
    desc: 'Pojilo za ovce. Pašnjaci se oporavljaju dvostruko brže.',
    cost: { wood: 1, stone: 5 },
    time: 5,
  },
  orchard: {
    title: 'Voćnjak',
    desc: 'Voćem ujesen možeš dobiti sir. Jedan kolut na svakih 16 s.',
    cost: { wood: 4, stone: 2 },
    time: 16,
    goods: { cheese: 1 },
  },
  pine: { title: 'Jela', desc: 'Zasadi tri jele za hlad i zaklon.', cost: { wood: 1 }, time: 2, decor: true },
  garden: { title: 'Cvjetnjak', desc: 'Gorsko cvijeće uz kuću.', cost: { hay: 1 }, time: 2, decor: true },
  wall: {
    title: 'Suvozid',
    desc: 'Niska ograda od složenog kamena.',
    cost: { stone: 2 },
    time: 2,
    decor: true,
  },
  fire: {
    title: 'Ognjište',
    desc: 'Mala logorska vatra s klupama.',
    cost: { wood: 2, stone: 1 },
    time: 2,
    decor: true,
  },
};
export const plotList = Object.keys(plans) as Kind[];
export const wilds: Record<Wild, { title: string; good: Good; n: number; time: number }> = {
  forest: { title: 'Šuma', good: 'wood', n: 5, time: 8 },
  stone: { title: 'Krš', good: 'stone', n: 4, time: 9 },
  grass: { title: 'Livada', good: 'hay', n: 5, time: 7 },
  pasture: { title: 'Pašnjak', good: 'milk', n: 3, time: 13 },
};
export function wild(k: Item): k is Wild {
  return k in wilds;
}
export type Point = { x: number; y: number };
export const point = (i: number) => ({
  x: 91 + (i % 6) * 155 + (Math.floor(i / 6) % 2) * 43,
  y: 94 + Math.floor(i / 6) * 149,
});
export type Spot = { kind: Item; level: number; wait: number; build: number; active: number };
export type MapState = Array<Spot | null>;
export type Animal = Point & { vx: number; vy: number; walk: number; face: number; offset: number };
export type Harvest = { i: number; value: number; good: Good | 'sheep' | 'done' | 'fire' };
export type Year = {
  year: number;
  season: Season;
  time: number;
  since: number;
  creative: boolean;
  maps: [MapState, MapState];
  // Freely placed sites use the same normalized land coordinates as the flock.
  layout?: [Point[], Point[]];
  sheep: Animal[];
  dog: Animal;
  guide: Animal;
  hand: Animal;
  stock: Record<Good, number>;
  destination: number;
  graze: number;
  milked: number;
  made: number;
  trades: number;
  food: boolean;
  heat: boolean;
  built: number;
  earned: number;
  events: Harvest[];
  last: number;
};
export const siteAt = (s: Year, i: number) => s.layout?.[s.season === 1 ? 1 : 0]?.[i] ?? point(i);
export const board = (s: Year) => s.maps[s.season === 1 ? 1 : 0];
export const spot = (kind: Item): Spot => ({ kind, level: 1, wait: 0, build: 0, active: 0 });
function map(upper: boolean) {
  const cells: MapState = Array.from({ length: 24 }, () => null);
  for (const [i, k] of (upper
    ? [
        [1, 'forest'],
        [4, 'stone'],
        [7, 'pasture'],
        [11, 'grass'],
        [15, 'pasture'],
        [18, 'stone'],
        [22, 'forest'],
      ]
    : [
        [0, 'forest'],
        [3, 'pasture'],
        [5, 'stone'],
        [8, 'home'],
        [12, 'grass'],
        [13, 'pen'],
        [16, 'pasture'],
        [21, 'forest'],
      ]) as [number, Item][])
    cells[i] = spot(k);
  return cells;
}
export const find = (s: Year, k: Item) => board(s).findIndex((p) => p?.kind === k && !p.build);
export const has = (s: Year, k: Item) => find(s, k) >= 0;
const numberOf = (m: MapState, k: Item) =>
  m.reduce((n, p) => (p?.kind === k && !p.build ? n + p.level : n), 0);
export function capacity(s: Year) {
  return Math.min(28, 4 + 6 * numberOf(s.maps[0], 'pen') + 6 * numberOf(s.maps[1], 'pen'));
}
export const feedCost = (s: Year) => 6 + Math.ceil(s.sheep.length * 0.8);
export const heatCost = (s: Year) => 4 + Math.min(6, s.year - 1876);
const create = (x: number, y: number, phase: number): Animal => ({
  x,
  y,
  vx: 0,
  vy: 0,
  walk: 0,
  face: 1,
  offset: phase,
});
function add(s: Year, n: number) {
  const r = random(s.year + n + s.sheep.length);
  for (let i = 0; i < n && s.sheep.length < capacity(s); i++) {
    const base = s.destination < 0 ? s.dog : siteAt(s, s.destination);
    const a = i * 2.39996,
      d = 24 + Math.sqrt(i) * 25;
    s.sheep.push(
      create(
        clamp(base.x + Math.cos(a) * d, 26, 969),
        clamp(base.y + Math.sin(a) * d * 0.9, 26, 608),
        r() * TAU,
      ),
    );
  }
}
export function begin(creative = false, season: Season = 0): Year {
  const s: Year = {
    year: 1876,
    season,
    time: 0,
    since: 0,
    creative,
    maps: [map(false), map(true)],
    sheep: [],
    dog: create(386, 434, 2),
    guide: create(191, 447, 0),
    hand: create(494, 312, 1),
    stock: creative
      ? { wood: 99, stone: 99, hay: 99, milk: 99, cheese: 99 }
      : { wood: 8, stone: 6, hay: 2, milk: 0, cheese: 0 },
    destination: -1,
    graze: 0,
    milked: 0,
    made: 0,
    trades: 0,
    food: false,
    heat: false,
    built: 0,
    earned: 0,
    events: [],
    last: 8,
  };
  add(s, 5);
  return s;
}
export const affordable = (s: Year, c: Cost) =>
  s.creative || supplies.every((k) => s.stock[k] >= (c[k] ?? 0));
function pay(s: Year, c: Cost) {
  if (!affordable(s, c)) return false;
  if (!s.creative) for (const k of supplies) s.stock[k] -= c[k] ?? 0;
  return true;
}
function reward(s: Year, i: number, good: Good, n: number) {
  s.stock[good] += n;
  s.events.push({ i, good, value: n });
}
export function build(s: Year, k: Kind, i: number) {
  const m = board(s);
  if (!Number.isInteger(i) || i < 0 || i >= m.length || m[i] || !pay(s, plans[k].cost)) return false;
  m[i] = spot(k);
  m[i].build = s.creative ? 0.36 : plans[k].decor ? 1.15 : 3.7;
  s.last = i;
  return true;
}
export function reposition(s: Year, i: number, to: number) {
  const m = board(s),
    p = m[i];
  if (!p || wild(p.kind) || p.build || !Number.isInteger(to) || m[to] || to < 0 || to >= m.length)
    return false;
  m[i] = null;
  m[to] = p;
  s.last = to;
  return true;
}
export function canRemove(s: Year, i: number) {
  const p = board(s)[i];
  if (!p || wild(p.kind) || p.build) return false;
  if (p.kind === 'home' && numberOf(board(s), 'home') === 1) return false;
  if (
    p.kind === 'pen' &&
    s.sheep.length > 4 + 6 * (numberOf(s.maps[0], 'pen') + numberOf(s.maps[1], 'pen') - 1)
  )
    return false;
  return true;
}
export function salvage(s: Year, i: number) {
  const m = board(s),
    p = m[i];
  if (!canRemove(s, i) || !p || wild(p.kind)) return false;
  for (const k of supplies) {
    const n = plans[p.kind].cost[k] ?? 0;
    if (n && !s.creative) reward(s, i, k, Math.ceil(n * 0.6) * p.level);
  }
  m[i] = null;
  return true;
}
export function improve(s: Year, i: number) {
  const p = board(s)[i];
  if (!p || wild(p.kind) || !plans[p.kind].goods || p.build || p.level === 3 || !pay(s, plans[p.kind].cost))
    return false;
  p.level++;
  p.build = s.creative ? 0.35 : 2.85;
  s.last = i;
  return true;
}
export function collect(s: Year, i: number) {
  const p = board(s)[i];
  if (!p || !wild(p.kind) || p.wait > 0) return false;
  const a = wilds[p.kind];
  if (p.kind === 'pasture') {
    if (s.season === 3) return false;
    if (s.destination !== i) s.graze = 0;
    s.destination = i;
    return true;
  }
  if (p.kind === 'grass' && s.season === 3) return false;
  p.wait = a.time;
  p.active = 0.83;
  s.last = i;
  reward(s, i, a.good, a.n);
  return true;
}
export const trades = [
  { cost: { cheese: 1 }, get: { wood: 7 }, title: 'Sedam drva' },
  { cost: { cheese: 1 }, get: { stone: 6 }, title: 'Šest kamena' },
  { cost: { cheese: 1 }, get: { hay: 7 }, title: 'Sedam snopova sijena' },
  { cost: { milk: 4 }, get: { cheese: 1 }, title: 'Kolut sira' },
  { cost: { wood: 5, stone: 3 }, get: { hay: 5 }, title: 'Pet snopova sijena' },
  { cost: { cheese: 2 }, get: {}, title: 'Dvije ovce' },
] as { cost: Cost; get: Cost; title: string }[];
export function exchange(s: Year, index: number) {
  const offer = trades[index];
  if (!offer || (index === 5 && capacity(s) < s.sheep.length + 2) || !pay(s, offer.cost)) return false;
  if (index === 5) {
    add(s, 2);
    s.events.push({ i: find(s, 'pen'), value: 2, good: 'sheep' });
  }
  for (const k of supplies)
    if (offer.get[k]) reward(s, find(s, s.season === 1 ? 'hut' : 'home'), k, offer.get[k]!);
  s.trades++;
  return true;
}
export function winter(s: Year, i: number) {
  if (s.season !== 3) return false;
  const p = board(s)[i];
  if (!p || p.build) return false;
  if (p.kind === 'home' && !s.heat && pay(s, { wood: heatCost(s) })) {
    s.heat = true;
    s.events.push({ i, value: 0, good: 'fire' });
    return true;
  }
  if (p.kind === 'barn' && !s.food && pay(s, { hay: feedCost(s) })) {
    s.food = true;
    s.events.push({ i, value: 0, good: 'sheep' });
    return true;
  }
  return false;
}
export type Goal = { label: string; done: boolean; action: string };
export function goals(s: Year): Goal[] {
  const enough = Math.min(8, 3 + s.year - 1876);
  const needHay = feedCost(s),
    needWood = heatCost(s);
  const built = (k: Kind): Goal => ({ label: plans[k].title, done: has(s, k), action: 'make-' + k });
  const count = (title: string, n: number, target: number, action: string) => ({
    label: title + ' · ' + Math.min(n, target) + '/' + target,
    done: n >= target,
    action,
  });
  switch (s.season) {
    case 0:
      return [
        count('Napasi stado', s.milked, Math.min(4, s.year - 1875), 'herd'),
        built('haystack'),
        count('Snopovi sijena', s.stock.hay, 6, 'grass'),
      ];
    case 1:
      return [built('hut'), built('dairy'), count('Napravi sir', s.made, enough, 'dairy')];
    case 2:
      return [
        count('Trampa', s.trades, 1, 'market'),
        built('barn'),
        count('Sijeno za zimu', s.stock.hay, needHay, 'grass'),
        count('Drva za zimu', s.stock.wood, needWood, 'forest'),
      ];
    case 3:
      return [
        { label: 'Nahrani stado u staji', done: s.food, action: 'feed' },
        { label: 'Naloži vatru u kući', done: s.heat, action: 'heat' },
      ];
  }
}
export const ready = (s: Year) => s.creative || goals(s).every((g) => g.done);
export function advance(s: Year, season?: Season) {
  if (!ready(s) || (!s.creative && season !== undefined)) return false;
  const next = season ?? (((s.season + 1) % 4) as Season);
  if (next === 0 && s.season === 3 && !s.creative) {
    s.year++;
    add(s, 2);
  }
  if (next !== s.season) s.food = s.heat = false;
  s.season = next;
  s.since = 0;
  s.graze = 0;
  s.destination = -1;
  s.trades = 0;
  s.milked = 0;
  s.made = 0;
  s.events = [];
  s.last = find(s, next === 1 ? 'hut' : 'home');
  if (s.last < 0) s.last = 8;
  if (next === 3) s.destination = find(s, 'barn');
  if (next === 1 || next === 2) {
    const p = s.layout ? { x: 72, y: 486 } : point(18);
    for (const [n, m] of [s.guide, s.dog, s.hand, ...s.sheep].entries()) {
      m.x = p.x + (n % 4) * 22;
      m.y = p.y + Math.floor(n / 4) * 13;
      m.vx = 0;
      m.vy = 0;
    }
  }
  return true;
}
// Exact multiples of a 60 Hz step can leave a few femtoseconds on the clock.
const countdown = (remaining: number, dt: number) => (remaining <= dt + 1e-9 ? 0 : remaining - dt);
function produce(s: Year, p: Spot, i: number, dt: number) {
  if (wild(p.kind)) {
    const faster = p.kind === 'pasture' && has(s, 'spring');
    p.wait = countdown(p.wait, dt * (faster ? 2 : 1));
    return;
  }
  const spec = plans[p.kind];
  if (!spec.goods || (p.kind === 'haystack' && s.season === 3) || (p.kind === 'orchard' && s.season !== 2))
    return;
  if (p.kind === 'dairy' && s.stock.milk < 2) return;
  p.wait = countdown(p.wait, dt);
  if (p.wait > 0) return;
  if (p.kind === 'dairy') {
    s.stock.milk -= 2;
    // Track cheese we made, independently of cheese we traded for.
    const wheels = spec.goods.cheese!;
    s.earned += wheels;
    if (s.season === 1) s.made += wheels;
  }
  for (const k of supplies) if (spec.goods[k]) reward(s, i, k, spec.goods[k]!);
  p.wait = spec.time / (1 + (p.level - 1) * 0.55);
  p.active = 1.05;
}
export function tick(s: Year, dt: number) {
  s.time += dt;
  s.since += dt;
  board(s).forEach((p, i) => {
    if (!p) return;
    p.active = countdown(p.active, dt);
    if (p.build > 0) {
      p.build = countdown(p.build, dt);
      if (!p.build) {
        s.events.push({ i, value: 0, good: 'done' });
        p.active = 0.83;
        p.wait = 3;
        s.built++;
      }
    } else produce(s, p, i, dt);
  });
  flock(s, dt);
}

function guide(a: Animal, x: number, y: number, v: number, dt: number) {
  const dx = x - a.x,
    dy = y - a.y,
    d = Math.hypot(dx, dy) || 1,
    pace = Math.min(d * 3.8, v) / d;
  const delta = 1 - Math.exp(-6 * dt);
  a.vx += (dx * pace - a.vx) * delta;
  a.vy += (dy * pace - a.vy) * delta;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
  a.walk += Math.hypot(a.vx, a.vy) * dt;
  if (Math.abs(a.vx) > 6) a.face = Math.sign(a.vx);
}
export function pasture(s: Year) {
  return board(s).findIndex((p) => p?.kind === 'pasture' && !p.wait);
}
function flock(s: Year, dt: number) {
  const m = board(s);
  const up = s.season === 1;
  if (s.season === 3) s.destination = find(s, 'barn');
  if (s.destination < 0 && s.season !== 3 && (s.since > 12 || s.milked > 0)) s.destination = pasture(s);
  const grazing = s.destination >= 0 && m[s.destination]?.kind === 'pasture' && !m[s.destination]!.wait;
  const fallback = find(s, 'pen');
  const target =
    s.destination >= 0 ? siteAt(s, s.destination) : fallback < 0 ? point(up ? 14 : 13) : siteAt(s, fallback);
  const footprint = s.layout ? 0.67 : 1;
  const x = target.x,
    y = target.y + (grazing ? 8 : 42) * footprint;
  guide(s.guide, clamp(x - 82, 30, 960), clamp(y + 24, 35, 611), 118, dt);
  const targetPlot = siteAt(s, s.last);
  guide(s.hand, clamp(targetPlot.x + 63, 32, 967), clamp(targetPlot.y + 64, 26, 610), 126, dt);
  let count = 0,
    ax = 0,
    ay = 0;
  for (let j = 0; j < s.sheep.length; j++) {
    const a = s.sheep[j],
      dist = Math.min(92, 22 + Math.sqrt(j) * 21) * footprint,
      u = s.time * 0.4 + a.offset,
      k = j * 2.39996;
    let dx = x + Math.cos(k) * dist + Math.cos(u * 1.5) * 12;
    let dy = y + Math.sin(k) * dist * 0.87 + Math.sin(u) * 16;
    for (const q of s.sheep) {
      if (q === a) continue;
      const d = Math.hypot(q.x - a.x, q.y - a.y);
      if (d > 0 && d < 45 * footprint) {
        dx += ((a.x - q.x) * (45 * footprint - d)) / d;
        dy += ((a.y - q.y) * (45 * footprint - d)) / d;
      }
    }
    // Steer around occupied foundations, leaving a passage along every path.
    for (let i = 0; i < m.length; i++) {
      const cell = m[i];
      if (!cell || wild(cell.kind) || cell.kind === 'garden' || i === s.destination) continue;
      const pos = siteAt(s, i),
        ox = pos.x - a.x,
        oy = pos.y - a.y;
      if (Math.abs(ox) > 81 || Math.abs(oy) > 81) continue;
      const tx = dx - a.x,
        ty = dy - a.y,
        d = Math.hypot(tx, ty) || 1;
      const ahead = (tx * ox + ty * oy) / d,
        cross = (ty * ox - tx * oy) / d;
      if (ahead > 0 && ahead < d && Math.abs(cross) < 46 * footprint) {
        const sign = cross < 0 ? -1 : 1;
        dx = pos.x - ((sign * ty) / d) * 56 * footprint;
        dy = pos.y + ((sign * tx) / d) * 56 * footprint;
        break;
      }
    }
    guide(a, clamp(dx, 30, 975), clamp(dy, 22, 610), 104 + 11 * Math.cos(u), dt);
    ax += a.x;
    ay += a.y;
    if (Math.hypot(a.x - x, a.y - y) < 125) count++;
  }
  ax /= s.sheep.length;
  ay /= s.sheep.length;
  const dir = Math.atan2(ay - y, ax - x),
    far = Math.hypot(ay - y, ax - x) > 85;
  guide(
    s.dog,
    clamp(ax + (far ? Math.cos(dir) * 43 : 79 * Math.cos(s.time * 0.82)), 35, 962),
    clamp(ay + (far ? Math.sin(dir) * 43 : 51 * Math.sin(s.time * 0.82)), 24, 605),
    245,
    dt,
  );
  if (grazing && count >= Math.ceil(s.sheep.length * 0.52)) {
    s.graze += dt;
    if (s.graze >= 3.2 - 1e-9) {
      const spot = m[s.destination]!;
      s.milked++;
      reward(s, s.destination, 'milk', Math.ceil(s.sheep.length * 0.61));
      spot.wait = wilds.pasture.time;
      spot.active = 0.9;
      s.graze = 0;
      s.destination = -1;
    }
  }
}
