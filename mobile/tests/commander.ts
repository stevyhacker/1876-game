// A deterministic player which gets exactly the same commands and economy as touch play.
import { Front, type Loadout } from '../odbrana/front.ts';
import { distance } from '../../v2/src/field.ts';
export function defend(config: Loadout, style = 0, play = true, Engine: typeof Front = Front) {
  const b = new Engine(config),
    roads = b.field.roads;
  const nearExit = roads[0].at(roads[0].length - 134);
  const prefer = [
    [0, 1, 0, 2, 3, 0, 2, 0, 4, 2],
    [2, 3, 1, 2, 0, 2, 3, 0, 2, 0],
    [4, 0, 0, 4, 3, 1, 0, 2, 4, 0],
    [7, 0, 2, 3, 2, 0, 4, 6, 0, 1],
  ][style];
  const placements = prefer.map((i) => (b.limit === i ? 0 : i));
  let index = 0;
  const push = () => {
    if (index >= b.bases.length) return false;
    const preferred = placements[index] ?? 0;
    const type = b.limited(preferred) ? [2, 0, 4, 1, 3, 6, 5, 7].find((id) => !b.limited(id)) : preferred;
    if (type === undefined) return false;
    const ok = b.act('place', index, type);
    if (ok) index++;
    return ok;
  };
  b.act('hero', nearExit.x, nearExit.y);
  while (index < 4 && push()) {}
  b.act('send');
  for (let i = 0; i < 60 * 500 && !b.over; i++) {
    if (i % 60 === 0) {
      if (i > 0 && play) {
        const e = b.enemies.reduce((p, q) => (!p || p.remaining > q.remaining ? q : p), b.enemies[0]);
        if (e) {
          if (b.skill <= 0 && (b.enemies.length >= 6 || b.boss || e.remaining < 210)) b.act('skill');
          if (!b.powers.aid && (b.enemies.length >= 4 || b.boss || e.remaining < 240)) {
            const p = roads[e.road].at(e.d + 119);
            b.act('aid', p.x, p.y);
          }
          if (!b.powers.slide && (b.enemies.length >= 7 || b.boss || e.remaining < 245)) {
            const clusters = b.enemies
              .map((p) => ({ p, n: b.enemies.filter((f) => distance(p, f) < 110).length }))
              .sort((l, r) => r.n - l.n);
            const t = b.boss || (e.remaining < 190 ? e : clusters[0].p);
            const p = roads[t.road].at(t.d + 24);
            b.act('slide', p.x, p.y);
          }
        }
      }
      const cap = Math.min(b.bases.length, style === 2 ? 4 : 5);
      if (index < (b.vow === 0 ? 4 : cap)) push();
      else {
        const invest = b.bases.filter((p) => p && p.level < b.levelCap).sort((a, d) => d!.hits - a!.hits)[0];
        if (invest) b.act('raise', invest.index, invest.level === 2 && invest.variant === 2 ? 1 : 0);
        else push();
      }
    }
    b.step();
  }
  return b;
}
