import { chapters } from './trails.ts';
import { withinPar } from '../../shared/clock.ts';
import type { Point, Stone } from './field.ts';
import type { Gift } from './abilities.ts';

export type Mission = 'letters' | 'fires' | 'caravan' | 'scouts' | 'defend' | 'summit';
export type Chapter = {
  place: string;
  title: string;
  story: string;
  hint: string;
  mission: Mission;
  start: Point;
  stops: Point[];
  exit: Point;
  seal: Point;
  par: number;
  intensity?: number;
  tone: number;
  night: number;
  gifts: Gift[];
  roads: Point[][];
  rocks: Stone[];
};
export { chapters };
export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
export type Companion = Point & { face: number; travel: number; swing: number; wait: number };
export type Quest = {
  id: number;
  mask: number;
  awake: number;
  done: number;
  fills: number[];
  seal: boolean;
  protect: number;
  escort: Point;
  distance: number;
  leg: number;
  team: Companion[];
  wave: number;
  cooldown: number;
  phase: number;
  invulnerable: number;
  flash: string;
  until: number;
  selected: number;
  path: Point[];
};
export function newQuest(id: number): Quest {
  const a = chapters[id];
  return {
    id,
    mask: 0,
    awake: 0,
    done: 0,
    fills: a.stops.map(() => 0),
    seal: false,
    protect: 100,
    escort: { ...a.stops[0] },
    distance: 0,
    leg: 0,
    team: [],
    wave: 0,
    cooldown: 1.2,
    phase: 0,
    invulnerable: 0,
    flash: '',
    until: 0,
    selected: -1,
    path: [],
  };
}
export type Logbook = { stars: number[]; times: number[]; scores: number[] };
export const emptyBook = (): Logbook => ({
  stars: chapters.map(() => 0),
  times: chapters.map(() => 0),
  scores: chapters.map(() => 0),
});
export const unlocked = (book: Logbook) => {
  const n = book.stars.indexOf(0);
  return n < 0 ? chapters.length - 1 : n;
};
export function badges(q: Quest, seconds: number) {
  return 1 + (q.seal ? 1 : 0) + (withinPar(seconds, chapters[q.id].par) ? 1 : 0);
}
export function reward(book: Logbook, q: Quest, seconds: number, points: number) {
  const { id } = q;
  book.stars[id] = Math.max(book.stars[id], badges(q, seconds));
  book.times[id] = Math.min(book.times[id] || Infinity, seconds);
  book.scores[id] = Math.max(book.scores[id], points);
}
