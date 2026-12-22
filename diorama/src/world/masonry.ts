import { Carve, turn, tint, stone, wood, metal, gilt, lit, cloth, tile, pose, type V } from './carve.ts';
import { Hearths, rim, iron, brass, pine, barrel, lantern, colors, crate } from './forge.ts';
type Dice = () => number;
export const limestone = 0xbeb39b,
  slate = 0x505f68,
  roofTile = 0xb64824;
export function wall(
  g: Carve,
  r: Dice,
  w: number,
  h: number,
  rows: number,
  d: number,
  c = limestone,
  b = 0.94,
) {
  const step = h / rows;
  const columns = Math.max(2, Math.round(w / (step * 2.08)));
  g.block(0, h * 0.5, 0, w - 0.4, h - 0.7, d - 1.7, tint(c, 0.49), stone);
  for (let j = 0; j < rows; j++) {
    let a = -w * 0.5;
    for (let i = 0; i < columns + (j % 2); i++) {
      const z =
        i === columns - 1 + (j % 2)
          ? w * 0.5
          : w * ((i + 1 - (j % 2) * 0.5 + r() * 0.27 - 0.14) / columns - 0.5);
      g.block(
        0.5 * (a + z),
        step * (j + 0.5),
        r() * 0.56,
        z - a - 0.29,
        step - 0.32,
        d + r() * 0.78,
        tint(c, 0.76 + r() * 0.35),
        stone,
        b,
      );
      a = z;
    }
  }
}
export function ruin(g: Carve, r: Dice) {
  wall(g, r, 57, 22, 3, 15, 0xa69883);
  g.atPoint(-19, 21, 0, 0, () => wall(g, r, 19, 17, 2, 15, 0x988d80));
  g.atPoint(15, 21, 0, 0, () => wall(g, r, 27, 8, 1, 15));
  g.atPoint(-22, 0, 13, turn * 0.25, () => wall(g, r, 22, 16, 2, 12));
  for (let i = 0; i < 6; i++) {
    g.at(pose(r() * 29 - 9, 2, 11 + r() * 15, r() * 2, r() * 0.41, -r() * 0.31), () =>
      g.block(0, 0, 0, 8 + r() * 7, 6, 8, tint(limestone, 0.64 + r() * 0.32), stone, 1.3),
    );
  }
}
export function gate(g: Carve, r: Dice, w: number, h: number, d: number) {
  const k = w * 0.5;
  for (const i of [-1, 1]) {
    g.atPoint(i * (k + 5), 0, 0, 0, () => wall(g, r, 12, h, 6, d, limestone));
    g.block(i * (k + 5), h - 1, 0, 16, 5, d + 4, 0xbeac8d, stone, 0.8);
  }
  for (let j = 0; j < 13; j++) {
    const a = ((j + 0.5) * Math.PI) / 13;
    g.at(pose(0, h, 0, 0, 0, a), () =>
      g.block(
        k + 5,
        0,
        0,
        j === 6 ? 17 : 12,
        ((k + 4.4) * Math.PI) / 13 - 0.23,
        d + (j === 6 ? 4 : 1),
        tint(limestone, 0.81 + r() * 0.3),
        stone,
        0.85,
      ),
    );
  }
}
export function door(g: Carve, f: Hearths, open = false) {
  g.block(0, 17, 0, 18, 34, 1.5, 0x281923);
  for (let i = -2; i <= 2; i++) {
    g.block(
      i * 3.37,
      16.4,
      1.1,
      3.19,
      32,
      1.3,
      open ? 0xff9031 : tint(0x754328, 0.89 + ((i + 2) % 3) * 0.12),
      open ? lit : wood,
      0.34,
    );
  }
  for (const s of [-1, 1]) {
    g.block(s * 10.1, 17, 1, 3.6, 34, 4, rim, wood, 0.61);
    g.block(0, 17 + s * 10, 2.1, 17.7, 2.14, 1, iron, metal, 0.32);
    g.block(0, 18 + s * 3, 1.84, 17, 1.61, 0.4, pine, wood);
  }
  g.oval(5, 16, 3, 1.2, 1.6, 1.2, brass, gilt, 6);
  g.block(0, 35, 1, 25, 4.6, 5, 0x796859, stone, 0.71);
  for (let j = 0; j < 2; j++) g.block(0, -j * 2.5, 3 + j * 6, 28 + 2 * j, 4, 8, 0xac9c84, stone, 0.82);
  if (open) f.at(g, 0, 16, 6, 'window');
}
export function windowPane(g: Carve, f: Hearths, light: boolean, shutters = false) {
  g.block(0, 0, 0, 13, 17, 1.95, rim, wood, 0.55);
  g.block(0, 0, 1.08, 10.4, 14.2, 0.91, light ? 0xffa037 : 0x282734, light ? lit : stone);
  if (light) f.at(g, 0, 0, 4.4, 'window');
  g.block(0, 0, 1.97, 1.38, 14, 0.8, rim, wood);
  g.block(0, 1, 1.97, 11, 1.12, 0.8, rim, wood);
  g.block(0, -9, 1, 17.6, 2.3, 4.8, 0xb3a48b, stone, 0.34);
  if (shutters)
    for (const side of [-1, 1]) {
      g.block(side * 9.5, 0, 0.81, 5.5, 16, 1.4, 0x335347, wood, 0.54);
      for (let j = 0; j < 2; j++) g.block(side * 9.5, -5 + j * 9, 1.6, 5.8, 1, 0.5, iron, metal);
    }
}

export function roof(
  g: Carve,
  r: Dice,
  w: number,
  d: number,
  h: number,
  base: number,
  c = roofTile,
  detail = 1,
) {
  const slope = Math.atan2(h, d * 0.5),
    span = Math.hypot(h, 0.5 * d);
  for (const s of [-1, 1]) {
    g.at(pose(0, base + h * 0.5, d * 0.25 * s, 0, s * slope), () => {
      g.block(0, 0, 0, w, 4.5, span + 3, rim, wood, 1.4);
      for (const i of [-1, 1]) g.block(i * (w * 0.5 - 1.6), 0, 0, 4.4, 6, span + 4, pine, wood, 0.81);
      g.block(0, 0.7, s * span * 0.5, w + 3, 4.4, 3.4, rim, wood, 0.66);
      const rows = detail ? Math.max(4, Math.round(span / 10)) : 4;
      const n = detail ? Math.round(w / 9.1) : 1;
      const dy = span / rows,
        dx = w / n;
      for (let j = 0; j < rows; j++) {
        const z = -s * (span * 0.5 - (j + 0.5) * dy);
        for (let i = 0; i < n; i++) {
          g.at(pose(-w * 0.5 + dx * (i + 0.5), 2.87, z, 0, s * 0.129), () => {
            const color = tint(c, 0.73 + r() * 0.42);
            g.block(0, 0, 0, dx - 0.23, 2.04, dy + 1.49, color, tile, detail ? 0.54 : 0);
            if (detail && c === roofTile)
              g.rod(
                [dx * 0.47, 0.73, -dy * 0.51],
                [dx * 0.47, 0.73, dy * 0.51],
                1.29,
                tint(color, 1.13),
                tile,
                1.37,
                5,
              );
          });
        }
      }
    });
  }
  for (let j = 0; j < 8; j++)
    g.rod(
      [-w * 0.51 + (j * w) / 8, base + h + 3.43, 0],
      [-w * 0.51 + ((j + 1) * w) / 8, base + h + 3.43, 0],
      3.96,
      tint(c, 1.09 + r() * 0.12),
      tile,
      3.36,
    );
}
export function cottage(g: Carve, f: Hearths, r: Dice, tileColor = roofTile, detail = 1) {
  const w = 80,
    d = 57,
    h = 45;
  g.block(0, h / 2 - 5, 0, w, h + 9, d, 0xab9e89, stone, 2);
  for (let j = 0; j < 4; j++) {
    const size = j % 2 ? d : w;
    g.at(pose(0, 0, 0, j * turn * 0.25), () =>
      g.atPoint(0, -4, (j % 2 ? w : d) / 2 - 1.27, 0, () => {
        if (detail) wall(g, r, size, 49, 7, 4, limestone, 0.73);
        else g.block(0, 12, 0, size, 13, 5.5, 0x928778, stone, 1);
        g.block(0, 47, 0, size + 1, 4, 5.7, rim, wood, 0.62);
        if (j % 2) {
          const edge = d * 0.5;
          g.tri([-edge, 47, 1], [edge, 47, 1], [0, 75, 1], 0x9b856c, stone);
          if (detail) {
            g.block(0, 56, 1, 3, 15, 3, pine, wood);
            for (let i = 0; i < 4; i++) g.block(0, 49.7 + i * 5.2, 1, 45 - i * 10, 5, 1.3, 0x875031, wood);
          }
          g.atPoint(0, 28, 2, 0, () => windowPane(g, f, r() > 0.25, detail === 1));
        } else if (!j) {
          g.atPoint(0, 5, 2.3, 0, () => door(g, f));
          for (const side of [-1, 1]) g.atPoint(side * 25, 28, 2, 0, () => windowPane(g, f, true));
          if (detail) {
            g.at(pose(0, 44, 8, 0, 0.24), () => g.block(0, 0, 0, 36, 3.5, 17, pine, wood, 0.72));
            for (const side of [-1, 1]) g.block(side * 15, 22, 13, 2.56, 42, 2.56, rim, wood);
            lantern(g, -13, 31, 8.8, f, 0.76);
          }
        }
      }),
    );
  }
  roof(g, r, 96, 75, 34, 44, tileColor, detail);
  g.atPoint(24, 56, -8, 0, () => {
    if (detail) wall(g, r, 11, 39, 6, 11, 0xb7a28d, 0.57);
    else g.block(0, 19, 0, 11, 38, 11, 0xaa927f, stone, 0.61);
    g.block(0, 39, 0, 14, 3.4, 14, 0x856c61, stone, 0.93);
    g.block(0, 41, 0, 8, 1, 8, 0x443431);
    f.at(g, 0, 40, 0, 'smoke', 0.71);
  });
  if (detail) {
    g.atPoint(-34, 0, 40, 0.41, () => barrel(g, 18));
    g.atPoint(32, 0, 36, 0.14, () => crate(g, 12));
    g.block(0, 0, 50, 32, 3.6, 9, 0xb2a693, stone, 0.97);
    g.block(0, -1, 58, 39, 3.6, 9, 0xa69785, stone, 1);
  }
}

export function keep(g: Carve, f: Hearths, r: Dice, spire = false, detailed = true) {
  const n = 14,
    rad = 37,
    c = 0xa49a88;
  g.cone(0, -9, 0, rad + 3, 99, rad - 4, 0x685950, stone, n);
  const course = (y: number, a: number, h: number, radius: number, d: number, c: number) => {
    g.at(pose(0, 0, 0, a), () => g.block(0, y, radius, (turn * radius) / n - 1, h - 0.33, d, c, stone, 1.15));
  };
  for (let j = 0; j < 11; j++) {
    for (let i = 0; i < n; i++) {
      const a = (turn * (i + (j % 2) * 0.5)) / n;
      if (!detailed && j % 2) continue;
      course(j * 9 + 2.5, a, detailed ? 9 : 17.7, 38 - j * 0.51, 9, tint(c, 0.76 + r() * 0.36));
    }
  }
  g.cone(0, -5, 0, 45, 13, 43, 0x857768, stone, 14);
  for (const y of [44, 82]) g.cone(0, y, 0, 42 - y * 0.03, 4, 42 - y * 0.03, 0xafa28a, stone, n);
  g.atPoint(0, 1, 42, 0, () => door(g, f, true));
  for (let j = 0; j < 8; j++) {
    g.at(pose(0, 0, 0, (j * turn) / 8), () =>
      g.atPoint(0, 64, 37.6, 0, () => {
        if (j % 2 === 0) windowPane(g, f, true);
        else g.block(0, 0, 0, 4, 16, 4, 0x35272a);
      }),
    );
  }
  g.cone(0, 88, 0, 39, 8, 43, 0xa79984, stone, n);
  g.cone(0, 96, 0, 42, 3, 42, 0x6b5548, wood, n);
  if (!spire) {
    for (let i = 0; i < n; i++) course(104, (i * turn) / n, 15, 37, 10, tint(limestone, 0.78 + r() * 0.32));
    g.atPoint(-8, 98, 0, 0.16, () => colors(g, 64));
  } else {
    for (let i = 0; i < 6; i++)
      g.cone(
        0,
        96 + i * 9,
        0,
        48 - i * 7.42,
        11,
        39.5 - i * 7.42,
        tint(0x803225, 0.86 + r() * 0.29),
        tile,
        n,
      );
    g.cone(0, 146, 0, 4, 12, 0, brass, gilt);
  }
}

export function tent(g: Carve, f: Hearths) {
  const l: V = [-40, 0, 33],
    r: V = [40, 0, 33],
    a: V = [0, 48, 33];
  for (const i of [-1, 1]) {
    const b = i > 0 ? r : l;
    g.face(b, [b[0], 0, -33], [0, 48, -33], a, i > 0 ? 0xbaa576 : 0xddd1ab, cloth, [0.79 * i, 0.6, 0]);
    g.tri([i * 13, 0, 33], b, a, 0xcab38d, cloth, [0, 0, 1]);
    g.rod([0, 47, i * 33], [0, 0, i * 33], 1.42, rim);
    for (const s of [-1, 1]) g.rod([i * 22, 24, s * 32], [i * 47, 0, s * 38], 0.6, 0x917555);
  }
  g.tri([-40, 0, -33], [0, 48, -33], [40, 0, -33], 0x9c775a, cloth);
  g.rod([0, 48, -38], [0, 48, 38], 2.3, rim);
  lantern(g, -12, 11, 38, f, 0.88);
  g.atPoint(20, 1, 39, -0.14, () => crate(g));
}
