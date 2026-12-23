import { Matrix4, Quaternion, Vector3 } from 'three';
import { Carve, type V, clamp, gilt, hide, metal, skin, tint } from './carve.ts';
import { brass } from './forge.ts';
import type { World } from './stage.ts';

// The web of the thumb is just under the quillon. +Y runs up the grip,
// +Z faces the knuckles and cutting edge. The spine curves away from them.
export const sabreTip: V = [0, 38.4, -3.8];

export function swordHand(g: Carve, colour: number, full: boolean) {
  if (!full) {
    g.round(0, 0, 0, 1.62, 2.04, 1.86, colour, skin, 7, 4);
    return;
  }
  // Heel of the palm behind the hilt. Knuckles wrap around the outside of
  // the grip, with the thumb folded over the first two fingers on the inside.
  g.sculpt(
    [
      [-1.76, 0.65, 0.82, -0.44, -0.48],
      [-1.26, 1.21, 1.28, -0.31, -0.47],
      [-0.36, 1.45, 1.56, -0.24, -0.5],
      [0.98, 1.34, 1.35, -0.31, -0.34],
      [1.54, 1.02, 1.05, -0.28, -0.22],
    ],
    colour,
    skin,
    10,
  );
  for (let i = 0; i < 4; i++) {
    const y = 1.28 - i * 0.802,
      r = 0.524 - 0.028 * i;
    const c = tint(colour, 1.06 - i * 0.04);
    g.round(-0.86, y, 0.49, 0.83 - i * 0.051, r, 1.01, c, skin, 8, 4);
    g.round(0, y - 0.08, 1.14 - i * 0.054, 1.26 - i * 0.065, r, 0.656, c, skin, 8, 4);
    g.round(0.9, y - 0.18, 0.64, 0.59, r, 0.79, tint(c, 0.88), skin, 7, 4);
  }
  g.round(0.96, 0.87, -0.56, 0.84, 1.08, 1.16, colour, skin, 8, 5);
  g.rod([1.29, 1.35, 0.18], [1.37, 0.36, 1.21], 0.57, colour, skin, 0.53, 9);
  g.round(1.37, 0.36, 1.21, 0.54, 0.63, 0.61, colour, skin, 8, 5);
}

export function sabre(g: Carve, far = false) {
  const guard = 2.44;
  g.cone(0, -3.02, 0, 0.74, 5.56, 0.68, 0x4c2d21, hide, far ? 5 : 10);
  g.rod([0, guard, -2.51], [0, guard, 2.57], 0.44, brass, gilt, 0.396);
  g.round(0, -3.05, 0.46, 0.79, 0.63, 0.77, brass, gilt, far ? 5 : 9, 4);
  if (!far) {
    for (const y of [-2.72, -2.23, 1.86]) g.cone(0, y, 0, 0.81, 0.19, 0.86, brass, gilt, 10);
    g.round(0, guard, -2.56, 0.49, 0.51, 0.47, brass, gilt, 7, 4);
    g.round(0, guard, 0, 0.96, 0.64, 1.41, brass, gilt, 9, 5);
    g.cone(0, guard, 0, 0.63, 0.97, 0.56, 0x8d5924, gilt);
    const bow: V[] = [
      [0, guard, 2.47],
      [0, 1.91, 2.94],
      [0, -1.57, 2.76],
      [0, -2.52, 2.13],
      [0, -3.02, 0.32],
    ];
    for (let i = 1; i < bow.length; i++) g.rod(bow[i - 1], bow[i], 0.228, brass, gilt, 0.237);
  }
  // A thin, closed bevel on both faces catches light as the edge rolls over.
  const rows = far ? 6 : 12;
  const point = (t: number, side: number, edge: number): V => {
    if (t === 1) return sabreTip;
    const taper = 1 - 0.28 * t * t - 0.32 * Math.max(0, (t - 0.82) / 0.18);
    const curve = sabreTip[2] * t * t * (0.48 + 0.52 * t);
    return [
      side * 0.52 * taper,
      guard + 0.35 + t * (sabreTip[1] - guard - 0.35),
      curve + (edge * (far ? 1.42 : 1.28) - 0.15) * taper,
    ];
  };
  for (let i = 0; i < rows; i++) {
    const a = i / rows,
      b = (i + 1) / rows;
    for (const face of [-1, 1]) {
      const mid = point(a, face, 0),
        next = point(b, face, 0);
      for (const edge of [-1, 1]) {
        const base = point(a, 0, edge);
        const end = b === 1 ? null : point(b, 0, edge);
        const color = edge === 1 ? 0xf2fcff : 0x617994;
        const normal: V = [face, 0.106 * edge * b, 0.42 * edge];
        if (face === edge) g.face(mid, next, end ?? base, end && base, color, metal, normal);
        else g.face(mid, base, end ?? next, end && next, color, metal, normal);
      }
    }
  }
}

const palm = new Vector3(),
  arm = new Vector3(),
  axis = new Vector3();
const thumb = new Vector3(),
  steel = new Vector3(),
  knuckles = new Vector3();
const turn = new Matrix4(),
  rotate = new Quaternion();

// Author the cut in the fighter's facing frame. The torso carries the grip,
// but body lean and costume width must not steer or stretch the blade.
export function swordFrame(
  v: World,
  root: Matrix4,
  torso: Matrix4,
  elbow: V,
  hand: V,
  yaw: number,
  pitch: number,
  roll: number,
  length: number,
  floor: number,
) {
  palm.fromArray(hand).applyMatrix4(torso);
  arm.fromArray(elbow).applyMatrix4(torso).sub(palm).normalize().negate();
  const frame = root
    .clone()
    .multiply(turn.makeRotationY(yaw))
    .multiply(turn.makeRotationX(pitch))
    .multiply(turn.makeRotationY(roll));
  thumb.setFromMatrixColumn(frame, 0).normalize();
  steel.setFromMatrixColumn(frame, 1).normalize();
  knuckles.setFromMatrixColumn(frame, 2).normalize();

  // The forearm comes in from the heel of the palm, never through the
  // knuckle bow. Limit lateral kink and leave room for the pommel beside
  // the bracer. Rotate the whole fist by the smallest correction needed.
  const x = clamp(arm.dot(thumb), -0.37, 0.37);
  const angle = clamp(Math.atan2(Math.max(0, arm.dot(knuckles)), arm.dot(steel)), 0.69, 1.65);
  const d = Math.sqrt(1 - x * x);
  axis
    .copy(thumb)
    .multiplyScalar(x)
    .addScaledVector(steel, d * Math.cos(angle))
    .addScaledVector(knuckles, d * Math.sin(angle));
  rotate.setFromUnitVectors(axis, arm);
  frame.premultiply(turn.makeRotationFromQuaternion(rotate)).setPosition(palm);
  frame.scale(axis.set(1, length, 1));

  if (floor > 0) {
    steel.fromArray(sabreTip).applyMatrix4(frame);
    const min = v.groundY(steel.x, steel.z) + floor;
    if (steel.y < min) {
      const reach = steel.sub(palm).length();
      steel.normalize();
      const y = clamp((min - palm.y) / reach, -0.97, 0.36);
      axis.set(steel.x, 0, steel.z).setLength(Math.sqrt(1 - y * y));
      axis.y = y;
      rotate.setFromUnitVectors(steel, axis);
      frame.premultiply(turn.makeRotationFromQuaternion(rotate)).setPosition(palm);
    }
  }
  return frame;
}
