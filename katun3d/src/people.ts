import { Object3D, Vector3 } from 'three';
import { Brush, group, TAU, mix, smooth, type V } from './geometry.ts';
import { portrait, cap } from './portrait.ts';
import { pair, limbs, skirt, jacket, scarf, crook, bucket, type Leg } from './costume.ts';
import { Travel, between, hoof, joint, type Footing } from './stride.ts';
import type { Ink } from './ink.ts';

export function human(parent: Object3D, ink: Ink, woman = true, poster = false, vest = cap, working = false) {
  const root = group(parent),
    body = group(root, 0, 0.84);
  const mat = ink.mat.actor ?? ink.mat.stone;
  const carrying = woman && !working;
  const { head, blink } = portrait(body, mat, woman, poster || !working);
  const cloth = woman ? scarf(head, mat) : null;
  const dress = woman ? skirt(root, mat) : null;
  jacket(body, mat, woman, vest);
  const links = pair.map((s) => limbs(root, mat, s, woman));
  const legs: Leg[] = [];
  const staff = carrying ? crook(root, mat) : null;
  const barrel = new Brush();
  if (carrying) bucket(barrel);
  const pail = carrying ? barrel.mesh(root, mat) : null;
  const gait = new Travel(),
    shoulder = new Vector3();
  function pose(t: number, phase: number, pace: number, ground?: Footing, greeting = 0) {
    gait.update(root, t, phase, pace, false, ground);
    const { cycle, bank, stride } = gait;
    const air = ground?.flight ?? 0,
      land = ground?.compression ?? 0;
    const climb = ground?.slope;
    const run = smooth((stride - 1.49) / 1.86);
    const walk = gait.pace * (1 - 0.72 * air);
    const duty = 0.551 - 0.243 * smooth((stride - 1.36) / 1.05) - 0.085 * run;
    const a = (cycle - duty * 0.5) * TAU,
      step = Math.sin(a) * walk;
    const bounce = (0.5 - 0.5 * Math.cos(2 * a)) * walk;
    const breath = Math.sin(1.94 * t);
    const hip = body.position;
    const side = -0.032 * Math.cos(a) * walk;
    hip.set(side, 0.849 + 0.005 * breath - 0.047 * walk - 0.061 * land + 0.041 * bounce - 0.028 * air, 0);
    body.rotation.set(
      0.041 + 0.126 * walk + 0.061 * run + 0.063 * land - 0.053 * air,
      -0.195 * step - 0.032 * bank,
      -0.062 * bank + side * 0.83 + 0.009 * breath,
      'YXZ',
    );
    head.rotation.set(
      -body.rotation.x * 0.81 + 0.034 * Math.cos(1.32 * t) + 0.017 - 0.023 * bounce,
      -body.rotation.y * 0.8 + 0.27 * bank + 0.115 * Math.sin(0.48 * t) + (poster ? -0.136 : 0),
      -0.56 * body.rotation.z + 0.021 * Math.cos(0.67 * t),
    );
    blink(t);
    if (cloth) {
      cloth.rotation.set(
        0.091 + 0.107 * Math.sin(3.6 * t) + 0.72 * walk + 0.31 * air + 0.13 * step,
        0.17 * Math.sin(3.11 * t) + 0.47 * bank,
        0.082 * Math.cos(t * 2.33) - 0.117 * step,
      );
    }
    const hemLift = 0.103 + 0.097 * walk + 0.054 * run + 0.127 * air + 0.051 * land;
    for (let i = 0; i < 2; i++) {
      const s = pair[i],
        link = links[i];
      const foot = hoof(cycle + 0.5 * i, duty, stride);
      const swing = foot.lift * walk;
      const advance = mix(0.047 * s * (1 - walk) + foot.z * walk, i === 0 ? 0.286 : -0.342, air);
      const x = s * (0.117 - 0.032 * walk) + bank * 0.036;
      const groundHeight = (climb?.(x, advance) ?? 0) * (1 - air);
      const angle = walk * Math.sin(foot.swing * TAU) * 0.48 + air * (i === 0 ? -0.04 : 0.76);
      const roll = Math.max(0, Math.sin(angle)) * 0.136 + Math.max(0, -Math.sin(angle)) * 0.063;
      const ankle: V = [
        x,
        0.087 + groundHeight + swing * (0.101 + 0.134 * run) + air * (i === 0 ? 0.189 : 0.106) + roll,
        advance,
      ];
      const start: V = [hip.x + 0.101 * s, hip.y, 0.044 * s * step];
      const knee = joint(start, ankle, [s * 0.126, 0, 1], 0.41, 0.405);
      legs[i] = { hip: start, knee, ankle };
      if (link.thigh) {
        between(link.thigh, start, knee);
        between(link.shin, knee, ankle);
      } else {
        // The skirt is closed underneath. End the rendered shin just inside
        // the lining. The complete two-link solution still drives the folds.
        const hem = hip.y - 0.665 + hemLift;
        const q = Math.min(1, Math.max(0, (hem + 0.034 - ankle[1]) / Math.max(0.001, knee[1] - ankle[1])));
        const z = mix(ankle[2], knee[2], q);
        const sock: V = [mix(ankle[0], knee[0], q), mix(ankle[1], knee[1], q), Math.tanh(z / 0.443) * 0.435];
        link.shin.visible = sock[1] > ankle[1] + 0.016;
        if (link.shin.visible) between(link.shin, sock, ankle);
      }
      link.foot.position.set(...ankle);
      link.foot.rotation.set(angle, s * (0.131 - 0.094 * walk), 0, 'YXZ');

      // Shoulder rolls with the jacket. The props live in root space, so the
      // walking stick can plant and the load can lag the wrist like a pendulum.
      shoulder
        .set(0.202 * s, 0.437, 0.002)
        .applyQuaternion(body.quaternion)
        .add(hip);
      const socket: V = shoulder.toArray();
      let target: V;
      if (i === 0 && staff) {
        const tilt = 0.064 + 0.27 * walk + 0.14 * step + 0.35 * air;
        const point = 0.35 + 0.118 * step;
        const contact = (climb?.(-0.397, point - 0.065) ?? 0) * (1 - air);
        target = [
          -0.383 + side - 0.083 * air,
          1.091 + contact + 0.006 * breath + 0.069 * bounce + 0.042 * walk + 0.127 * air,
          point,
        ];
        staff.position.set(...target);
        staff.rotation.set(tilt, -0.71 + 0.13 * step, -0.093 - 0.089 * bank, 'ZXY');
      } else if (i === 1 && pail) {
        target = [
          0.446 + side + 0.061 * air,
          0.83 + bounce * 0.042 + 0.104 * air + 0.035 * run - 0.023 * land + 0.004 * breath,
          0.089 - 0.181 * step - 0.063 * walk,
        ];
        pail.position.set(...target);
        pail.rotation.set(
          0.105 + 0.237 * walk * Math.sin(a - 0.91) - air * 0.27,
          0.043 * Math.cos(t) + 0.083 * step,
          0.129 + 0.091 * bank + 0.077 * step,
        );
      } else {
        target = [
          s * (0.269 + 0.049 * walk + 0.066 * air) + side,
          0.821 + 0.037 * bounce + 0.096 * run + 0.185 * air + 0.008 * breath,
          0.097 - 0.264 * s * step + 0.098 * run - 0.072 * s * air,
        ];
      }
      if (greeting && i === 1 && !carrying) {
        target = [
          mix(target[0], 0.52 + 0.1 * Math.sin(t * 9), greeting),
          mix(target[1], 1.65, greeting),
          mix(target[2], 0.22, greeting),
        ];
      }
      const elbow = joint(socket, target, [0.48 * s, -0.54, -1], 0.286, 0.285);
      between(link.upper, socket, elbow);
      between(link.lower, elbow, target);
      link.palm.position.set(...target);
      link.palm.rotation.y = -0.4 * s;
    }
    dress?.(
      hip,
      legs,
      0.018 * Math.sin(a - 0.94) * walk + 0.011 * bank,
      0.038 * step + 0.044 * bank,
      hemLift,
    );
  }
  pose(0, 0, 0);
  return { root, pose };
}
export type Model = ReturnType<typeof human>;

export { animal } from './flock.ts';
