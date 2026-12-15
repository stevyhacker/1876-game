import { clamp, lerp, mod, smooth, TAU } from '../math.ts';
import { DODGE, FLAG_REACH, STRIDE, SWING } from './simulation.ts';
import type { Move } from './chapters.ts';

export interface Vec {
  x: number;
  y: number;
}
export const point = (x: number, y: number) => ({ x, y });
export function mix(a: Vec, b: Vec, f: number) {
  return point(lerp(a.x, b.x, f), lerp(a.y, b.y, f));
}
export function shift(p: Vec, x: number, y: number) {
  return point(p.x + x, p.y + y);
}

// Analytic two-link inverse kinematics. Goals beyond reach are clamped, so
// knees and elbows keep their bone lengths on steep ground and on takeoff.
export function joint(base: Vec, target: Vec, a: number, b: number, side: number) {
  const dx = target.x - base.x,
    dy = target.y - base.y;
  const dist = Math.hypot(dx, dy);
  const length = clamp(dist, Math.abs(a - b) + 0.001, a + b - 0.001);
  const ux = dist ? dx / dist : 0,
    uy = dist ? dy / dist : 1;
  const lead = (a * a - b * b + length * length) / (2 * length);
  const offset = side * Math.sqrt(Math.max(0, a * a - lead * lead));
  return {
    bend: shift(base, ux * lead + uy * offset, uy * lead - ux * offset),
    end: shift(base, ux * length, uy * length),
  };
}

export interface Motion {
  time: number;
  // Distance, instead of elapsed time, drives the planted part of the stride.
  distance: number;
  speed: number;
  lift: number;
  vy: number;
  slope: number;
  landing: number;
  dodge: number;
  attack: number;
  side: number;
  hurt: number;
  guard: number;
  victory?: number;
  duelMove?: Move | null;
}

const flight = [
  // Cycle fraction, ankle, and foot roll. Cubic Hermite interpolation
  // bridges toe-off, recovery, knee drive, reach and heel strike.
  [0.35, -32.75, -6, 0.18],
  [0.48, -42, -29, 1.02],
  [0.61, -29, -43, 1.27],
  [0.74, -2, -32, 0.83],
  [0.85, 22, -25, 0.28],
  [0.95, 36, -13, -0.18],
  [1, 32, -6, -0.06],
];
function ankle(t: number) {
  if (t <= 0.35) return { x: 32 - t * STRIDE, y: -6, roll: lerp(-0.06, 0.18, smooth((t - 0.21) / 0.14)) };
  let j = 1;
  while (t > flight[j][0]) j++;
  const a = flight[j - 1],
    b = flight[j];
  const u = (t - a[0]) / (b[0] - a[0]);
  const previous = flight[j - 2] ?? [0.29, a[1] + 0.06 * STRIDE, -6, 0];
  const next = flight[j + 1] ?? [1.06, 32 - 0.06 * STRIDE, -6, 0];
  const curve = (i: number) => {
    const m = ((b[i] - previous[i]) / (b[0] - previous[0])) * (b[0] - a[0]);
    const n = ((next[i] - a[i]) / (next[0] - a[0])) * (b[0] - a[0]);
    return lerp(a[i], b[i], smooth(u)) + u * (1 - u) * ((1 - u) * m - u * n);
  };
  return { x: curve(1), y: curve(2), roll: curve(3) };
}

export function pose(m: Motion) {
  const phase = mod(m.distance / STRIDE, 1);
  const run = smooth((m.speed - 15) / 200);
  const air = smooth(m.lift / 34);
  const duckT = 1 - m.dodge / DODGE;
  const dip = smooth(duckT / 0.18) * smooth((1 - duckT) / 0.32);
  const attackT = 1 - m.attack / SWING;
  const attack = smooth(attackT / 0.16) * smooth((1 - attackT) / 0.32);
  const cut = smooth((attackT - 0.14) / 0.49);
  const punch = Math.sin(cut * Math.PI) * attack;
  const low = m.duelMove === 'jump' ? attack : 0;
  const victory = smooth(m.victory ?? 0);
  const cycle = Math.sin((phase + 0.08) * TAU);
  const impact = Math.cos((phase - 0.16) * TAU * 2);
  const running = run * (1 - air) * (1 - dip);
  const lean =
    lerp(0.035 + run * 0.145 + 0.027 * cycle * running, 0.97, dip) +
    attack * (cut * 0.23 - 0.085) -
    m.hurt * 0.38 +
    air * 0.105 -
    m.slope * 0.18 -
    0.065 * victory +
    low * 0.27;
  const hips = point(
    3 * punch - 6 * m.hurt,
    -56 + 3.3 * impact * running + m.landing * 7 + dip * 24 + air * 4 + m.guard * 3 + punch * 2 + low * 13,
  );
  const chest = shift(hips, Math.sin(lean) * 36, -Math.cos(lean) * 36 + Math.sin(m.time * 4) * 0.56);
  const head = shift(chest, 4 + 5 * dip - m.hurt * 3, -17 + 9 * dip);
  const twist = (cycle * running + (cut - 0.45) * attack * 2) * 4.2;

  function leg(near: boolean) {
    const sign = near ? 1 : -1;
    const root = shift(hips, sign * 2 - twist * 0.36, 0);
    const foot = ankle(mod(phase + (near ? 0 : 0.5), 1));
    const plant = point(near ? -18 - m.guard * 7 - 5 * victory : 19 + m.guard * 5 + 4 * victory, -6);
    const goal = mix(plant, foot, run);
    goal.y -= m.slope * goal.x;
    let roll = lerp(-m.slope * 0.8, foot.roll - m.slope, run);
    const descend = smooth((110 - m.vy) / 395);
    const jumpGoal = near
      ? point(lerp(18, 32, descend), lerp(-38, -12, descend))
      : point(lerp(-37, -19, descend), lerp(-32, -24, descend));
    roll = lerp(roll, near ? 0.15 : 1.08, air);
    let placed = mix(goal, jumpGoal, air);
    placed = mix(placed, near ? point(-49, -8) : point(31, -7), dip);
    roll = lerp(roll, near ? 0.43 : -0.11, dip);
    return { root, ...joint(root, placed, 32.6, 31.8, 1), roll };
  }

  function arm(near: boolean) {
    const sign = near ? 1 : -1;
    const root = shift(chest, sign * (twist - 3), 4 + sign * 1.1);
    const back = Math.cos(TAU * (phase - 0.008)) * sign;
    const runningHand = shift(root, near ? 18 - 24 * back : 9 - 30 * back, 17 + 13 * back);
    const resting = near ? shift(root, 29, 19) : shift(root, 34, -1);
    let aim = mix(resting, runningHand, run);
    aim = mix(aim, near ? shift(root, -25, 19) : shift(root, 34, -14), air);
    aim = mix(aim, near ? shift(root, -37, 16) : shift(root, 24, 26), dip);
    const high = m.side > 0;
    const windup = high ? shift(root, 15, -36) : shift(root, 17, 32);
    const follow = high ? shift(root, 32, 24) : shift(root, 31, -23);
    const swing = mix(windup, follow, cut);
    swing.x += Math.sin(Math.PI * cut) * 26;
    // In a duel the opposing pose shows whether the runner should go
    // above or below. Keep the silhouette readable throughout the hold.
    if (m.duelMove === 'jump') {
      swing.x = root.x + 18 + cut * 19;
      swing.y = root.y + 28 - 12 * cut;
    } else if (m.duelMove === 'dash') {
      swing.x = root.x + 8 + cut * 31;
      swing.y = root.y - 35 + 29 * cut;
    } else if (m.duelMove === 'attack') {
      swing.x = root.x + 32;
      swing.y = root.y - 6;
    }
    aim = mix(aim, near ? swing : shift(root, -28, 15), attack);
    aim = mix(aim, near ? shift(root, 21, 13) : shift(root, -21, 27), m.hurt);
    // The far hand closes on the pole as the runner comes to a stop.
    aim = mix(aim, near ? shift(root, -18, -42) : point(FLAG_REACH, -110), victory);
    let blade = lerp(-1.13, -0.72 + 0.57 * back, run);
    blade = lerp(blade, 0.56, air);
    blade = lerp(blade, 2.95, dip);
    blade = lerp(blade, high ? lerp(-2.35, 0.69, cut) : lerp(1.21, -1.09, cut), attack);
    if (m.duelMove === 'jump') blade = lerp(blade, lerp(0.97, 0.28, cut), attack);
    if (m.duelMove === 'dash') blade = lerp(blade, lerp(-1.9, 0.08, cut), attack);
    if (m.duelMove === 'attack') blade = lerp(blade, -1.38, attack);
    blade = lerp(blade, -2.2, victory);
    return { root, ...joint(root, aim, 23.5, 23.8, -1), blade };
  }
  return {
    hips,
    chest,
    head,
    lean,
    dip,
    legFar: leg(false),
    legNear: leg(true),
    armFar: arm(false),
    armNear: arm(true),
    punch,
    cut,
    attack,
    running,
    phase,
    victory,
  };
}
