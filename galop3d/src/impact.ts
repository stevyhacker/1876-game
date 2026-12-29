import { LANE, clearsLane, type Hurdle } from '../../v3/src/courses.ts';
import type { Rider } from '../../v3/src/race.ts';
import { smooth } from '../../src/math.ts';

// The race simulation owns the exact hit and landing clocks. Sample the
// response from them so dropping frames never suppresses or restarts a hit.
const pulse = (time: number, from: number, peak: number, end: number) =>
  smooth((time - from) / (peak - from)) * (1 - smooth((time - peak) / (end - peak)));

// The speed penalty is instantaneous. Transfer momentum out of the pose
// over the next fraction of a stride, leaving travelled distance untouched.
export function poseSpeed(r: Rider) {
  if (!r.rattle) return r.speed;
  const water = r.wet > 0;
  const age = (water ? 0.4 : 0.72) - r.rattle;
  return r.speed * (1 + (1 / (water ? 0.66 : 0.5) - 1) * (1 - smooth(age / 0.14)));
}

export function reaction(r: Rider) {
  const wet = r.wet > 0;
  const time = (wet ? 0.4 : 0.72) - r.rattle;
  const force = wet ? 0.47 : 1;
  const check = pulse(time, 0, 0.098, 0.29) * force;
  const rebound = pulse(time, 0.108, 0.3, wet ? 0.4 : 0.62) * force;
  const rider = pulse(time, 0.019, 0.159, wet ? 0.34 : 0.386) * force;
  const settle = pulse(time, 0.202, wet ? 0.32 : 0.416, wet ? 0.4 : 0.72) * force;
  const landing = pulse(0.26 - r.landed, 0, 0.076, 0.26);
  return { check, rebound, rider, settle, landing };
}

// Front hooves reach the obstacle before the timing gate at the saddle.
// Let a flexible section yield during that last metre, except on a jump
// projected to clear it. Scoring, penalties and ghosts remain in Race.
export function deflection(r: Rider, index: number, gate: Hurdle, lane: number, contactX = r.x) {
  const ahead = gate.at - r.d;
  if (gate.kind === 'water' || ahead > 1.55 || ahead < -6.5) return 0;
  const lateral = 1 - smooth((Math.abs(contactX - lane * LANE) - 0.97) / 0.53);
  if (!lateral) return 0;
  if (index === r.gate && ahead > 0) {
    const time = ahead / Math.max(1, r.speed);
    if (clearsLane(gate, r.x + r.vx * time) || r.height + r.vy * time - 4.905 * time * time >= gate.height)
      return 0;
    return lateral * smooth((1.55 - ahead) / 1.48);
  }
  if (index + 1 !== r.gate || !r.rattle) return 0;
  // Spring back only after the trailing hoof is clear, including a slow
  // rider held up by another horse. Shared panels can take a second hit.
  const age = 0.72 - r.rattle;
  const clear = smooth((-ahead - 1.97) / 1.92);
  return lateral * (1 - Math.max(smooth((age - 0.43) / 0.29), clear));
}
