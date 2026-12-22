import { board, collect, build, find, has, winter, ready, goals } from '../../v6/src/year.ts';
import {
  createFarm,
  nextSeason,
  step,
  tend,
  plant,
  field,
  make,
  deliver,
  answer,
  claim,
  shear,
  mate,
  trade,
} from '../katun/household.ts';
import assert from 'node:assert/strict';
export function live(years = 1, region = 0) {
  const f = createFarm(region);
  const clock = () => {
    for (let n = 0; n < 15; n++) step(f, 1 / 60);
    f.events = [];
  };
  const site = (k) => board(f).findIndex((q) => q?.kind === k);
  const raise = (k) => site(k) >= 0 || build(f, k, board(f).indexOf(null));
  const goalTime = [0, 0, 0, 0];
  for (let y = 0; y < years * 4; y++) {
    let tries = 0;
    while (!ready(f) || f.since < 6) {
      if (++tries > 780)
        throw Error(JSON.stringify({ year: f.year, season: f.season, goals: goals(f), stock: f.stock }));
      if (tries % 3 === 1) {
        for (const k of ['forest', 'stone', 'grass']) collect(f, find(f, k));
        if (f.destination < 0) collect(f, site('pasture'));
        if (f.choice < 0) answer(f, false);
        if (f.season === 0) {
          shear(f);
          mate(f, y % 5, 2);
          raise('haystack');
          raise('garden');
          const i = site('garden');
          if (i !== -1) {
            if (!field(f, i)) plant(f, i, (f.year - 1876) % 3);
            else if (field(f, i).age === 1 || !field(f, i).watered) tend(f, i);
          }
          if (!f.work.length) make(f, 2);
          if (f.year === 1876 && f.since < 19) {
            clock();
            continue;
          }
        } else if (f.season === 1) {
          raise('hut');
          raise('dairy');
          if (!f.work.length) make(f, 5);
        } else if (f.season === 2) {
          if (!f.trades) trade(f, 2);
          raise('barn');
          const i = site('garden');
          if (i !== -1 && field(f, i)?.age === 1) tend(f, i);
        } else {
          winter(f, site('home'));
          winter(f, site('barn'));
        }
        for (const n of [0, 1, 2]) deliver(f, n);
        if (!f.work.length && f.season === 3) make(f, 0);
        claim(f);
      }
      clock();
    }
    assert.ok(has(f, f.season === 1 ? 'hut' : 'home'));
    goalTime[f.season] += f.since;
    assert.ok(nextSeason(f));
  }
  return { farm: f, pace: goalTime.map((t) => Math.round(t / years)) };
}
