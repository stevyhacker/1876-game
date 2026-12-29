// Longer, deterministic progression and weekly balance audit for remote CI.
import { defend } from './commander.ts';
import { maps, weekAt } from '../odbrana/campaign.ts';
import { heroes } from '../odbrana/arsenal.ts';
import { basic, trial, Front } from '../odbrana/front.ts';
import assert from 'node:assert/strict';
const tries = [2, 0, 1, 3];
const requirements = [];
let stars = 0,
  waves = 0,
  time = 0;
for (const { id, name } of maps) {
  const perks = { coins: 0, stone: 0, hearts: 0, time: 0 };
  const path = ['coins', 'stone', 'coins', 'time', 'coins', 'stone', 'stone', 'time'];
  for (const p of path.slice(0, Math.floor(stars / 2))) perks[p]++;
  let best, profile;
  search: for (const hero of [0, 1, 2, 3]) {
    if (heroes[hero].unlock > id) continue;
    for (const school of [1, 2, 0]) {
      for (const style of tries) {
        const game = defend({ ...basic(id), signals: true, perks, hero, school }, style);
        if (!best || game.hp > best.hp) {
          best = game;
          profile = [hero, school, style];
        }
        if (game.stars === 3) break search;
      }
    }
  }
  if (best.stars !== 3) requirements.push(name);
  assert.equal(best.mode, 'won', name);
  const replay = Front.replay(best.snapshot());
  assert.equal(replay.score, best.score);
  assert.equal(replay.stars, best.stars);
  stars += best.stars;
  waves += best.cleared;
  time += best.time;
  console.log(id + 1, name, best.hp, 'hearts', profile);
}
console.log(stars, 'stars', waves, 'waves', Math.round(time), 'seconds');
const unmet = [];
for (const { id, name } of maps) {
  const perks = { coins: 3, stone: 3, hearts: 0, time: 2 };
  let won = false,
    best = 0;
  search: for (const hero of [0, 3, 1, 2]) {
    for (const school of [2, 0, 1]) {
      for (const style of tries) {
        const b = defend({ ...basic(id), signals: true, mode: 'valor', perks, hero, school }, style);
        best = Math.max(best, b.hp);
        if (b.mode === 'won') {
          assert.equal(Front.replay(b.snapshot()).score, b.score);
          won = true;
          break search;
        }
      }
    }
  }
  if (!won) unmet.push(name);
  console.log('Vow', id + 1, name, best);
}
console.log('Vows without a win', unmet);
const first = weekAt(Date.UTC(2026, 11, 14));
const failed = [];
for (let week = first; week < first + 156; week++) {
  const config = trial(week);
  if (!tries.some((n) => defend(config, n).mode === 'won')) failed.push(week);
}
console.log('Weeks without a win', failed);
console.log('Maps to review for a perfect route', requirements);
assert.deepEqual(unmet, []);
assert.deepEqual(failed, []);
assert.deepEqual(requirements, []);
