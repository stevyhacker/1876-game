import { Carve, clamp, stone, pose, tint, type V } from './carve.ts';

type Dice = () => number;
// Limestone flagging with a fine silt line, chipped corners and mineral fissures.
export function flags(
  g: Carve,
  r: Dice,
  w: number,
  d: number,
  c: number,
  elevation: (u: number, v: number) => number,
  size = 22,
  weather = true,
  omit?: (u: number, v: number) => boolean,
) {
  const count = Math.ceil(d / size),
    dz = d / count;
  for (let i = 0; i < count; i++) {
    const z = (i + 0.5) * dz - d / 2;
    let left = -w / 2;
    while (left < w / 2 - 1) {
      let right = left + size * (0.82 + r() * 0.93);
      if (w / 2 - right < size * 0.68) right = w / 2;
      const dx = right - left,
        x = left + dx * 0.5;
      left = right;
      if (omit?.(x, z)) continue;
      const y = elevation(x, z) - r() * 0.54;
      const long = (elevation(x + dx * 0.43, z) - elevation(x - dx * 0.43, z)) / (dx * 0.86);
      const grade = (elevation(x, z + dz * 0.41) - elevation(x, z - dz * 0.41)) / (dz * 0.82);
      const edge = Math.max((Math.abs(x) * 2) / w, (Math.abs(z) * 2) / d);
      const broken = weather && r() < Math.max(0, edge - 0.76) ** 1.71 * 1.33;
      const base = tint(c, 0.826 + r() * 0.267);
      g.at(
        pose(x, y + (broken ? -1.4 : 0), z, (r() - 0.5) * 0.017, -Math.atan(grade), Math.atan(long)),
        () => {
          g.block(0, -4.09, 0, dx - 0.37, 8.13, dz - 0.31, base, stone, 0.54 + r() * 0.91);
          if (r() < 0.137 && weather) {
            let a: V = [r() * dx * 0.61 - dx * 0.31, 0.053, -dz * 0.47];
            const n = 5 + Math.floor(r() * 5),
              k = r() - 0.5;
            for (let j = 1; j <= n; j++) {
              const end: V = [
                clamp(a[0] + k * 2.5 + r() * 3.61 - 1.8, -dx * 0.41, dx * 0.41),
                0.045,
                -dz * 0.47 + (dz * 0.94 * j) / n,
              ];
              const weight = 0.18 + r() * 0.38;
              g.face(
                a,
                end,
                [end[0] + weight, end[1], end[2]],
                [a[0] + weight, a[1], a[2]],
                tint(base, 0.47 + r() * 0.22),
                stone,
                [0, 1, 0],
              );
              a = end;
            }
          }
          if (weather && r() < 0.56) {
            const n = 1 + Math.floor(4 * r());
            for (let j = 0; j < n; j++) {
              const u = (r() - 0.5) * dx * 0.94,
                v = dz * (0.37 + r() * 0.11);
              const q = 0.24 + r() * 0.86;
              g.tri(
                [u - q, 0.11, v + q],
                [u + q, 0.11, v],
                [u + 0.21, 0.11, v - 0.91 * q],
                tint(base, 0.51 + r() * 0.41),
                stone,
                [0, 1, 0],
              );
            }
          }
        },
      );
    }
  }
}
export function rubble(g: Carve, r: Dice, count: number, l: number, w: number, scale = 1) {
  for (let j = 0; j < count; j++) {
    const d = (0.61 + 3.61 * r() ** 3) * scale,
      x = (r() - 0.5) * l,
      z = (r() - 0.5) * w;
    g.loft(
      x,
      z,
      [
        [-d * 0.21, d * 1.31, d],
        [d * 0.61, d * 0.83, d * 0.71, d * 0.42],
        [d, d * 0.47, d * 0.3],
      ],
      tint(0x867661, 0.57 + r() * 0.73),
      stone,
      5,
      r() * 6.28,
      2,
    );
  }
}
