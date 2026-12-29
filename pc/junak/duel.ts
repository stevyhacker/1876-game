// Optional desktop combat for the two Junak 3D editions. All action clocks
// advance on the simulation tick and survive an ordinary mid-fight checkpoint.
import { clamp } from '../../src/math.ts';
import { type Enemy, type Run, dist2, effect } from '../../v5/src/field.ts';
import { companions, contacts, damage, move } from '../../v5/src/run.ts';
import { people } from '../../mobile/junak/legacy.ts';
import { refresh, combinations, links, rally } from '../../mobile/junak/adventure.ts';
import { armAttack, type Aim, type Gunner, type Party, type Bolt } from './arms.ts';

export const manual = typeof __DIORAMA__ !== 'undefined' && __DIORAMA__;
export type Intent = 'cut' | 'guard' | 'weapon';
export type Duel = {
  stamina: number;
  tired: number;
  breathe: number;
  cooldown: number;
  duration: number;
  guard: number;
  guardWait: number;
  counter: number;
  success: boolean;
  link: number;
  beats: number;
  beat: number;
  proc: boolean;
  rhythm: boolean;
  angle: number;
  contact: number;
  animation: number;
  span: number;
  swing: Intent;
  queue: Intent | null;
  buffer: number;
  facing?: number;
  surge: number;
  parries: number;
  counters: number;
  finishers: number;
  attacks: number;
};
export const windowLength = 0.213;
export const parrySpark = 2;
export const finisherSpark = 3;
export const counterSpark = 4;
export const combatTick = 1 / 90;
export const recoverTime = 0.69;
export const reserve = { cut: 11, guard: 13, weapon: 23, dash: 18 };
export const limit = (s: Party) => (s.quest ? 2 : 5);
export const targetXP = (s: Party) => (s.level > limit(s) ? Infinity : 18 + 13 * (s.level - 1));
// The sweet spot falls after early buffering but before the chain fades.
const inTime = (d: Duel, link: number) => d.beats > 0 && link > 0.223 && link < 0.534;
export const onBeat = (d: Duel) => inTime(d, d.link);
const fresh = (): Duel => ({
  stamina: 100,
  tired: 0,
  breathe: 0,
  cooldown: 0,
  duration: 0,
  guard: 0,
  guardWait: 0,
  counter: 0,
  success: false,
  link: 0,
  beats: 0,
  beat: 0,
  proc: false,
  rhythm: false,
  angle: 0,
  contact: 0,
  animation: 0,
  span: 0,
  swing: 'cut',
  queue: null,
  buffer: 0,
  surge: 0,
  parries: 0,
  counters: 0,
  finishers: 0,
  attacks: 0,
});
// A new expedition starts with the hero's trait plus explicitly equipped
// relics. Large pre-selected stacks in the legacy chapter files stay in 2D.
export function equip(p: Gunner) {
  p.duel = fresh();
  p.limitedSupplies = true;
  p.rank = { [people[p.kit.hero].gift]: 1 };
  if (p.kit.gear.includes(10)) p.rank.thunder = 1;
  p.learned = combinations(p);
  p.reload = 0;
  refresh(p);
  p.hp = p.spec.health;
}
export function validDuel(d: Duel | undefined) {
  if (d === undefined) return true; // A checkpoint from the first 3D preview.
  if (!d || typeof d !== 'object') return false;
  const model = fresh(),
    keys = Object.keys(model) as (keyof Duel)[];
  return (
    keys.every((k) => typeof model[k] !== 'number' || Number.isFinite(d[k])) &&
    keys.every((k) => typeof model[k] !== 'number' || k === 'angle' || (d[k] as number) >= 0) &&
    [d.beat, d.beats, d.attacks, d.counters, d.finishers, d.parries].every(Number.isInteger) &&
    d.beat <= 4 &&
    d.beats <= 2 &&
    d.cooldown <= 1 &&
    d.animation <= 1 &&
    d.contact <= 1 &&
    d.guard <= windowLength &&
    d.guardWait <= recoverTime &&
    d.counter <= 0.84 &&
    d.link <= 0.83 &&
    d.buffer <= 0.14 &&
    d.breathe <= 0.29 &&
    d.tired <= 0.45 &&
    d.surge <= 0.83 &&
    d.span <= 1 &&
    d.duration <= 1 &&
    d.stamina >= 0 &&
    d.stamina <= 100 &&
    typeof d.success === 'boolean' &&
    typeof d.rhythm === 'boolean' &&
    typeof d.proc === 'boolean' &&
    (d.facing === undefined || Number.isFinite(d.facing)) &&
    ['cut', 'guard', 'weapon'].includes(d.swing) &&
    (d.queue === null || ['cut', 'guard', 'weapon'].includes(d.queue))
  );
}
export function resumeDuel(s: Party) {
  if (!manual) return;
  // Older checkpoints keep all of their existing ranks; manual combat starts
  // immediately and the lower cap applies to any future offers in that run.
  for (const p of [s, s.ally])
    if (p) {
      p.limitedSupplies = true;
      if (!p.duel) {
        p.duel = fresh();
        p.strike = p.swing = p.recoil = p.reload = p.echoCut = 0;
      }
      // Keep an attack in progress. Discard queued keys across a reload.
      p.duel.queue = null;
      p.duel.buffer = 0;
      p.duel.facing = undefined;
    }
}
function spend(d: Duel, n: number) {
  if (d.stamina < n) {
    d.tired = 0.45;
    return false;
  }
  d.stamina -= n;
  d.breathe = 0.29;
  return true;
}
function facing(s: Party, p: Gunner, d: Duel, action: Intent) {
  if (d.facing !== undefined) return d.facing;
  // A single press can lock onto a threat when standing still. While moving,
  // respect the direction tapped on the keyboard, including diagonals.
  const block = action === 'guard';
  const max = block ? 210 : action === 'weapon' ? [160, 325, 522][p.weapon] : p.spec.radius + 18;
  let best = max * max,
    aim = p.aim;
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    const dist = dist2(e, p.hero);
    if (dist > max * max) continue;
    const score = dist * (block && (e.charge > 0 || e.wind > 0) ? 0.15 : 1);
    if (score >= best) continue;
    // Use a short prediction only for a stationary unaimed shot. WASD,
    // cursor and stick always shoot exactly where the player requested.
    const lead = action === 'weapon' && p.weapon ? 0.18 + Math.sqrt(dist) / (p.weapon === 1 ? 698 : 904) : 0;
    aim = Math.atan2(e.y + e.vy * lead - p.hero.y, e.x + e.vx * lead - p.hero.x);
    best = score;
  }
  if (block)
    for (const bolt of s.rounds) {
      if (bolt.caster || bolt.left <= 0) continue;
      const dist = dist2(bolt, p.hero);
      if (dist > 110 ** 2 || dist * 0.12 >= best) continue;
      aim = Math.atan2(-bolt.vy, -bolt.vx);
      best = dist * 0.12;
    }
  return aim;
}

// Distance to the last contact check, including acceleration. steer() tests
// contact before moving, then eases velocity toward top speed each tick.
// Project an unobstructed lane. Re-evaluate each frame as the crowd moves.
export function chargeRange(m: Enemy, time = Infinity) {
  const chief = m.type === 'chief';
  const duration = m.charge > 0 ? m.charge : chief ? 0.54 : 0.45;
  const steps = Math.min(
    Math.ceil(duration / combatTick) - 1,
    Math.floor(time / combatTick) - Math.ceil(Math.max(0, m.wind) / combatTick) - 1,
  );
  if (steps < 0) return -1;
  const speed = chief ? 421 : 348;
  const start = m.charge > 0 ? m.vx * Math.cos(m.angle) + m.vy * Math.sin(m.angle) : 0;
  const ramp = (1 - Math.exp(-28 * combatTick * steps)) / Math.expm1(28 * combatTick);
  return Math.max(0, (speed * steps + (start - speed) * ramp) * combatTick);
}
// The gold cue uses the same lane as the warning on the ground. At the
// outside edge a charger has to travel farther than on the centre line.
export function imminent(m: Enemy, p: Gunner) {
  if (!p.hp || m.stun > 0 || m.hp <= 0 || !(m.wind > 0 || m.charge > 0)) return false;
  if (m.type !== 'chief' && m.type !== 'runner')
    return dist2(m, p.hero) < (m.r + 41) ** 2 && m.wind <= windowLength;
  const range = chargeRange(m, windowLength);
  if (range < 0) return false;
  const dx = p.hero.x - m.x,
    dy = p.hero.y - m.y,
    x = Math.cos(m.angle),
    y = Math.sin(m.angle);
  const nearest = clamp(dx * x + dy * y, 0, range);
  return (dx - nearest * x) ** 2 + (dy - nearest * y) ** 2 < (m.r + 20) ** 2;
}

export function guarding(p: Gunner, angle: number) {
  const d = p.duel;
  return !!d && d.guard > 0 && p.dash <= 0 && !!p.hp && Math.cos(angle - d.angle) >= 0.12;
}

function parry(p: Gunner, angle: number) {
  const d = p.duel;
  if (!d || !guarding(p, angle)) return false;
  if (!d.success) {
    d.success = true;
    d.parries++;
    d.stamina = Math.min(100, d.stamina + 42);
    d.guardWait = 0.32;
    d.counter = 0.84;
    d.cooldown = 0;
    d.queue = null;
    p.power = Math.min(100, p.power + 12);
    effect(
      p,
      'spark',
      { x: p.hero.x + Math.cos(angle) * 28, y: p.hero.y + Math.sin(angle) * 28 },
      0.32,
      angle,
      parrySpark,
    );
    p.events.push('seal');
  }
  return true;
}
// The renderer needs to distinguish a stopped blade from a miss or
// an unrelated stun. Keep this transient cue out of saved combat state.
const deflections = new WeakMap<Enemy, number>();
export const parriedAt = (m: Enemy) => deflections.get(m) ?? -Infinity;

export function intercept(target: Run, m: Enemy) {
  const a = Math.atan2(m.y - target.hero.y, m.x - target.hero.x);
  if (!parry(target as Gunner, a)) return false;
  deflections.set(m, target.now);
  m.wind = m.charge = 0;
  m.stun = m.type === 'chief' ? 0.63 : 0.97;
  m.cooldown = 1.05;
  m.vx = Math.cos(a) * 114;
  m.vy = Math.sin(a) * 114;
  return true;
}
export function deflect(p: Gunner, bolt: Bolt) {
  return parry(p, Math.atan2(-bolt.vy, -bolt.vx));
}

function strike(p: Gunner, d: Duel) {
  const riposte = d.beat === 4,
    finish = d.beat === 3;
  const radius = p.spec.radius * (riposte ? 1.16 : finish ? 1.04 : 0.861);
  const half = clamp(p.spec.angle + (riposte ? 0.69 : finish ? 0.44 : -0.19), 0.8, 2.12);
  const strength = riposte ? 92 : finish ? 59 : d.beat === 2 ? 31 : 25;
  let target: Enemy | undefined;
  p.events.push('cut');
  effect(p, 'cut', p.hero, finish || riposte ? 0.293 : 0.214, d.angle, radius);
  for (const m of p.enemies) {
    if (m.hp <= 0 || dist2(m, p.hero) > (radius + 0.26 * m.r) ** 2) continue;
    const a = Math.atan2(m.y - p.hero.y, m.x - p.hero.x);
    if (Math.cos(a - d.angle) < Math.cos(half)) continue;
    if (riposte || (finish && m.type !== 'chief')) {
      m.stun = Math.max(m.stun, riposte ? 0.66 : 0.27);
      m.wind = m.charge = 0;
    }
    damage(p, m, strength * (d.rhythm ? 1.16 : 1), a, riposte ? 254 : finish ? 183 : 61);
    if (!target || dist2(p.hero, m) < dist2(p.hero, target)) target = m;
  }
  if (target) {
    if (riposte) d.counters++;
    if (finish) d.finishers++;
    d.surge = finish || riposte ? 0.83 : 0.32;
    d.stamina = Math.min(100, d.stamina + (d.rhythm ? 10 : 2) + (finish || riposte ? 8 : 0));
    d.beats = finish || riposte ? 0 : d.beat;
    d.link = d.beats ? 0.83 : 0;
    if (finish || riposte) {
      const direction = Math.atan2(target.y - p.hero.y, target.x - p.hero.x);
      effect(p, 'spark', target, 0.42, direction, riposte ? counterSpark : finisherSpark, p.hero, target.type);
    }
  } else d.beats = d.link = 0;
  return !!target;
}

function begin(s: Party, p: Gunner, d: Duel, action: Intent) {
  const counter = action === 'cut' && d.counter > 0;
  d.queue = null;
  if (!counter && !spend(d, reserve[action])) return;
  d.angle = facing(s, p, d, action);
  p.hero.face = Math.cos(d.angle) < 0 ? -1 : 1;
  d.swing = action;
  if (action === 'guard') {
    d.guard = windowLength;
    d.guardWait = recoverTime;
    d.success = false;
    d.cooldown = d.duration = 0.33;
    d.animation = d.contact = p.swing = p.recoil = 0;
    return;
  }
  d.attacks++;
  d.guard = 0;
  // Judge rhythm at the press, even if recovery delayed the swing.
  d.rhythm = action === 'cut' && inTime(d, d.link + 0.14 - d.buffer);
  d.beat = counter ? 4 : action === 'cut' ? (d.rhythm ? d.beats + 1 : 1) : 0;
  if (counter) d.counter = 0;
  if (action === 'weapon') d.link = d.beats = 0;
  const tempo = clamp(p.spec.period / 0.63, 0.6, 1.07);
  const speed = action === 'weapon' ? 1 : tempo;
  const heavy = d.beat === 3 || action === 'weapon';
  d.duration = d.cooldown = (heavy ? 0.566 : counter ? 0.398 : 0.39) * speed;
  d.span = d.animation = (heavy ? 0.46 : 0.34) * speed;
  d.contact = (heavy ? 0.184 : 0.117) * speed;
  p.direction = d.angle;
}
function count(d: Duel, dt: number) {
  d.guard = Math.max(0, d.guard - dt);
  d.guardWait = Math.max(0, d.guardWait - dt);
  d.cooldown = Math.max(0, d.cooldown - dt);
  d.animation = Math.max(0, d.animation - dt);
  d.counter = Math.max(0, d.counter - dt);
  d.breathe = Math.max(0, d.breathe - dt);
  d.surge = Math.max(0, d.surge - dt);
  d.tired = Math.max(0, d.tired - dt);
  if (!d.breathe) d.stamina = Math.min(100, d.stamina + 33 * dt);
  if ((d.link = Math.max(0, d.link - dt)) === 0) d.beats = 0;
  if ((d.buffer = Math.max(0, d.buffer - dt)) === 0) d.queue = null;
}
export function engage(s: Party, p: Gunner, input: Aim, dt: number) {
  const d = p.duel!;
  count(d, dt);
  p.swing = Math.max(0, p.swing - dt);
  if (input.action) {
    d.queue = input.action;
    d.buffer = 0.14;
    d.facing = input.look ?? (Math.hypot(input.x, input.y) > 0.25 ? Math.atan2(input.y, input.x) : undefined);
  }
  if (p.hit > 0.309) {
    d.contact = d.guard = d.animation = d.link = d.beats = d.counter = 0;
    d.cooldown = Math.max(d.cooldown, 0.094);
  }
  const evade = input.dash && p.nextDash <= 0 && spend(d, reserve.dash);
  const call = input.call && p.power >= 100 && p.shoutDelay <= 0;
  if (evade || call) {
    d.queue = null;
    d.contact = d.guard = d.animation = d.link = d.beats = p.swing = p.recoil = 0;
    d.cooldown = 0.186;
  }
  if (input.look !== undefined && !input.x && !input.y) p.aim = input.look;
  const slow = d.guard ? 0.46 : d.contact ? 0.48 : d.animation ? 0.72 : 1;
  const motion = slow / Math.max(1, Math.hypot(input.x, input.y));
  // Commit only the launch tick. Steering and facing are independent again
  // on the next tick, while move() preserves the committed dodge trajectory.
  const direction = evade ? input.evade : undefined;
  move(
    p,
    {
      ...input,
      call,
      dash: evade,
      x: direction === undefined ? input.x * motion : Math.cos(direction),
      y: direction === undefined ? input.y * motion : Math.sin(direction),
    },
    dt,
  );
  if (call) rally(p);
  if (evade) {
    if (p.path === 2 && p.weapon === 0) p.reload = 0;
    if (p.kit.gear.includes(2)) for (const drop of s.drops) if (drop.kind === 'star') drop.drawn = true;
  }
  const act = d.queue;
  // A parry may cancel recovery after an actual hit, never the wind-up.
  if (
    act &&
    !p.dash &&
    !d.contact &&
    (d.cooldown <= 0 || (act === 'guard' && d.surge > 0)) &&
    !(act === 'weapon' && p.reload > 0) &&
    !(act === 'guard' && d.guardWait > 0)
  ) {
    begin(s, p, d, act);
  }
  const impact = d.contact > 0 && (d.contact = Math.max(0, d.contact - dt)) === 0;
  const weapon = impact && d.swing === 'weapon';
  if (d.animation && d.swing === 'cut') p.swing = (0.26 * d.animation) / d.span;
  armAttack(s, p, { ...input, look: d.angle }, dt, weapon);
  const hit = impact && d.swing === 'cut' && strike(p, d);
  if (d.proc) d.surge = Math.max(d.surge, 0.45);
  // Proc gifts can reward deliberate attacks. They never play a fight on
  // their own while the player stands still, navigates or waits for a parry.
  companions(p, dt, hit || d.proc);
  d.proc = false;
  links(p, dt, d.surge > 0);
  contacts(p, dt, d.surge > 0, 0);
}
