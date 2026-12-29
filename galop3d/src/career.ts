import { stable, tracks, type Horse } from '../../v3/src/courses.ts';
import { validRun, type RecordRun } from '../../v3/src/records.ts';
import type { Race } from '../../v3/src/race.ts';

export const crosses = [
  [0, 1],
  [1, 2],
  [2, 0],
];
export const foals = ['Soko', 'Vihor', 'Zlata'];
export function breed(i: number): Horse {
  const [a, b] = crosses[i].map((j) => stable[j]);
  return {
    ...a,
    name: foals[i],
    coat: i + 3,
    sprint: (a.sprint + b.sprint) / 2,
    cruise: (a.cruise + b.cruise) / 2,
    recharge: (a.recharge + b.recharge) / 2,
    drain: (a.drain + b.drain) / 2,
    handling: (a.handling + b.handling) / 2,
    leap: (a.leap + b.leap) / 2,
  };
}
export const points = [10, 7, 5, 3, 2, 1];
export const championship = () => ({ round: 0, table: points.map(() => 0) });
export function scoreRound(cup: ReturnType<typeof championship>, g: Race) {
  if (g.index !== cup.round || g.trial || !g.player.finish) return;
  g.standings.forEach(({ id }, rank) => (cup.table[id] += points[rank]));
  cup.round++;
}
export function importRun(text: string) {
  if (text.length > 112000) throw Error('size');
  const { run, course, version } = JSON.parse(text);
  if (version !== 1 || !Number.isInteger(course) || !tracks[course] || !validRun(run, course))
    throw Error('race');
  return { course: course as number, run: run as RecordRun };
}
export type Career = {
  cup: ReturnType<typeof championship> | null;
  foal: number;
  chosen: boolean;
  wins: number;
  coats: number[];
};
export function profile(raw: string | null): Career {
  const fresh: Career = { cup: null, foal: -1, chosen: false, wins: 0, coats: [] };
  try {
    const data = JSON.parse(raw || 'null');
    if (!data) return fresh;
    const cup = data.cup;
    if (
      cup &&
      Number.isInteger(cup.round) &&
      cup.round > 0 &&
      cup.round < 4 &&
      Array.isArray(cup.table) &&
      cup.table.length === 6 &&
      cup.table.every((v: number) => Number.isInteger(v) && v >= cup.round && v <= cup.round * 10)
    )
      fresh.cup = cup;
    if (Number.isInteger(data.foal) && crosses[data.foal]) {
      fresh.foal = data.foal;
      fresh.chosen = data.chosen === true;
    }
    if (Number.isSafeInteger(data.wins) && data.wins > 0) fresh.wins = data.wins;
    if (Array.isArray(data.coats))
      fresh.coats = data.coats
        .slice(0, 4)
        .map((v: number) => (Number.isInteger(v) && v >= 0 && v < 6 ? v : -1));
  } catch {
    /* A damaged optional profile must leave campaign records playable. */
  }
  return fresh;
}
