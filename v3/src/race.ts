import { clamp, random, smooth } from '../../src/math.ts';
import { COUNTDOWN, LANE, STEP, clearsLane, course, laneOf, stable } from './courses.ts';
import { Trace } from './records.ts';
import type { RecordRun } from './records.ts';
import type { Route, Horse, Hurdle } from './courses.ts';

// Normalized hoof contacts in one full stride, shared by the pose and the sound.
export const hoofPhases = [0, 0.165, 0.407, 0.585] as const;

// A slow frame may span two contacts. Play the first immediately, and
// preserve the order of later contacts, including across a stride boundary.
export function hoofbeats(from: number, to: number, dt: number, play: (leg: number, delay: number) => void) {
  let first = -1;
  for (let cycle = Math.floor(from); cycle <= Math.floor(to); cycle++) {
    for (let leg = 0; leg < hoofPhases.length; leg++) {
      const moment = cycle + hoofPhases[leg];
      if (moment <= from || moment > to) continue;
      if (first < 0) first = moment;
      play(leg, Math.min(0.07, ((moment - first) / (to - from)) * dt));
    }
  }
}

export type Cue =
  | 'jump'
  | 'land'
  | 'clean'
  | 'hit'
  | 'splash'
  | 'shoe'
  | 'streak'
  | 'tired'
  | 'pass'
  | 'start'
  | 'finish'
  | 'last';
export type Phase = 'countdown' | 'race' | 'finish';
export type Rider = {
  id: number;
  name: string;
  horse: Horse;
  coat: number;
  lane: number;
  x: number;
  vx: number;
  d: number;
  speed: number;
  height: number;
  vy: number;
  stride: number;
  energy: number;
  pushing: boolean;
  spent: boolean;
  recovery: number;
  kick: number;
  rattle: number;
  landed: number;
  leapCooldown: number;
  gate: number;
  shoe: number;
  collected: number;
  clean: number;
  chain: number;
  misses: number;
  finish: number;
  blocked: boolean;
  draft: boolean;
  wet: number;
};
type Rival = {
  rng: () => number;
  aim: number;
  leapAt: number;
  checked: number;
  willing: boolean;
  nextThink: number;
  offset: number;
  turn: number;
  skill: number;
};
const names = ['Vuk', 'Marko', 'Đuro', 'Ilija', 'Novak', 'Pero'];
const grid = [
  [0, 0],
  [-1, 6.4],
  [1, 5.1],
  [-2, 1.8],
  [2, 1],
  [2, 9.4],
];
const skins = [0, 1, 2, 3, 4, 5];
function createRider(id: number, mount: number): Rider {
  const [lane, d] = grid[id];
  const horse = stable[id ? (id + 1) % stable.length : mount];
  return {
    id,
    name: names[id],
    horse,
    coat: id ? skins[id] : horse.coat,
    lane,
    x: lane * LANE,
    vx: 0,
    d,
    speed: 0,
    height: 0,
    vy: 0,
    stride: id * 0.19,
    energy: 100,
    pushing: false,
    spent: false,
    recovery: 0,
    kick: 0,
    rattle: 0,
    landed: 0,
    leapCooldown: 0,
    gate: 0,
    shoe: 0,
    collected: 0,
    clean: 0,
    chain: 0,
    misses: 0,
    finish: 0,
    blocked: false,
    draft: false,
    wet: 0,
  };
}
const dec = (n: number) => Math.max(0, n - STEP);
const gravity = 9.81;
const lead = 2.76;
const shoulder = 1.12;
const braking = 7.2;
const draftDrain = 0.64;
const paceOf = (h: Horse, pushing: boolean, tired: boolean) =>
  pushing ? h.sprint : h.cruise - (tired ? 1.65 : 0);
const turnFactor = (track: Route, d: number, x: number) => {
  const turn = (track.bend(d + 4) - 2 * track.bend(d) + track.bend(d - 4)) / 16;
  return clamp(1 + x * turn, 0.95, 1.05);
};
export const maxLeapTime = (r: Rider) => (2 * r.horse.leap) / gravity;
export const jumpWindow = (r: Rider, gate: Hurdle) => {
  const peak = maxLeapTime(r) / 2;
  const half = Math.sqrt(Math.max(0, peak * peak - (2 * gate.height) / gravity));
  return [peak - half, peak + half] as const;
};

export function jumpCue(r: Rider, gate: Hurdle | undefined, track: Route) {
  if (!gate || r.speed <= 2 || r.height >= 0.1 || r.leapCooldown >= 0.15 || clearsLane(gate, r.x)) return '';
  const distance = gate.at - r.d;
  if (distance >= 1.57 * r.speed) return '';
  const [first, last] = jumpWindow(r, gate);
  if (distance < first * r.speed) return '';
  // The current speed can include a fading horseshoe boost or the last
  // seconds of a sprint. Estimate how far we can travel before landing.
  const drain = r.horse.drain * (r.draft ? draftDrain : 1);
  const tired = r.spent || (r.pushing && r.energy < drain * last);
  const pace = paceOf(r.horse, r.pushing && !tired, tired);
  const loss = clamp(r.speed - pace, 0, braking * last);
  const speed = (r.speed - loss / 2) * Math.min(1, turnFactor(track, r.d, r.x));
  return distance <= speed * (last - 0.026) ? 'ready' : 'soon';
}

// The simulation always advances in 1/120 s units. Position, animation and
// the finish clock all come from the same fixed steps, independent of the DOM.
export class Race {
  track: Route;
  pack: Rider[];
  player: Rider;
  brains: Rival[];
  phase: Phase = 'countdown';
  elapsed = -COUNTDOWN;
  index: number;
  rank = 6;
  boost = false;
  jumpBuffer = 0;
  events: Cue[] = [];
  private passes = 0;
  private wasFinal = false;
  private ticks = 0;
  trial?: RecordRun;
  trace = new Trace();
  constructor(index = 0, mount = 0, trial?: RecordRun) {
    this.index = index;
    this.track = course(index);
    this.pack = names.map((_, id) => createRider(id, mount));
    this.player = this.pack[0];
    if (trial) {
      this.trial = trial;
      const rival = { ...createRider(0, trial.mount), id: 1, name: 'Tvoj rekord' };
      this.pack = [this.player, rival];
      this.rank = 1;
    }
    this.brains = this.pack.map((r) => {
      const rng = random(1876 + index * 549 + r.id * 967);
      return {
        rng,
        aim: r.lane,
        leapAt: 0,
        checked: -1,
        willing: false,
        nextThink: 0,
        offset: rng() * 8,
        turn: rng() < 0.5 ? -1 : 1,
        skill: clamp(1 - (r.id - 1) * 0.135 + index * 0.035),
      };
    });
  }
  steer(direction: number) {
    if (this.phase === 'finish' || !direction) return;
    this.player.lane = clamp(this.player.lane + Math.sign(direction), -2, 2);
  }
  jump() {
    if (this.phase === 'race' && this.player.height <= 0.12) this.jumpBuffer = 0.17;
  }
  get next() {
    return this.track.obstacles[this.player.gate] as Hurdle | undefined;
  }
  get remaining() {
    return Math.max(0, this.track.length - this.player.d);
  }
  get standings() {
    return this.pack
      .slice()
      .sort((a, b) =>
        a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.d - a.d || a.id - b.id,
      );
  }
  private leap(r: Rider) {
    if (r.leapCooldown > 0 || r.rattle > 0.31 || r.height > 0) return false;
    r.vy = r.horse.leap;
    r.leapCooldown = maxLeapTime(r) + 0.19;
    if (!r.id) {
      this.jumpBuffer = 0;
      this.events.push('jump');
    }
    return true;
  }
  private plan(r: Rider, b: Rival) {
    const o = this.track.obstacles[r.gate];
    const ahead = o ? o.at - r.d : Infinity;
    if (o && ahead < 40 && b.checked !== r.gate) {
      b.checked = r.gate;
      const accuracy = clamp(0.56 + 0.24 * b.skill + 0.06 * this.index, 0, 0.992);
      b.leapAt = b.rng() < accuracy ? 0.38 + 0.26 * b.rng() : -1;
    }
    if (this.elapsed >= b.nextThink) {
      b.nextThink = this.elapsed + 0.23 + b.rng() * 0.28;
      let best = -Infinity;
      const s = this.track.shoes[r.shoe];
      for (let lane = -2; lane <= 2; lane++) {
        // Anticipate a slower horse ahead, leaving enough lateral clearance.
        let score =
          -0.7 * Math.abs(lane - r.lane) -
          0.4 * Math.abs(lane - laneOf(r.x)) +
          0.18 * lane * b.turn +
          b.rng() * 0.48;
        // Marko rides the pickup line, Đuro attacks openings and the rest
        // favour a clear lane. No rival reads the player's future inputs.
        if (s && s.at - r.d < 43 && s.at - r.d > 5 && lane === s.lane)
          score += (r.id === 1 ? 4.4 : r.id === 2 ? 2.1 : 1.6) * b.skill;
        if (o && ahead < 31 && ahead > 4 && !clearsLane(o, lane * LANE)) score -= b.leapAt < 0 ? 2.3 : 0.5;
        for (const other of this.pack) {
          if (other === r || other.finish) continue;
          const dz = other.d - r.d;
          if (dz < -4 || dz > 18) continue;
          if (Math.abs(other.x - lane * LANE) < 1.45 || other.lane === lane) {
            if (Math.abs(dz) < lead + 0.9) score -= 12;
            else if (dz > 0) score -= clamp(1 + (r.speed - other.speed) * 0.55, 0.5, 4) * (1 - dz / 21);
          }
        }
        if (score > best) {
          best = score;
          b.aim = lane;
        }
      }
      if (r.height < 0.07 && ahead > 5) r.lane = b.aim;
      if (!b.willing && r.energy > 64 + b.rng() * 16) b.willing = true;
      if (r.energy < 12 + b.rng() * 13) b.willing = false;
    }
    if (o && ahead < r.speed * b.leapAt && !clearsLane(o, r.x) && r.height === 0) this.leap(r);
    const finish = this.track.length - r.d;
    const interval = (this.elapsed + b.offset) % (11.2 - b.skill);
    return finish < r.energy * 1.34 || (b.willing && (r.id === 1 || interval < 5.8 + b.skill + this.index * 0.5));
  }
  private move(r: Rider, wants: boolean) {
    const h = r.horse;
    const z0 = r.d;
    const ai = this.brains[r.id];
    r.recovery = dec(r.recovery);
    r.kick = dec(r.kick);
    r.rattle = dec(r.rattle);
    r.landed = dec(r.landed);
    r.leapCooldown = dec(r.leapCooldown);
    r.wet = dec(r.wet);
    const onGround = r.height <= 0;
    // A damped second-order response lets the hindquarters follow a line
    // without snapping or taking off sideways during a jump.
    const error = r.lane * LANE - r.x;
    const omega = (onGround ? 10.7 : 4.6) * h.handling;
    const accel = clamp(error * omega * omega - 2 * omega * r.vx, -39, 39);
    r.vx = clamp(r.vx + accel * STEP, -6.95, 6.95);
    // Resolve each axis against the whole pack. First bound this step's
    // lateral displacement between the nearest flanks on either side.
    // Moving a horse out of one overlap after the fact can push it through
    // another runner or all the way across a lane in a single frame.
    let left = -2 * LANE,
      right = 2 * LANE;
    const epsilon = 1e-7;
    if (!this.trial)
      for (const other of this.pack) {
        if (other === r || other.finish || Math.abs(other.d - z0) >= lead - epsilon) continue;
        if (other.x > r.x) right = Math.min(right, other.x - shoulder);
        else left = Math.max(left, other.x + shoulder);
      }
    const x = r.x + r.vx * STEP;
    r.x = clamp(x, left, right);
    if (Math.abs(r.x - x) > epsilon) r.vx = 0;
    r.blocked = false;
    r.draft = false;
    // Then cap forward travel at the horse in front, even if it stumbles
    // or we cut back into its lane at full speed on the inside of a bend.
    let limit = Infinity,
      clearance = Infinity;
    if (!this.trial)
      for (const other of this.pack) {
        if (other === r || other.finish || Math.abs(other.x - r.x) >= shoulder - epsilon) continue;
        const dz = other.d - z0;
        if (dz <= 0 || dz >= 13) continue;
        r.draft = true;
        clearance = Math.min(clearance, Math.max(0, dz - lead));
        const pace = other.speed + Math.max(0, dz - lead - 0.19) * 2.6;
        if (pace < r.speed + 1.2 && dz < lead + 1.3) r.blocked = true;
        limit = Math.min(limit, pace);
      }
    if (r.spent && r.energy >= 30) r.spent = false;
    r.pushing = wants && !r.spent && r.rattle < 0.15;
    if (r.pushing) {
      r.energy = Math.max(0, r.energy - STEP * h.drain * (r.draft ? draftDrain : 1));
      r.recovery = 0.27;
      if (r.energy <= 0) {
        r.spent = true;
        if (!r.id) this.events.push('tired');
      }
    } else if (!r.recovery) {
      r.energy = Math.min(100, r.energy + STEP * h.recharge * (r.draft ? 1.36 : 1));
    }
    const slope = (this.track.rise(z0 + 1) - this.track.rise(z0 - 1)) * 0.5;
    const pace = paceOf(h, r.pushing, r.spent);
    const ability =
      r.id === 1 ? 0.956 + this.index * 0.016 : r.id ? 0.925 + this.index * 0.032 - (1 - ai.skill) * 0.103 : 1;
    const goal = (pace + smooth(r.kick / 0.9) * 2.35) * ability - 6 * slope - Math.abs(r.vx) * 0.144;
    const target = Math.min(limit, goal * (1 - smooth(r.rattle / 0.65) * 0.62));
    const thrust = r.speed < 9 ? 6.6 : r.pushing ? 4.95 : 3.6;
    const dv = clamp((target - r.speed) * 2.4, -(r.blocked ? 14 : braking), thrust);
    r.speed = Math.max(0, Math.min(limit, r.speed + STEP * dv));
    const distance = STEP * r.speed * turnFactor(this.track, z0, r.x);
    r.d += Math.min(distance, clearance);
    r.stride += STEP * (onGround ? r.speed / (3.9 + 0.18 * r.speed) : 0.52);
    if (!onGround || r.vy > 0) {
      r.height += STEP * (r.vy - 0.5 * gravity * STEP);
      r.vy -= gravity * STEP;
      if (r.height <= 0) {
        r.height = 0;
        r.vy = 0;
        r.landed = 0.26;
        if (!r.id) this.events.push('land');
      }
    }
    const gate = this.track.obstacles[r.gate];
    if (gate && r.d >= gate.at) {
      r.gate++;
      if (!clearsLane(gate, r.x)) {
        if (r.height >= gate.height) {
          r.clean++;
          r.kick = Math.max(r.kick, 0.67);
          if (!r.id) this.events.push('clean');
        } else {
          r.misses++;
          r.chain = 0;
          const water = gate.kind === 'water';
          r.speed *= water ? 0.66 : 0.5;
          r.rattle = water ? 0.4 : 0.72;
          if (water) r.wet = 1.11;
          r.kick = 0;
          if (!r.id) this.events.push(water ? 'splash' : 'hit');
        }
      }
    }
    const s = this.track.shoes[r.shoe];
    if (s && r.d >= s.at) {
      r.shoe++;
      if (Math.abs(r.x - s.lane * LANE) <= 0.97) {
        r.collected++;
        r.chain++;
        const triple = r.chain % 3 === 0;
        r.energy = Math.min(100, r.energy + (triple ? 22 : 13));
        r.kick = Math.max(r.kick, triple ? 1.87 : 0.7);
        if (!r.id) this.events.push(triple ? 'streak' : 'shoe');
      } else r.chain = 0;
    }
    if (r.d >= this.track.length) {
      r.finish = this.elapsed - (STEP * (r.d - this.track.length)) / (r.d - z0);
      if (!r.id) {
        this.phase = 'finish';
        this.events.push('finish');
      }
    }
  }
  step() {
    if (this.phase === 'finish') return;
    this.elapsed = ++this.ticks * STEP - COUNTDOWN;
    if (this.elapsed <= 0) {
      if (this.elapsed === 0) {
        this.phase = 'race';
        this.events.push('start');
        this.trace.write(this.player, 0);
      }
      return;
    }
    const r = this.player;
    if (this.jumpBuffer > 0) {
      this.leap(r);
      this.jumpBuffer = dec(this.jumpBuffer);
    }
    for (const rider of this.pack) {
      if (rider.finish) continue;
      if (rider.id && this.trial) Trace.read(this.trial, this.elapsed, rider);
      else this.move(rider, rider.id ? this.plan(rider, this.brains[rider.id]) : this.boost);
    }
    this.trace.write(r, this.ticks - Math.round(COUNTDOWN / STEP));
    const rank =
      1 +
      this.pack.reduce(
        (count, other) =>
          count +
          Number(
            other !== r && (other.finish ? !r.finish || other.finish < r.finish : !r.finish && other.d > r.d),
          ),
        0,
      );
    if (rank < this.rank && this.elapsed > 2 && this.elapsed > this.passes && !r.finish) {
      this.events.push('pass');
      this.passes = this.elapsed + 1.0;
    }
    this.rank = rank;
    if (!this.wasFinal && this.remaining < 100) {
      this.wasFinal = true;
      this.events.push('last');
    }
  }
}
