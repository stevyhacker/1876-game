import { type Estate } from '../../pc/katun/estate.ts';
import { give } from '../../mobile/katun/household.ts';
export type Search = { stamp: number; found: number; returned: boolean; onFoot?: boolean };
export type HighlandEstate = Estate & { strays?: Search };
export const headcount = (m: number) => Number(!!(m & 1)) + Number(!!(m & 2)) + Number(!!(m & 4));
export function register(s: HighlandEstate): Search {
  const stamp = s.year * 4 + s.season;
  const old = s.strays;
  if (
    old &&
    old.stamp === stamp &&
    Number.isInteger(old.found) &&
    old.found >= 0 &&
    old.found <= 7 &&
    typeof old.returned === 'boolean'
  )
    return old;
  return (s.strays = { stamp, found: 0, returned: false });
}
export function rescue(s: HighlandEstate, idx: number) {
  const state = register(s);
  if (state.returned || idx < 0 || idx >= 3 || !Number.isInteger(idx) || state.found & (1 << idx))
    return false;
  state.found |= 1 << idx;
  s.events.push({ i: -1, good: 'sheep', value: 0 });
  return true;
}
export function deliver(s: HighlandEstate) {
  const state = register(s);
  if (state.returned || state.found !== 7) return false;
  state.returned = true;
  if (!s.creative) give(s, { hay: 3, wool: 2 });
  s.events.push({ i: -1, good: 'done', value: 0 });
  return true;
}
