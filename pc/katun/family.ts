import {
  age,
  chief,
  affordable,
  give,
  heirs,
  neighbours,
  type Farm,
  type Person,
  type Work,
  type Bill,
  type Words,
} from '../../mobile/katun/household.ts';

export type Visitor = {
  name: string;
  village: number;
  job: Work;
  born: number;
  familiarity: number;
  met: number;
};
export type Kin = {
  visitors: Visitor[];
  weddings: number;
  gifts: number;
  births: number;
  ties: Record<number, number>;
  lastBirth: number;
  seen: number[];
};
export type Family = Farm & Kin;
const given = [
  'Luka',
  'Zorka',
  'Vuk',
  'Anđa',
  'Jovan',
  'Danica',
  'Radule',
  'Mila',
  'Savo',
  'Jana',
  'Blažo',
  'Vjera',
  'Lazar',
  'Jelena',
  'Ilija',
  'Kata',
  'Joko',
  'Dara',
  'Miloš',
  'Ruža',
];
const seasonId = (s: Farm) => s.year * 4 + s.season;
function visitor(year: number, village: number, seed: number): Visitor {
  return {
    name: given[(seed * 3 + village * 5) % given.length],
    village,
    born: year - 19 - ((seed + village * 3) % 8),
    job: ((seed + village) % 4) as Work,
    familiarity: 0,
    met: -1,
  };
}
export function found(s: Farm): Kin {
  // A household with an adult daughter so the first marriage is a player choice.
  s.kin[0].born = 1835;
  s.kin[1].born = 1833;
  s.kin[2].born = 1857;
  s.kin[3].born = 1863;
  return {
    visitors: neighbours.map((_, i) => visitor(s.year, i, 0)),
    weddings: 0,
    gifts: 0,
    births: 0,
    ties: { 0: 3, 1: 3, 2: 2, 3: 2 },
    lastBirth: 1875,
    seen: [],
  };
}
export const kinNames: Words[] = [
  ['Posjeta', 'Visit'],
  ['Sijelo', 'Gathering'],
  ['Svadba', 'Wedding'],
];
export const heir = (s: Farm) => heirs(s).find((p) => p.id === s.heir);
export const courtFee = (v: Visitor): Bill =>
  v.familiarity === 0 ? {} : v.familiarity === 1 ? { wool: 1 } : { cheese: 1 };
export const visited = (s: Family, v: Visitor) => v.met === seasonId(s);
export function visit(s: Family, index: number) {
  const v = s.visitors[index];
  if (!v || v.familiarity >= 3 || visited(s, v) || !affordable(s, courtFee(v))) return false;
  if (!s.creative) give(s, courtFee(v), -1);
  v.familiarity++;
  v.met = seasonId(s);
  if (v.familiarity === 2) s.friendship[index]++;
  return true;
}
export const wedding: Bill = { cheese: 2, coins: 6 };
export function mayWed(s: Family, i: number) {
  const p = heir(s),
    v = s.visitors[i];
  return !!(
    p &&
    v &&
    v.familiarity === 3 &&
    p.partner === -1 &&
    age(s, p) >= 18 &&
    s.year - v.born >= 18 &&
    s.trip?.member !== p.id &&
    affordable(s, wedding)
  );
}
export function marry(s: Family, i: number) {
  if (!mayWed(s, i)) return false;
  const p = heir(s)!,
    v = s.visitors[i];
  if (!s.creative) give(s, wedding, -1);
  const q: Person = {
    id: s.serial++,
    name: v.name,
    born: v.born,
    parent: -1,
    partner: p.id,
    job: v.job,
    years: 0,
  };
  p.partner = q.id;
  s.kin.push(q);
  s.ties[q.id] = 2;
  s.friendship[i] += 2;
  if (s.friendship[i] >= 3 && !s.unlocked.includes(i + 1)) s.unlocked.push(i + 1);
  s.weddings++;
  s.reputation += 12;
  s.visitors[i] = visitor(s.year, i, s.weddings + 1);
  return true;
}
export const giftCost: Bill = { wool: 1 };
export function gift(s: Family, id: number) {
  const p = s.kin.find((p) => p.id === id);
  if (
    !p ||
    p.id === s.leader ||
    p.id === s.trip?.member ||
    s.seen.includes(id) ||
    (s.ties[id] ?? 0) >= 5 ||
    !affordable(s, giftCost)
  )
    return false;
  if (!s.creative) give(s, giftCost, -1);
  s.gifts++;
  s.seen.push(id);
  s.ties[id] = (s.ties[id] ?? 0) + 1;
  s.reputation++;
  if (s.ties[id] === 5) p.years += 6;
  return true;
}
function born(s: Family, parent: number, years = 0) {
  const id = s.serial++;
  const baby = {
    id,
    born: s.year - years,
    parent,
    name: given[(id + 5 * s.house) % given.length],
    partner: -1,
    job: (id % 4) as Work,
    years: 0,
  };
  s.kin.push(baby);
  s.births++;
  s.ties[id] = 1;
  s.lastBirth = s.year;
  return baby;
}
export const canSucceed = (s: Family) => {
  const p = heir(s);
  return !!(p && age(s, p) >= 18 && s.year - s.founded >= 4 && p.id !== s.trip?.member);
};
export function succeed(s: Family) {
  const p = heir(s);
  if (!p || !canSucceed(s) || s.creative) return false;
  s.leader = p.id;
  s.house++;
  s.founded = s.year;
  s.reputation += 15;
  s.lineage.push({ name: p.name, year: s.year });
  const child = heirs(s)[0] ?? born(s, p.id);
  s.heir = child.id;
  return true;
}
export function passTime(s: Family) {
  s.seen = [];
  if (s.season !== 0 || s.creative) return;
  const living = new Set(s.kin.map((p) => p.id));
  for (const p of s.kin) if (!living.has(p.partner)) p.partner = -1;
  if (!heir(s))
    s.heir = (heirs(s)[0] ?? born(s, s.leader, Math.max(0, Math.min(17, age(s, chief(s)) - 21)))).id;
  const p = heir(s)!;
  if (
    p.partner !== -1 &&
    age(s, p) >= 19 &&
    s.year - s.lastBirth >= 2 &&
    s.kin.filter((q) => q.parent === p.id).length < 2
  ) {
    born(s, p.id);
  } else if (s.year - s.founded === 5 && heirs(s).length < 3 && age(s, chief(s)) < 54) born(s, s.leader);
  for (const [i, v] of s.visitors.entries()) {
    if (s.year - v.born >= 55) s.visitors[i] = visitor(s.year, i, s.year - 1876);
  }
  if (age(s, chief(s)) >= 68 && canSucceed(s)) succeed(s);
}
