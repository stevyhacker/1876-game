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
  inside: number;
  hurt: number;
  lunge: number;
  drive: number;
  across: number;
  kick: number;
  strike: ReturnType<typeof fencing>;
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
  range?: number;
  checked?: boolean;
  beat?: number;
  contact?: number;
  gun?: number;
  across?: boolean;
  charging?: boolean;
  low?: boolean;
  player?: boolean;
};

const atRest = fencing(0, 0.37, 1);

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
  inside = 0;
  hurt = 0;
  lunge = 0;
  drive = 0;
  across = 0;
  kick = 0;
  strike = atRest;
  private cut = atRest;
  private lastCut = -Infinity;
  private hold = 0;
  private check = 0;
  private pivot = 0;
  private time = -Infinity;
  private x = 0;
  private z = 0;

  advance(a: Intent, now: number) {
    const size = a.size ?? 1;
    const dx = a.x - this.x,
      dz = a.z - this.z;
    const distance = Math.hypot(dx, dz) / size;
    const wasSwinging = this.time === this.lastCut;
    const dt = now - this.time;
    const reset = dt > 0.24 || dt < 0 || distance > 133;
    this.time = now;
    this.x = a.x;
    this.z = a.z;
    const pace = a.pace ?? 0;
    const bind = !!a.checked;
    const inside =
      a.range !== undefined
        ? clamp((46 - a.range) / 20)
        : !reset && a.attack && wasSwinging
          ? this.inside
          : 0;
    this.inside = reset ? inside : lerp(this.inside, inside, damp(28, dt));
    if (reset || a.gun) {
      this.lastCut = -Infinity;
      this.pivot = 0;
    }
    // A block, dodge or hit can cancel the simulation instantly. Keep the
    // last extension just long enough to fold the arm into its next pose.
    // Never extend a damage window or draw a cutting trail during a blend.
    if (!a.gun && a.attack !== undefined && a.attack > 0) {
      if (reset || !wasSwinging) {
        this.pivot = reset ? 0 : smooth((Math.abs(difference(this.yaw, a.yaw)) - 0.62) / 1.51);
      }
      this.check = reset ? Number(bind) : lerp(this.check, bind ? 1 : 0, damp(bind ? 29 : 16, dt));
      this.cut = fencing(1 - a.attack, a.contact ?? 0.37, a.beat ?? 1, this.check, this.pivot, this.inside);
      this.lastCut = now;
      this.strike = this.cut;
    } else if (now - this.lastCut < 0.105 && this.cut.power > 0.02) {
      const w = 1 - smooth((now - this.lastCut) / 0.105);
      const cut = this.cut;
      this.strike = {
        ...cut,
        power: cut.power * w,
        tilt: cut.tilt * w,
        twist: cut.twist * w,
        roll: cut.roll * w,
        shift: cut.shift * w,
        lower: cut.lower * w,
        trail: 0,
      };
    } else {
      this.check = 0;
      this.strike = atRest;
    }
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
    const rate = a.guard ? 33 : a.attack ? 35 + 20 * this.pivot : rush ? 26 : a.player ? 19 : 14;
    const limit = (a.guard ? 21 : a.attack ? 25 + 8 * this.pivot : rush ? 23 : a.player ? 17 : 12) * dt;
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
export function fencing(progress: number, contact: number, beat: number, check = 0, pivot = 0, inside = 0) {
  const t = clamp(progress);
  const c = clamp(contact, 0.2, 0.82);
  const u = t < c ? t / c : 1 + (t - c) / (1 - c);
  const reverse = beat === 2;
  const heavy = beat === 3;
  const thrust = beat === 4;
  const sign = reverse ? -1 : 1;
  const open = smooth(u / (thrust ? 0.74 : reverse ? 0.795 : 0.69));
  const close = smooth((u - 1.202) / 0.798);
  // During a large pivot, bring the point closer to the centre of the
  // turn and delay extension until the shoulders are coming on target.
  const power = lerp(open, smooth((u - 0.28) / 0.72), pivot) * (1 - close);
  // One time scale through impact, including at the faster weapon tempos.
  // Start the turn at the shoulders. Let the hand lead the edge through
  // contact and fold back in before bringing the point back on guard.
  const r = (t - c) / Math.min(0.319, c * 0.874, (1 - c) * 0.83);
  const strike = 1 - smooth(Math.abs(r) * 0.856);
  const chest = smooth(0.5 * (r + 1.228));
  const cross = 2 * smooth(0.5 * (r + 1.084)) - 1;
  const lash = 2 * smooth(0.5 * (r + 1)) - 1;
  const reach = 1 - cross * cross;
  const twist = sign * (chest - 0.564) * (heavy ? 1.05 : thrust ? 0.65 : 0.94);
  const draw = thrust ? 1 - strike : 0;
  const follow = smooth((r - 0.08) / 0.92);
  const load = smooth(-r / 0.96);
  const cut = {
    power,
    twist: twist * power,
    tilt: power * ((heavy ? 0.235 : thrust ? 0.253 : 0.155) * strike + (chest - 0.48) * 0.111),
    roll: sign * power * (0.071 - cross * 0.078),
    shift: power * (strike * (thrust ? 6.2 : heavy ? 5 : 3.7) + (chest - 0.62) * 2.6),
    lower: power * (1.66 + (heavy ? 3.05 : 1.26) * strike),
    x: thrust ? -2.83 - 6.3 * draw : -6.4 + 1.94 * strike + cross * sign * (heavy ? 6.2 : 7.87),
    y: thrust
      ? 16.8 - 7.72 * draw
      : 18.22 -
        cross * (reverse ? 4.8 : heavy ? 11.2 : 7.4) +
        0.97 * reach -
        2.1 * follow -
        (reverse ? 6.4 : heavy ? 0 : 2.6) * load,
    z: thrust ? 22.3 - 9.42 * draw : 14.95 + reach * 6.77 + (reverse ? 0.81 : 0) * follow,
    // Aim the long axis independently of rolling the cutting edge into
    // the plane of the stroke. The return cut leads with the opposite roll.
    yaw: thrust ? -0.201 * draw : sign * lash * (heavy ? 0.58 : reverse ? 0.914 : 1.072),
    pitch: thrust
      ? 1.683 - 0.51 * draw
      : 1.605 + lash * (heavy ? 1.085 - 0.435 * lash : reverse ? 0.73 - 0.63 * follow : 0.58),
    edge: thrust ? 0.89 - 0.44 * draw : sign * (heavy ? 0.324 : 1.01 + 0.064 * strike - 0.105 * follow),
    elbow: thrust
      ? -1.57
      : reverse
        ? 2.05 - 1.04 * load + 0.24 * follow
        : heavy
          ? -2.18 + 0.78 * load
          : -1.92 + 1.03 * load + 0.12 * follow,
    trail: smooth((r + 1.03) / 0.77) * (1 - smooth((r - 0.27) / 0.62)),
  };
  // At point-blank range draw the elbow back. The edge can still bite
  // without the hilt and the fist travelling through the opponent.
  const short = inside * strike;
  cut.shift *= 1 - 0.78 * short;
  cut.z -= 9.8 * short;
  cut.x -= 0.87 * short;
  if (check > 0) {
    // Catch an incoming cut on the opponent's raised blade. Keep the
    // elbow bent so both the wrist and the near half of the edge can yield.
    const stop = check * strike;
    cut.shift *= 1 - stop;
    cut.tilt *= 1 - stop;
    cut.twist = lerp(cut.twist, -sign * 0.18, stop);
    cut.x = lerp(cut.x, reverse ? -0.48 : -9.34, stop);
    cut.y = lerp(cut.y, 16.22, stop);
    cut.z = lerp(cut.z, 11.64 - 5.4 * inside, stop);
    cut.yaw = lerp(cut.yaw, sign * 0.43, stop);
    cut.pitch = lerp(cut.pitch, 1.42, stop);
    cut.elbow = lerp(cut.elbow, sign * -1.25, stop);
  }
  return cut;
}
