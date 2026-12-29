import { fields } from './field.ts';
import type { Chapter } from './routes.ts';

export const traits = ['coins', 'stone', 'hearts', 'time'] as const;
export type Trait = (typeof traits)[number];
export type Perks = Record<Trait, number>;
export const talents: Record<Trait, { name: string; detail: string }> = {
  coins: { name: 'Zalihe', detail: 'Još 25 zlatnika na početku bitke.' },
  stone: { name: 'Graditelji', detail: 'Kule, gradine i zvonici nanose 6% više štete.' },
  hearts: { name: 'Pobratimi', detail: 'Vuk i njegovi borci imaju 20% više snage.' },
  time: { name: 'Glasnici', detail: 'Odron i pojačanje spremni su 10% ranije.' },
};
export const blank = (): Perks => ({ coins: 0, stone: 0, hearts: 0, time: 0 });
export const saveKey = 'odbrana-1876:2';
// Stable Classic-only save slots. Native and PC import blank() without loading the side maps.
const ambushSlots = 3;
type Row = { stars: number; score: number; bestWave: number };
interface Save {
  sound: boolean;
  lines: Row[];
  ambush: { stars: number; score: number }[];
  trials: number[];
  perks: Perks;
}
const count = (x: unknown, max = 99999999): number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x > 0 ? Math.min(x, max) : 0;
export function readSave(raw: string | null): Save {
  let data;
  try {
    data = JSON.parse(raw ?? '{}');
  } catch {
    data = {};
  }
  const lines = fields.map((_, i) => {
    const line = data?.lines?.[i];
    return { stars: count(line?.stars, 3), score: count(line?.score), bestWave: count(line?.bestWave) };
  });
  let budget = lines.reduce((total, row) => total + row.stars, 0);
  const perks = blank();
  for (const id of traits) {
    perks[id] = count(data?.perks?.[id], Math.min(3, budget));
    budget -= perks[id];
  }
  const ambush = Array.from({ length: ambushSlots }, (_, i) => ({
    stars: count(data?.ambush?.[i]?.stars, 3),
    score: count(data?.ambush?.[i]?.score),
  }));
  const trials = fields.map((_, i) => count(data?.trials?.[i]));
  return { sound: data?.sound !== false, lines, perks, ambush, trials };
}
export class Chronicle {
  data: Save;
  persistent = true;
  earned: string[] = [];
  constructor() {
    try {
      this.data = readSave(localStorage.getItem(saveKey));
    } catch {
      this.data = readSave(null);
      this.persistent = false;
    }
  }
  get stars() {
    return this.data.lines.reduce((total, row) => total + row.stars, 0);
  }
  get available() {
    return this.stars - traits.reduce((spent, t) => spent + this.data.perks[t], 0);
  }
  get next() {
    const n = this.data.lines.findIndex((r) => !r.stars);
    return n < 0 ? fields.length : n;
  }
  get cleared() {
    return this.next === fields.length;
  }
  canPlay(mission: number, chapter: Chapter) {
    if (!Number.isInteger(mission) || mission < 0 || mission >= fields.length + ambushSlots) return false;
    if (chapter === 'ambush') {
      const side = mission - fields.length;
      return side >= 0 && this.next > 0 && (side === 0 || !!this.data.ambush[side - 1].stars);
    }
    if (!fields[mission]) return false;
    if (chapter === 'trials') return this.data.lines[mission].stars > 0;
    if (chapter === 'endless') return this.cleared;
    return mission <= this.next;
  }
  get medals() {
    const { lines, ambush, trials } = this.data;
    return [
      {
        name: 'Čist put',
        goal: 'Završi bitku pohoda sa svih 20 života.',
        done: lines.some((l) => l.stars === 3),
      },
      { name: 'Čuvar barjaka', goal: 'Odbrani sva četiri puta u pohodu.', done: this.cleared },
      { name: 'Zlatna straža', goal: 'Osvoji svih 12 zvjezdica pohoda.', done: this.stars === 12 },
      { name: 'Gorski vuk', goal: 'Pobijedi u sve tri zasjede.', done: ambush.every((l) => l.stars > 0) },
      { name: 'Prkos', goal: 'Savladaj sva četiri izazova.', done: trials.every(Boolean) },
      {
        name: 'Neumorni',
        goal: 'Izdrži 10 talasa u beskrajnoj straži.',
        done: lines.some((l) => l.bestWave >= 10),
      },
    ];
  }
  save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(this.data));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }
  grant(key: Trait) {
    if (!this.available || this.data.perks[key] >= 3) return false;
    this.data.perks[key]++;
    this.save();
    return true;
  }
  reset() {
    this.data.perks = blank();
    this.save();
  }
  record(stage: number, stars: number, score: number, endless: boolean, waves: number, trial = false) {
    const before = this.medals;
    const row = stage < fields.length ? this.data.lines[stage] : this.data.ambush[stage - fields.length];
    if (!row) return;
    if (endless && this.data.lines[stage]) {
      this.data.lines[stage].bestWave = Math.max(this.data.lines[stage].bestWave, waves);
    } else if (trial) {
      if (stars) this.data.trials[stage] = Math.max(this.data.trials[stage], score);
    } else if (stars) {
      row.stars = Math.max(row.stars, stars);
      row.score = Math.max(row.score, score);
    }
    this.earned = this.medals.filter((medal, i) => medal.done && !before[i].done).map((medal) => medal.name);
    this.save();
  }
}
