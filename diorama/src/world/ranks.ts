// Smaller silhouettes for the battlefield camera. Keep all joint pivots
// and the uniform colours, dropping sub-pixel laces and rolled fabric.
import { type Carve, cloth, hide, gilt, hair, metal, skin, wood } from './carve.ts';
import {
  leather,
  ivory,
  silk,
  fold,
  crimson,
  friend,
  skinTone,
  type Coat,
  colorsByCoat,
} from './wardrobe.ts';
import { brass, iron } from './forge.ts';
export function head(g: Carve, c: Coat) {
  const ally = friend(c),
    beard = c === 'chief' || c === 'novak' ? 0x655649 : 0x2d201d;
  g.sculpt(
    [
      [-4.47, 1.86, 2.53, 0, 1.3, 0.8],
      [-1.54, 3.71, 4.16],
      [0.27, 3.64, 4.21, 0, 0.02, 0.89],
      [2.7, 3.44, 4.12],
    ],
    skinTone(c),
    skin,
    8,
  );
  g.sculpt(
    [
      [-3.67, 2.89, 3.09, 0, -1.18],
      [-0.7, 3.83, 3.66, 0, -1.48],
      [3.29, 3.77, 3.73, 0, -1.18],
    ],
    beard,
    hair,
    7,
  );
  g.sculpt(
    [
      [-5.91, 1.38, 2.13, 0, 2.15],
      [-4.14, 3.07, 3.98, 0, 0.39],
      [-1.84, 3.69, 3.31, 0, 0.28],
    ],
    beard,
    hair,
    7,
    fold,
  );
  g.cone(0, -2.13, 4.21, 0.79, 2.57, 0.29, skinTone(c), skin, 5);
  for (const s of [-1, 1]) {
    g.rod([s * 0.28, 0.32, 4.12], [s * 3.09, 0.58, 2.59], 0.312, beard, hair, 0.42, 4);
    g.rod([0, -2.23, 4.61], [s * 3.66, -3.91, 3.2], 0.57, beard, hair, 0.22, 4);
  }
  if (!ally) {
    g.sculpt(
      [
        [1.73, 4.42, 5.21],
        [2.96, 4.33, 5.01, 0, 0, 1.16],
        [6.78, 3.55, 4.2, 0, -0.49],
      ],
      crimson,
      cloth,
      9,
    );
    g.rod([1.36, 6.74, -1.83], [4.46, 2.27, -2.97], 0.38, 0x18233a, cloth, 0.82, 4);
    if (c === 'chief') g.cone(0, 2.14, 0, 4.99, 0.96, 4.89, silk, gilt, 9, 0);
  } else {
    g.sculpt(
      [
        [1.84, 4.39, 5.02],
        [5.32, 4.44, 5.03],
      ],
      0x24181c,
      cloth,
      9,
    );
    g.sculpt(
      [
        [5.21, 4.38, 4.96],
        [5.66, 4.05, 4.75],
      ],
      crimson,
      cloth,
      9,
    );
  }
}
export function tunic(g: Carve, c: Coat) {
  const ally = friend(c),
    tone = colorsByCoat[c];
  g.sculpt(
    [
      [-5.8, 8.39, 5.47, 0, 0, 0.78],
      [4, 6.91, 5.02],
      [14.9, 9.07, 5.71, 0, 0.29, 1.1],
      [19, 9.31, 5.08],
      [22, 4, 3.81],
    ],
    tone,
    cloth,
    9,
    fold,
  );
  g.sculpt(
    [
      [20.2, 4.11, 4.13],
      [23.97, 3.39, 3.32],
      [26, 2.8, 2.74, 0, 1.07],
    ],
    ally ? ivory : crimson,
    cloth,
    7,
  );
  g.sculpt(
    [
      [-2.52, 8.69, 6.37, 0, 0, 0.79],
      [1.2, 8.43, 6.18],
      [4.39, 7.52, 5.62],
    ],
    ally ? 0x623321 : crimson,
    cloth,
    9,
  );
  g.block(0, 0.72, 6.17, 3.61, 2.41, 0.69, brass, gilt);
  for (const s of [-1, 1]) {
    g.rod([s * 3.71, 20.81, 4], [s * 2.39, 13.16, 6.2], 0.41, brass, gilt, 0.34, 4);
    g.rod([s * 2.39, 13.16, 6.2], [s * 0.61, 4.11, 5.13], 0.31, brass, gilt, 0.24, 4);
    g.block(s * 8.02, 0.23, 1.42, 3.46, 4.72, 3.43, leather, hide);
    if (!ally) g.timber([6.31, 20.26, s * 3.93], [-5.92, 0.64, s * 6.07], 2.13, 0.59, 0xbfa584, cloth);
  }
  if (!ally) {
    g.block(1.26, 11.11, -6.94, 11.11, 11.9, 4.72, 0x623b21, hide, 0.93);
    g.rod([-5.29, 17, -8.41], [7.62, 17, -8.41], 2.06, 0x967e69, cloth, 1.96, 6);
    for (const s of [-1, 1]) g.block(1.26 + s * 3.73, 12, -9.2, 1.23, 12.4, 0.86, leather, hide);
  }
}
export function leg(g: Carve, pants: number) {
  g.sculpt(
    [
      [-0.53, 3.03, 3.06],
      [-0.453, 4.22, 4.21],
      [-0.391, 3.69, 3.61, 0, 0, 0.82],
      [-0.12, 4.74, 4.78],
      [0.57, 4.06, 4.14],
    ],
    pants,
    cloth,
    7,
    fold,
  );
}
export function shin(g: Carve, ally: boolean) {
  g.sculpt(
    [
      [-0.49, 1.88, 2.15],
      [-0.32, 2.01, 2.03],
      [0.12, 2.89, 3.15, 0, -0.44],
      [0.537, 2.62, 2.91],
    ],
    ally ? 0xb1a391 : 0x493125,
    ally ? cloth : hide,
    7,
  );
  g.cone(0, 0.32, -0.28, 3.22, 0.11, 3.26, leather, hide, 7, 0);
}
export function shoe(g: Carve) {
  g.sculpt(
    [
      [-2.74, 2.18, 4.66, 0, 2.06, 0.73],
      [-1.36, 2.31, 4.52, 0, 2.11],
      [0.81, 1.81, 2.22],
    ],
    leather,
    hide,
    7,
  );
}
export function arm(g: Carve, sleeve: number) {
  g.sculpt(
    [
      [-0.58, 1.89, 2.18],
      [-0.29, 2.61, 2.49],
      [0.51, 3.4, 3.6],
      [0.731, 2.1, 2.19],
    ],
    sleeve,
    cloth,
    7,
  );
  g.cone(0, 0.36, 0, 3.59, 0.063, 3.62, brass, gilt, 7, 0);
}
export function cuff(g: Carve, sleeve: number) {
  g.sculpt(
    [
      [-0.27, 1.91, 1.92],
      [0.27, 2.68, 2.53],
      [0.56, 2.39, 2.47],
    ],
    sleeve,
    cloth,
    7,
  );
  g.cone(0, -0.47, 0, 1.91, 0.36, 2.44, leather, hide, 7);
  g.cone(0, -0.21, 0, 2.48, 0.08, 2.5, brass, gilt, 7, 0);
}
export function weapon(g: Carve, type: number) {
  if (!type) {
    g.cone(0, -4.32, 0, 1, 8.43, 0.72, leather, hide, 5);
    g.rod([0, 3.41, -3.44], [0, 3.51, 3.2], 0.79, brass, gilt, 0.59, 5);
    g.edge(0, 3.91, 0, 34.7, 1.38, 5.47, 0xd5dde1);
  } else {
    const l = type === 1 ? 15.7 : 41;
    g.rod([0, -3.21, -3.2], [0, 1.3, 3.66], 1.14, leather, wood, 1, 5);
    g.rod([0, 0.41, type === 2 ? -14 : 0], [0, 1, l * 0.67], 1.83, 0x8f4623, wood, 1.02, 5);
    g.rod([0, 2.12, -1], [0, 2.12, l], 1.08, iron, metal, 0.91, 6);
    g.block(0, 3.04, 1, 1.61, 1.92, 2.56, brass, gilt);
  }
}
