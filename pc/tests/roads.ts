import { maps, chapters } from '../../mobile/odbrana/campaign.ts';
import { basic, Front } from '../../mobile/odbrana/front.ts';
import { heroes } from '../../mobile/odbrana/arsenal.ts';
import { defend } from '../../mobile/tests/commander.ts';
import { distance, schedule } from '../../v2/src/field.ts';
import { shore, scenery } from '../odbrana/scenery.ts';
import { Atlas } from '../../v2/src/map.ts';
import assert from 'node:assert/strict';
declare const __DEMO__: boolean;
assert.equal(maps.length, __DEMO__ ? 3 : 48);
let waves = 0;
for (const m of maps) {
  assert.ok(m.id >= chapters[m.chapter].start && m.id <= chapters[m.chapter].end);
  assert.equal(m.id, maps.indexOf(m));
  assert.ok(m.sites.length >= 5);
  for (const p of m.sites) {
    assert.ok(m.roads.every((r) => distance(p, r.closest(p)) >= 76));
    for (const [w, h] of [
      [1280, 720],
      [1920, 1080],
      [3440, 1440],
    ]) {
      const atlas = new Atlas(w, h, { top: 60, right: 0, bottom: 85, left: 0, world: m.size });
      const q = atlas.screen(p);
      assert.ok(q.x >= 0 && q.x <= w && q.y >= 60 && q.y <= h - 85);
      assert.ok(distance(atlas.world(q), p) < 1e-5);
    }
  }
  if (!__DEMO__ && m.chapter === 7) {
    for (const [w, h] of [
      [700, 560],
      [1016, 720],
      [1508, 1080],
      [2870, 1440],
    ]) {
      const atlas = new Atlas(w, h, { top: 0.13 * h, right: 0, bottom: 0.101 * h, left: 0, world: m.size });
      const { at } = shore(atlas, m);
      const clear = (p: { x: number; y: number }, margin: number) => {
        const q = atlas.screen(p);
        assert.ok(q.y - at(q.x) > margin * atlas.u, 'Water on ' + m.en + ' ' + q.x + '/' + q.y);
      };
      for (const site of m.sites) clear(site, 42);
      for (const road of m.roads) for (let t = 0; t <= road.length; t += 7) clear(road.at(t), 30);
    }
  }
  assert.equal(!!scenery(m), !__DEMO__ && m.id >= 36);
  for (const wave of m.waves) assert.ok(schedule(wave).every((e) => Number.isFinite(e.time)));
  for (const wave of m.waves)
    for (const [lane, type, n] of wave.groups) {
      assert.ok(m.roads[lane] && n > 0 && type);
    }
  waves += m.waves.length;
}
console.log(maps.length, 'battlefields', waves, 'waves');
let stars = 0,
  vows = 0;
for (const m of maps) {
  const config = basic(m.id);
  // The two extra chapters must also work as a fresh entry point.
  const wonBefore = m.id < 36 ? m.id : (m.id - 36) % 6;
  const uses = __DEMO__ ? 0 : Math.min(8, Math.floor(1.5 * wonBefore));
  for (const stat of (['coins', 'stone', 'coins', 'time', 'stone', 'coins', 'stone', 'time'] as const).slice(
    0,
    uses,
  ))
    config.perks[stat]++;
  for (const mode of (__DEMO__ ? ['story'] : ['story', 'valor']) as ('story' | 'valor')[]) {
    let best: Front | undefined;
    search: for (const hero of __DEMO__ ? [0] : [0, 2, 1, 3].filter((k) => heroes[k].unlock <= wonBefore))
      for (const school of [1, 2, 0])
        for (const style of [2, 0, 1, 3]) {
          const b = defend({ ...config, mode, hero, school }, style);
          if (!best || best.hp < b.hp) best = b;
          if (b.stars === 3 || (mode === 'valor' && b.mode === 'won')) break search;
        }
    assert.ok(best);
    console.log(
      m.id,
      m.en,
      m.sites.length,
      mode,
      best.mode,
      best.hp,
      best.stars,
      Math.round(best.time) + 's',
    );
    if (best.mode !== 'won' || (mode === 'story' && best.stars !== 3)) process.exitCode = 1;
    if (best.mode === 'won') {
      assert.equal(Front.replay(best.snapshot()).score, best.score);
      if (mode === 'story') stars += best.stars;
      else vows++;
    }
  }
}

assert.equal(stars, __DEMO__ ? 9 : 144);
assert.equal(vows, __DEMO__ ? 0 : 48);
console.log('Cleared', stars, 'stars and', vows, 'vows. Snapshot replays verified.');
