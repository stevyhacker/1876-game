import { Brush, Finish, P, TAU, type V, choose, mix, seed, tint } from './geometry.ts';
import { bridgeZ, river, type Land } from './land.ts';

const iron = 0x414044,
  copper = 0xb36c32,
  oak = 0x714225;
const sides = [-1, 1];

// A pierced copper cap and a wire bail above a warm glass chimney.
export function lantern(b: Brush, x: number, y: number, z: number, s = 1) {
  const lamp = new Brush();
  lamp.finish = Finish.lamp;
  lamp.lathe(
    [
      [-0.168, 0.118],
      [-0.097, 0.151],
      [0.128, 0.127],
      [0.171, 0.099],
    ],
    0xffbe44,
    8,
  );
  lamp.finish = Finish.iron;
  lamp.lathe(
    [
      [-0.235, 0.136],
      [-0.211, 0.188],
      [-0.155, 0.163],
      [-0.135, 0.13],
    ],
    [iron, copper, iron],
    8,
  );
  lamp.lathe(
    [
      [0.141, 0.152],
      [0.174, 0.209],
      [0.202, 0.183],
      [0.278, 0.084],
      [0.332, 0.082],
    ],
    [iron, copper, 0x7c492c, iron],
    8,
  );
  for (let i = 0; i < 4; i++) {
    const a = (TAU * (i + 0.5)) / 4;
    const u = 0.148 * Math.sin(a),
      v = 0.148 * Math.cos(a);
    lamp.rod([u, -0.18, v], [u * 0.91, 0.182, v * 0.91], 0.015, 0.016, iron, 5);
  }
  const handle: V[] = [];
  for (let i = 0; i < 7; i++)
    handle.push([0.087 * Math.cos((i * TAU) / 12), 0.328 + 0.115 * Math.sin((i * TAU) / 12), 0]);
  lamp.line(handle, 0.014, iron, 4);
  b.stamp(lamp, x, y, z, 0.13, s);
}

export function cask(b: Brush, x: number, y: number, z: number, scale = 1, open = false) {
  const a = new Brush(),
    r = seed(12481);
  a.finish = Finish.post;
  const staves = 12;
  const ring = (h: number, w: number) => a.ring(h, w, w, 0, 0, 0, staves);
  const profile = [
    ring(0, 0.247),
    ring(0.164, 0.282),
    ring(0.375, 0.3),
    ring(0.581, 0.278),
    ring(0.72, 0.247),
  ];
  a.surface(profile, (band, i, top) =>
    tint(0xa35725, Math.sin(i * 1.81) * 0.103 + (band + Number(top) - 2) * 0.041),
  );
  for (let i = 0; i < staves; i++) {
    for (let j = 1; j < profile.length; j++) {
      const lo = profile[j - 1][i],
        hi = profile[j][i];
      const edge = (p: V, d: number): V => [p[0] * 1.007 + d * p[2], p[1], p[2] * 1.007 - d * p[0]];
      a.quad(edge(lo, -0.017), edge(lo, 0.017), edge(hi, 0.017), edge(hi, -0.017), 0x512f20);
    }
  }
  a.finish = Finish.plank;
  a.cap(profile[4], open ? 0x342824 : 0xc38c4d);
  if (!open)
    for (let i = -2; i <= 2; i++) {
      const u = i * 0.079,
        w = Math.sqrt(0.235 ** 2 - u ** 2);
      a.box(0, 0.726, u, 2 * w, 0.012, 0.064, tint(0xb1753c, r() * 0.21));
    }
  a.finish = Finish.iron;
  for (const [h, rad] of [
    [0.058, 0.269],
    [0.184, 0.294],
    [0.543, 0.296],
    [0.69, 0.262],
  ]) {
    a.join(ring(h - 0.026, rad), ring(h + 0.026, rad), iron, 0x73624e);
    a.join(ring(h + 0.026, rad), ring(h + 0.026, 0.241), 0x655440);
    if (h === 0.69) a.join(ring(h + 0.026, 0.241), ring(h - 0.023, 0.241), iron);
  }
  b.stamp(a, x, y, z, x * 0.73, scale);
}

export function bridge(b: Brush, l: Land) {
  const bx = river(bridgeZ);
  const deck = (x: number, z: number, up = 0): V => [
    x + bx,
    0.142 + 0.25 * Math.cos(x * 0.384) + up,
    z + bridgeZ,
  ];
  const r = seed(23842);
  const previous = b.finish;
  for (let j = 0; j < 27; j++) {
    const x = (j - 13) * 0.335;
    const color = tint(0x9a5f32, l.rand() * 0.26 - 0.123);
    b.finish = Finish.crossbeam;
    b.box(
      ...deck(x, 0),
      0.317 + r() * 0.014,
      0.141,
      2.64 + r() * 0.143,
      color,
      (r() - 0.5) * 0.007,
      l.winter ? P.bone : tint(color, 0.13),
      tint(color, -0.17),
    );
    b.finish = Finish.iron;
    for (const side of sides) {
      const p = deck(x, side * (0.958 + r() * 0.04), 0.067);
      b.rod(p, [p[0], p[1] + 0.014, p[2]], 0.029, 0.025, iron, 6);
    }
  }
  // The planks are carried on two shared beams. Their lower edges sit in
  // courses of limestone at the abutments and on braced piles at midstream.
  for (const side of sides) {
    b.finish = Finish.limestone;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4; i++) {
        const col = choose([0x817369, 0x8e806e, 0x988574, 0x695b50], r);
        b.box(
          bx + 3.61 * side,
          -0.94 + 0.351 * row,
          bridgeZ + (i - 1.5) * 0.827 + ((row % 2) - 0.5) * 0.16,
          1.097,
          0.343,
          0.813,
          tint(col, (row - 2) * 0.17),
          r() * 0.056,
          tint(col, 0.25),
        );
      }
    }
    b.finish = Finish.crossbeam;
    b.rod(deck(side * 1.422, -1.28, -0.32), deck(side * 1.422, 1.28, -0.32), 0.146, 0.141, oak, 7, P.cut);
    // The walkable channel and rail colliders stay identical to the route solver.
    l.hits.push({ x: bx, z: bridgeZ + side * 1.214, rx: 4.343, rz: 0.084, y: 1.48, box: true });
    for (let j = 0; j <= 6; j++) {
      const x = (j - 3) * 1.422,
        z = side * 1.214;
      const end = j === 0 || j === 6;
      const thick = end ? 0.269 : 0.187;
      const p = deck(x, z);
      b.finish = Finish.post;
      b.box(...deck(x, z, 0.083), thick, end ? 2.41 : 2.121, thick, oak, (r() - 0.5) * 0.076, P.cut);
      b.finish = Finish.iron;
      for (const top of [end ? 1.183 : 1.039, 0.154])
        b.box(...deck(x, z, top), thick + 0.018, 0.078, thick + 0.018, iron, 0, 0x695a43);
      if (end) {
        b.rod(deck(x, z, 1.268), deck(x, z, 1.344), 0.21, 0.16, 0x834326, 8, P.cut);
        lantern(b, p[0], p[1] + 1.566, p[2], 1.032);
      }
      if (!j) continue;
      const prev = x - 1.422;
      b.finish = Finish.plank;
      b.rod(deck(prev, z * 0.802, -0.197), deck(x, z * 0.802, -0.197), 0.175, 0.174, 0x58301c, 6);
      b.rod(deck(prev, z, 1.007), deck(x, z, 1.007), 0.075, 0.073, l.winter ? 0xceccc5 : 0xb16c37, 7);
      if (j > 1 && j < 6) {
        const from = j % 2 ? prev : x;
        const to = j % 2 ? x : prev;
        b.rod(deck(from, z * 0.97, -0.925), deck(to, z * 0.97, -0.159), 0.09, 0.098, oak, 6);
      }
      b.finish = Finish.plain;
      const line: V[] = [];
      for (let i = 0; i <= 5; i++) {
        const u = i / 5;
        line.push(deck(mix(prev, x, u), z, 0.585 - u * (1 - u) * 0.52));
      }
      b.line(line, 0.037, 0xc39258, 5);
      for (let i = 0; i < 3; i++) {
        const yy = 0.542 + i * 0.039;
        b.rod(deck(x, z, yy), deck(x, z, yy + 0.032), thick * 0.757, thick * 0.77, 0xba844b, 8);
      }
    }
  }
  b.finish = previous;
}
