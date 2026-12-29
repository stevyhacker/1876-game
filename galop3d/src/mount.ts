import { Vector3, type Material, type Object3D } from 'three';
import { Brush, group, clamp, smooth, TAU, type V } from '../../katun3d/src/geometry.ts';
import { brass, ivory } from '../../katun3d/src/portrait.ts';
import { jacket, limbs, pair } from '../../katun3d/src/costume.ts';
import { between, joint } from '../../katun3d/src/stride.ts';
import { thoroughbred } from './horse.ts';
import { jockey } from './rider.ts';
import { fitRider } from './rig.ts';
import { poseSpeed, reaction } from './impact.ts';
import mid from '../assets/bay-mid.bin';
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
  const gait = thoroughbred(root, body, bridle, mat, coat, id === 0 ? bay : mid, id === 0);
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
    if (!id)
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
    if (!id)
      for (let j = 0; j < 4; j++)
        pad.oval(s * (0.296 + j * 0.023), 0.16 + j * 0.015, -0.762 + j * 0.06, 0.02, 0.02, 0.02, brass);
  }
  // Raised pommel, cantle, tooled leather and a second embroidered hem.
  pad.oval(0, 0.426, 0.258, 0.279, 0.102, 0.095, 0x5c2a1e, 14, 6);
  for (const s of pair) {
    const edge: V[] = [
      [s * 0.178, 0.486, -0.27],
      [s * 0.274, 0.44, -0.281],
      [s * 0.356, 0.323, -0.259],
      [s * 0.383, 0.236, -0.181],
      [s * 0.402, 0.19, 0.006],
      [s * 0.378, 0.251, 0.178],
      [s * 0.32, 0.361, 0.243],
    ];
    pad.line(edge, 0.026, 0x57281d);
    if (!id)
      pad.line(
        edge.map(([x, y, z]): V => [x * 1.046, y + 0.014, z]),
        0.008,
        0xe5a052,
        5,
      );
    if (!id)
      for (let i = 0; i < 10; i++) {
        const z = -0.418 + 0.073 * i;
        pad.rod(
          [s * 0.377, -0.116, z],
          [s * 0.365, -0.183 - 0.014 * (i % 2), z - 0.016],
          0.012,
          0.02,
          i % 2 ? silk : brass,
          5,
        );
      }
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
  const rider = jockey(torso, mat, id);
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
  for (const s of pair) {
    badge.line(
      [
        [s * 0.135, 0.476, -0.096],
        [s * 0.163, 0.406, -0.099],
        [s * 0.156, 0.325, -0.092],
        [s * 0.107, 0.181, -0.109],
        [0, 0.16, -0.128],
      ],
      0.012,
      0x751725,
    );
    if (!id)
      badge.line(
        [
          [s * 0.127, 0.476, -0.099],
          [s * 0.149, 0.406, -0.102],
          [s * 0.142, 0.325, -0.097],
          [s * 0.098, 0.19, -0.112],
          [0, 0.172, -0.128],
        ],
        0.0065,
        brass,
        5,
      );
    if (!id)
      for (let j = 0; j < 4; j++) {
        const y = 0.282 + j * 0.04,
          z = -0.133 - 0.004 * j;
        badge.rod([s * 0.073, y, z], [s * 0.114, y + 0.022, z + 0.016], 0.008, 0.005, brass, 5);
      }
  }
  badge.mesh(torso, mat);
  const ribbons = pair.map((s) => {
    let prev = torso;
    return Array.from({ length: 5 }, (_, i) => {
      const b = new Brush();
      const w = 0.042 - i * 0.003;
      b.quad(
        [-w, 0, 0],
        [w, 0, 0],
        [w - 0.003, -0.005, -0.102],
        [-w + 0.003, -0.005, -0.102],
        i === 3 ? brass : i % 2 ? 0xb91925 : silk,
      );
      b.rod([w, 0.003, 0], [w - 0.003, 0, -0.1], 0.004, 0.004, brass, 4);
      if (!id && i === 4)
        for (let k = -2; k <= 2; k++)
          b.rod([k * 0.012, 0, -0.09], [k * 0.013, -0.012, -0.137 + 0.004 * k * k], 0.004, 0.003, brass, 4);
      const local = group(prev, i ? 0 : 0.13 + s * 0.048, i ? -0.005 : 0.093, i ? -0.1 : -0.123);
      b.mesh(local, mat);
      prev = local;
      return local;
    });
  });
  const arms = pair.map((s) => {
    const links = limbs(body, mat, s, false),
      reins = new Brush(),
      stirrup = new Brush();
    reins.rod([0, 0, 0], [0, -1, 0], 0.011, 0.011, tack);
    const rein = reins.mesh(body, mat),
      lead = reins.mesh(body, mat);
    const knee: V = [s * 0.429, 0.254, 0.293],
      ankle: V = [s * 0.436, -0.143, 0.155];
    const kneeFold = new Brush();
    kneeFold.oval(...knee, 0.096, 0.098, 0.098, 0x152f4b, 10, 6);
    kneeFold.rod([s * 0.476, 0.22, 0.322], [s * 0.472, 0.274, 0.31], 0.019, 0.016, 0x1a304b);
    kneeFold.mesh(body, mat);
    between(links.shin, knee, ankle);
    links.foot.position.set(...ankle);
    links.foot.rotation.y = 0.14 * s;
    stirrup.line(
      [
        [s * 0.337, 0.384, 0.081],
        [s * 0.483, -0.128, 0.252],
        [s * 0.519, -0.233, 0.247],
        [s * 0.366, -0.233, 0.247],
        [s * 0.362, -0.132, 0.246],
        [s * 0.396, -0.041, 0.209],
      ],
      0.014,
      brass,
    );
    stirrup.oval(s * 0.456, -0.238, 0.25, 0.087, 0.012, 0.038, 0x714225, 9, 3);
    stirrup.rod([s * 0.424, -0.035, 0.284], [s * 0.475, -0.029, 0.296], 0.015, 0.014, brass);
    stirrup.mesh(body, mat);
    const v = new Vector3();
    return (rock: number, release: number) => {
      between(links.thigh!, [s * 0.125, torso.position.y, torso.position.z], knee);
      const palm: V = [s * (0.135 + release * 0.02), 0.714 + rock - release * 0.052, 0.461 + release * 0.228],
        start: V = v
          .set(0.207 * s, 0.433, 0.008)
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
          .toArray();
      const elbow = joint(start, palm, [s * 0.36, -1, -0.53], 0.3, 0.288);
      between(links.upper, start, elbow);
      between(links.lower, elbow, palm);
      links.palm.position.set(...palm);
      links.palm.rotation.set(0.38 + release * 0.21, -s * 0.16, 0.12 * s);
      v.set(s * 0.106, 1.707, 1.414).applyMatrix4(bridle.matrix);
      const mid: V = [s * 0.238, palm[1] * 0.56 + v.y * 0.44 - 0.044, palm[2] * 0.56 + v.z * 0.44];
      between(rein, palm, mid);
      between(lead, mid, v.toArray());
    };
  });
  prepare(root);
  const dress = fitRider(root, body, mat);
  return {
    root,
    pose(r: Rider, clock: number) {
      const a = r.stride * TAU,
        speed = poseSpeed(r),
        run = smooth(speed / 6),
        air = smooth(r.height / 0.7),
        lean = clamp(r.vx / 7, -1, 1);
      const pulse = Math.sin(a + 0.37) * run * (1 - air);
      const impact = reaction(r);
      gait(r, clock, run, air, lean, impact);
      const drive = smooth((speed - 8) / 12);
      torso.rotation.set(
        0.13 +
          0.315 * run +
          0.093 * pulse +
          0.2 * drive +
          0.32 * air +
          0.31 * impact.rider -
          0.19 * impact.settle +
          0.105 * impact.landing,
        0.06 * lean,
        -0.115 * lean,
      );
      torso.position.y =
        0.479 +
        0.063 * run -
        0.037 * pulse +
        0.08 * air +
        0.063 * impact.rider -
        0.047 * impact.settle -
        0.039 * impact.landing;
      torso.position.z = -0.059 + 0.024 * drive + 0.068 * air + 0.065 * impact.rider - 0.038 * impact.settle;
      rider.head.rotation.x = -0.73 * torso.rotation.x + 0.09 * impact.rider - 0.055 * impact.settle;
      rider.head.rotation.y = run ? -0.2 * lean : 0.175 * Math.cos(1.03 * clock + id);
      rider.blink(clock + id);
      ribbons.forEach((links, i) =>
        links.forEach((link, j) => {
          const wave = clock * 10 - j * 0.84 + i * 1.7;
          link.rotation.x =
            j === 0
              ? -torso.rotation.x - 0.16 - 0.91 * (1 - run) + 0.065 * Math.sin(wave)
              : -0.013 + 0.104 * Math.sin(wave) * (0.35 + 0.65 * run);
          link.rotation.y = j === 0 ? (i ? -0.27 : 0.044) : 0.068 * Math.cos(wave + 1.8);
          link.rotation.z = 0.091 * Math.cos(wave);
        }),
      );
      arms.forEach((pose) =>
        pose(
          0.034 * pulse - 0.046 * impact.check + 0.033 * impact.rebound,
          0.37 * drive + 0.68 * air + 0.67 * impact.rider - 0.34 * impact.settle,
        ),
      );
      dress();
    },
  };
}
