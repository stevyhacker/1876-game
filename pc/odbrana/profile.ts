import { maps, chapters, weekAt } from '../../mobile/odbrana/campaign.ts';
import { heroes } from '../../mobile/odbrana/arsenal.ts';
import {
  basic,
  trial,
  type Loadout,
  type Tape,
  type Front,
  type Position,
} from '../../mobile/odbrana/front.ts';
import { blank, traits } from '../../v2/src/records.ts';
import { read, write, t, earn } from '../core/desk.ts';

export type Mode = Loadout['mode'];
type History = { stars: number; best: number; vow: number; watch: number };
const empty = (): History => ({ stars: 0, best: 0, vow: 0, watch: 0 });
const key = 'odbrana.pc.1';
const profile = read(key, {
  rows: [] as History[],
  hero: 0,
  school: 0,
  perks: blank(),
  week: 0,
  high: 0,
  seal: -1,
});
const int = (n: number, max: number) => (Number.isSafeInteger(n) ? Math.min(max, Math.max(n, 0)) : 0);
export const total = maps.length;
export const modes: Mode[] = __DEMO__ ? ['story'] : ['story', 'weekly', 'valor', 'endless'];
export const rows = maps.map(({ id }) => {
  const old = profile.rows?.[id] ?? empty();
  return {
    stars: int(old.stars, 3),
    best: int(old.best, 1e9),
    vow: int(old.vow, 1e9),
    watch: int(old.watch, 1e6),
  };
});
export const victories = () => rows.filter((r) => r.stars > 0).length;
export const stars = () => rows.reduce((sum, r) => r.stars + sum, 0);
export const medals = () => Math.min(8, Math.floor(stars() / 2));
export const heroOpen = (id: number) =>
  heroes[id] && (__DEMO__ ? id <= Math.min(1, victories()) : heroes[id].unlock <= victories());
export const team = {
  rows,
  hero: heroOpen(profile.hero) ? profile.hero : 0,
  school: int(profile.school, 2),
  perks: blank(),
  week: profile.week,
  high: int(profile.high, 1e9),
  seal: profile.seal ?? -1,
};
export const free = () => medals() - traits.reduce((n, id) => n + team.perks[id], 0);
for (const k of traits) team.perks[k] = Math.min(int(profile.perks?.[k], 3), free());
export const save = () => write(key, team);
export const isStart = (id: number) => [0, 30, 33, 36, 42].includes(id);
export const unlocked = (id: number) => !!rows[id] && (isStart(id) || rows[id - 1]?.stars > 0);
export function next(id = -1) {
  if (id >= 0 && unlocked(id + 1) && id + 1 < total && !isStart(id + 1)) return id + 1;
  const n = rows.findIndex((r, i) => !r.stars && unlocked(i));
  return n < 0 ? 0 : n;
}
export function group(ch: number) {
  const c = chapters[ch],
    subset = rows.slice(c.start, c.end + 1);
  return {
    stars: subset.reduce((a, r) => a + r.stars, 0),
    count: subset.length,
    sealed: subset.every((r) => r.vow > 0),
    cleared: subset.every((r) => r.stars > 0),
  };
}
export function allowed(id: number, mode: Mode) {
  if (!modes.includes(mode) || id >= total || !Number.isInteger(id) || id < 0) return false;
  if (mode === 'weekly') return id === trial(weekAt()).id;
  return unlocked(id) && (mode === 'story' || !!rows[id].stars);
}
export const settings = (id: number, mode: Mode): Loadout =>
  mode === 'weekly'
    ? trial(weekAt())
    : { ...basic(id), hero: team.hero, school: team.school, perks: { ...team.perks }, mode };
const memory = (mode: Mode) => key + '.' + mode;
export const mark = (mode: Mode, game: Front | null) =>
  write(memory(mode), game ? { save: game.checkpoint(), when: Date.now() } : null);
export function sessions() {
  return modes
    .flatMap((mode) => {
      const row = read<{ save: Tape | Position; when: number } | null>(memory(mode), null);
      if (
        !row?.save?.config ||
        !allowed(row.save.config.id, mode) ||
        row.save.config.mode !== mode ||
        (mode === 'weekly' && row.save.config.week !== weekAt())
      )
        return [];
      return [row];
    })
    .sort((a, b) => b.when - a.when);
}
export const modeName = (m: Mode) =>
  ({
    story: t('Pohod', 'Campaign'),
    weekly: t('Sedmični izazov', 'Weekly challenge'),
    valor: t('Zavjet', 'Vow'),
    endless: t('Straža', 'Endless watch'),
  })[m];
export function settle(b: Front, keepStory = false) {
  const id = b.field.id;
  if (id >= total) return [];
  const before = victories(),
    points = medals(),
    r = rows[id],
    rewards: string[] = [];
  const mode = b.config.mode;
  if (!keepStory) mark(mode, null);
  if (b.endless) {
    if (b.cleared > r.watch) rewards.push(t('Novi rekord', 'New record'));
    r.watch = Math.max(r.watch, b.cleared);
    if (r.watch >= 15) earn('NIGHT');
  } else if (mode === 'weekly') {
    if (team.week !== b.config.week) {
      team.week = b.config.week;
      team.high = 0;
    }
    if (b.score > team.high) rewards.push(t('Lični rekord', 'Personal best'));
    team.high = Math.max(b.score, team.high);
    if (b.mode === 'won') earn('WEEK');
  } else if (b.mode === 'won') {
    if (mode === 'valor') {
      const was = group(b.field.chapter).sealed;
      r.vow = Math.max(r.vow, b.score);
      earn('OATH');
      if (!was && group(b.field.chapter).sealed) {
        team.seal = b.field.chapter;
        rewards.push(t('Pečat pokrajine', 'Region seal') + ' · ' + b.field.when);
      }
    } else {
      r.stars = Math.max(r.stars, b.stars);
      r.best = Math.max(r.best, b.score);
      if (medals() > points) rewards.push(t('Vještine', 'Talent points') + ' +' + (medals() - points));
      for (const [i, h] of heroes.entries()) {
        const need = __DEMO__ && i === 1 ? 1 : h.unlock;
        if (before < need && victories() >= need && heroOpen(i))
          rewards.push(h.name + ' · ' + t('Novi junak', 'Hero unlocked'));
      }
      earn('FIRST_WATCH');
      if (b.stars === 3) earn('NO_PASSAGE');
      if (id === 5) earn('GRAHOVO');
      if (id === 29) earn('VUCJI_DO');
      if (id === 41) earn('LAKE');
      if (id === 47) earn('PASS');
      if (stars() === 144) earn('CONSTELLATION');
    }
    if (new Set(b.moves.filter((m) => m[1] === 'place').map((m) => m[3])).size === 8) earn('ENGINEER');
  }
  save();
  return rewards;
}
