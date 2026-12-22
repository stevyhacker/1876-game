import { riverAt } from './courses.ts';
import { chapters } from '../../../pc/junak/catalog.ts';
import type { Point, Stone } from '../../../v5/src/field.ts';
import { turn, random } from '../world/carve.ts';
import { dist } from '../world/land.ts';

type Landmark =
  | 'house'
  | 'market'
  | 'well'
  | 'belfry'
  | 'lookout'
  | 'gate'
  | 'convoy'
  | 'bonfire'
  | 'orchard'
  | 'pines'
  | 'boulders'
  | 'wall'
  | 'fence'
  | 'stall'
  | 'battery';
export type Site = { rock: Stone; object: Landmark; angle: number };
const types: Record<Landmark, [number, Stone['kind']]> = {
  house: [47, 'hut'],
  market: [39, 'hut'],
  well: [32, 'ruin'],
  belfry: [36, 'tower'],
  lookout: [35, 'tower'],
  gate: [46, 'ruin'],
  convoy: [31, 'hut'],
  bonfire: [26, 'fire'],
  orchard: [23, 'pine'],
  pines: [24, 'pine'],
  boulders: [49, 'rock'],
  wall: [38, 'ruin'],
  fence: [33, 'ruin'],
  stall: [39, 'camp'],
  battery: [31, 'post'],
};
// Hand-picked combinations at real objectives. Use an offset on the
// shoulder of the road so a stop or secret can never be built over.
type Group = [number, ...Landmark[]];
const hamlets: Record<string, Group[]> = {
  Grahovo: [
    [-1, 'market', 'well', 'fence'],
    [0, 'house', 'orchard', 'stall'],
    [1, 'belfry', 'wall'],
    [2, 'convoy', 'market'],
    [-2, 'gate', 'pines'],
  ],
  ...(__DEMO__
    ? ({
        Nudo: [
          [-1, 'boulders', 'battery', 'convoy'],
          [0, 'lookout', 'wall'],
          [1, 'well', 'pines', 'pines'],
          [2, 'fence', 'stall', 'bonfire'],
        ],
        Vilusi: [
          [-1, 'gate', 'well', 'lookout'],
          [0, 'fence', 'battery', 'convoy'],
          [1, 'house', 'orchard'],
          [2, 'lookout', 'stall', 'wall', 'bonfire'],
        ],
      } as Record<string, Group[]>)
    : ({
        'Crni kuk': [
          [0, 'lookout', 'wall', 'bonfire'],
          [1, 'belfry', 'fence', 'boulders'],
          [2, 'battery', 'wall', 'lookout'],
        ],
        Bišina: [
          [-1, 'convoy', 'stall', 'battery'],
          [2, 'gate', 'house'],
          [3, 'lookout', 'fence'],
          [5, 'pines', 'pines'],
          [-2, 'market', 'well', 'convoy'],
        ],
        Klanac: [
          [-1, 'lookout', 'boulders', 'fence'],
          [0, 'pines', 'boulders'],
          [1, 'well', 'fence', 'stall'],
          [2, 'battery', 'boulders'],
          [-2, 'gate', 'house'],
        ],
        Vrbica: [
          [-2, 'wall', 'wall', 'lookout', 'battery'],
          [0, 'convoy', 'stall'],
          [1, 'fence', 'pines'],
          [2, 'wall', 'bonfire'],
          [3, 'bonfire', 'fence'],
        ],
        'Vučji do': [
          [-1, 'convoy', 'battery', 'lookout'],
          [0, 'wall', 'fence', 'bonfire'],
          [1, 'lookout', 'boulders', 'battery'],
          [2, 'battery', 'wall', 'gate', 'convoy'],
        ],
        Medun: [
          [-1, 'gate', 'belfry', 'wall', 'lookout'],
          [0, 'boulders', 'pines'],
          [1, 'fence', 'battery', 'convoy'],
          [2, 'gate', 'wall'],
          [-2, 'wall', 'lookout'],
        ],
        Fundina: [
          [-1, 'stall', 'fence', 'bonfire'],
          [0, 'house', 'market'],
          [1, 'well', 'pines', 'pines'],
          [2, 'lookout', 'battery'],
        ],
        Zeta: [
          [-1, 'market', 'orchard', 'fence'],
          [1, 'house', 'market'],
          [3, 'convoy', 'boulders'],
          [4, 'well', 'fence'],
          [6, 'orchard', 'house'],
          [-2, 'lookout'],
        ],
        'Rijeka Crnojevića': [
          [-1, 'market', 'convoy', 'fence'],
          [0, 'belfry', 'gate'],
          [1, 'house', 'well', 'market'],
          [2, 'convoy', 'stall', 'orchard'],
          [-2, 'house', 'bonfire'],
        ],
        Morača: [
          [-2, 'belfry', 'wall', 'wall', 'convoy'],
          [0, 'pines', 'battery'],
          [1, 'boulders', 'lookout'],
          [2, 'market', 'well'],
          [3, 'boulders', 'fence'],
        ],
        Sinjajevina: [
          [-1, 'lookout', 'fence', 'convoy'],
          [0, 'boulders', 'orchard'],
          [1, 'wall', 'bonfire'],
          [2, 'battery', 'stall', 'wall', 'lookout'],
        ],
        Kolašin: [
          [-1, 'house', 'stall', 'convoy'],
          [0, 'well', 'market'],
          [1, 'belfry', 'pines'],
          [2, 'gate', 'wall', 'bonfire'],
          [-2, 'fence', 'orchard'],
        ],
        Bjelasica: [
          [-1, 'convoy', 'stall', 'lookout'],
          [1, 'pines', 'pines'],
          [3, 'boulders', 'bonfire'],
          [4, 'battery', 'house'],
          [6, 'gate', 'fence'],
          [-2, 'house'],
        ],
        'Biogradska gora': [
          [-1, 'pines', 'lookout', 'pines'],
          [0, 'pines', 'bonfire', 'orchard'],
          [1, 'fence', 'orchard', 'orchard'],
          [2, 'pines', 'pines', 'pines'],
          [-2, 'convoy', 'bonfire'],
        ],
        Tara: [
          [-2, 'fence', 'lookout', 'convoy'],
          [0, 'pines', 'pines'],
          [1, 'boulders', 'battery'],
          [2, 'boulders', 'bonfire'],
          [3, 'boulders', 'gate'],
        ],
        Durmitor: [
          [-1, 'bonfire', 'boulders', 'boulders'],
          [0, 'lookout', 'pines'],
          [1, 'wall', 'boulders', 'pines'],
          [2, 'pines', 'bonfire', 'gate'],
        ],
        Lovćen: [
          [-1, 'lookout', 'boulders', 'convoy'],
          [0, 'wall', 'boulders', 'bonfire'],
          [1, 'stall', 'battery'],
          [2, 'belfry', 'gate', 'wall'],
        ],
        Njeguši: [
          [-1, 'market', 'well', 'orchard', 'house'],
          [0, 'belfry', 'convoy'],
          [1, 'market', 'fence', 'house'],
          [2, 'gate', 'wall'],
          [-2, 'boulders', 'lookout'],
        ],
        Krstac: [
          [-1, 'gate', 'battery', 'boulders'],
          [0, 'pines', 'boulders'],
          [1, 'bonfire', 'convoy'],
          [2, 'fence', 'stall'],
          [-2, 'gate', 'lookout'],
        ],
        'Ivanova korita': [
          [-1, 'convoy', 'well', 'orchard'],
          [1, 'orchard', 'fence', 'stall'],
          [3, 'market', 'gate'],
          [5, 'lookout', 'battery'],
          [-2, 'house', 'well', 'market'],
        ],
        Dubovik: [
          [-2, 'wall', 'house', 'well', 'bonfire', 'fence'],
          [0, 'convoy', 'bonfire'],
          [1, 'pines', 'pines'],
          [2, 'gate', 'lookout'],
          [3, 'boulders', 'pines'],
        ],
        Cetinje: [
          [-1, 'gate', 'market', 'house'],
          [0, 'convoy', 'battery', 'fence'],
          [1, 'house', 'well', 'orchard'],
          [2, 'belfry', 'wall', 'wall', 'house', 'battery'],
        ],
      } as Record<string, Group[]>)),
};
export const landmarks = new Map<Stone, Site>();
export const sites: Site[][] = [];
for (const [index, ch] of chapters.entries()) {
  const r = random(index * 743 + 334);
  const stream = riverAt(index, ch);
  const blocks = ch.rocks;
  const away = (o: Point, p: Point) => Math.hypot(o.x - p.x, o.y - p.y);
  const fixed = [ch.start, ch.seal, ch.exit, ...ch.stops];
  const district: Site[] = [];
  sites.push(district);
  for (const [target, ...pool] of hamlets[ch.place] ?? []) {
    const p = target === -1 ? ch.start : target === -2 ? ch.exit : ch.stops[target];
    if (!p) continue;
    for (const [j, object] of pool.entries()) {
      const [radius, kind] = types[object];
      const phase = -2.32 + 3.83 * j + index * 0.151;
      for (let k = 0; k < 32; k++) {
        const len = radius + 82 + k * 3.14 + r() * 14;
        const a = phase + k * turn * 0.381966;
        const x = Math.round(p.x + Math.cos(a) * len),
          y = Math.round(p.y + Math.sin(a) * len);
        const rock = { x, y, r: radius, kind };
        if (Math.abs(x) + radius > 920 || Math.abs(y) + radius > 624) continue;
        if (
          fixed.some((q) => away(rock, q) < radius + 86) ||
          blocks.some((q) => away(rock, q) < radius + q.r + 39)
        )
          continue;
        if (stream?.near(x, y, radius + 16)) continue;
        if (ch.roads.some((path) => dist(x, y, path) < radius + 39)) continue;
        const site = { rock, object, angle: (r() - 0.5) * 0.91 + (j % 2 ? 0.42 : -0.42) };
        blocks.push(rock);
        landmarks.set(rock, site);
        district.push(site);
        break;
      }
    }
  }
}
