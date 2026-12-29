import { strideLength, type Footing } from './stride.ts';
import { clamp, mix, pi, smooth } from './geometry.ts';
import { bridgeZ, river, onBridge, type Land, type Hit } from './land.ts';

export type Here = { x: number; z: number };
export const gap = (a: Here, b: Here) => Math.hypot(a.x - b.x, a.z - b.z);
export const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const damp = (n: number, dt: number) => 1 - Math.exp(-n * dt);
export const rotateTo = (a: number, b: number, s: number) => a + turn(a, b) * s;
export const banks = (x: number, z: number, margin = 0) =>
  Math.abs(x - river(z)) < 2.55 + margin && (!onBridge(x, z) || Math.abs(z - bridgeZ) > 1.13 - margin);

export function obstacle(p: Here, h: Hit, pad = 0.29) {
  const dx = (p.x - h.x) / (h.rx + pad),
    dz = (p.z - h.z) / (h.rz + pad);
  return h.box ? Math.abs(dx) < 1 && Math.abs(dz) < 1 : dx * dx + dz * dz < 1;
}
export const blocked = (p: Here, hits: Hit[], pad = 0.29) =>
  banks(p.x, p.z, Math.max(0, pad - 0.29)) || hits.some((h) => obstacle(p, h, pad));
export function clearSpace(p: Here, hits: Hit[], pad = 0.29) {
  const at = { x: p.x, z: p.z };
  for (let i = 0; i < 256; i++) {
    if (!blocked(at, hits, pad)) return at;
    const d = 0.51 * Math.sqrt(i + 1),
      a = i * 2.399963229728653;
    at.x = p.x + d * Math.sin(a);
    at.z = p.z + d * Math.cos(a);
  }
  return { x: river(bridgeZ), z: bridgeZ };
}
export function cameraRange(
  l: Land,
  hits: Hit[],
  p: Here,
  height: number,
  x: number,
  y: number,
  z: number,
  limit: number,
) {
  // Sweep back from the shepherd's shoulders, shortening the boom before masonry clips the view.
  for (let d = 0.38; d < limit; d += 0.227) {
    const q = { x: p.x + x * d, z: p.z + z * d },
      upper = height + y * d;
    if (upper < l.walkY(q.x, q.z) + 0.25 || hits.some((h) => h.y + 0.21 > upper && obstacle(q, h, 0.19)))
      return Math.max(0.345, d - 0.31);
  }
  return limit;
}

// After handoff, let the young settle beside an ewe. A small resting
// radius avoids shuffling in place while the adults graze.
export function rejoin(position: Here, home: Here, dt: number) {
  const distance = gap(position, home);
  if (distance <= 0.28 || dt <= 0) return 0;
  const travel = Math.min((distance - 0.25) * damp(4, dt), dt * 6.1);
  position.x += (home.x - position.x) * (travel / distance);
  position.z += (home.z - position.z) * (travel / distance);
  return travel;
}

// Follow the route Stana walked, including bends around the river. Each
// lamb's distance behind her is in metres, independent of the render rate.
const lambGaps = [1.15, 2.15, 3.15];
export class LambTrail {
  private points: (Here & { distance: number })[] = [];

  clear() {
    this.points.length = 0;
  }

  resume(p: Here & { yaw: number }, hits: Hit[]) {
    this.clear();
    const starts = lambGaps.map((d) =>
      clearSpace({ x: p.x - Math.sin(p.yaw) * d, z: p.z - Math.cos(p.yaw) * d }, hits),
    );
    for (let i = starts.length - 1; i >= 0; i--) this.record(starts[i]);
    this.record(p);
    return starts;
  }

  record({ x, z }: Here) {
    const points = this.points;
    const last = points[0];
    const distance = last ? last.distance + Math.hypot(x - last.x, z - last.z) : 0;
    if (last && distance === last.distance) return;
    const head = { x, z, distance };
    // Keep the exact head even for tiny steps. Merge very short segments
    // behind it so slow movement can't grow the history without bound.
    if (points.length > 1 && distance - points[1].distance < 0.04) points[0] = head;
    else points.unshift(head);
    const oldest = distance - lambGaps[lambGaps.length - 1];
    while (points.length > 2 && points[points.length - 2].distance <= oldest) points.pop();
  }

  follow(slot: number, position: Here, dt: number) {
    const points = this.points;
    if (!points.length || dt <= 0) return 0;
    const target = points[0].distance - lambGaps[slot];
    let i = 0;
    while (i + 1 < points.length && points[i + 1].distance > target) i++;
    const a = points[i],
      b = points[i + 1] ?? a;
    const t = a === b ? 0 : (a.distance - target) / (a.distance - b.distance);
    const dx = mix(a.x, b.x, t) - position.x,
      dz = mix(a.z, b.z, t) - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 1e-8) return 0;
    // Newly rescued lambs can catch up without teleporting to the trail.
    const travel = Math.min(distance, dt * 7.9);
    position.x += dx * (travel / distance);
    position.z += dz * (travel / distance);
    return travel;
  }
}

export class Walker {
  x = 0;
  z = 0;
  y = 0;
  yaw = pi;
  vx = 0;
  vz = 0;
  distance = 0;
  pace = 0;
  cycle = 0;
  contacts = 0;
  private stepLength = strideLength(0);
  private landed = 1;
  footing(l: Land): Footing {
    const a = Math.sin(this.yaw),
      b = Math.cos(this.yaw);
    const base = this.y - this.air;
    const slope = (x: number, z: number) =>
      clamp(l.walkY(this.x + b * x + a * z, this.z + b * z - a * x) - base, -0.134, 0.134);
    return {
      cycle: this.cycle,
      stepLength: this.stepLength,
      flight: smooth(this.air / 0.54),
      compression: Math.sin(Math.PI * clamp(this.landed / 0.19)),
      slope,
    };
  }
  target: Here | null = null;
  hops: Here[] = [];
  stop() {
    this.target = null;
    this.hops = [];
    this.stuck = 0;
  }
  go(p: Here, hits: Hit[]) {
    this.hops = route(this, p, hits);
    this.target = this.hops.shift() ?? null;
    this.stuck = 0;
  }
  private stuck = 0;
  private ay = 0;
  private air = 0;
  private ready = true;
  get grounded() {
    return this.ready;
  }
  jump() {
    if (!this.ready) return;
    this.ay = 4.48;
    this.ready = false;
  }
  teleport(p: Here, l: Land, hits: Hit[]) {
    const a = clearSpace(p, hits, 0.426);
    this.x = a.x;
    this.z = a.z;
    this.y = l.walkY(this.x, this.z);
    this.vx = this.vz = this.air = this.ay = this.pace = 0;
    this.ready = true;
    this.landed = 1;
    this.stop();
  }
  step(dt: number, x: number, z: number, run: boolean, l: Land, hits: Hit[]) {
    if (!(dt > 0)) return;
    const n = Math.max(1, Math.ceil(dt * 90));
    for (let step = 0; step < n; step++) this.move(dt / n, x, z, run, l, hits);
  }
  private move(dt: number, dx: number, dz: number, run: boolean, l: Land, hits: Hit[]) {
    const speed = run ? 6.69 : 3.77;
    if (this.target) {
      dx = this.target.x - this.x;
      dz = this.target.z - this.z;
      if (dx * dx + dz * dz < (this.hops.length ? 0.073 : 0.18)) {
        this.target = this.hops.shift() ?? null;
        dx = dz = 0;
      }
    }
    const len = Math.max(1, Math.hypot(dx, dz));
    const accel = damp(this.ready ? 12.5 : 5.4, dt);
    this.vx = mix(this.vx, (dx * speed) / len, accel);
    this.vz = mix(this.vz, (dz * speed) / len, accel);
    const oldX = this.x,
      oldZ = this.z;
    this.x = clamp(this.x + this.vx * dt, -39, 48);
    if (blocked(this, hits)) this.x = oldX;
    this.z = clamp(this.z + this.vz * dt, -34, 30);
    if (blocked(this, hits)) this.z = oldZ;
    const travel = Math.hypot(this.x - oldX, this.z - oldZ);
    if (travel > 0.00005) {
      const heading = Math.atan2(this.x - oldX, this.z - oldZ);
      this.yaw += clamp(turn(this.yaw, heading) * damp(15, dt), -13 * dt, 13 * dt);
    }
    this.stuck = this.target && travel < 0.0006 ? this.stuck + dt : 0;
    if (this.stuck > 0.31) this.stop();
    this.landed += dt;
    this.ay -= 13.62 * dt;
    this.air += this.ay * dt;
    if (this.air <= 0) {
      if (!this.ready) {
        this.landed = 0;
        this.contacts++;
      }
      this.air = this.ay = 0;
      this.ready = true;
    }
    this.stepLength = mix(this.stepLength, strideLength(travel / dt), damp(17, dt));
    const prev = this.cycle;
    this.cycle += (travel / this.stepLength) * (this.ready ? 1 : 0.36);
    if (this.ready && this.landed > 0.09 && Math.floor(prev * 2) < Math.floor(this.cycle * 2))
      this.contacts++;
    this.distance += travel;
    this.pace = mix(this.pace, clamp((travel / dt) * 0.274), damp(16, dt));
    this.y = l.walkY(this.x, this.z) + this.air;
  }
}

// Mobile tap destinations and the bell compass share a collision map. Only a new
// request searches it. A visibility pass removes redundant turns from the route.
function freeSegment(from: Here, to: Here, hits: Hit[]) {
  const steps = Math.max(1, Math.ceil(gap(from, to) / 0.21));
  for (let i = 1; i <= steps; i++) {
    if (blocked({ x: mix(from.x, to.x, i / steps), z: mix(from.z, to.z, i / steps) }, hits, 0.52))
      return false;
  }
  return true;
}
export function route(from: Here, goal: Here, hits: Hit[]): Here[] {
  const dest = clearSpace({ x: clamp(goal.x, -38.8, 47.8), z: clamp(goal.z, -33.8, 29.8) }, hits, 0.49);
  if (freeSegment(from, dest, hits)) return [dest];
  const w = 117,
    h = 86,
    size = w * h,
    side = 0.75;
  const at = (i: number): Here => ({ x: -39 + (i % w) * side, z: -34 + ((i / w) | 0) * side });
  const index = (p: Here) => Math.round((p.x + 39) / side) + w * Math.round((p.z + 34) / side);
  const open = new Int32Array(size),
    prev = new Int32Array(size).fill(-1);
  let head = 0,
    rear = 0,
    best = index(from),
    d = gap(from, dest);
  open[rear++] = best;
  prev[best] = best;
  for (; head < rear; head++) {
    const i = open[head],
      p = at(i),
      dist = gap(p, dest);
    if (dist < d) {
      d = dist;
      best = i;
    }
    if (dist < 1.14 && freeSegment(p, dest, hits)) {
      best = i;
      break;
    }
    for (const step of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) {
      const j = i + step;
      if (j < 0 || j >= size || prev[j] !== -1 || Math.abs((j % w) - (i % w)) > 1) continue;
      const q = at(j);
      if (blocked(q, hits, 0.52)) {
        prev[j] = -2;
        continue;
      }
      if (
        Math.abs(step) !== w &&
        Math.abs(step) !== 1 &&
        blocked({ x: (p.x + q.x) * 0.5, z: (p.z + q.z) * 0.5 }, hits, 0.51)
      )
        continue;
      prev[j] = i;
      open[rear++] = j;
    }
  }
  const raw: Here[] = freeSegment(at(best), dest, hits) ? [dest] : [];
  for (let i = best; i !== prev[i]; i = prev[i]) raw.push(at(i));
  const out: Here[] = [];
  for (let i = raw.length - 1; i >= 0;) {
    let j = 0;
    while (j < i && !freeSegment(out.at(-1) ?? from, raw[j], hits)) j++;
    out.push(raw[j]);
    i = j - 1;
  }
  return out;
}
