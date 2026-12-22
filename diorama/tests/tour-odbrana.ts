import { Diorama } from '../src/odbrana/scene.ts';
import { Front, basic } from '../../mobile/odbrana/front.ts';
import { maps } from '../../mobile/odbrana/campaign.ts';
import { distance } from '../../v2/src/field.ts';
const ground = document.createElement('canvas');
ground.className = 'terrain';
document.body.prepend(ground);
document.querySelector('#overlay')!.className = 'action';
// This test scene exercises a mix of placements on every map, including
// the two forks. It never edits the saved roster or the playable HTML.
const sample = (n: number) => {
  const start = performance.now();
  const art = new Diorama(document.body, n % 9 === 7);
  const b = new Front({ ...basic(n), hero: n % 4 }, (kind, p, v) => art.event(kind, p, v, b.time));
  const m = b.field;
  const spots = m.sites.slice();
  for (const road of m.roads) for (let d = 0; d < road.length; d += 14) spots.push(road.at(d));
  b.cash = 16000;
  for (const idx of m.sites.keys()) {
    if ((idx + n) % 5 === 1) continue;
    const variant = (idx + n) % 8;
    b.act('place', idx, variant);
    const level = (idx + 2 * n) % 4;
    if (level) b.act('raise', idx, 0);
    if (level >= 2) b.act('raise', idx, level - 2);
  }
  b.act('send');
  for (let i = 0; i < 424; i++) b.step();
  if (n % 4 === 2) b.act('slide', b.hero.x, b.hero.y);
  art.resize(innerWidth, innerHeight, { top: 0, bottom: 0, left: 0, right: 0, world: m.size }, b);
  let diff = 0;
  for (const zoom of [1.3, 2.8, 1]) {
    art.viewport(zoom, -innerWidth * (zoom - 1) * 0.43, -innerHeight * (zoom - 1) * 0.58);
    art.paint(b, { site: zoom === 1 ? -1 : 0, order: null, preview: null, aim: null });
    const a = art.a;
    for (const p of spots) diff = Math.max(diff, distance(p, a.world(a.screen(p))));
  }
  return { place: m.name, weather: m.weather, diff, setupMs: Math.round(performance.now() - start) };
};
Object.assign(window, { sample, count: maps.length });
