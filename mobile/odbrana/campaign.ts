import {
  Road,
  distance,
  nearest,
  pt,
  type Pair,
  type Group,
  type Troop,
  type Wave,
} from '../../v2/src/field.ts';
import { random } from '../../src/math.ts';

export type Words = [string, string];
export type Climate = 'sun' | 'rain' | 'wind' | 'night' | 'frost' | 'mist' | 'heat';
export type Captain = 'ram' | 'drummer' | 'shade' | 'rider' | 'banner' | 'marshal';
export const conditions: Record<Climate, Words> = {
  sun: ['Vedro · svi dometi su puni', 'Clear · full range'],
  wind: ['Bura · jahači su 18% sporiji', 'High wind · riders 18% slower'],
  rain: ['Kiša · sporiji prolaz kroz blato', 'Rain · mud slows the march'],
  night: ['Noć · zvonici osvjetljavaju put', 'Night · bells light nearby towers'],
  frost: ['Mraz · nova gradnja košta 10 više', 'Frost · new buildings cost 10 more'],
  mist: ['Magla · 15% manji domet bez zvonika', 'Fog · 15% less range without a bell'],
  heat: ['Žega · zdenac oporavlja dvostruko', 'Heat · wells heal twice as fast'],
};
export const leaders: Record<Captain, [Words, Words]> = {
  ram: [
    ['Oklopnik', 'Ironclad'],
    ['Prvi oklop popušta na polovini snage.', 'The first layer breaks at half health.'],
  ],
  drummer: [
    ['Dobošar', 'Drummer'],
    ['Na svaki znak dovodi pratnju.', 'Calls in escorts at each signal.'],
  ],
  shade: [
    ['Sjenka', 'Shade'],
    ['U naletima izmiče kulama. Zvonik ga otkriva.', 'Fades from tower sight. Bells reveal him.'],
  ],
  rider: [
    ['Konjanik', 'Rider'],
    ['Ubrzava na trećinama puta.', 'Surges at each third of the road.'],
  ],
  banner: [
    ['Crni barjak', 'Black banner'],
    ['Obnavlja snagu dok ima pratnju.', 'Recovers while his escort is near.'],
  ],
  marshal: [
    ['Serdar', 'The Marshal'],
    ['Mijenja zaštitu za brzinu i poziva pratnju.', 'Trades armour for speed and calls escorts.'],
  ],
};
export type BoardSize = { width: number; height: number; pads: number; strength: number };
export type Plan = [string, string, 0 | 1 | 2 | 3, Climate, number, string, string, Captain?, BoardSize?];
import { chapters, atlas } from './catalog.ts';
export { chapters };

function points(data: string): Pair[] {
  return data.split(' ').map((p) => p.split(',').map(Number) as Pair);
}
function routes(s: string) {
  const [main, ...links] = s.split('|'),
    path = points(main);
  return [
    new Road(path),
    ...links.map((link) => {
      const [join, approach] = link.split(':');
      return new Road([...points(approach), ...path.slice(+join)]);
    }),
  ];
}
// Select clear, well-separated pads along each road. A seeded search keeps the
// layout fixed across device rotations, restores and weekly score verification.
export function pads(roads: Road[], bridge: boolean, index: number, size?: BoardSize) {
  const rand = random(2381 + index),
    pool = [];
  for (let i = 0; i < (size ? 1300 : 630); i++) {
    const p = pt(73 + Math.round(rand() * (size ? size.width - 159 : 841)), 83 + Math.round(rand() * (size ? size.height - 159 : 441)));
    const min = Math.min(...roads.map((r) => r.closest(p)).map((q) => distance(q, p)));
    if (
      min < 76 ||
      min > 166 ||
      (bridge && Math.abs(p.x - 530) < 86) ||
      distance(p, roads[0].at(roads[0].length)) < 128
    )
      continue;
    const exposure = roads.reduce((n, r) => {
      for (let d = 0; d < r.length; d += 34) if (distance(p, r.at(d)) < 178) n++;
      return n;
    }, 0);
    pool.push({ p, exposure: Math.min(20, exposure) + rand() * 3 });
  }
  const sites: ReturnType<typeof pt>[] = [];
  for (let i = 0; i < (size?.pads ?? 10); i++) {
    let highest = -Infinity,
      choice;
    for (const { p, exposure } of pool) {
      const gap = Math.min(...sites.map((q) => distance(p, q)), 370);
      if (gap < 134) continue;
      const score = exposure + gap * (i % 2 ? 0.065 : 0.022);
      if (score > highest) {
        highest = score;
        choice = p;
      }
    }
    if (!choice) break;
    sites.push(choice);
  }
  if (sites.length < 5) throw Error('Too few building sites on map ' + index);
  return sites;
}
const roster: Record<string, [Troop, number, number]> = {
  l: ['line', 4, 0.8],
  s: ['scout', 4, 0.61],
  g: ['guard', 2, 1.05],
  h: ['horse', 3, 0.78],
  f: ['standard', 1, 1],
  b: ['chief', 1, 1],
};
const names: Words[] = [
  ['Prethodnica', 'Vanguard'],
  ['Brzi odred', 'Fast column'],
  ['Krila', 'Flanks'],
  ['Garda', 'Guard'],
  ['Zastave', 'Banners'],
  ['Nalet', 'Surge'],
  ['Obruč', 'Encirclement'],
  ['Posljednji talas', 'Final wave'],
];
function waves(s: string): Wave[] {
  return s.split(' ').map((word, i) => {
    const groups: Group[] = [];
    word.split('/').forEach((front, lane) =>
      Array.from(front).forEach((v, k) => {
        const [kind, count, gap] = roster[v];
        groups.push([lane, kind, count, gap, k ? 0.52 : lane * 1.25]);
      }),
    );
    return { title: names[i % names.length][0], groups };
  });
}
export function makeStage([name, en, terrain, weather, money, plan, sequence, boss, size]: Plan, i: number) {
  const roads = routes(plan);
  const chapter = Math.max(0, chapters.findIndex((c) => i <= c.end));
  let sites: ReturnType<typeof pads> | undefined;
  const start = nearest(roads, roads[0].at(roads[0].length - 163));
  return {
    id: i,
    size,
    name,
    en,
    chapter,
    terrain,
    weather,
    money,
    roads,
    get sites() {
      return (sites ??= pads(roads, terrain === 1, i, size));
    },
    start,
    waves: waves(sequence),
    boss,
    roman: String(i + 1),
    when: String(chapters[chapter].year),
    aim: conditions[weather][0],
    after: chapters[chapter].note[0],
  };
}
export const maps = atlas.map(makeStage);
export type Stage = (typeof maps)[number];
export function titleOf(id: number, en: boolean) {
  return en ? maps[id].en : maps[id].name;
}
export const waveName = (index: number, en: boolean) => names[index % names.length][+en];
export function weekAt(now = Date.now()) {
  return Math.floor((now - 4 * 86400000) / 604800000);
}
export function weekly(week: number) {
  const rng = random(week * 179);
  const id = 6 + Math.floor(rng() * 24);
  const banned = 1 + Math.floor(rng() * 7);
  const hero = Math.floor(rng() * 4);
  return { id, banned, hero, week };
}
