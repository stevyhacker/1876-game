import { clamp } from '../../src/math.ts';
import { edge, contain, terrain, dist2, type Point, type Run, type Stone } from './field.ts';

// Follow straight, visible segments. A small graph of points around the actual
// footprints is enough to route around a building, even in the narrow pass.
function visible(a: Point, b: Point, rocks: Stone[]) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dd = dx * dx + dy * dy || 1;
  for (const q of rocks) {
    const u = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / dd);
    const x = a.x + dx * u - q.x,
      y = a.y + dy * u - q.y;
    if (x * x + y * y < (q.r + 13.999) ** 2) return false;
  }
  return true;
}
export function route(from: Point, goal: Point, rocks: Stone[]) {
  const dest = { x: goal.x, y: goal.y, r: 17 };
  contain(dest, rocks);
  const finish = { x: dest.x, y: dest.y };
  if (visible(from, finish, rocks)) return [finish];
  const nodes: Point[] = [from, finish];
  for (const q of rocks) {
    const r = (q.r + 19) * 1.09;
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        k = { x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r };
      if (Math.abs(k.x) < edge.x - 18 && Math.abs(k.y) < edge.y - 18 && visible(k, k, rocks)) nodes.push(k);
    }
  }
  const n = nodes.length,
    cost = Array<number>(n).fill(Infinity),
    rank = cost.slice();
  const via = new Int16Array(n),
    seen = new Uint8Array(n);
  cost[0] = rank[0] = 0;
  for (;;) {
    let current = -1,
      best = Infinity;
    for (let i = 0; i < n; i++)
      if (!seen[i] && rank[i] < best) {
        current = i;
        best = rank[i];
      }
    if (current === -1) return [];
    if (current === 1) break;
    seen[current] = 1;
    for (let i = 1; i < n; i++) {
      if (seen[i]) continue;
      const candidate = cost[current] + Math.sqrt(dist2(nodes[i], nodes[current]));
      if (candidate >= cost[i] || !visible(nodes[current], nodes[i], rocks)) continue;
      cost[i] = candidate;
      rank[i] = candidate + Math.sqrt(dist2(nodes[i], finish));
      via[i] = current;
    }
  }
  const steps: Point[] = [];
  for (let i = 1; i !== 0; i = via[i]) steps.unshift(nodes[i]);
  return steps;
}
export function send(s: Run, destination: Point) {
  const q = s.quest;
  if (!q) return;
  q.path = route(s.hero, destination, terrain(s));
}
export function steerPath(s: Run) {
  const q = s.quest;
  if (!q?.path.length) return null;
  // Ease off on approach. Cancel a segment early when the next one is visible.
  while (q.path.length > 1 && (dist2(q.path[0], s.hero) < 10 ** 2 || visible(s.hero, q.path[1], terrain(s))))
    q.path.shift();
  const p = q.path[0],
    dx = p.x - s.hero.x,
    dy = p.y - s.hero.y,
    d = Math.hypot(dx, dy);
  if (d < 6) {
    q.path = [];
    return null;
  }
  const u = Math.max(q.path.length === 1 ? 24 : 9, d);
  return { x: dx / u, y: dy / u };
}
