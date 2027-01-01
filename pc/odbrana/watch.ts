// Renown is earned for ground held, not time spent in a tab. A retreat can
// still advance the record. Replaying the same wave never farms it.
export type WatchBook = {
  best: number[];
  patrols: number[];
  day: number;
  stamps: number[];
};

export const ranks = [0, 1, 6, 16, 35, 70, 140];
export const patrolBonus = 2;
export const watchBonus = 4;

export function restoreBook(raw: Partial<WatchBook> | null, waves: number[], won: boolean[], day: number): WatchBook {
  const best = waves.map((max, i) => {
    const n = raw?.best?.[i];
    return won[i] ? max : typeof n === 'number' && Number.isInteger(n) ? Math.max(0, Math.min(max, n)) : 0;
  });
  const patrols = Array.isArray(raw?.patrols)
    ? [...new Set(raw.patrols.filter((d) => Number.isSafeInteger(d) && d >= 0))]
    : [];
  const stamps = raw?.day === day && Array.isArray(raw.stamps)
    ? [...new Set(raw.stamps.filter((n) => Number.isSafeInteger(n) && n > 0 && n % 100 > 0 &&
        n % 100 <= waves[Math.floor(n / 100)]))].slice(0, 2)
    : [];
  return { best, patrols, day, stamps };
}

export function standing(book: WatchBook, watches: number) {
  const points = book.best.reduce((sum, n) => sum + n, 0) + book.patrols.length * patrolBonus + watches * watchBonus;
  const level = ranks.filter((n) => n <= points).length - 1;
  return { points, level, target: ranks[level + 1] };
}

// Only newly cleared waves count towards today's patrol. A checkpoint
// restored after midnight must not award yesterday's waves a second time.
export function advanceBook(book: WatchBook, day: number, map: number, from: number, to: number) {
  if (from >= to || book.best[map] === undefined) return false;
  let changed = false;
  if (to > book.best[map]) {
    book.best[map] = to;
    changed = true;
  }
  if (book.patrols.includes(day)) return changed;
  if (book.day !== day) {
    book.day = day;
    book.stamps = [];
  }
  for (let i = from + 1; i <= to; i++) {
    const wave = map * 100 + i;
    if (book.stamps.includes(wave)) continue;
    book.stamps.push(wave);
    changed = true;
    if (book.stamps.length === 2) {
      book.patrols.push(day);
      break;
    }
  }
  return changed;
}
