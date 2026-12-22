import { Vector3, type Object3D } from 'three';
import { add, clamp, delta, mix, smooth, unit, TAU, type V } from './geometry.ts';

export type Footing = {
  cycle: number;
  stepLength: number;
  flight: number;
  compression: number;
  slope: (x: number, z: number) => number;
};

export function strideLength(speed: number) {
  // Full left-to-left cycle, metres. Longer airborne strides at a sprint, not
  // an ever faster shuffle. Keep the contact markers in the physics clock.
  return 1.38 + 0.98 * smooth((speed - 1) / 3.1) + 1.04 * smooth((speed - 4) / 2.69);
}

export function hoof(cycle: number, duty: number, stride: number) {
  const u = cycle - Math.floor(cycle);
  const swing = clamp((u - duty) / (1 - duty));
  // Matched velocities at lift-off and touch-down. In stance dZ/dDistance = -1.
  // Reduce the forward reach of the swinging heel at speed. The correction
  // and its derivative vanish at each contact, so the planted foot stays still.
  const swingEase = smooth(swing);
  const z = stride * (duty * 0.5 - u + swingEase + 0.043 * Math.sin(TAU * swing) * Math.sin(Math.PI * swing));
  const lift = Math.sin(Math.PI * swing);
  return { z, lift: lift * lift * (1 + 0.27 * Math.cos(Math.PI * swing)), swing };
}

// Two rigid links in the character's unscaled coordinates. Project the pole
// into the plane of the bend before solving, so knees keep tracking the toes
// and elbows can swing out to accommodate the bucket.
export function joint(start: V, end: V, pole: V, first: number, last: number): V {
  const axis = delta(end, start),
    len = Math.max(0.0001, Math.hypot(...axis));
  const dir = unit(axis);
  const along = clamp((first * first - last * last + len * len) / (2 * len), 0.01, len - 0.01);
  const bend = Math.sqrt(Math.max(0.00017, first * first - along * along));
  const projected = add(pole, dir, -(dir[0] * pole[0] + dir[1] * pole[1] + dir[2] * pole[2]));
  return add(add(start, dir, along), unit(projected), bend);
}
const down = new Vector3(0, -1, 0),
  to = new Vector3();
export function between(mesh: Object3D, a: V, b: V) {
  to.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  mesh.position.set(...a);
  mesh.scale.y = to.length();
  mesh.quaternion.setFromUnitVectors(down, to.normalize());
}

export class Travel {
  private t = NaN;
  private x = 0;
  private z = 0;
  private yaw = 0;
  cycle = 0;
  pace = 0;
  bank = 0;
  stride = 1.38;
  // Animals, townsfolk and the playable shepherd share a gait, even when the
  // game clock and the real-time exploration camera run at different speeds.
  update(root: Object3D, t: number, phase: number, pace: number, fourLegs = false, ground?: Footing) {
    const dt = t - this.t,
      length = Math.hypot(root.position.x - this.x, root.position.z - this.z) / root.scale.x;
    const diff = root.rotation.y - this.yaw;
    const smoothFrame = dt > 0 && dt < 0.25 && length < 1.65;
    if (smoothFrame) {
      const speed = length / dt;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff)) / dt;
      this.bank = mix(this.bank, clamp(turn * 0.153, -1, 1), 1 - Math.exp(-dt * 9));
      this.stride =
        ground?.stepLength ??
        (fourLegs
          ? 0.84 + 0.99 * smooth(speed / 4) + 0.94 * smooth((speed - 4) / 3.86)
          : strideLength(speed));
      this.cycle = ground?.cycle ?? this.cycle + length / this.stride;
      const walk = ground ? pace : clamp(speed * (fourLegs ? 0.78 : 0.617));
      this.pace = mix(this.pace, walk, 1 - Math.exp(-dt * (ground ? 32 : 16)));
    } else if (dt !== 0 || length > 0 || ground) {
      this.bank = 0;
      this.cycle = ground?.cycle ?? phase / (Math.PI * 2);
      this.pace = pace;
      this.stride = ground?.stepLength ?? (fourLegs ? 0.84 : 1.38);
    }
    this.x = root.position.x;
    this.z = root.position.z;
    this.yaw = root.rotation.y;
    this.t = t;
  }
}
