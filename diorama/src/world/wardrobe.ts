import { Carve, pose, tint, wood, metal, gilt, cloth, skin, flag, hide, hair, type V } from './carve.ts';
import { iron, brass } from './forge.ts';

export type Coat =
  | 'vuk'
  | 'jela'
  | 'novak'
  | 'soko'
  | 'scout'
  | 'line'
  | 'guard'
  | 'runner'
  | 'chief'
  | 'doctor'
  | 'gunner'
  | 'builder'
  | 'rider';
export const colorsByCoat: Record<Coat, number> = {
  vuk: 0xbd2935,
  jela: 0x12776a,
  novak: 0x245983,
  soko: 0x872c58,
  scout: 0xa13c25,
  line: 0x1e466d,
  guard: 0x2d4764,
  runner: 0x285e74,
  chief: 0x722645,
  doctor: 0xd1c6a3,
  gunner: 0xb33025,
  builder: 0x2a6758,
  rider: 0xae3d26,
};
export const silk = 0xf6c36a,
  crimson = 0xd81e2a,
  leather = 0x72371f,
  blue = 0x1e3865,
  ivory = 0xe4d5b2,
  complexion = 0xce8052;
export const friend = (c: Coat) => !['line', 'guard', 'runner', 'chief', 'doctor'].includes(c);
export const lady = (c: Coat) => c === 'jela' || c === 'soko';
const pair = [-1, 1] as const;
export function fold(p: V, a: number, j: number) {
  const f = 1 + 0.042 * Math.sin(8 * a + j * 0.48) + 0.039 * Math.sin(5 * a - j * 0.41);
  p[0] *= f;
  p[2] *= f;
}

export function face(g: Carve, c: Coat, full: boolean) {
  const female = lady(c),
    foe = !friend(c),
    older = c === 'novak' || c === 'chief';
  const colour = older ? 0x716156 : female ? 0x43251c : 0x2d201d;
  const skinTone = female ? 0xce936a : complexion;
  const sides = full ? 24 : 10;
  // The brow and cheek bones project beyond the eye sockets. Flatten
  // the front planes of the face while keeping a round occiput.
  g.sculpt(
    [
      [-4.72, 1.06, 1.37, 0, 2.36, 0.74],
      [-4.28, 1.96, 2.53, 0, 1.5, 0.91],
      [-3.32, 2.85, 3.64, 0, 0.38, 0.95],
      [-1.7, 3.35, 4.06, 0, 0.03],
      [-0.93, 3.5, 4.18, 0, 0, 1.064],
      [-0.16, 3.44, 4, 0, -0.14, 0.84],
      [0.6, 3.54, 4.45, 0, -0.12, 1.063],
      [1.41, 3.65, 4.31],
      [2.76, 3.53, 4.07, 0, -0.14, 0.87],
      [4.14, 2.41, 3.15],
      [4.76, 1.38, 1.32],
    ],
    skinTone,
    skin,
    sides,
    (p, a, i) => {
      if (i > 0 && i < 9 && p[2] > 0) p[2] += 0.57 * Math.sin(a) * Math.abs(Math.cos(a));
      if (female) p[0] *= 0.935;
    },
  );
  // Nose, nostrils and philtrum.
  g.sculpt(
    [
      [-1.99, 0.55, 0.4, 0, 4.25, 0.72],
      [-1.69, 0.69, 0.75, 0, 4.52],
      [-1.38, 0.59, 0.72, 0, 4.58, 1.12],
      [-0.32, 0.37, 0.48, 0, 4.22, 1.09],
      [0.71, 0.41, 0.38, 0, 4.11],
    ],
    skinTone,
    skin,
    full ? 12 : 6,
  );
  g.sculpt(
    [
      [-4.38, 1.76, 2.82, 0, -1.53],
      [-2.8, 3.47, 3.68, 0, -1.55],
      [-0.82, 3.89, 4.09, 0, -1.32],
      [2.87, 4.03, 4.16, 0, -0.89],
      [4.46, 3.27, 3.57, 0, -0.53],
    ],
    colour,
    hair,
    sides,
    fold,
  );
  for (const s of pair) {
    g.round(s * 3.54, -0.81, 0.03, 0.64, 1.15, 0.65, skinTone, skin, 7, 4);
    g.at(pose(s * 1.614, -0.191, 3.94, s * 0.29, 0, s * 0.123), () => {
      if (full) {
        g.round(0, -0.013, 0, 0.977, 0.412, 0.345, 0xf2dcc0, skin);
        g.round(-0.1 * s, 0, 0.29, 0.376, 0.364, 0.173, 0x442b24, hair);
        g.round(-0.097 * s, -0.042, 0.424, 0.254, 0.281, 0.113, 0x161921, hair, 8, 4);
        g.round(0.024, 0.083, 0.52, 0.096, 0.103, 0.065, 0xfff3e8, skin, 6, 3);
        g.rod([-s * 0.85, 0.09, 0.26], [s * 0.07, 0.276, 0.32], 0.07, colour, hair, 0.108);
        g.rod([s * 0.07, 0.276, 0.32], [s * 0.99, 0.12, 0.14], 0.106, colour, hair, 0.036);
        g.rod([-0.72, 0.24, 0.23], [0.57, 0.32, 0.32], 0.057, 0x281b17, hair);
      }
      g.rod([-s * 1.08, 0.47, 0.28], [s * 0.24, 0.77, 0.19], 0.226, colour, hair, 0.303);
      g.rod([s * 0.24, 0.73, 0.12], [s * 1.39, 0.49, -0.27], 0.226, colour, hair, 0.06);
    });
    if (full) {
      g.round(s * 0.49, -1.77, 4.19, 0.451, 0.28, 0.458, skinTone, skin);
      g.round(s * 0.49, -1.941, 4.47, 0.149, 0.089, 0.145, 0x6c3925, skin, 6, 3);
      g.round(s * 3.91, -0.83, 0.31, 0.17, 0.72, 0.407, 0x914f33, skin, 7, 4);
    }
    g.rod([s * 3.41, 2.47, 1.94], [s * 3.25, -1.74, 1.75], 0.78, colour, hair, 0.31, 8);
    if (!female) {
      // A long, divided moustache. Individual locks narrow towards the tips.
      for (let k = 0; k < (full ? 4 : 1); k++) {
        const off = k * 0.085;
        g.rod(
          [s * 0.12, -2.13 + off, 4.38],
          [s * 1.57, -2.45 + off, 4.45],
          0.35,
          tint(colour, 1 + k * 0.09),
          hair,
          0.416,
        );
        g.rod(
          [s * 1.51, -2.45 + off, 4.45],
          [s * (3.78 - k * 0.18), -3.98 + off * 3.3, 3.2],
          0.423,
          tint(colour, 1 + k * 0.09),
          hair,
          0.064,
        );
      }
    } else {
      g.rod([s * 3.42, 1.88, 2.51], [s * 3.22, -4.71, 2.02], 0.52, colour, hair, 0.29);
      g.round(s * 3.71, -2.29, 0.64, 0.238, 0.611, 0.294, brass, gilt, 6, 4);
    }
  }
  if (!female) {
    g.sculpt(
      [
        [-5.48, 1.15, 1.34, 0, 2.01, 0.69],
        [-4.88, 2.44, 2.92, 0, 1.43],
        [-4.09, 3, 3.97, 0, 0.42, 1.1],
        [-2.04, 3.53, 3.82, 0, -0.13, 1.21],
        [-0.82, 3.46, 2.93, 0, -0.12, 1.03],
      ],
      colour,
      hair,
      sides,
      (p, a, k) => {
        p[1] -= Math.max(0, Math.sin(a)) * Math.min(k * 0.37, 1.34);
        fold(p, a, k);
      },
    );
    if (full)
      for (let j = 0; j < 19; j++) {
        const a = 0.22 + j * 0.146;
        g.rod(
          [Math.cos(a) * 3.13, -2.54 - 0.74 * Math.sin(a), Math.sin(a) * 3.88],
          [Math.cos(a) * 2.08, -4.54 - Math.abs(Math.sin(a)) * 1.04, Math.sin(a) * 2.72 + 1.28],
          0.39,
          tint(colour, 0.86 + (0.35 * ((j * 4) % 9)) / 8),
          hair,
          0.07,
        );
      }
  } else {
    for (let j = 0; j < 9; j++)
      g.round(
        0.91 * Math.sin(j * 2.9),
        -1.29 - j * 1.82,
        -4.61 - j * 0.21,
        1.7 - j * 0.083,
        1.73,
        1.57,
        tint(colour, 0.89 + 0.22 * (j % 2)),
        hair,
        8,
        4,
      );
  }
  g.round(0, -2.97, 4.18, 1.09, 0.267, 0.219, female ? 0x91452d : 0x935339, skin);
  g.rod([-1.1, -2.84, 4.39], [1.1, -2.84, 4.39], 0.069, 0x562515, skin);
  // Felt cap or fez with cord and tassel. Stitchwork sits on the crown.
  g.at(pose(0, 2.07, -0.29, 0, -0.081, female ? 0.128 : -0.079), () => {
    if (foe) {
      g.sculpt(
        [
          [0, 4.3, 4.87, 0, 0, 0.8],
          [0.39, 4.43, 5.07],
          [4.68, 3.49, 4.1, 0, 0, 1.12],
          [5.12, 3.24, 3.72],
        ],
        crimson,
        cloth,
        sides,
      );
      g.rod([0, 5.3, 0], [2.83, 5.6, -2.89], 0.248, blue, cloth, 0.37);
      g.rod([2.83, 5.6, -2.9], [4.07, 0.37, -3.11], 0.427, blue, cloth, 0.83);
      if (c === 'chief')
        g.sculpt(
          [
            [0.21, 4.51, 5.15],
            [0.96, 4.42, 5.12],
          ],
          silk,
          gilt,
          sides,
        );
    } else {
      g.sculpt(
        [
          [-0.15, 4.04, 4.87, 0, 0, 0.63],
          [0.17, 4.42, 5.12],
          [2.56, 4.48, 5.04, 0, 0, 1.15],
          [3.11, 4.18, 4.75],
        ],
        0x211c1b,
        cloth,
        sides,
      );
      g.sculpt(
        [
          [2.92, 4.27, 4.82],
          [3.25, 4.11, 4.67],
          [3.42, 2.93, 3.11],
        ],
        crimson,
        cloth,
        sides,
      );
      if (full) {
        for (const r of [2.85, 3.29])
          for (let j = 0; j < 12; j++) {
            const a = 0.55 + j * 0.18,
              b = a + 0.18;
            g.rod(
              [Math.cos(a) * r, 3.423, Math.sin(a) * r],
              [Math.cos(b) * r, 3.423, Math.sin(b) * r],
              0.089,
              silk,
              gilt,
            );
          }
        g.block(0.53, 3.46, 0.37, 1.87, 0.11, 0.283, silk, gilt);
        g.block(0.53, 3.46, 0.42, 0.29, 0.11, 2.1, silk, gilt);
      }
    }
  });
}

export function coat(g: Carve, c: Coat, full: boolean) {
  const color = colorsByCoat[c],
    foe = !friend(c),
    sides = full ? 24 : 10;
  g.sculpt(
    [
      [-7.81, 4.53, 3.18, 0, 0.18, 0.86],
      [-5.03, 7.83, 4.99],
      [-3.19, 8.29, 5.96],
      [0.69, 8.15, 5.24],
    ],
    foe ? 0x293140 : blue,
    cloth,
    full ? 15 : 9,
    fold,
  );
  const belt = foe ? 0x912623 : 0x662e22;
  // Fitted, open-front waistcoat over a pin-tucked linen shirt.
  g.sculpt(
    [
      [-2.11, 8.24, 5.52, 0, 0, 0.81],
      [-1.81, 8.21, 5.68],
      [-1.05, 7.6, 5.24],
      [3.8, 6.52, 4.65],
      [7.6, 7.06, 4.79],
      [12.4, 8.37, 5.21, 0, 0.35],
      [15.27, 9, 5.54, 0, 0.46, 1.08],
      [18.19, 9.26, 5.08],
      [20.06, 9, 4.64],
      [21.38, 6.35, 3.69],
      [22.13, 3.03, 3.22],
    ],
    color,
    cloth,
    sides,
    (p, a, k) => {
      const f = 1 + 0.024 * Math.sin(a * 8 + k * 0.66) + 0.015 * Math.sin(a * 12 - k);
      p[2] *= f;
      if (p[2] > 0) p[1] -= 0.33 * Math.sin(a);
    },
  );
  g.sculpt(
    [
      [19.8, 3.41, 3.08],
      [22.89, 2.76, 2.48, 0, 0.48],
      [26.87, 2.49, 2.53, 0, 1.03],
    ],
    skinTone(c),
    skin,
    12,
  );
  g.sculpt(
    [
      [20.77, 4.05, 4.16],
      [21.57, 4.13, 4.12, 0, 0.03],
      [23.42, 3.37, 3.35, 0, 0.39],
    ],
    foe ? crimson : ivory,
    cloth,
    sides,
    fold,
  );
  const shirt = foe ? 0x192d44 : ivory;
  const seams = [
    [3.87, 1.05, 4.97],
    [9, 1.56, 5.44],
    [14.82, 2.78, 6.08],
    [18.21, 3.21, 5.17],
    [20.21, 3.71, 4.31],
    [22.08, 2.91, 3.63],
  ];
  for (let k = 1; k < seams.length; k++) {
    const [y0, w0, z0] = seams[k - 1],
      [y, w, z] = seams[k];
    for (const s of pair) {
      const a: V = [s * w0, y0, z0],
        b: V = [s * w, y, z];
      g.face([0, y0, z0 + 0.42], a, b, [0, y, z + 0.42], tint(shirt, s < 0 ? 1 : 0.91), cloth, [
        s * 0.26,
        0.1,
        1,
      ]);
      g.rod(a, b, 0.279, foe ? brass : silk, gilt);
      if (full) {
        g.rod([s * (w0 + 0.64), y0, z0 - 0.13], [s * (w + 0.64), y, z - 0.13], 0.108, brass, gilt);
        g.rod([s * w0 * 0.53, y0, z0 + 0.29], [s * w * 0.53, y, z + 0.29], 0.116, tint(shirt, 0.75), cloth);
      }
    }
  }
  g.sculpt(
    [
      [-2.47, 8.61, 6.02, 0, 0, 0.76],
      [-1.61, 8.91, 6.11],
      [1.1, 8.63, 6.05, 0, 0, 0.84],
      [2.03, 8.34, 5.97],
      [3.09, 8.01, 5.81, 0, 0, 0.76],
      [4.59, 7.54, 5.54],
      [4.86, 7.26, 5.22],
    ],
    belt,
    cloth,
    sides,
    (p, a, k) => {
      p[1] += 0.5 * Math.sin(2 * a + k * 0.66);
    },
  );
  g.sculpt(
    [
      [-0.59, 8.95, 6.3],
      [2.42, 8.46, 6.25],
    ],
    leather,
    hide,
    sides,
  );
  g.block(0, 0.92, 6.39, 3.18, 2.38, 0.42, brass, gilt, 0.28);
  g.block(0, 0.92, 6.64, 2.44, 1.68, 0.26, 0x52301a, hide, 0.11);
  g.rod([-1, 0.91, 6.94], [1.52, 0.91, 6.94], 0.17, silk, gilt);
  for (const s of pair) {
    if (full) {
      // Front braid, closely spaced brass eyes and toggles.
      for (let j = 0; j < 7; j++) {
        const y = 6.18 + j * 1.85,
          x = 1.73 + j * 0.39,
          z = 5.06 + 0.72 * Math.sin(j * 0.44);
        const r = j / 7;
        g.rod([s * x, y, z], [s * (5.61 + 1.9 * r), y + 0.72, 3.67], 0.154, silk, gilt);
        g.round(s * x, y, z + 0.114, 0.307, 0.321, 0.237, brass, gilt, 7, 4);
        g.rod(
          [s * (x + 0.24), y - 0.32, z - 0.05],
          [s * (4.83 + 2.15 * r), y + 0.06, 3.81],
          0.092,
          0xa76726,
          gilt,
        );
      }
      for (let k = 0; k < 5; k++) {
        const a = 0.36 + k * 0.174;
        g.rod(
          [s * 8.7 * Math.sin(a), -0.38, 6.49 * Math.cos(a)],
          [s * 8.57 * Math.sin(a), 1.88, 6.58 * Math.cos(a)],
          0.312,
          brass,
          gilt,
          0.363,
        );
      }
      g.rod(
        [s * 6.19, 20.59, -2.85],
        [s * 6.46, 20.59, 3.04],
        0.37,
        foe ? brass : 0x71351e,
        foe ? gilt : hide,
      );
    }
    g.at(pose(s * 8.08, -0.84, 2.11, s * 1.06, 0, -0.22 * s), () => {
      g.block(0, 0, 0, 4.79, 4.84, 2.98, 0x4a2819, hide, 0.61);
      g.block(0, 0.81, 1.12, 4.98, 2.43, 1.32, 0x764027, hide, 0.44);
      g.round(0, 0.17, 1.89, 0.41, 0.43, 0.31, brass, gilt, 6, 4);
    });
  }
  if (foe) {
    for (const s of pair)
      g.timber([6.31, 20.26, s * 3.93], [-5.92, 0.64, s * 6.07], 2, 0.56, 0xbfa584, cloth);
    g.block(1.41, 11.38, -6.27, 11.04, 11.48, 4.06, 0x56341e, hide, 1.31);
    g.rod([-5.4, 16.4, -8.44], [7.54, 16.4, -8.44], 2.03, 0x968069, cloth);
    for (const s of pair) g.block(1.56 + s * 3.72, 12, -8.58, 0.98, 12.44, 0.63, leather, hide);
  } else {
    for (const s of pair) g.rod([s * 5.28, 20.27, -3.99], [s * 1.56, 4.41, -5.01], 0.29, brass, gilt);
    // Sheathed yataghan with a horn hilt tucked into the sash.
    g.rod([6.16, 1.44, 5.29], [10.37, -14.81, -5.32], 1.27, 0x552b1e, hide, 0.67);
    g.rod([5.38, 6.62, 7.43], [6.1, 1.41, 5.38], 0.83, 0xb5976d, hide, 0.72);
    g.rod([5.96, 2.07, 5.5], [6.41, 0.76, 4.93], 1.5, brass, gilt, 1.46);
  }
}
export const skinTone = (c: Coat) => (lady(c) ? 0xca8c65 : complexion);
export function cloak(g: Carve, c: Coat) {
  const color = c === 'vuk' ? 0x701c18 : tint(colorsByCoat[c], 0.7);
  const p = (i: number, k: number): V => {
    const x = i / 10 - 1,
      f = k / 12;
    return [
      x * (7.96 + f * 4.87) + Math.sin(f * 4.2),
      -f * (26.71 + 3.52 * x) + 0.34 * Math.sin(17 * x) * f,
      -(1.27 + 3.7 * f) - 1.48 * Math.cos(x * 11 + f) - 0.68 * Math.sin(19 * x - f * 3) + x * x * 2.72,
    ];
  };
  for (let i = 0; i < 20; i++)
    for (let k = 0; k < 12; k++) {
      g.face(
        p(i, k),
        p(i, k + 1),
        p(i + 1, k + 1),
        p(i + 1, k),
        tint(color, 0.81 + 0.18 * Math.sin(i * 1.08) + 0.12 * Math.cos(k * 0.3)),
        flag,
      );
      if (k === 11 || k === 10) {
        const y = k + (k === 10 ? 0.72 : 0.63);
        g.face(p(i, y), p(i, y + 0.131), p(i + 1, y + 0.131), p(i + 1, y), 0x9b6d3f, flag);
      }
    }
}
export function weapon(g: Carve, gun: number) {
  if (!gun) {
    g.rod([0, -4.1, 0], [0, 4.16, 0], 0.811, 0x503321, hide, 0.86, 9);
    for (let j = 0; j < 7; j++) g.cone(0, -3.68 + j * 1.04, 0, 0.878, 0.192, 0.904, brass, gilt);
    g.rod([0, 3.59, -3.41], [0, 3.59, 3.27], 0.72, brass, gilt, 0.54, 9);
    g.round(0, -4.43, 0, 1.14, 1.28, 1.1, brass, gilt, 8);
    g.rod([0, 3.53, 3.11], [0, -2.87, 2.46], 0.291, brass, gilt, 0.238);
    g.rod([0, -2.86, 2.45], [0, -4.2, 0.11], 0.282, brass, gilt);
    g.edge(0, 3.93, 0, 34.65, 1.28, 5.56, 0xc2cbd3);
    g.rod([0.39, 4, 0.26], [0.42, 20, 0.82], 0.223, 0x554b47, metal, 0.09);
  } else {
    const l = gun === 1 ? 15.76 : 41.02;
    g.rod([0, -3.77, -2.76], [0, 1, 3.66], 1.02, leather, wood, 0.93);
    g.rod([0, 1, 0], [0, 1, l * 0.68], 1.33, 0x794123, wood, 0.92);
    if (gun === 2) {
      g.rod([0, -0.84, -13.17], [0, 1, 0], 2.12, leather, wood, 1.08);
      g.block(0, -0.81, -13.21, 2.85, 5.51, 0.92, iron, metal, 0.28);
    }
    g.rod([0, 2.1, -1], [0, 2.1, l], 0.922, 0x605d5c, metal, 0.704, 9);
    g.rod([0, 2.1, l - 3], [0, 2.1, l - 2.36], 0.88, brass, gilt);
    g.block(0, 3.09, 0.45, 1.18, 1.68, 2.61, brass, gilt, 0.277);
    for (let j = 0; j < 4; j++)
      g.rod([0, 1.63, j * l * 0.192], [0, 1.63, j * l * 0.192 + 0.62], 1.49, brass, gilt);
  }
}
