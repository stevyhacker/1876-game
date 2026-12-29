import { clamp, lerp } from '../../src/math.ts';
import { stable, tracks, STEP } from './courses.ts';
import type { Race, Rider } from './race.ts';

const key = 'galop-1876:3';
const sampleEvery = 12; // one pose per tenth of a second
const stride = 4; // decimetres forward, centimetres sideways/up, hundredths of a stride
export type RecordRun = { time: number; mount: number; frames: number[] };
export type Score = { place: number; best?: RecordRun };
type Pages = { mount: number; sound: boolean; scores: Score[] };
export type Reward = { personal: boolean; unlocked: boolean; previous: number; newGold: boolean };
export function validRun(value: unknown, idx: number): value is RecordRun {
  if (!value || typeof value !== 'object') return false;
  const r = value as RecordRun;
  const length = tracks[idx].length;
  if (
    !Number.isInteger(r.mount) ||
    !stable[r.mount] ||
    !Number.isFinite(r.time) ||
    r.time < length / 24 ||
    r.time > 300
  )
    return false;
  if (!Array.isArray(r.frames) || r.frames.length !== stride * (Math.ceil(r.time / (sampleEvery * STEP)) + 1))
    return false;
  for (let i = 0; i < r.frames.length; i += stride) {
    const [z, x, y, phase] = r.frames.slice(i, i + stride);
    if (
      ![z, x, y, phase].every(Number.isInteger) ||
      z < 0 ||
      z > length * 10 + 3 ||
      Math.abs(x) > 410 ||
      y < 0 ||
      y > 140 ||
      phase < 0 ||
      phase > 60000
    )
      return false;
    if (i && (z < r.frames[i - stride] || z - r.frames[i - stride] > 25)) return false;
  }
  return r.frames[0] === 0 && Math.abs(r.frames.at(-4)! - length * 10) <= 2;
}
function clean(storage: string | null): Pages {
  const data = JSON.parse(storage || 'null');
  return {
    mount: Number.isInteger(data?.mount) && stable[data.mount] ? data.mount : 0,
    sound: data?.sound !== false,
    scores: tracks.map((_, i) => {
      const score = data?.scores?.[i];
      return {
        place: Number.isInteger(score?.place) && score.place >= 1 && score.place <= 6 ? score.place : 0,
        best: validRun(score?.best, i) ? score.best : undefined,
      };
    }),
  };
}
export class Records {
  data = clean(null);
  persistent = true;
  private storageKey: string;
  constructor(storageKey = key) {
    this.storageKey = storageKey;
    try {
      this.data = clean(localStorage.getItem(this.storageKey));
    } catch {
      // Corrupt data can be replaced. A blocked storage API cannot.
      try {
        localStorage.getItem(this.storageKey);
      } catch {
        this.persistent = false;
      }
    }
  }
  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }
  get stage() {
    const i = this.data.scores.findIndex((s) => s.place === 0 || s.place > 3);
    return i < 0 ? tracks.length : i;
  }
  get complete() {
    return this.stage === tracks.length;
  }
  get golds() {
    return this.data.scores.filter((s) => s.place === 1).length;
  }
  get next() {
    return this.complete ? 0 : this.stage;
  }
  result(game: Race, mount = stable.findIndex((h) => h === game.player.horse)): Reward {
    const s = this.data.scores[game.index],
      p = game.player;
    const previous = s.best?.time || 0;
    const personal = !s.best || p.finish < s.best.time;
    const old = this.stage;
    const newGold = !game.trial && game.rank === 1 && s.place !== 1;
    if (personal) s.best = { time: p.finish, mount, frames: game.trace.frames };
    if (!game.trial) s.place = s.place ? Math.min(s.place, game.rank) : game.rank;
    this.save();
    return { personal, unlocked: old < this.stage, previous, newGold };
  }
}

export class Trace {
  frames: number[] = [];
  write(p: Rider, ticks: number) {
    if (ticks < 0 || (ticks % sampleEvery && !p.finish)) return;
    this.frames.push(
      Math.round(p.d * 10),
      Math.round(p.x * 100),
      Math.round(p.height * 100),
      Math.round(p.stride * 100),
    );
  }
  static read(record: RecordRun, t: number, r: Rider) {
    const n = record.frames.length / stride - 1;
    const k = clamp(t / (sampleEvery * STEP), 0, n);
    const i = clamp(Math.floor(k), 0, n - 1);
    const span = i === n - 1 ? record.time - i * sampleEvery * STEP : sampleEvery * STEP;
    const part = clamp((t - i * sampleEvery * STEP) / Math.max(0.00001, span));
    const pick = (col: number) =>
      lerp(record.frames[i * stride + col], record.frames[(i + 1) * stride + col], part);
    const x = pick(1) / 100;
    // A fractional final step can be shorter than a sample. Keep the
    // measured approach speed for the visual run-out beyond the line.
    if (t < record.time) r.speed = (pick(0) / 10 - r.d) / STEP;
    r.vx = (x - r.x) / STEP;
    r.d = pick(0) / 10;
    r.x = x;
    r.height = pick(2) / 100;
    r.stride = pick(3) / 100;
    if (t >= record.time) r.finish = record.time;
  }
}
