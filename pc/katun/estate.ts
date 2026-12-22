import { clamp, random } from '../../src/math.ts';
import {
  board,
  build,
  canRemove,
  collect,
  find,
  has,
  point,
  siteAt,
  spot,
  plans,
  ready,
  wild,
  plotList,
  goals,
  winter,
  type Item,
  type Kind,
  type Season,
  type Point,
} from '../../v6/src/year.ts';
import {
  affordable,
  give,
  createFarm,
  nextSeason,
  remove,
  step,
  valid,
  type Farm,
  type Bill,
  type Stock,
  type Words,
} from '../../mobile/katun/household.ts';
import { found, passTime, type Kin } from './family.ts';
import { goods, homes, settleTrade, tickTrade, towns, type Commerce } from './market.ts';

const size = 96;
export type Hazard = { label: Words; summary: Words; payment: Bill; protection: Kind; loss: Bill };
export const hazards: Hazard[] = [
  {
    label: ['Bujične vode', 'Flash flood'],
    summary: [
      'Bujica nosi zalihe sijena. Podigni suvozid uz obalu.',
      'Floodwater threatens the hay. A dry-stone wall will turn the water.',
    ],
    payment: { stone: 4 },
    protection: 'wall',
    loss: { hay: 4, wood: 1 },
  },
  {
    label: ['Suša', 'Drought'],
    summary: [
      'Pojila presušuju. Česma čuva stado.',
      'The troughs are drying up. A fountain keeps the flock watered.',
    ],
    payment: { wood: 3, stone: 2 },
    protection: 'spring',
    loss: { milk: 4, hay: 2 },
  },
  {
    label: ['Oluja', 'Gale'],
    summary: [
      'Bura nosi krovove. Zasadi jele za zaklon.',
      'A north wind is lifting the roofs. Firs can shelter the houses.',
    ],
    payment: { wood: 4 },
    protection: 'pine',
    loss: { wood: 5, stone: 2 },
  },
  {
    label: ['Sniježni nanos', 'Snowdrift'],
    summary: [
      'Snijeg je zatrpao put. Ognjište grije radnike.',
      'Snow has buried the road. Keep the workers warm with a campfire.',
    ],
    payment: { cheese: 1 },
    protection: 'fire',
    loss: { cheese: 1, wool: 2 },
  },
];
type Threat = { stamp: number; left: number; result: 'safe' | 'repair' | 'loss' | null };
export type Estate = Farm &
  Commerce &
  Kin & {
    layout: [Point[], Point[]];
    pc: 1;
    threat: Threat | null;
    protected: number;
    losses: number;
    tour: number;
    finished: boolean;
    achieved: boolean;
    seasonRecord: number[];
    tasks: number;
  };
const coordinates = (s: Estate) => s.layout[+(s.season === 1)];
export const layers = (s: Estate) => board(s).filter(Boolean).length;
export const bounds = (p: Point) =>
  Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 37 && p.x <= 944 && p.y >= 61 && p.y <= 599;
const shape = (kind: Item) =>
  kind === 'wall'
    ? [34, 21]
    : kind === 'fire' || kind === 'garden'
      ? [39, 27]
      : kind === 'pine'
        ? [35, 30]
        : kind === 'pasture'
          ? [62, 48]
          : wild(kind)
            ? [54, 38]
            : [45, 38];
export function fits(s: Estate, k: Item, p: Point, except = -1) {
  if (!bounds(p)) return false;
  const [x, y] = shape(k);
  return board(s).every((q, i) => {
    if (!q || i === except) return true;
    const old = siteAt(s, i),
      [a, b] = shape(q.kind);
    return ((old.x - p.x) / (a + x)) ** 2 + ((old.y - p.y) / (b + y)) ** 2 >= 1;
  });
}
export function suggest(s: Estate, kind: Item, center: Point = { x: 510, y: 365 }, except = -1) {
  for (let i = 0; i < 1750; i++) {
    const r = 17 * Math.sqrt(i),
      angle = i * 2.399963;
    const p = {
      x: Math.round(center.x + Math.cos(angle) * r),
      y: Math.round(center.y + 0.82 * Math.sin(angle) * r),
    };
    if (fits(s, kind, p, except)) return p;
  }
  return null;
}
export function place(s: Estate, k: Kind, p: Point, from = -1) {
  if (!plotList.includes(k) || !fits(s, k, p, from) || s.finished) return false;
  const map = board(s),
    i = from === -1 ? map.indexOf(null) : from;
  if (i < 0) return false;
  if (from >= 0) {
    if (map[from]?.kind !== k || map[from]?.build) return false;
    s.last = i;
  } else {
    if ((k === 'home' && s.season === 1) || (k === 'hut' && s.season !== 1) || !build(s, k, i)) return false;
  }
  coordinates(s)[i] = { x: p.x, y: p.y };
  return true;
}
export const removable = (s: Estate, i: number) =>
  canRemove(s, i) && !(board(s)[i]?.kind === 'home' && homes(s) <= s.families + 1);
export const clear = (s: Estate, i: number) => removable(s, i) && remove(s, i);
export function start(region = 0, creative = false): Estate {
  if (![0, 1, 2].includes(region) || (__DEMO__ && (region !== 0 || creative)))
    throw Error('Unavailable land');
  const original = createFarm(region, creative);
  const layout = (): Point[] => Array.from({ length: size }, (_, i) => point(i % 24));
  const s: Estate = {
    ...original,
    ...found(original),
    ...towns(),
    pc: 1,
    layout: [layout(), layout()],
    threat: null,
    losses: 0,
    protected: 0,
    tour: 0,
    achieved: false,
    finished: false,
    seasonRecord: [],
    tasks: 0,
  };
  // Keep all four essential resources renewable and within reach. Structures
  // and supplies have persistent coordinates in both valleys.
  for (const [mapIndex, m] of s.maps.entries()) {
    m.length = size;
    m.fill(null, 24);
    const rng = random(4600 + region * 241 + mapIndex * 7);
    for (const [i, p] of s.layout[mapIndex].slice(0, 24).entries()) {
      if (!m[i]) continue;
      p.x += Math.round((rng() - 0.5) * 26);
      p.y += Math.round((rng() - 0.5) * 25);
      p.x = clamp(p.x, 65, 912);
    }
    const satellite: Item[] = mapIndex ? ['grass', 'pasture', 'stone'] : ['stone', 'grass', 'pasture'];
    const saved = s.season;
    s.season = mapIndex as Season;
    for (const [j, kind] of satellite.entries()) {
      const p = suggest(s, kind, { x: 190 + 300 * j, y: 220 + ((j + mapIndex) % 2) * 183 });
      if (p) {
        s.layout[mapIndex][24 + j] = p;
        m[24 + j] = spot(kind);
      }
    }
    s.season = saved;
  }
  if (creative) s.unlocked = [0, 1, 2, 3, 4, 5];
  if (!creative) {
    s.stock.wood += 4;
    s.stock.stone += 3;
    s.stock.coins += 4;
  }
  // The first visitors to the village have grain to spare.
  s.accounts = [s.stock.coins];
  return s;
}
export function safe(s: Estate | null): s is Estate {
  try {
    return (
      valid(s, size) &&
      s.pc === 1 &&
      Number.isInteger(s.year) &&
      s.year >= 1876 &&
      s.year <= 90000 &&
      Number.isInteger(s.season) &&
      s.season >= 0 &&
      s.season <= 3 &&
      (!__DEMO__ || (!s.region && !s.creative && s.year === 1876 && s.season <= 2)) &&
      s.layout.length === 2 &&
      s.layout.every((row) => row.length === size && row.every(bounds)) &&
      s.maps.every((m) =>
        m.every((p) => !p || [...plotList, 'stone', 'grass', 'forest', 'pasture'].includes(p.kind)),
      ) &&
      s.kin.length <= 140 &&
      s.sheep.length <= 28 &&
      s.towns.length === 3 &&
      s.visitors.length === 3 &&
      goods.every((k) => Number.isFinite(s.stock[k])) &&
      s.towns.every((v) => goods.every((k) => Number.isFinite(v.stock[k]) && v.stock[k] >= 0)) &&
      Array.isArray(s.seen) &&
      Array.isArray(s.seasonRecord) &&
      Number.isFinite(s.period) &&
      s.period >= 0 &&
      s.period < 15
    );
  } catch {
    return false;
  }
}
export const stamps = (s: Estate) => 4 * (s.year - 1876) + s.season;
export const danger = (s: Estate) => (s.threat && s.threat.result === null ? hazards[s.season] : null);
export function protect(s: Estate, pay: boolean) {
  const event = danger(s);
  if (!event || !s.threat) return false;
  const shield = has(s, event.protection);
  if (pay && !shield && !affordable(s, event.payment)) return false;
  if (shield || pay) {
    if (!shield) give(s, event.payment, -1);
    s.threat.result = shield ? 'safe' : 'repair';
    s.reputation += shield ? 5 : 2;
    s.protected++;
  } else {
    for (const [key, n] of Object.entries(event.loss)) {
      const k = key as Stock;
      s.stock[k] = Math.max(0, s.stock[k] - n);
    }
    s.threat.result = 'loss';
    s.losses++;
  }
  return true;
}
export function simulate(s: Estate, dt: number) {
  if (s.finished || dt < 0 || !Number.isFinite(dt)) return;
  step(s, dt);
  if (!s.creative) tickTrade(s, dt);
  if (s.threat && !s.threat.result) {
    s.threat.left -= dt;
    if (s.threat.left <= 0) protect(s, false);
  }
}
export const openWinter = (s: Estate, id: 'heat' | 'feed') =>
  winter(s, find(s, id === 'heat' ? 'home' : 'barn'));
export const forage = (s: Estate, kind: 'forest' | 'stone' | 'grass' | 'pasture') => {
  const i = board(s).findIndex((p) => p?.kind === kind && !p.wait);
  return i !== -1 && collect(s, i);
};
export const canLeave = (s: Estate) => !s.finished && ready(s) && !danger(s);
export function travel(s: Estate, to?: Season) {
  if (!canLeave(s)) return false;
  if (__DEMO__ && s.season === 2) {
    s.finished = true;
    s.tour = 3;
    return true;
  }
  const old = s.season;
  const snapshot = s.reputation;
  if (!nextSeason(s, to)) return false;
  if (!s.creative) {
    s.seasonRecord.push(snapshot);
    if (s.seasonRecord.length > 16) s.seasonRecord.shift();
    settleTrade(s);
    passTime(s);
    s.tour++;
    s.tasks += old === 0 || old === 1 ? 3 : old === 2 ? 4 : 2;
  }
  if (!__DEMO__ && !s.creative) {
    const n = stamps(s);
    s.threat =
      n >= 2 && (n === 2 || n % 3 !== 0) ? { stamp: n, left: 46 + ((n * 79) % 19), result: null } : null;
    if (milestone(s).every((m) => m.done)) s.achieved = true;
  }
  return true;
}
type Goal = { words: Words; n: number; total: number; done: boolean };
export function milestone(s: Estate): Goal[] {
  const goal = (words: Words, n: number, total: number) => ({ words, n, total, done: n >= total });
  return [
    goal(['Prezimi', 'Winters survived'], s.year - 1876, [4, 5, 5][s.region]),
    goal(['Domaćinstva', 'Households'], s.families + 1, 3),
    [
      goal(['Susjedske narudžbe', 'Neighbour orders'], s.deliveries, 8),
      goal(['Stado', 'Flock'], s.sheep.length, 14),
      goal(['Žetva', 'Harvest'], s.picked, 60),
    ][s.region],
    goal(['Svadbe', 'Weddings'], s.weddings, 1),
    goal(['Zaštićeno selo', 'Disasters averted'], s.protected, 3),
    goal(['Koljeno', 'Generation'], s.house, 2),
  ];
}
export function badges(s: Estate) {
  if (s.creative || __DEMO__) return [];
  return [
    s.activities > 0 && 'FLOCK',
    s.tour >= 1 && 'ASCENT',
    s.earned > 0 && 'DAIRY',
    s.year > 1876 && 'HEARTH',
    s.built >= 6 && 'PLANNER',
    s.deliveries >= 3 && 'TRADER',
    s.friendship.some((n) => n >= 3) && 'FRIEND',
    s.weddings > 0 && 'WEDDING',
    s.protected >= 1 && 'SHELTER',
    s.house >= 2 && 'LEGACY',
  ].filter(Boolean) as string[];
}
export const goalList = (s: Estate) => goals(s);
export const fee = (k: Kind) => plans[k].cost;
