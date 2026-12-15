import { fields } from './field.ts';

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
type Row = { stars: number; score: number; bestWave: number };
interface Save {
  sound: boolean;
  lines: Row[];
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
  return { sound: data?.sound !== false, lines, perks };
}
export class Chronicle {
  data: Save;
  persistent = true;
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
  record(stage: number, stars: number, score: number, endless: boolean, waves: number) {
    const row = this.data.lines[stage];
    if (!row) return;
    if (endless) row.bestWave = Math.max(row.bestWave, waves);
    else if (stars) {
      row.stars = Math.max(row.stars, stars);
      row.score = Math.max(row.score, score);
    }
    this.save();
  }
}
