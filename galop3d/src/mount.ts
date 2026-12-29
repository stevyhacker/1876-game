import { Vector3, type Material, type Object3D } from 'three';
import { Brush, group, clamp, smooth, TAU, type V } from '../../katun3d/src/geometry.ts';
import { brass, ivory, portrait } from '../../katun3d/src/portrait.ts';
import { jacket, limbs, pair } from '../../katun3d/src/costume.ts';
import { between, joint } from '../../katun3d/src/stride.ts';
import { thoroughbred } from './horse.ts';
import bay from '../assets/bay.bin';
import { type Rider } from '../../v3/src/race.ts';
import { prepare } from './paint.ts';

const silks = [0xc72324, 0x135887, 0x268260, 0xe19426, 0x66295d, 0x29647a];
const tack = 0x48231e,
  ink = 0x211823;

// Entire rig faces +Z. The saddle moves with the barrel. Stirrup irons,
// the rider's knees and both ends of each rein have independent targets.
export function mount(scene: Object3D, mat: Material, coat: number, id: number) {
  const root = group(scene),
    body = group(root, 0, 1.205),
    bridle = group(body);
  const silk = silks[id];
  const gait = thoroughbred(root, body, bridle, mat, coat, bay);
  const pad = new Brush();
  pad.oval(0, 0.353, -0.005, 0.368, 0.111, 0.474, tack, 22, 8);
  pad.oval(0, 0.433, -0.248, 0.327, 0.1, 0.113, 0x643829, 18, 6);
  for (const s of pair) {
    const row = (a: number, z: number): V => [s * 0.393 * Math.sin(a), 0.449 * Math.cos(a) + 0.018, z];
    for (let i = 0; i < 12; i++) {
      const a = i * 0.163,
        b = a + 0.163;
      pad.quad(
        row(a, -0.464),
        row(a, 0.31),
        row(b, 0.31),
        row(b, -0.464),
        i === 11 ? brass : i === 10 ? ink : silk,
      );
      for (const z of [-0.437, 0.277]) pad.rod(row(a, z), row(b, z), 0.013, 0.013, brass, 5);
    }
    for (let i = 0; i < 3; i++) {
      const z = -0.334 + i * 0.216;
      pad.line(
        [row(1.48, z), row(1.63, z + 0.071), row(1.78, z), row(1.63, z - 0.071), row(1.48, z)],
        0.012,
        ivory,
        5,
      );
    }
    pad.line(
      [
        [s * 0.235, 0.42, 0.177],
        [s * 0.378, 0.075, 0.148],
        [s * 0.318, -0.183, 0.12],
        [s * 0.12, -0.27, 0.11],
      ],
      0.033,
      tack,
    );
    pad.line(
      [
        [s * 0.371, 0.215, -0.38],
        [s * 0.346, 0.203, -0.587],
        [s * 0.276, 0.159, -0.765],
        [s * 0.181, 0.121, -0.89],
        [0, 0.118, -0.95],
      ],
      0.027,
      tack,
    );
    for (let j = 0; j < 4; j++)
      pad.oval(s * (0.296 + j * 0.023), 0.16 + j * 0.015, -0.762 + j * 0.06, 0.02, 0.02, 0.02, brass);
  }
  pad.mesh(body, mat);
  // Every cheek strap, bit and brow band follows the horse's poll.
  const leather = new Brush();
  for (const s of pair) {
    const bit: V = [s * 0.106, 1.707, 1.414];
    leather.oval(s * 0.143, 2.014, 1.384, 0.017, 0.021, 0.032, 0x190f10, 12, 7);
    leather.oval(s * 0.156, 2.021, 1.396, 0.005, 0.005, 0.006, ivory, 8, 4);
    leather.line(
      [
        [0, 2.173, 1.203],
        [s * 0.13, 2.108, 1.204],
        [s * 0.161, 2.035, 1.239],
        [s * 0.145, 1.893, 1.296],
        bit,
      ],
      0.016,
      tack,
    );
    leather.line(
      [
        [s * 0.154, 2.062, 1.23],
        [s * 0.14, 2.104, 1.37],
        [s * 0.08, 2.107, 1.415],
        [0, 2.105, 1.431],
      ],
      0.016,
      silk,
    );
    leather.line([bit, [s * 0.112, 1.78, 1.493], [s * 0.078, 1.81, 1.565], [0, 1.824, 1.591]], 0.018, tack);
    leather.oval(...bit, 0.023, 0.035, 0.035, brass, 10, 6);
    leather.oval(s * 0.151, 2.06, 1.229, 0.024, 0.021, 0.025, brass, 10, 6);
  }
  leather.mesh(bridle, mat);
  const torso = group(body, 0, 0.482, -0.059);
  jacket(torso, mat, false, silk);
  const rider = portrait(torso, mat, false, id === 0);
  // Embroidered back panel and a windblown sash make the lead rider easy
  // to pick out on the starting grid.
  const badge = new Brush();
  badge.line(
    [
      [0, 0.46, -0.15],
      [-0.086, 0.359, -0.156],
      [0, 0.244, -0.156],
      [0.086, 0.359, -0.156],
      [0, 0.46, -0.15],
    ],
    0.012,
    brass,
  );
  badge.rod([0, 0.318, -0.162], [0, 0.399, -0.162], 0.012, 0.012, ivory);
  badge.rod([-0.03, 0.365, -0.162], [0.03, 0.365, -0.162], 0.013, 0.013, ivory);
  badge.mesh(torso, mat);
  const mantle = new Brush();
  mantle.quad([-0.055, 0, 0], [0.055, 0, 0], [0.033, -0.37, -0.38], [-0.083, -0.42, -0.405], silk);
  mantle.rod([-0.083, -0.42, -0.405], [0.033, -0.37, -0.38], 0.01, 0.01, brass);
  const sash = mantle.mesh(body, mat, 0.202, 0.581, -0.164);
  const arms = pair.map((s) => {
    const links = limbs(body, mat, s, false),
      reins = new Brush(),
      stirrup = new Brush();
    reins.rod([0, 0, 0], [0, -1, 0], 0.011, 0.011, tack);
    const rein = reins.mesh(body, mat),
      lead = reins.mesh(body, mat);
    const knee: V = [s * 0.429, 0.254, 0.293],
      ankle: V = [s * 0.436, -0.143, 0.155];
    between(links.shin, knee, ankle);
    links.foot.position.set(...ankle);
    links.foot.rotation.y = 0.14 * s;
    stirrup.line(
      [
        [s * 0.337, 0.384, 0.081],
        [s * 0.483, -0.128, 0.252],
        [s * 0.479, -0.235, 0.247],
        [s * 0.396, -0.235, 0.247],
      ],
      0.014,
      brass,
    );
    stirrup.mesh(body, mat);
    const v = new Vector3();
    return (rock: number, release: number) => {
      between(links.thigh!, [s * 0.125, torso.position.y, torso.position.z], knee);
      const palm: V = [s * (0.135 + release * 0.02), 0.699 + rock - release * 0.052, 0.454 + release * 0.212],
        start: V = v
          .set(0.207 * s, 0.433, 0.008)
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
          .toArray();
      const elbow = joint(start, palm, [s * 0.36, -1, -0.53], 0.3, 0.288);
      between(links.upper, start, elbow);
      between(links.lower, elbow, palm);
      links.palm.position.set(...palm);
      v.set(s * 0.106, 1.707, 1.414).applyMatrix4(bridle.matrix);
      const mid: V = [s * 0.238, palm[1] * 0.56 + v.y * 0.44 - 0.044, palm[2] * 0.56 + v.z * 0.44];
      between(rein, palm, mid);
      between(lead, mid, v.toArray());
    };
  });
  prepare(root);
  return {
    root,
    pose(r: Rider, clock: number) {
      const a = r.stride * TAU,
        run = smooth(r.speed / 6),
        air = smooth(r.height / 0.7),
        lean = clamp(r.vx / 7, -1, 1);
      const pulse = Math.sin(a + 0.37) * run * (1 - air);
      gait(r, clock, run, air, lean);
      const drive = smooth((r.speed - 8) / 12);
      torso.rotation.set(
        0.16 + 0.33 * run + 0.11 * pulse + 0.195 * drive + 0.29 * air,
        0.06 * lean,
        -0.115 * lean,
      );
      torso.position.y = 0.492 + 0.044 * run - 0.025 * pulse + 0.05 * air;
      torso.position.z = -0.059 + 0.024 * drive + 0.049 * air;
      rider.head.rotation.x = -0.62 * torso.rotation.x;
      rider.head.rotation.y = run ? -0.2 * lean : 0.175 * Math.cos(1.03 * clock + id);
      rider.blink(clock + id);
      sash.rotation.x = run * 0.56 + 0.11 * Math.cos(7 * clock);
      arms.forEach((pose) => pose(0.043 * pulse, 0.45 * drive + 0.65 * air));
    },
  };
}
