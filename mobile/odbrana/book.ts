import { blank, traits, type Perks } from '../../v2/src/records.ts';
import { maps, weekAt, chapters } from './campaign.ts';
import { heroes } from './arsenal.ts';
import { type Tape, type Position, type Loadout, basic, trial } from './front.ts';
import { read, write, full } from '../core/platform.ts';
type Mode = Loadout['mode'];
type Entry = { stars: number; score: number; record: number; valor: number };
const key = 'odbrana:mobile:1';
const valid = (x: number, max: number) => (Number.isInteger(x) && x > 0 ? Math.min(max, x) : 0);
const data = read<
  Partial<{
    rows: Entry[];
    seal: number;
    perks: Perks;
    hero: number;
    school: number;
    sfx: boolean;
    weekly: Record<string, number>;
  }>
>(key, {});
export const rows = maps.map(({ id }) => ({
  stars: valid(data.rows?.[id]?.stars ?? 0, 3),
  score: valid(data.rows?.[id]?.score ?? 0, 1e8),
  valor: valid(data.rows?.[id]?.valor ?? 0, 1e8),
  record: valid(data.rows?.[id]?.record ?? 0, 999),
}));
export const stars = () => rows.reduce((n, r) => n + r.stars, 0);
export const medals = () => Math.min(8, Math.floor(stars() / 2));
export const victories = () => rows.filter((r) => r.stars).length;
export const unlockedHero = (i: number) => heroes[i] && victories() >= heroes[i].unlock;
export const seals = (chapter: number) =>
  rows.slice(chapters[chapter].start, chapters[chapter].end + 1).filter((r) => r.valor > 0).length;
export const chapterDone = (i: number) => !!chapters[i] && seals(i) === chapters[i].end - chapters[i].start + 1;
export const equipped = () => (chapterDone(progress.seal - 1) ? progress.seal - 1 : -1);
export const progress = {
  rows,
  seal: valid(data.seal ?? 0, chapters.length),
  school: valid(data.school ?? 0, 2),
  hero: unlockedHero(data.hero ?? 0) ? (data.hero ?? 0) : 0,
  sfx: data.sfx !== false,
  perks: blank(),
  weekly: data.weekly ?? {},
};
export const free = () => medals() - traits.reduce((n, id) => n + progress.perks[id], 0);
for (const id of traits) progress.perks[id] = Math.min(valid(data.perks?.[id] ?? 0, 3), free());
export const save = () => write(key, progress);
export const advancing = (i: number) => !!maps[i] && (i === 0 || i === 30 || i === 33 || rows[i - 1].stars > 0);
export const owns = (i: number) => i < 6 || full(i < 30 ? 'campaign' : 'chronicles');
export const canPlay = (i: number) => advancing(i) && owns(i);
export const next = () => {
  const n = rows.findIndex((r, i) => !r.stars && canPlay(i));
  return n === -1 ? 0 : n;
};
export const config = (id: number, mode: Mode): Loadout =>
  mode === 'weekly'
    ? trial(weekAt())
    : { ...basic(id), signals: true, mode, hero: progress.hero, perks: progress.perks, school: progress.school };
export const card = (m: Mode) => key + ':' + m;
export function saved(mode: Mode) {
  const data = read<Tape | Position | null>(card(mode), null);
  const c = data?.config;
  if (
    !data ||
    !(data.version === 1 || (data.version === 2 && mode === 'endless')) ||
    !c ||
    c.mode !== mode ||
    !maps[c.id]
  )
    return null;
  if (mode === 'weekly') return c.week === weekAt() ? data : null;
  if (!canPlay(c.id) || ((mode === 'endless' || mode === 'valor') && !rows[c.id].stars)) return null;
  return data;
}
export const played = (mode: Mode) => write(key + ':recent', mode);
export function sessions() {
  const recent = read<Mode>(key + ':recent', 'story');
  const modes: Mode[] = ['story', 'valor', 'endless', 'weekly'];
  const list = modes.flatMap((mode) => {
    const slot = saved(mode);
    if (!slot) return [];
    const at = slot.version === 2 ? slot.state.clock : slot.at;
    return [{ mode, id: slot.config.id, hero: slot.config.hero, seconds: Math.floor(at / 60) }];
  });
  return list.sort((a, b) => Number(b.mode === recent) - Number(a.mode === recent));
}
export const chapterStars = (ch: number) => {
  const { start, end } = chapters[ch];
  return rows.slice(start, end + 1).reduce((a, r) => a + r.stars, 0);
};
