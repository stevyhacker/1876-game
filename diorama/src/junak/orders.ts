import './redoubt.ts';
import './villages.ts';
import { type Run, type Point, terrain, dist2 } from '../../../v5/src/field.ts';
import { route, send as direct } from '../../../v5/src/navigation.ts';
export { route } from '../../../v5/src/navigation.ts';
import { markers } from '../../../v5/src/mission.ts';

// The hero stands beside a tall objective. Walk to its approach side, leaving
// enough room for the weapon, and stay within the original capture radius.
export function send(s: Run, destination: Point) {
  const q = s.quest;
  if (!q) return;
  const prop = markers(s).find((m) => !m.lit && dist2(m, destination) < 27 ** 2);
  if (!prop || !['fire', 'scout', 'flag', 'home'].includes(prop.kind)) return direct(s, destination);
  const dx = s.hero.x - prop.x,
    dz = s.hero.y - prop.y;
  const aim = Math.atan2(dz, dx);
  const margin = prop.kind === 'fire' ? 57 : 37;
  if (Math.abs(Math.hypot(dx, dz) - margin) < 14) {
    q.path = [];
    return;
  }
  // Favor a slightly oblique approach so the new flame stays in view.
  const angle = Math.abs(Math.cos(aim)) < 0.64 ? Math.atan2(dz, Math.sign(dx || 1) * Math.abs(dz)) : aim;
  const rocks = terrain(s);
  for (const shift of [0, 0.79, -0.79, 1.57, -1.57, 2.35, -2.35, Math.PI]) {
    const x = prop.x + Math.cos(angle + shift) * margin,
      y = prop.y + Math.sin(angle + shift) * margin;
    const path = route(s.hero, { x, y }, rocks);
    const end = path.at(-1);
    if (!end || dist2(end, { x, y }) > 36) continue;
    q.path = path;
    return;
  }
  direct(s, destination);
}
