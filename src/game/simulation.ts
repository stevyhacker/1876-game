import { clamp, lerp, smooth } from '../math.ts';
import { chapters, grade, ground, heroicRoute, symbols } from './chapters.ts';
import type { Chapter, Hazard, Mark, Move } from './chapters.ts';

export const STEP = 1 / 120;
export const LIFE = 4;
export const SWING = 0.405;
export const DODGE = 0.52;
export const WALL_HEIGHT = 42;
export const WALL_HALF = 34;
const WALL_EDGE = WALL_HALF + 10;
const WALL_LIP = 9;
export const STRIDE = 185;
// Leave a final stride to decelerate into the standard, even on a late jump.
export const RUN_OUT = 92;
export const FLAG_REACH = 32;
// At this scale the standing 124-unit figure is about 1.72 metres tall.
const METRE = 72;
const GRAVITY = METRE * 9.81;
const LIFT = METRE * 4.3;
const TOUCH = 46;
// Seconds before contact at cruising speed. End the gold cue in time for
// the move to take effect, including uphill jumps and a full chain bonus.
const cueTimes = {
  wall: { open: 0.5, close: 0.12 },
  guard: { open: 0.46, close: 0.06 },
  volley: { open: 0.435, close: 0.033 },
};
export type Encounter = Mark & {
  done: boolean;
  fired: boolean;
  out: number;
  fallX: number;
  beaten: boolean;
  missed: boolean;
  sealTaken: boolean;
};
export type Beat = {
  enemy: Encounter;
  index: number;
  phase: 'ready' | 'signal' | 'break';
  clock: number;
  duration: number;
  good: boolean;
  response: number;
  points: number;
};
export type Effect =
  | 'land'
  | 'jump'
  | 'dash'
  | 'attack'
  | 'clash'
  | 'wound'
  | 'dodge'
  | 'shot'
  | 'seal'
  | 'leap'
  | 'cue'
  | 'duel'
  | 'win'
  | 'loss'
  | 'step'
  | 'near'
  | 'perfect';
export type EventSink = (name: Effect, x: number, y: number, value: number) => void;
export interface Result {
  score: number;
  seals: number;
  bestChain: number;
  stars: number;
  hits: number;
}

export function sealLocation(e: Encounter, stage: number) {
  const high = e.seal === 'high';
  const x = e.x + (high ? 0 : 150);
  return { x, y: ground(x, stage) + (high ? 126 : 56) };
}

// The broken front course of a dry wall gives way to a level crest.
function wallSurface(wall: Encounter, x: number, stage: number) {
  return ground(wall.x, stage) + WALL_HEIGHT - WALL_LIP * smooth((wall.x - x - 15) / (WALL_EDGE - 15));
}

export function opponentX(e: Encounter, x: number) {
  if (e.done && !e.beaten) return e.kind === 'volley' ? e.x + 232 : e.x;
  if (e.done) return e.fallX + 74 * (1 - (1 - Math.min(e.out * 1.85, 1)) ** 2);
  if (e.kind === 'volley') return e.x + 232;
  if (e.kind === 'duel') return e.x;
  return e.x + 76 * smooth((e.x - x - 31) / 360);
}

export class Run {
  stage: number;
  chapter: Chapter;
  heroic: boolean;
  maxLife: number;
  enemies: Encounter[];
  seen: Set<Hazard>;
  emit: EventSink;
  state: 'playing' | 'won' | 'lost' = 'playing';
  x = 0;
  y = 0;
  oldX = 0;
  oldY = 0;
  vy = 0;
  velocity = 0;
  grounded = true;
  clock = 0;
  distance = 0;
  hitstop = 0;
  strike = 0;
  slashSide = 1;
  dodge = 0;
  recovery = 0;
  invulnerable = 0;
  recoil = 0;
  hp: number;
  score = 0;
  seals = 0;
  hits = 0;
  chain = 0;
  bestChain = 0;
  wounded = 0;
  victory = 0;
  duel: Beat | null = null;
  lastMistake: Move | null = null;
  #jumpHeld = false;
  #leftGround = 0;
  #buffer = { jump: 0, attack: 0, dash: 0 };
  #duelImpact = 0;
  #brake = 0;
  #landTime = 0;
  #impact = 0;

  constructor(stage = 0, emit: EventSink = () => {}, seen = new Set<Hazard>(), replaySeed?: number) {
    this.stage = stage;
    this.heroic = replaySeed !== undefined;
    this.maxLife = this.heroic ? 2 : LIFE;
    this.hp = this.maxLife;
    this.chapter = replaySeed === undefined ? chapters[stage] : heroicRoute(stage, replaySeed);
    this.enemies = this.chapter.marks.map((m) => ({
      ...m,
      beaten: false,
      missed: false,
      done: false,
      out: 0,
      fallX: m.x,
      fired: false,
      sealTaken: false,
    }));
    this.y = this.oldY = ground(0, stage);
    this.emit = emit;
    this.seen = seen;
  }

  get progress() {
    return clamp(this.x / this.chapter.length);
  }
  get multiplier() {
    return 1 + Math.min(4, Math.floor(this.chain / 4));
  }
  get result(): Result {
    return {
      score: this.score,
      seals: this.seals,
      bestChain: this.bestChain,
      hits: this.hits,
      stars: this.state === 'won' ? 1 + Number(this.seals === 3) + Number(this.wounded === 0) : 0,
    };
  }
  get target() {
    return this.enemies.find((e) => !e.done);
  }
  get signal(): Move | null {
    const d = this.duel;
    return d ? (d.enemy.sequence![d.index] ?? null) : null;
  }
  get airborne() {
    return this.grounded ? 0 : this.y - ground(this.x, this.stage);
  }
  get compression() {
    // Critically damped knee flexion peaks just after the feet make contact.
    const t = (this.clock - this.#landTime) * 20;
    return this.#impact * t * Math.exp(1 - t);
  }

  clearance(x: number, y: number) {
    // Extend the legs in anticipation of a landing on a wall. Blend out
    // across the far edge so stepping off never snaps to a mid-jump pose.
    const height = Math.max(0, y - ground(x, this.stage));
    if (this.vy >= 110 || height === 0) return height;
    for (const wall of this.enemies) {
      const gap = wall.x - x;
      if (wall.kind !== 'wall' || gap < -80 || gap > 85) continue;
      const support = smooth((85 - gap) / (85 - WALL_EDGE)) * smooth((80 + gap) / (80 - WALL_HALF));
      const above = Math.max(0, y - wallSurface(wall, x, this.stage));
      return lerp(height, above, support * smooth(1 - this.vy / 110));
    }
    return height;
  }

  // Time until contact is expressed in seconds, independent of screen width.
  approach(e: Encounter) {
    const edge = e.kind === 'wall' ? WALL_EDGE : e.kind === 'volley' ? 0 : e.kind === 'duel' ? 103 : TOUCH;
    return (e.x - this.x - edge) / this.chapter.speed;
  }

  // The obstacle, tutorial and controls all use the same timing and move locks.
  cue(e: Encounter, timing: number) {
    if (e.kind === 'duel' || e.done || this.state !== 'playing' || this.duel) return '';
    const { open, close } = cueTimes[e.kind];
    if (timing < close) return '';
    if (timing > open - (this.heroic ? 0.075 : 0)) return 'wait';
    return this.canPerform(symbols[e.kind]) ? 'ready' : '';
  }

  ready(e: Encounter, timing: number) {
    return this.cue(e, timing) === 'ready';
  }

  press(action: Move) {
    if (this.state !== 'playing') return;
    if (action === 'jump') this.#jumpHeld = true;
    if (this.duel) {
      if (this.duel.phase === 'signal') this.resolveBeat(action);
      return;
    }
    // Keep a tap through hit-stop and through the last part of the prior pose.
    this.#buffer[action] = action === 'jump' ? 0.16 : 0.13;
  }
  release(action: Move) {
    if (action === 'jump') this.#jumpHeld = false;
  }
  releaseAll() {
    this.#jumpHeld = false;
    this.#buffer.jump = this.#buffer.attack = this.#buffer.dash = 0;
  }

  perform(action: Move) {
    if (action === 'jump') {
      this.grounded = false;
      this.#leftGround = 1;
      this.vy = LIFT + grade(this.x, this.stage) * this.velocity * 0.28;
    } else if (action === 'attack') {
      this.strike = SWING;
      this.slashSide *= -1;
    } else {
      this.dodge = DODGE;
      this.recovery = 1.01;
    }
    this.#buffer[action] = 0;
    this.emit(action, this.x, this.y, this.slashSide);
  }

  private canPerform(action: Move) {
    if (this.recoil > 0.18) return false;
    if (action === 'jump') return (this.grounded || this.#leftGround < 0.082) && this.dodge < 0.18;
    if (action === 'dash') return this.recovery <= 0 && this.dodge <= 0 && this.grounded && this.strike < 0.18;
    return this.strike <= 0 && this.dodge < 0.16;
  }

  processInput(dt: number) {
    for (const a of ['jump', 'dash', 'attack'] as const)
      if (this.#buffer[a] && this.canPerform(a)) this.perform(a);
    for (const a of ['attack', 'jump', 'dash'] as const) this.#buffer[a] = Math.max(0, this.#buffer[a] - dt);
  }

  gain(effect: Effect, x: number, y: number, base: number, perfect = false) {
    this.chain++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    const pts = (base + (perfect ? 50 : 0)) * this.multiplier;
    this.score += pts;
    if (this.duel) this.duel.points = pts;
    this.emit(effect, x, y, pts);
    if (perfect) this.emit('perfect', x, y, this.chain);
  }

  hurt(move: Move) {
    if (this.invulnerable > 0 && !this.duel) return;
    this.hp--;
    this.wounded++;
    this.chain = 0;
    this.lastMistake = move;
    this.recoil = 0.36;
    this.invulnerable = 0.94;
    this.strike = this.dodge = 0;
    this.hitstop = 0.076;
    this.emit('wound', this.x, this.y + 70, this.hp);
    if (this.hp <= 0) {
      this.state = 'lost';
      this.emit('loss', this.x, this.y, 0);
    }
  }

  startBeat(enemy: Encounter) {
    this.x = enemy.x - 103;
    this.velocity = 0;
    this.recovery = 0;
    this.strike = this.dodge = 0;
    this.releaseAll();
    this.duel = { enemy, index: 0, phase: 'ready', clock: 0, duration: 0.92, good: false, response: 0, points: 0 };
    this.emit('duel', enemy.x, this.y, enemy.sequence!.length);
  }

  resolveBeat(input: Move | null) {
    const beat = this.duel!;
    const expected = this.signal!;
    beat.response = beat.clock;
    beat.good = input === expected;
    if (beat.good) {
      this.perform(expected);
      if (expected === 'attack') {
        this.hits++;
        this.#duelImpact = beat.clock < beat.duration * 0.44 ? 2 : 1;
      } else
        this.gain(
          expected === 'jump' ? 'leap' : 'dodge',
          this.x + 72,
          this.y + 78,
          200,
          beat.clock < beat.duration * 0.44,
        );
    } else {
      this.hurt(expected);
    }
    beat.phase = 'break';
    beat.clock = 0;
    beat.duration = beat.good && expected === 'jump' ? 0.97 : 0.59;
  }

  advanceBeat(dt: number) {
    const d = this.duel!;
    d.clock += dt;
    if (this.#duelImpact && d.clock >= 0.166) {
      this.gain('clash', this.x + 78, this.y + 74, 200, this.#duelImpact === 2);
      this.#duelImpact = 0;
      this.hitstop = 0.058;
    }
    if (d.clock < d.duration) return;
    if (d.phase === 'signal') {
      this.resolveBeat(null);
      return;
    }
    if (d.phase === 'break' && d.good) d.index++;
    if (d.index === d.enemy.sequence!.length) {
      d.enemy.done = true;
      d.enemy.beaten = true;
      d.enemy.fallX = d.enemy.x;
      this.duel = null;
      this.recovery = 0;
      this.velocity = 50;
      this.invulnerable = 0;
      return;
    }
    d.phase = 'signal';
    d.points = 0;
    d.clock = 0;
    d.duration =
      (Math.max(0.72, 1.47 - this.stage * 0.13 - d.index * 0.068) + (d.good ? 0 : 0.12)) * (this.heroic ? 0.8 : 1);
    this.emit('cue', this.x, this.y + 130, d.index);
  }

  move(dt: number) {
    const e = this.target;
    const before = this.x;
    const launch = this.dodge > 0.08 ? Math.sin(Math.PI * (1 - this.dodge / DODGE)) * 0.49 : 0;
    const pace = 1 + launch + Math.min(this.chain, 10) * 0.006;
    const goal = this.chapter.speed * (this.recoil > 0.1 ? 0.45 : pace);
    const accel = this.recoil > 0.1 ? 1350 : 985;
    this.velocity += clamp(goal - this.velocity, -dt * accel, dt * accel);
    if (e?.kind === 'duel' && e.x - this.x < 210) {
      this.velocity = Math.min(this.velocity, Math.sqrt(Math.max(10, 1700 * (e.x - this.x - 102))));
    }
    this.x += this.velocity * dt;
    if (e?.kind === 'duel' && e.x - this.x <= 103) this.startBeat(e);
    const step = Math.hypot(this.x - before, ground(this.x, this.stage) - ground(before, this.stage));
    const oldPhase = this.distance;
    this.distance += step;
    if (this.grounded && Math.floor(oldPhase / (STRIDE * 0.5)) !== Math.floor(this.distance / (STRIDE * 0.5)))
      this.emit('step', this.x, this.y, this.velocity);
  }

  elevate(dt: number) {
    this.#leftGround += dt;
    let floor = ground(this.x, this.stage);
    for (const wall of this.enemies) {
      const gap = wall.x - this.x;
      if (wall.kind !== 'wall' || !wall.done || gap < -WALL_HALF || gap > WALL_EDGE) continue;
      const top = wallSurface(wall, this.x, this.stage);
      if (!wall.missed || this.y >= top - 4) floor = Math.max(top, floor);
    }
    if (this.grounded && floor < this.y - 3) {
      this.grounded = false;
      this.#leftGround = 0;
    }
    if (!this.grounded) {
      // The release only shortens the rising part of the arc.
      const g = GRAVITY * (!this.#jumpHeld && this.vy > 70 ? 1.22 : 1);
      this.y += this.vy * dt - 0.5 * g * dt * dt;
      this.vy -= g * dt;
      if (this.y > floor || this.vy > 0) return;
      this.#landTime = this.clock;
      this.#impact = clamp(-this.vy / LIFT);
      this.emit('land', this.x, floor, this.#impact);
      this.grounded = true;
      this.vy = 0;
    }
    this.y = floor;
    this.#leftGround = 0;
  }

  encounter(e: Encounter) {
    const dx = e.x - this.x;
    const h = ground(e.x, this.stage);
    const timer = this.approach(e);
    if (e.kind === 'duel' || timer > 1.3) return;
    if (e.kind === 'guard') {
      const enemyX = opponentX(e, this.x);
      const gap = enemyX - this.x;
      const swing = SWING - this.strike;
      const contact = (gap <= 125 && swing >= 0.137) || (gap <= 64 && swing >= 0.049);
      if (contact && swing < 0.31 && this.airborne < 53) {
        // Keep the contact pose through hit-stop, even on last-moment taps.
        this.strike = Math.min(this.strike, SWING - 0.157);
        e.fallX = enemyX;
        e.beaten = true;
        e.done = true;
        this.hits++;
        this.gain('clash', enemyX - 20, h + 72, 150, gap < 89);
        this.hitstop = 0.046;
      } else if (gap <= TOUCH) {
        e.fallX = e.x;
        e.done = true;
        if (this.airborne > 62 || (this.dodge > 0.125 && this.dodge < DODGE - 0.03)) {
          this.gain('near', this.x, h + 90, 35);
        } else {
          e.missed = true;
          this.hurt('attack');
        }
      }
    } else if (e.kind === 'wall' && dx < WALL_EDGE) {
      e.done = true;
      // The leading knee is tucked on ascent and extends before landing.
      const toe = this.y + (this.vy > 0 ? 14 : 0);
      if (toe >= h + WALL_HEIGHT - WALL_LIP && this.airborne > 15) {
        this.gain('leap', e.x, h + 107, 85, this.airborne > 56);
      } else {
        e.missed = true;
        this.hurt('jump');
        // Stumble onto the wall instead of getting trapped at the collision edge.
        if (this.hp > 0) {
          this.grounded = false;
          this.vy = METRE * 3.5;
          this.#leftGround = 1;
          this.y = Math.max(h + 11, this.y);
        }
      }
    } else if (e.kind === 'volley') {
      if (timer < 0.48 && !e.fired) {
        e.fired = true;
        this.emit('shot', e.x + 183, h + 78, 0);
      }
      if (dx <= 0) {
        e.done = true;
        if (this.dodge >= 0.075 && this.dodge < DODGE - 0.019)
          this.gain('dodge', this.x, h + 102, 125, this.dodge > 0.32);
        else {
          e.missed = true;
          this.hurt('dash');
        }
      }
    }
    if (e.done && !e.missed) this.seen.add(e.kind);
  }

  settle(dt: number) {
    const won = this.state === 'won';
    this.clock += dt;
    this.strike = Math.max(0, this.strike - dt);
    this.dodge = Math.max(0, this.dodge - dt);
    this.recoil = Math.max(0, this.recoil - dt);
    if (won) {
      const before = this.x;
      const v = Math.max(0, this.velocity - this.#brake * dt);
      const stop = this.chapter.length + RUN_OUT;
      this.x = v === 0 ? stop : Math.min(stop, this.x + (this.velocity + v) * 0.5 * dt);
      this.distance += this.x - before;
      this.velocity = v;
    } else this.velocity = 0;
    this.elevate(dt);
    if (won && this.grounded && this.velocity < 70) this.victory = clamp(this.victory + dt / 0.38);
  }

  advance(dt = STEP) {
    this.oldX = this.x;
    this.oldY = this.y;
    if (this.state !== 'playing') return this.settle(dt);
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }
    const next = this.target;
    const timing = next ? this.approach(next) : Infinity;
    const guided =
      !this.heroic && next && !this.seen.has(next.kind) && next.kind !== 'duel' && timing < 0.72 && timing > 0.08;
    // Guided slow motion ends on input, keeping the rest of the move at full pace.
    if (guided && !this.#buffer[symbols[next.kind]] && !this.dodge && !this.strike && this.grounded) dt *= 0.43;
    this.clock += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.recoil = Math.max(0, this.recoil - dt);
    this.dodge = Math.max(0, this.dodge - dt);
    this.recovery = Math.max(0, this.recovery - dt);
    this.strike = Math.max(0, this.strike - dt);
    if (this.duel) this.advanceBeat(dt);
    else {
      this.processInput(dt);
      this.move(dt);
    }
    this.elevate(dt);
    for (const e of this.enemies) {
      if (e.done) e.out += dt;
      else if (!this.duel) this.encounter(e);
      if (this.state !== 'playing') break;
      if (!e.seal || e.missed || e.sealTaken || Math.abs(this.x - e.x) > 215) continue;
      const token = sealLocation(e, this.stage);
      if (Math.abs(this.x - token.x) < 37 && Math.abs(this.y + 59 - token.y) < 47) {
        e.sealTaken = true;
        this.seals++;
        this.hp = Math.min(this.maxLife, this.hp + 1);
        this.score += 250;
        this.emit('seal', token.x, token.y, this.seals);
      }
    }
    if (this.x >= this.chapter.length && this.state === 'playing') {
      this.score += this.hp * 125 + this.seals * 100;
      this.#brake = this.velocity ** 2 / (2 * (RUN_OUT + this.chapter.length - this.x));
      this.state = 'won';
      this.emit('win', this.x, this.y, this.score);
    }
  }

  sample(alpha: number) {
    return { x: lerp(this.oldX, this.x, alpha), y: lerp(this.oldY, this.y, alpha) };
  }
}

// The accumulator is driven equally by rAF, the replay tests and the time-step
// stress checks. Never simulate the time lost while the app was in the background.
export class Stepper {
  remainder = 0;
  tick(run: Run, frameSeconds: number) {
    this.remainder += Math.min(0.1, frameSeconds);
    while (this.remainder + 1e-10 >= STEP) {
      run.advance(STEP);
      this.remainder -= STEP;
    }
    return clamp(this.remainder / STEP);
  }
}
