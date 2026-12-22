import { emptyBook, type Logbook } from '../../v5/src/chapters.ts';
import { score, type Run } from '../../v5/src/field.ts';
import { withinPar } from '../../shared/clock.ts';
import type { Gift } from '../../v5/src/abilities.ts';
import { chapters, type Words } from './chronicle.ts';

export type Kit = { hero: number; vow: number; gear: number[]; talents: number[] };
export type Legend = Logbook &
  Kit & {
    version: 1;
    day: number;
    daily: number;
    story: number;
    endless: number;
    seconds: number;
    finished: number;
    wins: number;
    clears: number;
    best: number;
    slain: number;
    longest: number;
    seals: boolean[];
    swift: boolean[];
    elite: boolean[];
    found: boolean[];
    bonds: number[];
    heroes: number[];
  };
export const blank = (): Legend => ({
  ...emptyBook(),
  version: 1,
  day: 0,
  daily: 0,
  story: 0,
  endless: 0,
  seconds: 0,
  hero: 0,
  vow: 0,
  gear: [-1, -1, -1],
  talents: talents.map(() => 0),
  finished: 0,
  wins: 0,
  clears: 0,
  best: 0,
  slain: 0,
  longest: 0,
  seals: chapters.map(() => false),
  swift: chapters.map(() => false),
  elite: chapters.map(() => false),
  found: relics.map(() => false),
  bonds: evolutions.map(() => 0),
  heroes: [0, 0, 0, 0],
});
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const count = (a: boolean[]) => a.filter(Boolean).length;
export const value = (book: Legend) => sum(book.stars) + count(book.elite);
export const freePoints = (book: Legend) =>
  value(book) - book.talents.reduce((n, r) => n + (r * (r + 1)) / 2, 0);
export const people: { name: string; trim: string; stars: number; lore: Words; power: Words; gift: Gift }[] = [
  {
    name: 'Vuk',
    trim: '#bc3420',
    stars: 0,
    lore: ['Glasnik sa Grahova', 'Courier from Grahovo'],
    power: ['Brzi zamasi. Poklič odmah vraća juriš.', 'Fast swings. Rally instantly recharges your dash.'],
    gift: 'tempo',
  },
  {
    name: 'Jela',
    trim: '#15745c',
    stars: 3,
    lore: ['Travarka iz Kuča', 'Herbalist from Kuči'],
    power: [
      'Planinski čaj. Poklič vraća još 22 zdravlja i obnavlja barjak ili kola.',
      'Mountain tea. Rally restores 22 extra health and repairs the flag or cart.',
    ],
    gift: 'heal',
  },
  {
    name: 'Novak',
    trim: '#354e79',
    stars: 8,
    lore: ['Čuvar Banjana', 'Warden of Banjani'],
    power: [
      'Čelično srce. Poklič na dvije sekunde zaustavlja sve protivnike.',
      'Heart of steel. Rally freezes every foe for two seconds.',
    ],
    gift: 'heart',
  },
  {
    name: 'Milica',
    trim: '#a86a1e',
    stars: 14,
    lore: ['Sokolarka iz Rudina', 'Falconer from Rudine'],
    power: ['Sivi soko. Poklič zove još tri sokola.', 'Grey falcon. Rally calls three more falcons.'],
    gift: 'hawk',
  },
];
type Talent = { name: Words; desc: Words; mark: Gift };
export const talents: Talent[] = [
  { name: ['Korak', 'Stride'], desc: ['+3% brzine', '+3% speed'], mark: 'wind' },
  { name: ['Čvrstina', 'Resolve'], desc: ['+7 zdravlja', '+7 health'], mark: 'heart' },
  { name: ['Snaga', 'Might'], desc: ['+4% snage', '+4% power'], mark: 'force' },
  { name: ['Vidik', 'Eyesight'], desc: ['+14 dometa privlačenja', '+14 pickup range'], mark: 'pull' },
  { name: ['Odjek', 'Echo'], desc: ['+10 početnog pokliča', '+10 starting rally'], mark: 'cheer' },
  { name: ['Odmor', 'Rest'], desc: ['Juriš se vraća 5% brže', 'Dash cooldown −5%'], mark: 'trail' },
  { name: ['Brzina', 'Rhythm'], desc: ['3% kraći razmak zamaha', 'Swing interval −3%'], mark: 'tempo' },
  { name: ['Širina', 'Sweep'], desc: ['+5 dometa zamaha', '+5 swing range'], mark: 'reach' },
  { name: ['Sreća', 'Fortune'], desc: ['+1 zamjena darova', '+1 gift redraw'], mark: 'thunder' },
];
export const slots: Words[] = [
  ['Znamen', 'Emblem'],
  ['Odjeća', 'Attire'],
  ['Uspomena', 'Keepsake'],
];
type Relic = Talent & { level: number };
export const relics: Relic[] = [
  {
    level: 0,
    name: ['Dvoglavac', 'Double eagle'],
    desc: ['+12% snage pri punom zdravlju', '+12% power at full health'],
    mark: 'force',
  },
  {
    level: 3,
    name: ['Vijenac', 'Laurel'],
    desc: ['Svaki deseti protivnik vraća 6 zdravlja', 'Every tenth defeat restores 6 health'],
    mark: 'heal',
  },
  {
    level: 6,
    name: ['Krilo', 'Wing'],
    desc: ['Poslije juriša sve zvijezde lete ka tebi', 'Dashing draws in every star'],
    mark: 'hawk',
  },
  {
    level: 12,
    name: ['Zlatni vez', 'Gold thread'],
    desc: ['Svaki novi dar puni poklič za 24', 'Each gift charges rally by 24'],
    mark: 'cheer',
  },
  { level: 1, name: ['Opanci', 'Opanci'], desc: ['+7% brzine', '+7% speed'], mark: 'wind' },
  { level: 4, name: ['Dolama', 'Dolman'], desc: ['+18 zdravlja', '+18 health'], mark: 'heart' },
  {
    level: 8,
    name: ['Struka', 'Wool cloak'],
    desc: ['Poklič štiti još 1,2 s', 'Rally guards you for 1.2s longer'],
    mark: 'trail',
  },
  {
    level: 13,
    name: ['Čoja', 'Broadcloth'],
    desc: ['Juriš se vraća 18% brže', 'Dash cooldown −18%'],
    mark: 'tempo',
  },
  { level: 2, name: ['Zvončić', 'Bell'], desc: ['+60 dometa privlačenja', '+60 pickup range'], mark: 'pull' },
  {
    level: 5,
    name: ['Brojanica', 'Prayer beads'],
    desc: ['+2 zamjene darova', '+2 gift redraws'],
    mark: 'circle',
  },
  {
    level: 11,
    name: ['Perunov kamen', 'Storm stone'],
    desc: ['Počinješ sa Gromom', 'Begin with Thunder'],
    mark: 'thunder',
  },
  {
    level: 17,
    name: ['Zora', 'Dawn'],
    desc: ['Jednom se vrati sa pola zdravlja', 'Revive once at half health'],
    mark: 'heart',
  },
];
export type Evolution = Talent & { pair: Gift };
export const evolutions: Evolution[] = [
  {
    mark: 'hawk',
    pair: 'reach',
    name: ['Dvije sjenke', 'Twin shadows'],
    desc: ['Drugi soko slijeće na udaljenu metu.', 'A second falcon swoops on a distant foe.'],
  },
  {
    mark: 'thunder',
    pair: 'tempo',
    name: ['Oluja', 'Tempest'],
    desc: ['Grom se dvostruko brže vraća.', 'Thunder recharges twice as fast.'],
  },
  {
    mark: 'trail',
    pair: 'wind',
    name: ['Ognjeni prsten', 'Ring of fire'],
    desc: ['Po završetku juriša izbija krug plamena.', 'A ring of fire erupts when a dash ends.'],
  },
  {
    mark: 'circle',
    pair: 'pull',
    name: ['Sunčevo kolo', 'Sun wheel'],
    desc: [
      'Kolo svake tri sekunde oslobađa talas svjetlosti.',
      'The circle pulses with light every three seconds.',
    ],
  },
  {
    mark: 'heart',
    pair: 'heal',
    name: ['Živa voda', 'Living water'],
    desc: [
      'Obnova zdravlja svake dvije sekunde i štit na pola zdravlja.',
      'Recover every two seconds and gain a shield at half health.',
    ],
  },
  {
    mark: 'cheer',
    pair: 'force',
    name: ['Gorski glas', 'Mountain voice'],
    desc: ['Poklič ponovo odjekne nakon jedne sekunde.', 'Rally echoes a second time after one second.'],
  },
];
export const unlocked = (l: Legend, i: number) => !!people[i] && value(l) >= people[i].stars;
export function hero(l: Legend, i: number) {
  if (!unlocked(l, i)) return false;
  l.hero = i;
  return true;
}
export function equip(l: Legend, i: number) {
  if (!l.found[i] || !relics[i]) return false;
  const slot = Math.floor(i / 4);
  l.gear[slot] = l.gear[slot] === i ? -1 : i;
  return true;
}
export function learn(l: Legend, i: number) {
  const r = l.talents[i];
  if (!talents[i] || r >= 3 || freePoints(l) < r + 1) return false;
  l.talents[i]++;
  return true;
}
export function reset(l: Legend) {
  l.talents.fill(0);
}
export function validLegend(l: Legend | null): l is Legend {
  if (!l || l.version !== 1) return false;
  for (const [key, entry] of Object.entries(blank())) {
    const current = l[key as keyof Legend];
    if (Array.isArray(entry)) {
      if (
        !Array.isArray(current) ||
        current.length !== entry.length ||
        current.some((v) => typeof v !== typeof entry[0])
      )
        return false;
    } else if (!Number.isFinite(current)) return false;
  }
  return (
    unlocked(l, l.hero) &&
    Number.isInteger(l.vow) &&
    l.vow >= 0 &&
    l.vow <= 2 &&
    freePoints(l) >= 0 &&
    l.talents.every((r) => Number.isInteger(r) && r >= 0 && r <= 3)
  );
}
export function settle(l: Legend, s: Run, k: Kit, elite: boolean, learned: boolean[]) {
  if (!s.end) return;
  const points = score(s);
  l.finished++;
  l.slain += s.kills;
  l.best = Math.max(l.best, points);
  l.longest = Math.max(l.longest, s.longest);
  l.heroes[k.hero]++;
  for (const [i, ok] of learned.entries()) if (ok) l.bonds[i]++;
  if (s.end === 'won') l.wins++;
  if (s.quest && s.end === 'won') {
    const q = s.quest,
      i = q.id;
    if (!l.stars[i]) l.clears++;
    if (q.seal) {
      l.seals[i] = true;
      relics.forEach((r, id) => {
        if (r.level === i) l.found[id] = true;
      });
    }
    if (withinPar(s.now, chapters[i].par)) l.swift[i] = true;
    if (elite) l.elite[i] = true;
    l.stars[i] = 1 + Number(l.seals[i]) + Number(l.swift[i]);
    l.scores[i] = Math.max(l.scores[i], points);
    l.times[i] = Math.min(l.times[i] || Infinity, s.now);
  } else if (s.mode === 'daily' && s.day >= l.day) {
    l.daily = Math.max(s.day === l.day ? l.daily : 0, points);
    l.day = s.day;
  } else if (s.mode === 'story' || s.mode === 'endless') {
    l[s.mode] = Math.max(l[s.mode], points);
    l.seconds = Math.max(l.seconds, s.now);
  }
}
