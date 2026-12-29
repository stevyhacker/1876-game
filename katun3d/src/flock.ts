import { Vector3, type Object3D, type Material } from 'three';
import { Brush, Finish, P, group, tint, mix, smooth, seed, TAU, type V } from './geometry.ts';
import { cap, brass, ivory, hair, cherry } from './portrait.ts';
import { Travel, between, hoof, joint } from './stride.ts';

const pair = [-1, 1];

export function animal(
  parent: Object3D,
  mat: Material,
  dog: boolean,
  index: number,
  poster = false,
  ribbon?: number,
) {
  const root = group(parent),
    body = group(root, 0, 0.55),
    neck = group(body, 0, 0.068, 0.348);
  const coat = dog ? 0xb35121 : 0x4b3140;
  const wool = [0xfff2d8, 0xf6dbb2, 0xffe2bd, 0xffefdf, 0xe8c898][index % 5];
  const belly = dog ? 0xd87b36 : tint(wool, -0.21);
  const r = seed(index + 2830);
  const b = new Brush(),
    face = new Brush();
  if (!dog) b.finish = Finish.fleece;
  b.oval(
    0,
    0,
    -0.019,
    dog ? 0.185 : 0.294,
    dog ? 0.211 : 0.298,
    dog ? 0.436 : 0.477,
    dog ? coat : wool,
    14,
    7,
  );
  if (dog) {
    b.oval(0, 0.082, 0.003, 0.175, 0.154, 0.393, hair, 12, 6);
    b.oval(0, -0.021, 0.26, 0.199, 0.226, 0.183, ivory, 10, 6);
    b.oval(0, 0.051, 0.268, 0.176, 0.202, 0.153, coat, 10, 6);
  } else {
    // A staggered coat follows the volume of the ribs, so fleeces read
    // as soft layers rather than a random scattering of disconnected tufts.
    for (let row = -2; row <= 2; row++) {
      const z = 0.171 * row - 0.028,
        radius = 0.239 * Math.sqrt(1 - (z * z) / 0.25);
      const count = (poster ? 10 : 8) - Math.abs(row);
      for (let i = 0; i < count; i++) {
        const angle = (TAU * (i + 0.48 * (row % 2))) / count;
        const y = radius * Math.cos(angle),
          w = 0.112 + 0.024 * r();
        b.oval(
          Math.sin(angle) * radius,
          y,
          z + r() * 0.046,
          w,
          w * 0.94,
          0.145,
          tint(wool, y < -0.072 ? -0.116 : r() * 0.113),
          poster ? 8 : 6,
          poster ? 5 : 4,
          0.047,
          r,
        );
      }
    }
  }
  b.mesh(body, mat);
  const pl = new Brush();
  if (dog) {
    pl.rod([0, 0, 0], [0, 0.107, -0.17], 0.046, 0.073, coat, 8);
    pl.oval(0, 0.116, -0.185, 0.076, 0.073, 0.078, coat, 10, 5);
    pl.rod([0, 0.119, -0.184], [0, 0.163, -0.278], 0.076, 0.081, coat, 9);
    pl.rod([0, 0.163, -0.278], [0, 0.171, -0.396], 0.082, 0.045, ivory, 9);
    pl.rod([0, 0.171, -0.394], [0, 0.152, -0.481], 0.046, 0.005, ivory, 9);
  } else pl.oval(0, -0.047, -0.093, 0.078, 0.118, 0.083, wool, 9, 5);
  const tail = pl.mesh(body, mat, 0, 0.075, -0.394);
  const collar = ribbon !== undefined || dog || index % 3 === 0;
  face.rod([0, -0.091, -0.106], [0, 0.12, 0.099], 0.156, 0.137, coat, 12);
  face.oval(0, 0.127, 0.113, 0.174, 0.18, 0.176, coat, 14, 7);
  face.oval(0, dog ? 0.083 : 0.037, 0.232, 0.12, 0.103, 0.137, dog ? ivory : 0x795145, 12, 6);
  face.oval(0, dog ? 0.119 : 0.061, 0.345, 0.057, 0.039, 0.039, 0x211926, 9, 5);
  face.oval(-0.014, dog ? 0.14 : 0.08, 0.368, 0.019, 0.01, 0.008, 0x706477, 7, 3);
  if (dog) {
    face.oval(0, 0.008, 0.29, 0.076, 0.047, 0.056, hair, 9, 4);
    face.oval(0, -0.023, 0.303, 0.045, 0.059, 0.026, 0xf26967, 8, 5);
  } else {
    face.oval(0, 0.25, 0.105, 0.178, 0.111, 0.171, wool, 11, 6);
    for (const j of [-1, 0, 1])
      face.oval(j * 0.089, 0.242, 0.2, 0.083, 0.081, 0.077, tint(wool, j * 0.066), 9, 5);
  }
  const ears = pair.map((s) => {
    if (dog) face.oval(0.095 * s, 0.196, 0.229, 0.041, 0.019, 0.024, 0xffb64b, 8, 4);
    face.oval(0.097 * s, 0.139, 0.246, 0.031, 0.036, 0.028, P.ink, 10, 5);
    face.oval(0.099 * s, 0.133, 0.266, 0.021, 0.024, 0.011, 0x361926, 8, 4);
    face.oval(0.096 * s - 0.006, 0.151, 0.273, 0.012, 0.013, 0.009, ivory, 7, 3);
    const ear = new Brush();
    if (dog) {
      ear.lathe(
        [
          [-0.023, 0.066, 0.057],
          [0.058, 0.071, 0.054, s * 0.022, -0.008],
          [0.157, 0.029, 0.024, s * 0.044, -0.027],
          [0.19, 0.005, 0.005, s * 0.048, -0.028],
        ],
        [coat, hair, hair],
        9,
      );
      ear.tri([-0.046, 0.033, 0.059], [0.06, 0.033, 0.059], [s * 0.042, 0.157, 0.009], 0xd97954);
    } else {
      ear.rod([0, 0, 0], [0.105 * s, -0.027, 0], 0.049, 0.063, coat, 8);
      ear.oval(0.121 * s, -0.043, 0, 0.077, 0.059, 0.054, coat, 10, 5);
      ear.oval(0.126 * s, -0.043, 0.04, 0.054, 0.036, 0.023, 0xd57c65, 9, 4);
    }
    return ear.mesh(neck, mat, s * 0.127, 0.21, 0.105);
  });
  if (collar) {
    face.rod([0, -0.027, -0.008], [0, 0.046, 0.06], 0.164, 0.158, ribbon ?? cap, 12);
    face.rod([0, 0.003, 0.026], [0, 0.013, 0.036], 0.166, 0.164, ribbon ? brass : cherry, 12);
    if (ribbon) {
      face.oval(0.164, 0.014, 0.029, 0.035, 0.04, 0.039, ribbon, 8, 4);
      face.rod([0.16, 0.014, 0.029], [0.207, -0.118, 0.085], 0.022, 0.039, ribbon, 5);
      face.rod([0.16, 0.014, 0.029], [0.207, -0.069, -0.06], 0.022, 0.035, ribbon, 5);
    }
    face.rod([0, -0.065, 0.132], [0, -0.146, 0.146], 0.038, 0.069, brass, 9);
    face.oval(0, -0.153, 0.15, 0.026, 0.026, 0.026, 0x78351e, 8, 4);
  }
  face.mesh(neck, mat);

  const legs = pair.flatMap((s) =>
    pair.map((front) => {
      const thigh = new Brush(),
        shin = new Brush(),
        paw = new Brush();
      thigh.lathe(
        [
          [-1.12, 0.04],
          [-0.96, 0.053],
          [-0.43, 0.077],
          [-0.087, 0.093],
          [0.221, 0.074],
        ],
        belly,
        8,
      );
      // Rear hock, front fetlock. The offset is in local space, so it
      // compresses with the limb when the hoof clears the ground.
      shin.lathe(
        [
          [-1.044, 0.029],
          [-0.781, 0.034],
          [-0.43, 0.038, 0.039, 0, front * 0.043],
          [-0.263, 0.044, 0.046, 0, front * 0.035],
          [0.011, 0.051],
          [0.118, 0.035],
        ],
        [dog ? ivory : coat, dog ? ivory : coat, coat, belly, belly],
        7,
      );
      paw.oval(0, 0.041, 0.019, dog ? 0.059 : 0.049, 0.042, dog ? 0.077 : 0.061, dog ? ivory : P.ink, 8, 4);
      return { s, front, thigh: thigh.mesh(root, mat), shin: shin.mesh(root, mat), paw: paw.mesh(root, mat) };
    }),
  );
  const gait = new Travel(),
    pivot = new Vector3();
  let interest = 0,
    turn = 0;
  // Follow the shepherd with the head alone. A sideways projection falls
  // smoothly to zero behind the animal, without snapping across the yaw seam.
  function attend(person: { x: number; z: number } | null, dt: number) {
    const dx = person ? person.x - root.position.x : 0;
    const dz = person ? person.z - root.position.z : 0;
    const distance = Math.hypot(dx, dz);
    const alert = person ? smooth(1.55 - distance / (ribbon ? 5.4 : 3.6)) : 0;
    const yaw = root.rotation.y;
    const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(distance, 0.45);
    const ease = 1 - Math.exp(-dt * (dog ? 9 : 6));
    interest = mix(interest, alert, ease);
    turn = mix(turn, side * alert * 0.84, ease);
  }
  function pose(t: number, phase: number, pace: number) {
    gait.update(root, t, phase, pace, true);
    const { cycle, stride, bank } = gait,
      walk = gait.pace;
    const trot = smooth((stride - 0.84) / 0.78) * walk,
      a = cycle * TAU;
    const graze =
      dog || poster
        ? 0
        : smooth((Math.sin(t * 0.971 + index * 1.75) + 0.17) / 0.78) * (1 - walk) * (1 - interest);
    const idle = Math.sin(2.2 * t + index * 2);
    const bound = walk * Math.sin(a * 2 - 0.71);
    body.position.y = 0.55 + 0.006 * idle + 0.037 * bound - 0.021 * walk - 0.026 * graze;
    body.rotation.set(
      0.034 * bound + 0.107 * graze,
      0.057 * walk * Math.sin(a),
      -0.136 * bank + 0.023 * Math.sin(a) * walk,
    );
    neck.position.set(0, 0.064 - 0.149 * graze, 0.348 + 0.13 * graze);
    const look = dog ? 0.11 : 0.159;
    neck.rotation.set(
      mix(look + 0.054 * idle - 0.32 * interest, 1.52 + 0.035 * Math.sin(6 * t), graze) + 0.097 * bound,
      0.31 * bank + (turn + (1 - interest) * 0.319 * Math.sin(t * 1.15 + index * 3)) * (1 - 0.85 * walk),
      0.059 * idle + 0.13 * turn * (1 - walk),
    );
    for (let i = 0; i < 2; i++) {
      const flick = Math.max(0, Math.cos(t * 2.13 + i * 0.31 + index * 7)) ** 21;
      ears[i].rotation.z =
        pair[i] * (0.133 * bound + (dog ? 0.13 : 0.38) * flick + (dog ? -0.12 : 0.42) * interest);
      ears[i].rotation.x = 0.083 * walk * Math.sin(a * 2 - 1.25) + 0.119 * flick;
    }
    tail.rotation.y =
      Math.cos(t * (dog ? 11 : 4.1) + index) * (dog ? 0.44 + 0.46 * interest : 0.145) +
      (dog ? 0 : 0.32 * interest * Math.sin(t * 13 + index));
    tail.rotation.x = dog ? 0.107 + 0.174 * bound : 0.09 * idle;
    for (const { s, front, thigh, shin, paw } of legs) {
      const x = s * (dog ? 0.106 : 0.139),
        z = front * (dog ? 0.257 : 0.272);
      pivot.set(x, -0.078, z).applyQuaternion(body.quaternion).add(body.position);
      const start: V = pivot.toArray();
      // Four separate contacts at a walk, diagonal pairs as the trot opens.
      const u = cycle + (s > 0 ? 0.5 : 0) + (front === 1 ? 0.23 + 0.27 * trot : 0);
      const foot = hoof(u, 0.488 - 0.278 * trot, stride);
      const end: V = [
        x,
        0.047 + walk * foot.lift * (0.144 + trot * 0.039),
        z + 0.32 * Math.tanh(foot.z / 0.32) * walk + 0.014 * s,
      ];
      const bend = joint(start, end, [s * 0.18, 0, -front], 0.218, 0.234);
      between(thigh, start, bend);
      between(shin, bend, end);
      paw.position.set(end[0], end[1] - 0.047, end[2]);
      paw.rotation.x = 0.37 * walk * foot.lift;
    }
  }
  pose(0, 0, 0);
  return { root, pose, attend };
}
