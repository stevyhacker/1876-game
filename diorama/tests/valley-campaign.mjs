import assert from 'node:assert/strict';
import { gameRules } from '../community/rules.mjs';
const { basic, equip, ValleyFront, defend, maps, trial, weekAt } = await gameRules(true);
let stars = 0,
  vows = 0;
const missed = [];
for (const map of maps) {
  const n = map.id < 36 ? map.id : (map.id - 36) % 6;
  const c = basic(map.id);
  for (const k of ['coins', 'stone', 'coins', 'time', 'stone', 'coins', 'stone', 'time'].slice(
    0,
    Math.floor(n * 1.5),
  ))
    c.perks[k]++;
  for (const mode of ['story', 'valor']) {
    let best = null;
    search: for (const hero of [0, 2, 1, 3].filter((i) => !i || n >= [0, 3, 8, 14][i]))
      for (const school of [1, 2, 0])
        for (const style of [2, 0, 1, 3]) {
          const b = defend(equip({ ...c, mode, hero, school }), style, true, ValleyFront);
          if (!best || best.hp < b.hp) best = b;
          if (b.stars === 3 || (mode === 'valor' && b.mode === 'won')) break search;
        }
    const replay = ValleyFront.replay(best.snapshot());
    assert.deepEqual([replay.score, replay.hp, replay.mode], [best.score, best.hp, best.mode]);
    if (mode === 'story') stars += best.stars;
    if (mode === 'valor' && best.mode === 'won') vows++;
    if (best.mode !== 'won' || (mode === 'story' && best.stars !== 3)) missed.push([map.id, mode, best.hp]);
  }
}
console.log({ stars, vows, missed });
assert.deepEqual(missed, []);
const week = weekAt();
const record = [];
for (let j = 0; j < 8; j++) {
  let best = 0;
  for (const style of [2, 0, 1, 3]) {
    const b = defend(equip(trial(week + j)), style, true, ValleyFront);
    best = Math.max(best, b.hp);
    if (best === 20) break;
  }
  record.push(best);
}
console.log('Weekly hearts left for current and next seven challenges', record);
