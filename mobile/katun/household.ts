import { random } from '../../src/math.ts';
import {
  begin,
  advance,
  board,
  capacity,
  tick,
  has,
  find,
  exchange,
  salvage,
  reposition,
  type Year,
  type Good,
  type Kind,
  type Season,
} from '../../v6/src/year.ts';

export type Words = [string, string];
export const regions = [
  {
    name: 'Kuči',
    summit: 'Kučka planina',
    info: [
      'Jedno ognjište i pet ovaca. Prvi izdig čeka.',
      'A single hearth and five sheep. Your first summer move awaits.',
    ] as Words,
  },
  {
    name: 'Durmitor',
    summit: 'Jezera',
    info: [
      'Visoki pašnjaci i kuće od kamena. Svako šišanje donosi dvije vune više.',
      'High pastures and stone houses. Two more fleeces at every shearing.',
    ] as Words,
  },
  {
    name: 'Bjelasica',
    summit: 'Jelovica',
    info: [
      'Vlažne livade pod bukovom šumom. Usjevi brže sazrijevaju.',
      'Damp meadows below the beech forest. Crops mature faster.',
    ] as Words,
  },
];
export type Work = 0 | 1 | 2 | 3;
export type Person = {
  id: number;
  name: string;
  born: number;
  parent: number;
  job: Work;
  years: number;
  partner: number;
};
export const vocations: Words[] = [
  ['Stočarstvo', 'Shepherding'],
  ['Sirarstvo', 'Dairy'],
  ['Tkanje', 'Weaving'],
  ['Ratarstvo', 'Farming'],
];
export const benefits: Words[] = [
  ['Više mlijeka po ispaši', 'More milk per grazing'],
  ['Brže zrenje i prerada', 'Faster dairy work'],
  ['Više vune i brže tkanje', 'Extra wool and faster weaving'],
  ['Brže rastu usjevi', 'Crops grow faster'],
];
export const breeds: Words[] = [
  ['Mliječna', 'Milk'],
  ['Runasta', 'Fleece'],
  ['Otporna', 'Hardy'],
];
export const cropNames: Words[] = [
  ['Raž', 'Rye'],
  ['Lan', 'Flax'],
  ['Kupus', 'Cabbage'],
];
export type Trait = 0 | 1 | 2;
export type Crop = { seed: Trait; age: number; watered: boolean };
export type Grain = 'rye' | 'flax' | 'cabbage';
export type Artisan = 'wool' | 'rug' | 'cream' | 'aged' | 'cloth' | 'bread' | 'coins';
export type Extra = Grain | Artisan;
export type Stock = Good | Extra;
export type Bill = Partial<Record<Stock, number>>;
type Task = { recipe: number; left: number };
type Weather = 'clear' | 'rain' | 'mist' | 'hot' | 'wind' | 'snow';
export const foods: Grain[] = ['rye', 'flax', 'cabbage'];
export const contents: Extra[] = [
  'wool',
  'rye',
  'flax',
  'cabbage',
  'aged',
  'cream',
  'bread',
  'cloth',
  'rug',
  'coins',
];
export const weatherText: Record<Weather, [Words, Words]> = {
  clear: [
    ['Vedro', 'Clear'],
    ['Dobar dan za ispašu.', 'A good day for grazing.'],
  ],
  rain: [
    ['Kiša', 'Rain'],
    ['Zaliva sve posijane njive.', 'Waters all planted fields.'],
  ],
  mist: [
    ['Magla', 'Mist'],
    ['U hladu brže zrije sir.', 'Cheese ripens quickly in the shade.'],
  ],
  hot: [
    ['Žega', 'Heat'],
    ['Zalij njive ili sagradi česmu.', 'Water your fields or build a fountain.'],
  ],
  wind: [
    ['Bura', 'Wind'],
    ['Vuna se brzo suši za razboj.', 'Wool dries faster for the loom.'],
  ],
  snow: [
    ['Snijeg', 'Snow'],
    ['Uz toplu vatru poslovi idu brže.', 'A warm hearth speeds up craft work.'],
  ],
};
const names = [
  'Stana',
  'Petar',
  'Jovana',
  'Vasilije',
  'Anđa',
  'Savo',
  'Jelena',
  'Luka',
  'Marija',
  'Milan',
  'Danica',
  'Radovan',
  'Vjera',
  'Janko',
  'Kata',
  'Andrija',
  'Milena',
  'Marko',
  'Vesna',
  'Vuk',
  'Ruža',
  'Tomo',
  'Anika',
  'Božo',
];
const sheepNames = [
  'Bijela',
  'Šara',
  'Ruda',
  'Zora',
  'Rumenka',
  'Biserka',
  'Duga',
  'Sivka',
  'Mila',
  'Đurđa',
  'Pega',
  'Rosa',
  'Gara',
  'Dara',
];
export type Ewe = { name: string; trait: Trait; born: number };
export type Farm = Year & {
  version: 1;
  trip: { i: number; member: number; left: number } | null;
  trips: number;
  region: number;
  kin: Person[];
  leader: number;
  house: number;
  heir: number;
  founded: number;
  serial: number;
  lineage: { name: string; year: number }[];
  stock: Year['stock'] & Record<Extra, number>;
  breeding: Ewe[];
  pair: [number, Trait] | null;
  sheared: boolean;
  fields: Record<string, Crop>;
  climate: Weather;
  cloudIn: number;
  weatherStep: number;
  weatherSeed: number;
  work: Task[];
  friendship: number[];
  favours: boolean[];
  choice: number;
  theme: number;
  unlocked: number[];
  picked: number;
  sewn: number;
  recipes: number;
  deliveries: number;
  lambs: number;
  letters: number[];
  activities: number;
  feast: number;
  goal: number;
  reputation: number;
};
const member = (
  id: number,
  name: string,
  born: number,
  parent: number,
  partner: number,
  job: Work,
): Person => ({ id, name, born, parent, partner, job, years: 0 });
export function createFarm(region = 0, creative = false): Farm {
  const f = begin(creative);
  const family = [
    member(0, 'Stana', 1844, -1, 1, 0),
    member(1, 'Petar', 1842, -1, 0, 1),
    member(2, 'Jovana', 1866, 0, -1, 2),
    member(3, 'Vasilije', 1871, 0, -1, 3),
  ];
  const stock = {
    ...f.stock,
    ...Object.fromEntries(contents.map((k) => [k, creative ? 99 : 0])),
  } as Farm['stock'];
  if (!creative) {
    stock.coins = 5;
    stock.wool = 2;
    stock.rye = 1;
  }
  const s: Farm = {
    ...f,
    stock,
    version: 1,
    trip: null,
    trips: 0,
    region,
    kin: family,
    leader: 0,
    heir: 2,
    house: 1,
    founded: 1876,
    serial: 4,
    lineage: [{ name: family[0].name, year: 1876 }],
    breeding: [],
    pair: null,
    sheared: false,
    fields: {},
    climate: 'clear',
    cloudIn: 19,
    weatherStep: 0,
    weatherSeed: 1876 + region * 533,
    work: [],
    friendship: [0, 0, 0],
    favours: [false, false, false],
    choice: -1,
    theme: region === 0 ? 0 : region + 3,
    unlocked: [0, ...(region > 0 ? [region + 3] : [])],
    picked: 0,
    sewn: 0,
    recipes: 0,
    deliveries: 0,
    lambs: 0,
    letters: [],
    activities: 0,
    feast: -1,
    goal: 0,
    reputation: 0,
  };
  if (region === 1) {
    s.stock.stone += 6;
    for (const m of s.maps) m.reverse();
  } else if (region === 2) {
    s.stock.hay += 6;
    for (const m of s.maps) m.push(...m.splice(0, 5));
  }
  s.last = find(s, 'home');
  register(s);
  return s;
}
export const age = (s: Farm, p: Person) => s.year - p.born;
export const chief = (s: Farm) => s.kin.find((p) => p.id === s.leader)!;
export const heirs = (s: Farm) => s.kin.filter((p) => p.parent === s.leader);
export const available = (s: Farm, job: number) =>
  Math.min(
    4,
    s.kin.reduce(
      (v, p) =>
        v +
        (p.job === job && p.id !== s.trip?.member && age(s, p) >= 10 && age(s, p) < 68
          ? 1 + Math.floor(p.years / 6)
          : 0),
      0,
    ),
  );
export function setJob(s: Farm, id: number, job: Work) {
  const who = s.kin.find((f) => f.id === id);
  if (!who || age(s, who) < 10 || age(s, who) >= 68 || !vocations[job] || who.job === job) return false;
  who.job = job;
  who.years = 0;
  return true;
}
export function chooseHeir(s: Farm, id: number) {
  if (!heirs(s).some((p) => p.id === id)) return false;
  s.heir = id;
  return true;
}
export function eligible(s: Farm) {
  const p = s.kin.find((p) => p.id === s.heir);
  return p && p.parent === s.leader && age(s, p) >= 18 && s.year - s.founded >= 12 ? p : null;
}
function born(s: Farm, parent: number, previous = 0) {
  const id = s.serial++,
    r = random(id * 341 + 52);
  const p = member(id, names[id % names.length], s.year - previous, parent, -1, Math.floor(r() * 4) as Work);
  s.kin.push(p);
  return p;
}
export function handOver(s: Farm) {
  const p = eligible(s);
  if (!p || s.creative) return false;
  s.leader = p.id;
  s.house++;
  s.founded = s.year;
  s.lineage.push({ name: p.name, year: s.year });
  const mate = born(s, -1, Math.max(19, age(s, p) - 2));
  mate.partner = p.id;
  p.partner = mate.id;
  s.heir = born(s, p.id).id;
  s.reputation += 10;
  return true;
}
function spring(s: Farm, before: number) {
  for (const who of s.kin) if (age(s, who) > 10 && age(s, who) <= 68) who.years++;
  // Keep the album of past heads. Older relatives retire from active work.
  s.kin = s.kin.filter((p) => age(s, p) < 76 || p.id === s.leader);
  if (!s.layout && (
    s.year - s.founded === 4 ||
    (s.year - s.founded === 9 && s.maps[0].filter((p) => p?.kind === 'home' && !p.build).length > 1)
  ))
    born(s, s.leader);
  if (!s.layout && (s.year - s.founded >= 20 || age(s, chief(s)) >= 60) && eligible(s)) handOver(s);
  // Automatic growth becomes a breeding choice. Any lamb joins the existing
  // animated flock and keeps her inherited trait throughout later seasons.
  const pair = s.pair;
  const wanted = pair ? 1 + Number(pair[1] === 2) : 0;
  s.sheep.splice(before + wanted);
  const inherited = pair ? s.breeding[pair[0]].trait : 0;
  s.lambs += s.sheep.length - before;
  register(s, pair ? [inherited, pair[1]] : undefined);
  for (const [i, ewe] of s.breeding.entries()) {
    if (s.year - ewe.born < 10 + (i % 3)) continue;
    // As older animals retire, a young ewe of the same line takes her place.
    s.breeding[i] = {
      name: sheepNames[(i + s.year) % sheepNames.length] + (i >= 14 ? ' II' : ''),
      born: s.year - 1,
      trait: ewe.trait,
    };
  }
  s.pair = null;
  s.sheared = false;
}
export function register(s: Farm, parent?: Trait[]) {
  while (s.breeding.length < s.sheep.length) {
    const index = s.breeding.length;
    const trait = (parent ? parent[(index + s.year) % 2] : index % 3) as Trait;
    s.breeding.push({
      name: sheepNames[index % sheepNames.length] + (index >= 14 ? ' II' : ''),
      trait,
      born: parent ? s.year : s.year - 3,
    });
    if (trait === 2) s.sheep[index].offset = 5.9;
  }
}
export function mate(s: Farm, i: number, ram: Trait) {
  if (
    s.pair ||
    s.season === 3 ||
    ram < 0 ||
    ram > 2 ||
    !s.breeding[i] ||
    capacity(s) <= s.sheep.length ||
    s.breeding[i].born === s.year ||
    !pay(s, { hay: 2 })
  )
    return false;
  s.pair = [i, ram];
  return true;
}
const count = (s: Farm, n: Trait) => s.breeding.filter((q) => q.trait === n).length;
export function shear(s: Farm) {
  if (s.sheared || s.season > 1) return false;
  s.sheared = true;
  s.stock.wool += s.sheep.length + count(s, 1) + available(s, 2) + (s.region === 1 ? 2 : 0);
  return true;
}
export function affordable(s: Farm, price: Bill) {
  return s.creative || Object.entries(price).every(([k, n]) => s.stock[k as Stock] >= n);
}
export function give(s: Farm, bill: Bill, sign = 1) {
  for (const [k, n] of Object.entries(bill)) s.stock[k as Stock] += n * sign;
}
function pay(s: Farm, price: Bill) {
  if (!affordable(s, price)) return false;
  if (!s.creative) give(s, price, -1);
  return true;
}
export const at = (s: Farm, i: number) => (s.season === 1 ? 'u' : 'v') + i;
export const field = (s: Farm, i: number) => s.fields[at(s, i)];
export function plant(s: Farm, i: number, seed: Trait) {
  const p = board(s)[i];
  if (!foods[seed] || s.season === 3 || p?.kind !== 'garden' || p.build || field(s, i) || !pay(s, { hay: 1 }))
    return false;
  s.fields[at(s, i)] = { seed, age: 0, watered: has(s, 'spring') || s.climate === 'rain' };
  return true;
}
export function tend(s: Farm, i: number) {
  const crop = field(s, i);
  if (!crop) return false;
  if (crop.age >= 1) {
    const n = 3 + +crop.watered;
    s.stock[foods[crop.seed]] += n;
    s.picked += n;
    delete s.fields[at(s, i)];
  } else if (!crop.watered) crop.watered = true;
  else return false;
  return true;
}

type Recipe = { key: Stock; cost: Bill; seconds: number; job: Work; station?: Kind };
export const recipes: Recipe[] = [
  { key: 'cream', cost: { milk: 2 }, seconds: 7, job: 1 },
  { key: 'aged', cost: { cheese: 2 }, seconds: 14, station: 'dairy', job: 1 },
  { key: 'rug', cost: { wool: 3 }, seconds: 11, job: 2 },
  { key: 'cloth', cost: { flax: 2, wool: 1 }, seconds: 8, job: 2 },
  { key: 'bread', cost: { rye: 1 }, seconds: 6, job: 3 },
  { key: 'cheese', cost: { milk: 2 }, seconds: 6, job: 1 },
];
export function craftable(s: Farm, i: number) {
  const a = recipes[i];
  return a && s.work.length < 3 && (!a.station || has(s, a.station)) && affordable(s, a.cost);
}
export function make(s: Farm, i: number) {
  if (!craftable(s, i) || !pay(s, recipes[i].cost)) return false;
  s.work.push({ recipe: i, left: recipes[i].seconds });
  return true;
}
export function undo(s: Farm, i: number) {
  if (!s.work[i]) return false;
  const item = s.work.splice(i, 1)[0];
  if (!s.creative) give(s, recipes[item.recipe].cost);
  return true;
}
export const neighbours = [
  {
    name: 'Jela',
    place: 'Medun',
    greeting: ['Na putu do pazara staje i kod nas.', 'She stops here on her way to market.'] as Words,
  },
  {
    name: 'Mitar',
    place: 'Kolašin',
    greeting: ['Donosi vijesti sa sjevera.', 'Brings news from the north.'] as Words,
  },
  {
    name: 'Vida',
    place: 'Žabljak',
    greeting: ['Dobro poznaje planinske staze.', 'Knows the highland trails by heart.'] as Words,
  },
];
const asks: Bill[][] = [
  [{ rye: 1 }, { bread: 1 }, { cheese: 2 }, { cream: 1 }, { aged: 1 }, { cabbage: 3 }],
  [{ wool: 2 }, { rug: 1 }, { cloth: 1 }, { cheese: 1 }, { rye: 2 }, { bread: 2 }],
  [{ hay: 3 }, { cream: 1 }, { cabbage: 2 }, { cheese: 2 }, { rug: 1 }, { aged: 1 }],
];
const gifts: Bill[] = [
  { stone: 2, coins: 4 },
  { wood: 3, coins: 5 },
  { hay: 4, coins: 4 },
];
export function favour(s: Farm, i: number) {
  const wanted = asks[i][(s.season + (s.year - 1876) * 3) % 6],
    gift = gifts[i];
  return { wanted, gift: { ...gift, coins: gift.coins! + Math.min(4, s.friendship[i]) } };
}
export function deliver(s: Farm, i: number) {
  if (s.favours[i] || !neighbours[i]) return false;
  const { wanted, gift } = favour(s, i);
  if (!pay(s, wanted)) return false;
  give(s, gift);
  s.friendship[i]++;
  s.deliveries++;
  s.favours[i] = true;
  s.trades++;
  s.reputation += 3;
  if (s.friendship[i] === 3 && !s.unlocked.includes(i + 1)) s.unlocked.push(i + 1);
  return true;
}
export const offers: { lose: Bill; get: Bill }[] = [
  { lose: { cheese: 1 }, get: { coins: 2 } },
  { lose: { cream: 1 }, get: { coins: 4 } },
  { lose: { aged: 1 }, get: { coins: 7 } },
  { lose: { rug: 1 }, get: { coins: 8 } },
  { lose: { cabbage: 2 }, get: { coins: 3 } },
  { lose: { cloth: 1 }, get: { coins: 7 } },
  { lose: { coins: 2 }, get: { wood: 7 } },
  { lose: { coins: 2 }, get: { stone: 6 } },
  { lose: { coins: 2 }, get: { hay: 7 } },
  { lose: { coins: 4 }, get: { wool: 2 } },
  { lose: { coins: 3 }, get: { milk: 3 } },
  { lose: { coins: 3 }, get: { rye: 2 } },
];
export function sell(s: Farm, i: number) {
  const offer = offers[i];
  if (!offer || !pay(s, offer.lose)) return false;
  give(s, offer.get);
  s.trades++;
  return true;
}
export function trade(s: Farm, i: number) {
  if (!exchange(s, i)) return false;
  register(s);
  return true;
}

type Letter = { name: Words; note: Words; ask: Bill; reward: Bill; other: Bill };
export const letters: Letter[] = [
  {
    name: ['Pokidana ograda', 'A broken fence'],
    note: ['Komšije spremaju tor. Možeš li pomoći?', 'The neighbours are mending their fold. Can you help?'],
    ask: { wood: 3 },
    reward: { wool: 2, coins: 3 },
    other: { hay: 2 },
  },
  {
    name: ['Prvi cvjetovi', 'First blossoms'],
    note: [
      'Djeca donose cvijeće sa livade. Uredi baštu ili ih pošalji po drva.',
      'The children gather meadow flowers. Tend the garden or send them for wood.',
    ],
    ask: { hay: 1 },
    reward: { rye: 2, cabbage: 1 },
    other: { wood: 2 },
  },
  {
    name: ['Na raskršću', 'At the pass'],
    note: ['Stiže karavan s primorja. Putnici su gladni.', 'A caravan from the coast is hungry.'],
    ask: { bread: 1 },
    reward: { coins: 6, flax: 2 },
    other: { milk: 1 },
  },
  {
    name: ['Moba', 'Many hands'],
    note: [
      'Rođaci nude pomoć za jedan dan. Nahrani ih ili im pokaži stazu.',
      'Relatives offer a day of work. Feed them or show them the trail.',
    ],
    ask: { cheese: 1 },
    reward: { wood: 8, stone: 5 },
    other: { wool: 1 },
  },
  {
    name: ['Jesenji pazar', 'Autumn fair'],
    note: ['Na pazaru traže tkanje za prvu slanu.', 'Woven cloth is in demand before the first frost.'],
    ask: { cloth: 1 },
    reward: { coins: 12, hay: 7 },
    other: { hay: 3 },
  },
  {
    name: ['Duga kiša', 'A long rain'],
    note: [
      'Skloni snopove pod novi krov ili sačuvaj suva drva.',
      'Shelter the crop under a fresh roof or collect dry wood.',
    ],
    ask: { stone: 3 },
    reward: { hay: 9, rye: 2 },
    other: { wood: 3 },
  },
  {
    name: ['Sijelo', 'Winter gathering'],
    note: [
      'Večeras se uz ognjište čuje pjesma. Podijeli hljeb.',
      'Tonight the hearth is full of song. Share a loaf.',
    ],
    ask: { bread: 1 },
    reward: { wool: 4, coins: 4 },
    other: { rye: 1 },
  },
  {
    name: ['Sniježni put', 'Snow on the road'],
    note: ['Zameteni putnici pitaju za vuneni pokrivač.', 'Travellers caught in snow ask for a wool blanket.'],
    ask: { rug: 1 },
    reward: { coins: 11, wood: 5 },
    other: { stone: 2 },
  },
];
export const letterId = (s: Farm) => 2 * s.season + ((s.year + s.region) % 2);
export function answer(s: Farm, help: boolean) {
  if (s.choice >= 0) return false;
  const id = letterId(s),
    event = letters[id];
  if (help && !pay(s, event.ask)) return false;
  s.choice = +help;
  give(s, help ? event.reward : event.other);
  s.reputation += help ? 3 : 1;
  if (!s.letters.includes(id)) s.letters.push(id);
  return true;
}
export const milestones: { name: Words; check: (s: Farm) => number; total: number; act: string }[] = [
  { name: ['Prva ispaša', 'First grazing'], check: (s) => s.activities, total: 1, act: 'herd' },
  { name: ['Ruke od vune', 'First shearing'], check: (s) => +s.sheared + s.sewn, total: 1, act: 'flock' },
  { name: ['Dar iz njive', 'First harvest'], check: (s) => s.picked, total: 3, act: 'field' },
  { name: ['Razboj', 'A working loom'], check: (s) => s.sewn, total: 1, act: 'make' },
  { name: ['Susjedi', 'Neighbours'], check: (s) => s.deliveries, total: 3, act: 'pazar' },
  { name: ['Jaganjci', 'Spring lambs'], check: (s) => s.lambs, total: 2, act: 'flock' },
  { name: ['Dobri domaćini', 'Good hosts'], check: (s) => s.letters.length, total: 6, act: 'letter' },
  {
    name: ['Tri prijatelja', 'Three friends'],
    check: (s) => Math.min(...s.friendship),
    total: 3,
    act: 'pazar',
  },
  { name: ['Majstor zanata', 'Master artisan'], check: (s) => s.recipes, total: 15, act: 'make' },
  { name: ['Novo koljeno', 'A new generation'], check: (s) => s.house, total: 2, act: 'family' },
  { name: ['Porodični ugled', 'A good name'], check: (s) => s.reputation, total: 180, act: 'pazar' },
  { name: ['Tri koljena', 'Three generations'], check: (s) => s.house, total: 3, act: 'family' },
];
export function claim(s: Farm) {
  const m = milestones[s.goal];
  if (!m || m.check(s) < m.total) return false;
  s.goal++;
  s.stock.coins += 2 + s.goal;
  s.reputation += 4;
  return true;
}
export function decorate(s: Farm, i: number) {
  if (!s.unlocked.includes(i)) return false;
  s.theme = i;
  return true;
}
export function move(s: Farm, i: number, to: number) {
  if (!reposition(s, i, to)) return false;
  if (field(s, i)) {
    s.fields[at(s, to)] = field(s, i);
    delete s.fields[at(s, i)];
  }
  return true;
}
export function remove(s: Farm, i: number) {
  if (!salvage(s, i)) return false;
  delete s.fields[at(s, i)];
  return true;
}
export function nextSeason(s: Farm, target?: Season) {
  const year = s.year,
    n = s.sheep.length;
  if (!advance(s, target)) return false;
  if (s.year !== year) spring(s, n);
  s.choice = -1;
  s.feast = -1;
  s.favours = [false, false, false];
  s.climate = s.season === 3 ? 'snow' : 'clear';
  s.cloudIn = 15;
  s.weatherStep = 0;
  s.weatherSeed = (s.year * 11 + s.season * 127 + s.region) * 317;
  return true;
}
function changeWeather(s: Farm) {
  const options: Weather[][] = [
    ['rain', 'wind', 'clear', 'mist'],
    ['hot', 'rain', 'wind', 'clear'],
    ['mist', 'rain', 'clear', 'wind'],
    ['snow', 'clear', 'wind', 'mist'],
  ];
  const r = random(s.weatherSeed + ++s.weatherStep);
  const choices = options[s.season].filter((x) => x !== s.climate);
  s.climate = choices[Math.floor(r() * choices.length)];
  s.cloudIn = 16 + Math.floor(r() * 25);
}
function processWork(s: Farm, dt: number) {
  const job = s.work[0];
  if (!job) return;
  const recipe = recipes[job.recipe];
  const bonus =
    (s.climate === 'wind' && recipe.job === 2) ||
    (s.climate === 'mist' && recipe.job === 1) ||
    (s.season === 3 && s.heat);
  job.left -= dt * (1 + available(s, recipe.job) * 0.13 + (bonus ? 0.35 : 0));
  if (job.left <= 0) {
    s.recipes++;
    if (recipe.job === 2) s.sewn++;
    if (recipe.key === 'cheese') {
      s.earned++;
      if (s.season === 1) s.made++;
    }
    s.stock[recipe.key]++;
    s.work.shift();
  }
}
function processCrops(s: Farm, dt: number) {
  if (s.season === 3) return;
  const irrigated = has(s, 'spring') || s.climate === 'rain';
  for (const [key, crop] of Object.entries(s.fields)) {
    if (!key.startsWith(s.season === 1 ? 'u' : 'v') || crop.age >= 1) continue;
    if (irrigated) crop.watered = true;
    const warmth = s.climate === 'hot' && !crop.watered ? 0.34 : 1;
    crop.age = Math.min(
      1,
      crop.age +
        (dt / 20) *
          warmth *
          (1 + Number(crop.watered) * 0.5 + available(s, 3) * 0.14 + Number(s.region === 2) * 0.4),
    );
  }
}
export function step(s: Farm, dt: number) {
  s.cloudIn -= dt;
  if (s.cloudIn <= 0) changeWeather(s);
  const milk = s.milked;
  tick(s, dt);
  if (s.milked > milk) {
    const extra = Math.floor((available(s, 0) + count(s, 0)) / 2);
    s.stock.milk += extra;
    s.activities++;
    const e = [...s.events].reverse().find((e) => e.good === 'milk');
    if (e) e.value += extra;
  }
  processCrops(s, dt);
  processWork(s, dt);
  advanceTrip(s, dt);
}
export function valid(f: Farm | null, plots = 24): f is Farm {
  return (
    !!f &&
    f.version === 1 &&
    Array.isArray(f.kin) &&
    f.kin.every((p) => p && vocations[p.job]) &&
    f.kin.some((p) => p.id === f.leader) &&
    f.maps?.length === 2 &&
    f.maps.every((m) => Array.isArray(m) && m.length === plots) &&
    f.sheep?.length > 0 &&
    f.breeding?.length === f.sheep.length &&
    !!regions[f.region] &&
    Array.isArray(f.work) &&
    f.work.every((j) => j && recipes[j.recipe]) &&
    Array.isArray(f.unlocked) &&
    (!f.trip || (!!expeditions[f.trip.i] && Number.isFinite(f.trip.left))) &&
    !!f.fields &&
    !!f.stock &&
    Object.values(f.stock).every((n) => Number.isFinite(n) && n >= 0)
  );
}

export const gatherings: { title: Words; fee: Bill; reward: Bill; detail: Words }[] = [
  {
    title: ['Sijelo', 'Gathering'],
    fee: { bread: 1, cheese: 1 },
    reward: { coins: 8, rye: 3 },
    detail: ['Priče kraj vatre zbližavaju porodicu.', 'Stories bring everyone to the hearth.'],
  },
  {
    title: ['Darovi', 'Gifts'],
    fee: { rug: 1, cream: 1 },
    reward: { coins: 11, wool: 3 },
    detail: ['Za svaku porodicu po dar.', 'Give each neighbour a winter present.'],
  },
  {
    title: ['Učenje', 'Lessons'],
    fee: { cloth: 1, cabbage: 2 },
    reward: { coins: 7, flax: 2 },
    detail: ['Stariji prenose svoje znanje.', 'The elders pass on their skills.'],
  },
];
export function gather(s: Farm, n: number) {
  const q = gatherings[n];
  if (!q || s.season !== 3 || !s.heat || s.feast >= 0 || !pay(s, q.fee)) return false;
  s.feast = n;
  give(s, q.reward);
  s.reputation += n === 0 ? 12 : 5;
  if (n === 1)
    s.friendship = s.friendship.map((p, i) => {
      if (p === 2 && !s.unlocked.includes(i + 1)) s.unlocked.push(i + 1);
      return p + 1;
    });
  if (n === 2) for (const p of s.kin) if (age(s, p) >= 10 && age(s, p) < 68) p.years += 2;
  return true;
}

export const expeditions: { load: Bill; gifts: Bill; duration: number }[] = [
  { load: { cheese: 2 }, gifts: { rye: 3, coins: 6 }, duration: 22 },
  { load: { rug: 1, bread: 1 }, gifts: { wool: 5, coins: 12 }, duration: 34 },
  { load: { aged: 1, cloth: 1 }, gifts: { cream: 2, hay: 9, coins: 19 }, duration: 50 },
];
export const traveller = (s: Farm) => s.kin.find((p) => p.id !== s.leader && age(s, p) >= 18 && age(s, p) < 67);
export function depart(s: Farm, i: number) {
  const route = expeditions[i],
    member = traveller(s);
  if (!route || !member || s.trip || !pay(s, route.load)) return false;
  s.trip = { i, member: member.id, left: route.duration };
  return true;
}
function advanceTrip(s: Farm, dt: number) {
  if (!s.trip) return;
  s.trip.left -= dt * (s.climate === 'snow' ? 0.78 : 1);
  if (s.trip.left > 0) return;
  const i = s.trip.i;
  give(s, expeditions[i].gifts);
  s.trades++;
  s.trips++;
  s.reputation += 3 + i;
  s.trip = null;
}
