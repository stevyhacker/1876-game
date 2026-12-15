import { clamp } from '../math.ts';
import { chapters } from './chapters.ts';
import type { Result } from './simulation.ts';

const key = 'vucji-do:1';
const count = (v: unknown, top = Number.MAX_SAFE_INTEGER) =>
  typeof v === 'number' && Number.isSafeInteger(v) ? clamp(v, 0, top) : 0;

export interface RecordLine {
  score: number;
  stars: number;
  seals: number;
  chain: number;
}
export interface Ledger {
  sound: boolean;
  lines: RecordLine[];
  heroic: RecordLine[];
}

export function parseLedger(raw: string | null): Ledger {
  let data;
  try {
    data = JSON.parse(raw ?? '{}');
  } catch {
    data = {};
  }
  const restore = (rows?: Partial<RecordLine>[]) =>
    chapters.map((_, i) => {
      const line = rows?.[i];
      return {
        score: count(line?.score),
        stars: count(line?.stars, 3),
        seals: count(line?.seals, 3),
        chain: count(line?.chain, 1000),
      };
    });
  return {
    sound: data?.sound !== false,
    lines: restore(data?.lines),
    heroic: restore(data?.heroic),
  };
}

export class Records {
  data: Ledger;
  persistent = true;
  previousBest = 0;
  constructor() {
    try {
      this.data = parseLedger(localStorage.getItem(key));
    } catch {
      this.persistent = false;
      this.data = parseLedger(null);
    }
  }
  get next() {
    const stage = this.data.lines.findIndex((line) => line.stars === 0);
    return stage < 0 ? chapters.length : stage;
  }
  get cleared() {
    return this.next === chapters.length;
  }
  table(heroic: boolean) {
    return heroic ? this.data.heroic : this.data.lines;
  }
  finish(stage: number, result: Result, heroic = false) {
    const line = this.table(heroic)[stage];
    this.previousBest = line.score;
    line.score = Math.max(line.score, result.score);
    line.stars = Math.max(line.stars, result.stars);
    line.seals = Math.max(line.seals, result.seals);
    line.chain = Math.max(line.chain, result.bestChain);
    this.save();
  }
  save() {
    try {
      localStorage.setItem(key, JSON.stringify(this.data));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }
}
