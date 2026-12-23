import { smooth } from '../../../src/math.ts';
import { motion, difference, stepAt, type Step } from './motion.ts';
import * as rank from './ranks.ts';
import { Vector3, Matrix4 } from 'three';
import { swordFrame, swordHand } from './sabre.ts';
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
  key?: object;
  step?: Step;
  clock?: number;
  beat?: number;
  contact?: number;
  dash?: number;
  charging?: boolean;
  deflected?: boolean;
  range?: number;
  checked?: boolean;
  across?: boolean;
  fall?: number;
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
  // Project the lateral axis onto the bone's normal plane. When an arm
  // points directly forward the cuff must not flip 180 degrees.
  const k = x / Math.max(0.0001, unit.lengthSq());
  side.set(1 - k * x, -k * y, -k * z);
  if (side.lengthSq() < 0.001) side.set(-z, 0, x);
  side.normalize();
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
function blendPoint(p: V, q: V, k: number): V {
  return [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)];
}

function drawBody(v: World, a: Actor) {
  const { x, y, z, coat: c, size = 1, pose: mode, player = false, gun = 0, offset = 0 } = a;
  const t = (a.low ? 0 : v.time) + offset,
    stand = mode === 'lookout',
    kneel = mode === 'kneel',
    fallen = mode === 'fallen',
    mounted = mode === 'saddle';
  const move = a.step ?? motion(a.key, a, a.clock ?? v.time);
  const friendly = friend(c),
    stagger = move.hurt * (1 - 0.46 * move.strike.power),
    full = stand || player;
  const armed = !gun && !a.drum;
  const far = !full && !lady(c) && v.scale * size < 2.41;
  const lod = far ? 'rank:' : '';
  const { phase, yaw, strike } = move;
  const dash = move.lunge;
  const brace = gun ? 0 : move.brace * (1 - strike.power);
  const stride = difference(yaw, move.stride);
  const walk = mounted || kneel || fallen || stand ? 0 : move.activity;
  // Settle into a split stance on stopping. Transfer weight through the
  // hips and knees during a cut while leaving both soles in place.
  const planted = armed && !stand && !mounted && !kneel && !fallen ? 1 - walk : 0;
  const run = move.run * walk,
    bound = a.charging ? 0 : dash;
  const weight = walk * (1 - 0.93 * bound);
  const swing = Math.cos((phase + 0.068) * turn) * weight * (1 - 0.39 * strike.power);
  const pelvisYaw = 0.34 * Math.sin(stride * 2) * weight - 0.128 * swing * Math.cos(stride);
  const sideShift =
    Math.sin((phase + 0.04) * turn) * weight * (1.63 - 0.82 * run) -
    move.bank * 1.35 -
    planted * strike.shift * 0.23;
  const idle = Math.sin(t * 2.31) * (0.34 - 0.17 * walk);
  const drop = a.fall ?? (fallen ? 1 : 0);
  const collapse = smooth((drop - 0.07) / 0.66);
  const recoil = gun ? smooth(move.kick) : 0;
  const across = gun || stand || fallen ? 0 : move.across * (1 - brace) * (1 - bound);
  const crouch = kneel
    ? 17
    : fallen
      ? 5 + collapse * 4
      : planted * 1.83 +
        walk * (1.67 + move.run * 2.13) +
        4.8 * dash +
        brace * 2.62 +
        strike.lower +
        stagger * 1.19;
  const lift = bound * Math.sin(Math.PI * (a.dash ?? 0));
  const hip =
    36.75 - crouch + Math.cos((phase - 0.406) * turn * 2) * (0.78 + 1.02 * move.run) * weight + lift * 2.48;
  const width = lady(c) ? 0.945 : 1.035;
  const root = pose(
    x,
    y + (collapse * 7.5 + lift * 3.1) * size,
    z,
    yaw,
    -collapse * 1.46,
    -collapse * 0.37,
    size,
  );
  if (!mounted) v.contact(x, y, z, (15.75 + collapse * 9) * size, 0.89 - 0.45 * lift, 0.77);
  const pants = friendly ? blue : 0x283859;
  const lunge = strike.shift + dash * 3.22 - stagger * 2.42;
  const ready = Math.max(strike.power, brace);
  for (const i of pair) {
    const step = stepAt(phase + (i < 0 ? 0.5 : 0), move.length, move.run);
    const raise = step.air * weight;
    const lateral = Math.sin(stride);
    const forward = Math.cos(stride);
    const stance = stand ? 7.01 : 5.42 + 1.23 * mix(ready, 1, planted) - weight * (1.47 + 0.56 * move.run);
    const along = step.along * weight;
    const foot: V = mounted
      ? [i * 13.46, hip - 21.61, 7.91]
      : kneel
        ? [i * 6.24, 2.79, i < 0 ? -17.43 : 17.87]
        : [
            i * stance + lateral * along * 0.82 + i * Math.abs(lateral) * (2.95 * weight + 2.7 * raise),
            2.81 + step.lift * weight + (i < 0 ? 5.08 : 9.1) * bound + (i > 0 ? 4.7 : 0) * collapse,
            forward * along +
              (stand ? -i * 5.8 : -i * (3.2 + 4.6 * mix(ready, 1, planted)) * (1 - walk)) -
              i * (i < 0 ? 10.4 : 16.8) * bound +
              i * 7.8 * collapse +
              0.81 * strike.shift * (1 - planted),
          ];
    const flex = step.flex * weight + (i === 1 ? 1.02 : -0.18) * bound + (kneel && i === -1 ? 1.32 : 0);
    if (!mounted && !fallen && !kneel)
      foot[1] = Math.max(foot[1], 2.76 * Math.cos(flex) + (flex > 0 ? 6.3 : -2.1) * Math.sin(flex));
    const ax = x + (Math.cos(yaw) * foot[0] + Math.sin(yaw) * foot[2]) * size,
      az = z + (Math.cos(yaw) * foot[2] - Math.sin(yaw) * foot[0]) * size;
    if (!mounted && !fallen) foot[1] += clamp((v.groundY(ax, az) - v.groundY(x, z)) / size, -2.63, 2.63);
    if (v.brook && weight > 0.15 && !a.low && (phase < 0.5 ? 1 : -1) === i) {
      v.brook.plant(v, move, i, ax, az, size, weight * (0.71 + 0.29 * run));
    }
    const pelvis: V = [i * 3.91 + sideShift, hip + i * 0.61 * swing, -i * 4.4 * pelvisYaw + lunge];
    const knee = mounted
      ? ([i * 11.97, hip - 9.92, 12.34] as V)
      : kneel && i < 0
        ? ([i * 5.16, 3.47, 1.91] as V)
        : joint(pelvis, foot, [i * (0.242 + ready * 0.174) + pelvisYaw, 0.12, 1], 17.82, 17.53);
    v.put(lod + 'breeches' + pants, bone(root, pelvis, knee, width), (g) => (far ? rank.leg : leg)(g, pants));
    v.put(lod + 'spat' + friendly, bone(root, knee, foot, width), (g) =>
      (far ? rank.shin : shin)(g, friendly),
    );
    if (!mounted && !fallen && raise < 0.76 && bound < 0.45)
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
      place(
        root,
        ...foot,
        mix(i * (0.144 + ready * 0.19), i < 0 ? -0.1 : 0.58, planted) + pelvisYaw + 0.24 * lateral * weight,
        flex,
      ),
      far ? rank.shoe : shoe,
    );
  }

  const twist =
    (0.28 * across + 0.158 * planted * (1 - move.brace) * (1 - across)) * (1 - strike.power) +
    (gun === 2 ? -0.344 : gun ? -0.135 : 0.26 * brace + strike.twist) +
    (gun ? 0.068 : 0.176) * swing * Math.cos(stride) -
    0.104 * move.bank -
    0.16 * stagger;
  const tilt =
    (a.lean ?? 0) +
    (0.092 * walk + run * 0.148) * Math.cos(stride) * (1 - strike.power) +
    dash * 0.58 * (1 - 0.74 * strike.power) -
    stagger * 0.36 +
    (kneel ? 0.38 : mounted ? 0.18 : 0) +
    0.112 * brace +
    strike.tilt -
    recoil * 0.063;
  const roll =
    strike.roll +
    stagger * 0.223 +
    swing * 0.041 -
    0.17 * move.bank -
    Math.sin(stride) * weight * 0.13 -
    bound * 0.14;
  const torso = place(root, sideShift, hip + idle, lunge, twist, tilt + 0.079, roll, width, 1, 1);
  v.put(lod + 'coat' + c + full, torso, (g) => (far ? rank.tunic(g, c) : coat(g, c, full)));
  v.put(
    lod + 'head' + c + full,
    place(
      torso,
      0,
      29.19,
      1.46,
      stand
        ? -0.19 + 0.16 * Math.sin(t * 0.69)
        : -twist * 0.8 + move.bank * 0.33 + 0.067 * Math.sin(t * 1.4) * (1 - walk),
      stand ? -0.086 + 0.062 * Math.cos(0.97 * t) : -0.122 - 0.72 * tilt - 0.32 * stagger + 0.034 * idle,
      stand ? 0.041 : -0.62 * roll,
      full ? 1.1 : 1.08,
      1.067,
      1.075,
    ),
    (g) => (far ? rank.head(g, c) : face(g, c, full)),
  );
  if (player || stand)
    v.put(
      'cape' + c,
      place(
        torso,
        0,
        19.43,
        -4.28,
        -twist * 0.29 - move.bank * 0.32,
        0.17 + move.drive * 0.64 + dash * 0.3 + 0.068 * Math.sin(t * 3.3) + swing * 0.067 - tilt * 0.21,
        0.034 + 0.205 * move.bank - 0.047 * swing,
        1.076,
        1.12,
        1.04,
      ),
      (g) => cloak(g, c),
    );
  // Both hands follow the same stock transform through the recoil.
  const butt: V = [-7.23, 16.72 + 1.24 * recoil + swing * 0.58, 10.97 - 2.97 * recoil];
  const pitch = -0.019 - recoil * 0.21 - tilt + swing * 0.049;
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
      i * (11.74 + weight * 1.72),
      -3.24 + weight * 6.72 + run * 4.86 - i * 4.14 * swing,
      2.1 + weight * 3.21 - i * 12.57 * swing * Math.cos(stride),
    ];
    if (mounted && !main) hand = [4.52, 7.22 + idle, 16.42];
    else if (a.drum) hand = [i * 7.8, 10.23 + i * Math.sin(t * 16) * 4.67, 12.61];
    else if (main && stand) hand = [-12.16, -3.76, 7.81 + idle];
    else if (stand) hand = [11.98, -2.94, 1.29 - 2 * idle];
    else if (main && gun === 2) hand = butt;
    else if (!main && gun === 2) hand = grip;
    else if (main && gun === 1) hand = [-7.44, 11.8 + recoil * 5.81, 18.88 - 2.84 * recoil];
    else if (a.shield && !main) hand = [9.42, 10.71 + 1.49 * swing, 11.83];
    else if (main) {
      // A runner carries the sabre ahead of the right hip with a bent
      // elbow. A small pump here reads as weight without flinging the
      // point behind the runner on every other footfall.
      hand = [
        -11.98 - 0.84 * weight,
        7.68 + 0.48 * idle + 1.41 * run + 1.91 * swing,
        13.11 - 2.62 * weight + swing * 3.06 * Math.cos(stride),
      ];
      if (mounted) hand = [-14.8, 10.4 + idle, 13.64];
      hand = blendPoint(hand, [1.23, 12.91, 15.32], across);
      hand = blendPoint(hand, [-15.67, 4.12, 7.06], bound);
      hand = blendPoint(hand, [-14.6, 9.04, 16.47 - 8.4 * move.inside], move.brace);
      hand = blendPoint(hand, [strike.x, strike.y, strike.z], strike.power);
    } else if (armed) {
      hand = blendPoint(hand, [10.88, 6.31 + idle, 8.34], 1 - weight);
      hand = blendPoint(hand, [13.87, 12.41, 3.57], across);
      hand = blendPoint(hand, [9.65, 12.55, 15.16], bound);
      hand = blendPoint(hand, [7.62, 13.37, 10.91], move.brace);
      hand = blendPoint(hand, [14.08, 8.34 + strike.shift * 0.59, 4.62 - strike.shift * 1.52], strike.power);
    }
    if (!gun)
      hand = blendPoint(hand, [i * 16.7, 6.39, 1.8], 0.54 * stagger * (1 - strike.power) + 0.42 * collapse);
    const reach = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1], hand[2] - shoulder[2]);
    if (reach > 23.81) hand = blendPoint(shoulder, hand, 23.81 / reach);
    const sword = main && armed;
    const swivel = mix(-0.46 + 0.21 * across, strike.elbow, strike.power);
    const pole: V = sword
      ? [Math.sin(swivel), -Math.cos(swivel), -0.43]
      : [i * (gun ? 0.37 : 0.61), -0.94, -0.78];
    const elbow = joint(shoulder, hand, pole, 12.41, 11.53);
    const wrist = sword ? blendPoint(hand, elbow, 0.104) : hand;
    v.put(lod + 'sleeve' + sleeve + friendly, bone(torso, shoulder, elbow, 1), (g) =>
      far ? rank.arm(g, sleeve) : upperArm(g, sleeve, friendly),
    );
    v.put(lod + 'cuff' + sleeve, bone(torso, elbow, wrist, 1), (g) =>
      (far ? rank.cuff : lowerArm)(g, sleeve),
    );
    if (sword) {
      const restYaw = stand ? -0.42 : mounted ? -0.51 : -0.37 - 0.062 * swing + 0.06 * move.bank;
      const restPitch = stand
        ? 2.35 + idle * 0.031
        : mounted
          ? 0.51
          : 0.61 + 0.34 * run - 0.046 * swing + 0.04 * idle;
      const carry = (rest: number, link: number, rush: number, guard: number, cut: number) =>
        mix(mix(mix(mix(rest, link, across), rush, bound), guard, move.brace), cut, strike.power);
      const blade = swordFrame(
        v,
        root,
        torso,
        elbow,
        hand,
        carry(restYaw, 1.03, -0.63, 1.29, strike.yaw),
        carry(restPitch, 1.19, 1.61, 1.18, strike.pitch),
        carry(0.31, -0.55, 0.32, -0.43, strike.edge),
        stand ? 1 : player ? 1.23 : 1.075,
        mounted || fallen ? 0 : 4.2 * size,
      );
      v.put('hand-1sabre' + full + lady(c), blade, (g) => swordHand(g, skinTone(c), full));
      v.put(lod + 'weapon0', blade, (g) => (far ? rank.weapon : weapon)(g, 0));
      if (a.key && !a.low)
        v.trails.record(
          a.key,
          blade,
          a.clock ?? v.time,
          a.charging || a.deflected ? 0 : strike.trail,
          player,
          friendly,
        );
      continue;
    }
    v.put('hand' + i + full + lady(c), place(torso, ...hand, 0, 0.036, -i * 0.15), (g) =>
      fist(g, i, skinTone(c), full),
    );
    if (a.drum)
      v.put('baton', place(torso, ...hand, 0, 1.63 + i * Math.sin(t * 16) * 0.56), (g) =>
        g.cone(0, -1, 0, 0.42, 12, 0.76, 0xc09361, wood, 6),
      );
    else if (main) {
      const frame = torso.clone().scale(side.set(1 / width, 1, 1));
      const rifle = place(frame, hand[0] * width, hand[1], hand[2], gun === 2 ? 0.343 : 0.137, pitch);
      v.put(lod + 'weapon' + gun, rifle, (g) => (far ? rank.weapon : weapon)(g, gun));
    } else if (a.shield) v.put('shield', place(torso, ...hand, 0.07, 1.59), shield);
  }
}
