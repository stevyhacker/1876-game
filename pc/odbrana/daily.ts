import type { ValleyFront } from './highlands.ts';

// All five chapter entries can be played on a fresh save. A different objective
// accompanies each return to that map, with one award per UTC day.
export const dayNumber = (now = Date.now()) => Math.floor(now / 86400000);
export function orderFor(day = dayNumber()) {
  return { day, map: [0, 30, 33, 36, 42][day % 5], goal: day % 3 };
}
export function fulfilled(b: ValleyFront, day = dayNumber()) {
  const { map, goal } = orderFor(day);
  if (b.config.mode !== 'story' || b.mode !== 'won' || b.field.id !== map) return false;
  if (goal === 0) return b.hp >= 14;
  if (goal === 1) return b.report.blocks > 0;
  return new Set(b.moves.filter((m) => m[1] === 'place').map((m) => m[3])).size >= 3;
}
export const decoration = (days: number) => (days >= 7 ? 3 : days >= 3 ? 2 : days >= 1 ? 1 : 0);
