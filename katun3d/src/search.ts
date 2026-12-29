import { type Estate } from '../../pc/katun/estate.ts';
import { give } from '../../mobile/katun/household.ts';
export type Search = {
  stamp: number;
  found: number;
  returned: boolean;
  onFoot?: boolean;
  meal?: 'trout' | 'shared';
};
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

// One shared meal per spring. Keep optional progress in the same seasonal
// record as the lambs so continuing an older save never resets the rescue.
export function supper(s: HighlandEstate, action: 'fish' | 'serve') {
  if (s.creative || s.season !== 0) return false;
  const state = register(s);
  if (action === 'fish' && !state.meal) state.meal = 'trout';
  else if (action === 'serve' && state.returned && state.meal === 'trout') {
    state.meal = 'shared';
    give(s, { bread: 2 });
  } else return false;
  s.events.push({ i: -1, good: 'done', value: 0 });
  return true;
}
