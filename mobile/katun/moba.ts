// Moba — neighbours and relatives lending a hand with seasonal work.
import { age, give, type Stock, type Words, type Farm } from './household.ts';
import { board, collect, wilds, type Wild } from '../../v6/src/year.ts';

type Task = {
  kind: Exclude<Wild, 'pasture'>;
  title: Words;
  extra: Stock;
  quantity: number;
  thanks: Words;
};
type SeasonWork = { request: Words; tasks: [Task, Task] };
const work: SeasonWork[] = [
  {
    request: [
      'Dok je vedro, da pokosimo livadu ili pripremimo kolje?',
      'The sun is out. Shall we cut hay or split fence posts?',
    ],
    tasks: [
      {
        kind: 'grass',
        title: ['Kosidba', 'Cut hay'],
        extra: 'hay',
        quantity: 2,
        thanks: ['Prvi otkos je pod krovom!', 'The first cut is under cover!'],
      },
      {
        kind: 'forest',
        title: ['Kolje', 'Split posts'],
        extra: 'wood',
        quantity: 2,
        thanks: ['Sad imamo kolja za tor.', 'We have posts for the pen now.'],
      },
    ],
  },
  {
    request: [
      'Da donesemo suvarke za sir ili kamen za hladnu ostavu?',
      'Kindling for the cheese pot or cool stones for the milk room?',
    ],
    tasks: [
      {
        kind: 'forest',
        title: ['Suvarci', 'Kindling'],
        extra: 'cheese',
        quantity: 1,
        thanks: ['Prvi kolut je tvoj!', 'The first wheel is yours!'],
      },
      {
        kind: 'stone',
        title: ['Ostava', 'Milk room'],
        extra: 'milk',
        quantity: 3,
        thanks: ['Mlijeko će ostati svježe.', 'The milk will keep in here.'],
      },
    ],
  },
  {
    request: [
      'Čime ćemo da pokrijemo zimnicu, slamom ili daskama?',
      'Shall we cover the winter stores with straw or planks?',
    ],
    tasks: [
      {
        kind: 'grass',
        title: ['Slama', 'Straw'],
        extra: 'rye',
        quantity: 2,
        thanks: ['Raž je na suvom.', 'The rye is high and dry.'],
      },
      {
        kind: 'forest',
        title: ['Daske', 'Planks'],
        extra: 'cabbage',
        quantity: 2,
        thanks: ['Mraz više ne može do kupusa.', 'The frost cannot reach our cabbages now.'],
      },
    ],
  },
  {
    request: [
      'Da ugrijemo peć ili zaklonimo ovce od vjetra?',
      'Shall we fire up the oven or shelter the sheep from the wind?',
    ],
    tasks: [
      {
        kind: 'forest',
        title: ['Ogrijev', 'Firewood'],
        extra: 'bread',
        quantity: 1,
        thanks: ['Evo vrućeg hljeba!', 'A warm loaf, straight from the oven!'],
      },
      {
        kind: 'stone',
        title: ['Suvozid', 'Windbreak'],
        extra: 'wool',
        quantity: 2,
        thanks: ['Sad je stado u zavjetrini.', 'The flock is out of the wind.'],
      },
    ],
  },
];
type Moba = { stamp: number; member: number; kind: Task['kind'] };
type Household = Farm & { finished?: boolean; ties?: Record<number, number>; moba?: Moba };

export function familyWork(s: Household) {
  if (s.creative || s.finished) return;
  const stamp = s.year * 4 + s.season;
  const { request, tasks } = work[s.season];
  const last = s.moba?.stamp === stamp ? s.moba : null;
  const done = tasks.find((a) => a.kind === last?.kind);
  const helpers = s.kin.filter(
    (p) => p.id !== s.leader && p.id !== s.trip?.member && age(s, p) >= 12 && age(s, p) < 68,
  );
  // Keep a completed favour with its original helper, even if they set off
  // on a trip later in the season. Only one favour can be earned.
  if (!done && !helpers.length) return;
  const member = done
    ? s.kin.find((p) => p.id === last?.member)
    : helpers[(stamp - 1876 * 4) % helpers.length];
  if (!member) return;
  return { stamp, member, bond: s.ties?.[member.id] ?? 0, request, tasks, done };
}

export function workSite(s: Household, task: Task) {
  return board(s).findIndex((p) => p?.kind === task.kind && p.wait <= 0);
}

export function proceeds(task: Task) {
  const { good, n } = wilds[task.kind];
  if (good === task.extra) return { [good]: n + task.quantity };
  return { [good]: n, [task.extra]: task.quantity };
}

export function workTogether(s: Household, i: number) {
  const offer = familyWork(s);
  if (!offer || offer.done || !Number.isInteger(i)) return;
  const { stamp, member, bond, tasks } = offer;
  const task = tasks.find((a) => a.kind === board(s)[i]?.kind);
  // The normal gathering rules still apply, including exhausted sites.
  if (!task || !collect(s, i)) return;
  give(s, { [task.extra]: task.quantity });
  const harvest = s.events.at(-1)!;
  if (task.extra === harvest.good) harvest.value += task.quantity;
  s.moba = { stamp, member: member.id, kind: task.kind };
  s.ties ??= {};
  if (bond < 5) {
    s.ties[member.id] = bond + 1;
    // Match the experience earned when a gift brings a bond to five.
    if (bond === 4) member.years += 6;
  }
  return { member, task, bond: s.ties[member.id] ?? bond };
}
