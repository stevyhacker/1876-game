import type { Pair } from '../../v2/src/field.ts';
import { postcard } from '../../mobile/odbrana/art.ts';
import type { Stage } from '../../mobile/odbrana/campaign.ts';
import { type Chart, width, height } from './chart.ts';
import { clamp } from '../../src/math.ts';

const inks = ['#802719', '#164052', '#1e4c36', '#693459'];
const pale = ['#ffdea0', '#b8e1eb', '#c7efa8', '#f9c6cc'];
export function plot(c: Chart, m: Stage, canvas: HTMLCanvasElement, tab: number, lane: number) {
  postcard(canvas, m);
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#32261733';
  for (let x = 0; x < width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 90) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  if (tab === 1 || tab === 3) {
    for (let i = c.roads.length - 1; i >= 0; i--) {
      const r = c.roads[i];
      ctx.save();
      ctx.lineWidth = 9;
      ctx.strokeStyle = inks[i];
      ctx.setLineDash([21, 11]);
      ctx.lineCap = 'round';
      const dots = m.roads[i].dots;
      ctx.beginPath();
      const where = i ? c.roads[0].nodes[r.join] : null;
      for (const p of dots) {
        ctx.lineTo(p.x, p.y);
        if (where && Math.hypot(where[0] - p.x, where[1] - p.y) < 60) break;
      }
      ctx.stroke();
      ctx.restore();
      for (const [j, [xx, y]] of r.nodes.entries()) {
        if (tab === 3 && j) continue;
        const x = xx || 23;
        ctx.fillStyle = inks[i];
        ctx.strokeStyle = lane === i ? '#ffe783' : pale[i];
        ctx.lineWidth = lane === i ? 5 : 3;
        ctx.beginPath();
        ctx.arc(x, y, 21, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pale[i];
        ctx.font = 'bold 21px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(String((tab === 3 ? i : j) + 1).padStart(2, '0'), x, y + 1);
      }
    }
  }
  if (tab === 2)
    for (const p of m.sites) {
      ctx.fillStyle = '#452417';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 29px sans-serif';
      ctx.fillText('+', p.x, p.y + 2);
    }
  ctx.restore();
}
export function nearestKnot(c: Chart, m: Stage, point: Pair, sites: boolean) {
  let result: { lane: number; index: number } | undefined,
    dist = 40;
  const rows = sites ? [m.sites.map((p) => [p.x, p.y])] : c.roads.map((r) => r.nodes);
  for (const [lane, knots] of rows.entries())
    for (const [index, [x, y]] of knots.entries()) {
      const d = Math.hypot(point[0] - (x || 23), point[1] - y);
      if (d < dist) {
        dist = d;
        result = { lane, index };
      }
    }
  return result;
}
export function insert(c: Chart, lane: number, point: Pair) {
  const r = c.roads[lane],
    path = lane ? r.nodes.concat([c.roads[0].nodes[r.join]]) : r.nodes;
  let at = 1,
    dist = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1],
      u = path[i][0] - x,
      v = path[i][1] - y;
    const t = clamp(((point[0] - x) * u + (point[1] - y) * v) / (u * u + v * v));
    const d = Math.hypot(x + t * u - point[0], y + t * v - point[1]);
    if (d < dist) {
      dist = d;
      at = i;
    }
  }
  r.nodes.splice(at, 0, point);
  if (!lane) for (const row of c.roads.slice(1)) if (row.join >= at) row.join++;
}
export function addRoad(c: Chart) {
  if (c.roads.length >= 4) return;
  const entrance = [148, 662, 396, 268, 530, 89, 736].find((y) =>
    c.roads.every((r) => Math.abs(r.nodes[0][1] - y) >= 65),
  );
  const join = Math.max(1, Math.min(c.roads[0].nodes.length - 2, 1 + c.roads.length * 2));
  if (entrance === undefined) return;
  c.roads.push({
    join,
    nodes: [
      [0, entrance],
      [155, entrance],
    ],
  });
  for (const wave of c.waves) wave.push('l');
}
export function removeKnot(c: Chart, lane: number, index: number) {
  if (index === 0 || (!lane && index === c.roads[0].nodes.length - 1)) return false;
  c.roads[lane].nodes.splice(index, 1);
  if (!lane)
    for (const row of c.roads.slice(1)) {
      if (row.join > index) row.join--;
      if (row.join > c.roads[0].nodes.length - 2) row.join = c.roads[0].nodes.length - 2;
    }
  return true;
}
