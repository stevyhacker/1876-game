import { clamp, lerp, mod, smooth } from '../../../src/math.ts';

type Point = { x: number; y: number };
type Sample = Point & { vx?: number; vy?: number };
export const difference = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

// Keep simulation points (including those used by targeting and saves) untouched.
// Capture immediately before the last fixed tick, then draw between the two samples.
export class Samples {
  private last = new WeakMap<Point, Sample>();
  fraction = 1;
  capture(q: Sample) {
    let p = this.last.get(q);
    if (!p) this.last.set(q, (p = { x: q.x, y: q.y }));
    p.x = q.x;
    p.y = q.y;
    p.vx = q.vx;
    p.vy = q.vy;
  }
  at(p: Point) {
    const prev = this.last.get(p);
    return prev && this.fraction < 1 && (prev.x - p.x) ** 2 + (prev.y - p.y) ** 2 < 48 ** 2
      ? { x: lerp(prev.x, p.x, this.fraction), y: lerp(prev.y, p.y, this.fraction) }
      : p;
  }
  velocity(p: Point & { vx: number; vy: number }) {
    const prev = this.last.get(p);
    return {
      vx: lerp(prev?.vx ?? p.vx, p.vx, this.fraction),
      vy: lerp(prev?.vy ?? p.vy, p.vy, this.fraction),
    };
  }
}

export type Step = {
  phase: number;
  length: number;
  activity: number;
  run: number;
  travel: number;
  yaw: number;
  stride: number;
  bank: number;
  brace: number;
  hurt: number;
  lunge: number;
  drive: number;
  across: number;
  kick: number;
};

// In model units. At steady speed a planted boot slides backwards by exactly
// the distance the pelvis moves forward. Match velocity on both sides of
// take-off and touch-down (cubic Hermite), then roll from toe to heel.
export function stepAt(phase: number, length: number, run: number) {
  const f = mod(phase, 1);
  const support = lerp(0.57, 0.309, run);
  const extent = length * support * 0.5;
  if (f <= support) return { along: extent - f * length, lift: 0, flex: 0, air: 0 };
  const u = (f - support) / (1 - support);
  const h = Math.sin(Math.PI * u);
  return {
    along: length * (smooth(u) - (f - support)) - extent,
    lift: h * h * (lerp(5.6, 13.9, run) + Math.cos(Math.PI * u) * (3.6 + 5.7 * run)),
    flex:
      h * (0.45 + 0.53 * run + Math.cos(Math.PI * u) * 0.83) -
      0.38 * Math.sin(Math.PI * smooth((u - 0.63) / 0.37)),
    air: h,
  };
}

type Intent = {
  x: number;
  z: number;
  yaw: number;
  stride?: number;
  pace?: number;
  travel?: number;
  size?: number;
  offset?: number;
  guard?: boolean;
  stagger?: number;
  dash?: number;
  attack?: number;
  gun?: number;
  across?: boolean;
  charging?: boolean;
  low?: boolean;
  player?: boolean;
};

export class Footwork implements Step {
  phase = 0;
  length = 43;
  activity = 0;
  run = 0;
  travel = 0;
  yaw = 0;
  stride = 0;
  bank = 0;
  brace = 0;
  hurt = 0;
  lunge = 0;
  drive = 0;
  across = 0;
  kick = 0;
  private hold = 0;
  private time = -Infinity;
  private x = 0;
  private z = 0;

  advance(a: Intent, now: number) {
    const size = a.size ?? 1;
    const dx = a.x - this.x,
      dz = a.z - this.z;
    const distance = Math.hypot(dx, dz) / size;
    const dt = now - this.time;
    const reset = dt > 0.24 || dt < 0 || distance > 133;
    this.time = now;
    this.x = a.x;
    this.z = a.z;
    const pace = a.pace ?? 0;
    if (reset) {
      this.yaw = a.yaw;
      this.stride = a.stride ?? a.yaw;
      this.activity = smooth(pace * 2);
      this.run = smooth((pace - 0.3) / 0.7);
      this.length = lerp(43, 92, this.run);
      this.travel = (a.travel ?? 0) / size;
      this.phase = mod(this.travel / this.length + (a.offset ?? 0), 1);
      this.bank = this.drive = 0;
      this.across = a.across ? 1 : 0;
      this.kick = a.gun && a.attack ? a.attack : 0;
      this.hurt = a.stagger ?? 0;
      this.hold = this.brace = a.guard ? 1 : 0;
      this.lunge = a.dash || a.charging ? 1 : 0;
      return this;
    }
    if (dt <= 0) return this;
    const speed = distance / dt;
    const direction = distance > 0.005 ? Math.atan2(dx, dz) : this.stride;
    const rush = a.dash || a.charging;
    const angle = difference(this.yaw, a.yaw);
    const rate = a.guard || a.attack ? 33 : rush ? 26 : a.player ? 19 : 14;
    const limit = (a.guard || a.attack ? 32 : rush ? 23 : a.player ? 17 : 12) * dt;
    const delta = clamp(angle * damp(rate, dt), -limit, limit);
    this.yaw += delta;
    this.bank = lerp(this.bank, clamp((delta / dt) * 0.064, -1, 1), damp(12, dt));
    this.stride += difference(this.stride, direction) * damp(30, dt);

    // Solve the cadence from measured travel, including the stretched depth
    // in Odbrana. A fast dodge is a single bound, never six frantic steps.
    const gait = smooth((speed - 57) / 98);
    const active = smooth(speed / 30);
    this.run = lerp(this.run, gait, damp(13, dt));
    this.activity = lerp(this.activity, active, damp(active > this.activity ? 22 : 15, dt));
    const length = lerp(37 + 9 * clamp(speed / 63), 84 + 15 * clamp((speed - 145) / 97), this.run);
    this.length = lerp(this.length, length, damp(18, dt));
    this.phase = mod(this.phase + Math.min(distance / this.length, dt * (rush ? 1.42 : 2.55)), 1);
    this.travel += distance;
    this.lunge = lerp(this.lunge, rush ? 1 : 0, damp(rush ? 29 : 18, dt));
    // Build up shoulder speed over the first few frames of a parry and
    // ease it back down after the block. The input window stays immediate.
    this.hold = lerp(this.hold, a.guard ? 1 : 0, damp(a.guard ? 34 : 21, dt));
    this.brace = lerp(this.brace, this.hold, damp(a.guard ? 37 : 24, dt));
    this.across = lerp(this.across, a.across ? 1 : 0, damp(a.across ? 19 : 13, dt));
    const kick = a.gun ? (a.attack ?? 0) : 0;
    this.kick = lerp(this.kick, kick, damp(kick > this.kick ? 46 : 24, dt));
    const pain = a.stagger ?? 0;
    this.hurt = lerp(this.hurt, pain, damp(pain > this.hurt ? 35 : 21, dt));
    this.drive = lerp(this.drive, clamp((speed - 87) / 116), damp(11, dt));
    return this;
  }
}

const tracks = new WeakMap<object, Footwork>();
export function motion(key: object | undefined, intent: Intent, now: number) {
  if (!key) return new Footwork().advance(intent, now);
  let track = tracks.get(key);
  if (!track) tracks.set(key, (track = new Footwork()));
  return track.advance(intent, now);
}
export function heading(key: object, initial: number) {
  return tracks.get(key)?.yaw ?? initial;
}

// Choreography is parameterised by the impact moment of the actual attack.
// The hips lead, then the shoulder, the hand and finally the cutting edge.
// Centreline crossing stays on the damage tick at every weapon tempo.
export function fencing(progress: number, contact: number, beat: number) {
  const t = clamp(progress);
  const c = clamp(contact, 0.2, 0.82);
  const u = t < c ? t / c : 1 + (t - c) / (1 - c);
  const reverse = beat === 2;
  const heavy = beat === 3;
  const thrust = beat === 4;
  const sign = reverse ? -1 : 1;
  const open = smooth(u / (reverse ? 0.745 : 0.653));
  const close = smooth((u - 1.32) / 0.68);
  const power = open * (1 - close);
  // Use a single time scale through impact. Changing the slope of time
  // just as the weapon touches would introduce a visible hitch.
  const r = (t - c) / Math.min(0.319, c * 0.874, (1 - c) * 0.83);
  const strike = 1 - smooth(Math.abs(r) * 0.856);
  const chest = smooth(0.5 * (r + 1.228));
  const hand = smooth(0.5 * (r + 1.098));
  const blade = smooth(0.5 * (r + 1));
  const lash = (blade - 0.5) * 2;
  const cross = (hand - 0.5) * 2;
  const reach = 1 - cross * cross;
  const twist = sign * (chest - 0.564) * (heavy ? 1.3 : thrust ? 0.74 : 1.08);
  return {
    power,
    twist: twist * power,
    tilt: power * ((heavy ? 0.32 : thrust ? 0.28 : 0.195) * strike + (chest - 0.48) * 0.17),
    roll: sign * power * (0.087 - hand * 0.16),
    shift: power * (strike * (thrust ? 6.2 : heavy ? 5 : 3.7) + (chest - 0.62) * 2.6),
    lower: power * (1.75 + (heavy ? 3.39 : 1.34) * strike),
    x: thrust ? -10.4 + 7.6 * strike : -8.4 + 6.35 * strike + cross * sign * (heavy ? 9.7 : 10.65),
    y: thrust ? 14.5 + 2.3 * strike : 16 - cross * (reverse ? 5.7 : heavy ? 11.2 : 8.5) + 1.62 * reach,
    z: thrust ? 5.4 + 17.7 * strike : 8.3 + reach * 13.72,
    yaw: thrust ? -0.89 * (1 - strike) : sign * lash * (heavy ? 0.881 : 1.075),
    pitch: thrust
      ? 1.47 + 0.52 * (1 - strike)
      : 1.43 + lash * (heavy ? (lash < 0 ? 1.04 : 0.63) : reverse ? 0.28 : 0.46),
    trail: smooth((r + 1.03) / 0.77) * (1 - smooth((r - 0.27) / 0.62)),
  };
}
