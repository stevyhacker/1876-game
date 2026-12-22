import * as rank from './ranks.ts';
import { Vector3, type Matrix4 } from 'three';
const unit = new Vector3();
import {
  Carve,
  pose,
  place,
  clamp,
  hide,
  mix,
  cloth,
  wood,
  metal,
  gilt,
  skin,
  tint,
  turn,
  type V,
} from './carve.ts';
import { brass, iron } from './forge.ts';
import {
  blue,
  leather,
  ivory,
  skinTone,
  fold,
  lady,
  friend,
  colorsByCoat,
  face,
  coat,
  weapon,
  cloak,
  type Coat,
} from './wardrobe.ts';
import type { World } from './stage.ts';

export type Actor = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  coat: Coat;
  size?: number;
  travel?: number;
  pace?: number;
  stride?: number;
  gun?: number;
  attack?: number;
  guard?: boolean;
  reverse?: boolean;
  finisher?: boolean;
  stagger?: number;
  lean?: number;
  pose?: 'lookout' | 'kneel' | 'charge' | 'fallen' | 'saddle';
  player?: boolean;
  shield?: boolean;
  drum?: boolean;
  low?: boolean;
  offset?: number;
};
const pair = [-1, 1] as const;

function shoe(g: Carve) {
  // Opanci, a laced vamp with a low turned-up toe and a built-up heel.
  g.sculpt(
    [
      [-2.79, 1.97, 4.02, 0, 1.72],
      [-2.56, 2.24, 4.65, 0, 2.02],
      [-1.98, 2.21, 4.79, 0, 2.09],
    ],
    0x392522,
    hide,
    12,
  );
  g.sculpt(
    [
      [-2.11, 2.21, 4.61, 0, 2.07],
      [-1.23, 2.24, 4.55, 0, 2.22, 1.13],
      [-0.77, 2.02, 4.31, 0, 2.08],
      [0.16, 1.89, 2.68, 0, 0.61],
      [1.21, 1.71, 2.16],
    ],
    leather,
    hide,
    12,
  );
  for (let j = 0; j < 3; j++)
    g.rod(
      [-1.51, 0.14 - 0.24 * j, 2.01 + 0.71 * j],
      [1.49, 0.11 - 0.24 * j, 1.61 + 0.71 * j],
      0.161,
      0x98633d,
      hide,
    );
}
function leg(g: Carve, pants: number) {
  g.sculpt(
    [
      [-0.578, 2.58, 2.48, 0, 0, 0.61],
      [-0.516, 3.04, 3.03],
      [-0.498, 3.49, 3.61, 0, 0, 0.71],
      [-0.431, 4.16, 3.95],
      [-0.39, 4.29, 4.27, 0, 0, 1.08],
      [-0.341, 3.82, 3.74, 0, 0, 0.91],
      [-0.23, 4.58, 4.36],
      [-0.041, 4.79, 4.84, 0, 0.11],
      [0.29, 4.39, 4.61],
      [0.521, 4, 4.38, 0, 0.12, 0.79],
      [0.636, 3.43, 3.94],
    ],
    pants,
    cloth,
    12,
    fold,
  );
}
function shin(g: Carve, ally: boolean) {
  const m = ally ? cloth : hide,
    c = ally ? 0xbdab8f : 0x493125;
  g.sculpt(
    [
      [-0.53, 1.67, 1.88, 0, 0, 0.67],
      [-0.43, 2.02, 2.2],
      [-0.31, 1.94, 2.19],
      [-0.04, 2.41, 2.61, 0, -0.39],
      [0.13, 2.81, 3.19, 0, -0.52],
      [0.31, 2.84, 3.21, 0, -0.29],
      [0.438, 2.51, 2.73],
      [0.521, 2.73, 2.81],
    ],
    c,
    m,
    11,
    fold,
  );
  for (const [h, r] of [
    [-0.43, 2.29],
    [-0.338, 2.19],
    [0.341, 3.27],
  ])
    g.cone(0, h, h > 0 ? -0.23 : 0, r, 0.063, r + 0.09, leather, hide, 10, 0);
  g.block(-0.33, 0.363, 3.04, 0.94, 0.061, 0.42, brass, gilt);
}
function upperArm(g: Carve, sleeve: number, ally: boolean) {
  g.sculpt(
    [
      [-0.633, 1.68, 1.74, 0, 0, 0.68],
      [-0.53, 2.41, 2.52],
      [-0.427, 2.37, 2.41, 0, 0, 0.81],
      [-0.39, 2.68, 2.47],
      [-0.294, 2.33, 2.51],
      [-0.13, 2.68, 2.74],
      [0.16, 3.02, 3.02],
      [0.34, 3.31, 3.27],
      [0.51, 3.37, 3.54],
      [0.666, 2.91, 3.02],
      [0.746, 1.44, 1.75],
    ],
    sleeve,
    cloth,
    12,
    fold,
  );
  for (const dy of [0.27, 0.43])
    g.cone(0, dy, 0, 3.54, 0.049, 3.54, ally ? 0x925d2b : brass, ally ? cloth : gilt, 12, 0);
}
function lowerArm(g: Carve, sleeve: number) {
  g.sculpt(
    [
      [-0.431, 1.44, 1.39],
      [-0.27, 1.79, 1.72],
      [0.021, 2.18, 2.06],
      [0.187, 2.51, 2.46],
      [0.32, 2.29, 2.32, 0, 0, 0.82],
      [0.382, 2.55, 2.57],
      [0.493, 2.42, 2.46],
      [0.603, 1.81, 1.74, 0, 0, 0.84],
    ],
    sleeve,
    cloth,
    11,
    fold,
  );
  g.sculpt(
    [
      [-0.438, 1.71, 1.84],
      [-0.382, 1.99, 1.96],
      [-0.261, 1.87, 2],
      [-0.109, 2.18, 2.19],
      [-0.072, 2.32, 2.38],
    ],
    leather,
    hide,
    11,
  );
  for (const dy of [-0.36, -0.117])
    g.cone(0, dy, 0, dy < -0.2 ? 2.04 : 2.26, 0.048, dy < -0.2 ? 2.12 : 2.31, brass, gilt, 11, 0);
}
function fist(g: Carve, s: number, c: number, full: boolean) {
  g.round(0, 0, 0, 1.56, 2.01, 1.81, c, skin, 8, 5);
  if (!full) return;
  for (let j = 0; j < 4; j++)
    g.round(
      s * 0.11,
      1.12 - j * 0.751,
      0.748,
      1.51 - j * 0.055,
      0.506,
      1.446,
      tint(c, 1.034 - j * 0.027),
      skin,
      8,
      4,
    );
  g.round(-s * 1.21, 0.632, 0.52, 0.71, 1.21, 1.17, c, skin, 8, 4);
}

function shield(g: Carve) {
  g.cone(0, 0, 0, 12.91, 2, 13, iron, metal, 12);
  g.cone(0, 2, 0, 12.31, 1.27, 11.8, brass, gilt, 12);
  g.cone(0, 3.21, 0, 10.39, 2.5, 6.61, 0x2d4261, metal, 12);
  g.cone(0, 5.68, 0, 4, 2.75, 2, brass, gilt);
}
function drum(g: Carve) {
  g.cone(0, -7, 0, 9, 14, 9, 0x9e2c18, wood, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12,
      b = ((i + 1) * turn) / 12;
    const dx = i % 2 === 0 ? 6.6 : -6.6;
    g.rod(
      [Math.cos(a) * 9.2, dx, Math.sin(a) * 9.2],
      [Math.cos(b) * 9.2, -dx, Math.sin(b) * 9.2],
      0.64,
      ivory,
      cloth,
    );
  }
  for (const y of [-7, 6]) g.cone(0, y, 0, 10, 1.68, 10, brass, gilt, 12);
  g.cone(0, 7.6, 0, 9, 0.3, 9, 0xe7bc91, cloth, 12);
}

// A two-link chain solves the elbow or knee given a wrist or ankle and a pole vector.
// This keeps the lengths constant as a foot comes off the ground or a sabre swings.
function joint(a: V, b: V, pole: V, upper: number, lower: number): V {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2];
  const d2 = Math.max(0.0001, x * x + y * y + z * z),
    d = Math.sqrt(d2);
  const along = (d2 + upper * upper - lower * lower) / (2 * d);
  const reach = Math.sqrt(Math.max(0.001, upper * upper - along * along));
  const off = (x * pole[0] + y * pole[1] + z * pole[2]) / d2;
  const px = pole[0] - off * x,
    py = pole[1] - off * y,
    pz = pole[2] - off * z;
  const scale = reach / Math.max(0.0001, Math.hypot(px, py, pz));
  const frac = along / d;
  return [a[0] + x * frac + px * scale, a[1] + y * frac + py * scale, a[2] + z * frac + pz * scale];
}
const forward = new Vector3(),
  side = new Vector3();
function bone(parent: Matrix4, near: V, far: V, width: number) {
  const x = near[0] - far[0],
    y = near[1] - far[1],
    z = near[2] - far[2];
  unit.set(x, y, z);
  side.set(y, -x, 0).normalize();
  if (side.lengthSq() < 0.1) side.set(1, 0, 0);
  forward.crossVectors(side, unit).setLength(width);
  const m = parent.clone().makeBasis(side.multiplyScalar(width), unit, forward);
  m.setPosition(far[0] + x * 0.5, far[1] + y * 0.5, far[2] + z * 0.5);
  return m.premultiply(parent);
}

export function figure(v: World, a: Actor) {
  v.drawingFigure = true;
  try {
    drawBody(v, a);
  } finally {
    v.drawingFigure = false;
  }
}
function drawBody(v: World, a: Actor) {
  const {
    x,
    y,
    z,
    yaw,
    coat: c,
    size = 1,
    pose: mode,
    player = false,
    gun = 0,
    travel = 0,
    pace = 0,
    offset = 0,
  } = a;
  const t = (a.low ? 0 : v.time) + offset,
    stand = mode === 'lookout',
    kneel = mode === 'kneel',
    fallen = mode === 'fallen',
    mounted = mode === 'saddle';
  const friendly = friend(c),
    attack = clamp(a.attack ?? 0),
    stagger = clamp(a.stagger ?? 0),
    full = stand || player;
  const far = !full && !lady(c) && v.scale * size < 2.63;
  const lod = far ? 'rank:' : '';
  const run = mounted || kneel || fallen || stand ? 0 : clamp(pace);
  const idle = Math.sin(t * 2.31) * 0.313;
  const stride = (a.stride ?? yaw) - yaw;
  const phase = (travel / (size * 85.6)) % 1,
    swing = Math.cos((phase + 0.093) * turn) * run;
  const crouch = kneel ? 17 : mode === 'charge' ? 7 : fallen ? 9 : run * 3.77;
  const hip = 36.72 - crouch + Math.cos((phase - 0.408) * turn * 2) * 1.63 * run;
  const width = lady(c) ? 0.906 : 1;
  const root = pose(x, y + (fallen ? 7 : 0), z, yaw, fallen ? 0.41 : 0, fallen ? 1.48 : 0, size);
  if (!mounted) v.contact(x, y, z, 16.22 * size, 0.89, 0.77);
  const pants = friendly ? blue : 0x293140;
  // A 37% support phase translates at exactly the reverse of the character's
  // travel. During recovery the heel lifts first, followed by the knee.
  for (const i of pair) {
    const f = (phase + (i < 0 ? 0.5 : 0)) % 1,
      u = clamp((f - 0.37) / 0.63),
      raise = Math.sin(u * Math.PI) * run;
    const along =
      (f < 0.37 ? (0.185 - f) * 85.6 : -15.836 * Math.cos(Math.PI * u) - 3.8 * Math.sin(u * turn)) * run;
    const foot: V = mounted
      ? [i * 13.46, hip - 21.61, 7.91]
      : kneel
        ? [i * 6.24, 2.79, i < 0 ? -17.43 : 17.87]
        : [
            i * (stand ? 7.01 : 5.81 - run * 2.47) + Math.sin(stride) * along * 0.78,
            2.81 + raise * (10.61 + 4.81 * Math.cos(Math.PI * u)),
            Math.cos(stride) * along + (stand ? -i * 5.8 : i * 2.04 * (1 - run)),
          ];
    const ax = x + (Math.cos(yaw) * foot[0] + Math.sin(yaw) * foot[2]) * size,
      az = z + (Math.cos(yaw) * foot[2] - Math.sin(yaw) * foot[0]) * size;
    if (!mounted && !fallen) foot[1] += clamp((v.groundY(ax, az) - v.groundY(x, z)) / size, -2.63, 2.63);
    const pelvis: V = [i * 3.91 + 1.08 * swing, hip, -i * 1.12 * swing];
    const knee = mounted
      ? ([i * 11.97, hip - 9.92, 12.34] as V)
      : kneel && i < 0
        ? ([i * 5.16, 3.47, 1.91] as V)
        : joint(pelvis, foot, [i * 0.169 + Math.sin(stride) * run * 0.31, 0.22, 1], 17.82, 17.53);
    v.put(lod + 'breeches' + pants, bone(root, pelvis, knee, width), (g) => (far ? rank.leg : leg)(g, pants));
    v.put(lod + 'spat' + friendly, bone(root, knee, foot, width), (g) =>
      (far ? rank.shin : shin)(g, friendly),
    );
    const flex = raise * (0.622 + 0.693 * Math.cos(u * Math.PI)) + (kneel && i === -1 ? 1.32 : 0);
    if (!mounted && !fallen && raise < 0.62)
      v.shadow.add(
        ax,
        y + foot[1] * size - 1.17 * size,
        az,
        5.19 * size,
        8.21 * size,
        0x100907,
        0.91 - raise,
        -1.55,
        -yaw,
        true,
      );
    v.put(
      lod + 'shoe',
      place(root, ...foot, i * 0.174 + 0.31 * Math.sin(stride) * run, flex),
      far ? rank.shoe : shoe,
    );
  }

  const cut = gun ? 0 : attack,
    arc = (1.35 - cut * 2.76) * (a.reverse ? -1 : a.finisher ? 1.22 : 1);
  const reach = Math.sin(cut * Math.PI),
    thrust = clamp(attack * 6) * clamp((1.08 - attack) * 4);
  const twist = a.guard ? 0.34 : gun === 2 ? -0.344 : gun ? -0.135 : cut > 0 ? arc * 0.34 * thrust : 0;
  const tilt = (a.lean ?? 0) + run * 0.258 - stagger * 0.31 + (kneel ? 0.38 : mounted ? 0.21 : 0);
  const torso = place(
    root,
    1.08 * swing,
    hip + idle,
    0,
    swing * 0.184 + twist,
    tilt + 0.079 + reach * 0.11,
    stagger * 0.18 + swing * 0.049,
    width,
    1,
    1,
  );
  v.put(lod + 'coat' + c + full, torso, (g) => (far ? rank.tunic(g, c) : coat(g, c, full)));
  v.put(
    lod + 'head' + c + full,
    place(
      torso,
      0,
      29.19,
      1.46,
      stand ? -0.19 + 0.16 * Math.sin(t * 0.69) : -twist * 0.85 - 0.129 * swing,
      stand ? -0.086 + 0.062 * Math.cos(0.97 * t) : -0.061 - 0.69 * tilt,
      stand ? 0.041 : -0.028 * swing,
    ),
    (g) => (far ? rank.head(g, c) : face(g, c, full)),
  );
  if (player || stand)
    v.put(
      'cape' + c,
      place(torso, 0, 19.43, -4.28, 0, 0.139 + run * 0.55 + 0.047 * Math.sin(t * 3.3), 0.034),
      (g) => cloak(g, c),
    );
  // Both hands follow the same stock transform through the recoil.
  const butt: V = [-7.23, 16.72 + 1.24 * attack, 10.97 - 2.97 * attack];
  const pitch = -0.019 - attack * 0.21 - tilt;
  const grip: V = [
    butt[0] + Math.sin(0.343) * 10.12 * Math.cos(pitch),
    butt[1] - 0.44 - 10.12 * Math.sin(pitch),
    butt[2] + Math.cos(0.343) * 10.12 * Math.cos(pitch),
  ];
  const sleeve = friendly ? ivory : tint(colorsByCoat[c], 1.07);
  if (a.drum) v.put('drum', place(torso, 0, 1.07, 13.42, 0, -0.21), drum);
  for (const i of pair) {
    const main = i < 0;
    const shoulder: V = [i * 8.94, 18.44, 0.24];
    let hand: V = [
      i * (11.54 + run * 1.31),
      -3.42 + run * 10.83 - i * 3.23 * swing,
      -0.18 + run * 3.71 - i * 13.89 * swing,
    ];
    if (a.drum) hand = [i * 7.8, 10.23 + i * Math.sin(t * 16) * 4.67, 12.61];
    else if (a.guard) hand = main ? [-9.34, 11.81, 16.74] : [8.26, 13.5, 9.41];
    else if (main && stand) hand = [-12.82, -2.84, 6.24 + idle];
    else if (stand) hand = [11.98, -2.94, 1.29 - 2 * idle];
    else if (main && gun === 2) hand = butt;
    else if (!main && gun === 2) hand = grip;
    else if (main && gun === 1) hand = [-7.44, 10.91 + attack * 6.1, 18.88 - 2.84 * attack];
    else if (a.shield && !main) hand = [9.42, 10.71, 11.83];
    else if (main) {
      const resting: V = [
        -12.26 - 1.82 * run,
        1.21 + idle + run * 3.81 + 2.46 * swing,
        10.42 - run * 11.32 + swing * 11.07,
      ];
      const swinging: V = [-6.46 + 13.22 * Math.sin(arc), 11.88 + 7.17 * cut, 19.61 - 7.21 * Math.abs(arc)];
      hand = [
        mix(resting[0], swinging[0], thrust),
        mix(resting[1], swinging[1], thrust),
        mix(resting[2], swinging[2], thrust),
      ];
    } else if (cut) hand = [14.39, 2.39 + 9.18 * reach, 1.72 - 10.31 * reach];
    const elbow = joint(shoulder, hand, [i * (gun ? 0.33 : 0.321), -1, -0.97], 12.41, 11.53);
    v.put(lod + 'sleeve' + sleeve + friendly, bone(torso, shoulder, elbow, 1), (g) =>
      far ? rank.arm(g, sleeve) : upperArm(g, sleeve, friendly),
    );
    v.put(lod + 'cuff' + sleeve, bone(torso, elbow, hand, 1), (g) => (far ? rank.cuff : lowerArm)(g, sleeve));
    v.put(
      'hand' + i + full + lady(c),
      place(torso, ...hand, 0, main && !gun ? 0.28 : 0.036, -i * 0.15),
      (g) => fist(g, i, skinTone(c), full),
    );
    if (a.drum)
      v.put('baton', place(torso, ...hand, 0, 1.63 + i * Math.sin(t * 16) * 0.56), (g) =>
        g.cone(0, -1, 0, 0.42, 12, 0.76, 0xc09361, wood, 6),
      );
    else if (main) {
      const ry = a.guard ? 0.92 : gun === 2 ? 0.343 : gun ? 0.137 : mix(-0.38 - 2.14 * run, arc, thrust);
      const rx = a.guard
        ? 1.07
        : gun
          ? pitch
          : stand
            ? 2.347 + idle * 0.047
            : mix(1.73 - tilt * 0.65 + 0.13 * swing + 0.56 * run, 1.72 - 0.74 * cut, thrust);
      v.put(lod + 'weapon' + gun, place(torso, ...hand, ry, rx, gun ? 0 : 0.144), (g) =>
        (far ? rank.weapon : weapon)(g, gun),
      );
    } else if (a.shield) v.put('shield', place(torso, ...hand, 0.07, 1.59), shield);
  }
}
