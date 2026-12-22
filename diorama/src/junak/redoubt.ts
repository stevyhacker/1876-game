import { chapters } from '../../../pc/junak/catalog.ts';
import { clamp, type V } from '../world/carve.ts';
import type { Stone } from '../../../v5/src/field.ts';

// Local coordinates of the terrace follow the contour on the approach to the pass.
export const turnOfPass = -0.364;
const c = Math.cos(turnOfPass),
  s = Math.sin(turnOfPass);
export const court = (x: number, z: number) => ({
  u: (x - 40) * c - (z - 252) * s,
  v: (z - 252) * c + (x - 40) * s,
});
export const ridge = (u: number, v: number): V => [40 + c * u + s * v, 0, 252 - s * u + c * v];
const ramp = (d: number, span: number) => {
  const f = clamp(d / span);
  return f * f * (3 - 2 * f);
};
export function paved(x: number, z: number) {
  const p = court(x, z);
  return Math.abs(p.u + 7) < 360 && p.v > -145 && p.v < 313;
}
export function floor(x: number, z: number, land: number) {
  const { u, v } = court(x, z);
  const influence =
    (1 - ramp(Math.abs(u + 12) - 296, 204)) * (1 - ramp(-v - 115, 191)) * (1 - ramp(v - 293, 109));
  const grade = clamp((68 - v) / 112);
  const rise = 4.8 + grade * 40.04;
  return land + (rise - land) * influence;
}
export const workshop = { x: -179, y: 203, yaw: 0.49 };
export const footprints = new Map<Stone, string>();
const index = chapters.findIndex((ch) => ch.place === 'Crni kuk');
export const isRedoubt = (n: number | undefined) => index >= 0 && n === index;
// Give each permanent obstacle a real footprint in the private 3D campaign.
// The demo uses its own maps. Both routing and the collision solver consume
// the same array as the renderer and the tactical map.
if (index >= 0) {
  const level = chapters[index];
  const add = (x: number, y: number, r: number, part: string, kind: Stone['kind'] = 'ruin') => {
    const site: Stone = { x, y, r, kind };
    level.rocks.push(site);
    footprints.set(site, part);
  };
  for (const u of [-44, 0, 44])
    add(
      workshop.x + u * Math.cos(workshop.yaw),
      workshop.y - u * Math.sin(workshop.yaw),
      39,
      'smithy',
      'hut',
    );
  for (const u of [-136, -98, -68, 72, 107, 142, 177, 212, 300]) {
    const [x, , z] = ridge(u, 4);
    add(x, z, 19, 'parapet');
  }
  for (const [u, v, r, tag] of [
    [-272, 209, 33, 'cart'],
    [224, 146, 27, 'stores'],
    [162, -73, 31, 'winch'],
    [-79, 205, 16, 'anvil'],
    [89, 222, 17, 'sacks'],
  ] as const) {
    const [x, , z] = ridge(u, v);
    if (level.rocks.every((q) => (q.x - x) ** 2 + (q.y - z) ** 2 > (q.r + r + 6) ** 2)) add(x, z, r, tag);
  }
  for (const item of level.rocks) {
    if (footprints.has(item) || !paved(item.x, item.y)) continue;
    footprints.set(
      item,
      item.kind === 'pine'
        ? item.x < 0
          ? 'grindstone'
          : 'mortar'
        : item.kind === 'hut'
          ? 'workbench'
          : 'masonry',
    );
  }
}
