import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { random, clamp, mix } from './carve.ts';

// Seamless multi-octave noise. Baked once and shared by rock, wood, water and sky.
export function noise() {
  const rnd = random(701);
  const n = 256,
    bytes = new Uint8Array(n * n * 4);
  const field = (s: number) => {
    const grid = Float32Array.from({ length: s * s }, () => rnd() - 0.5);
    return (x: number, y: number) => {
      x = (x * s) / n;
      y = (y * s) / n;
      const i = x | 0,
        j = y | 0,
        a = (i + 1) % s,
        b = (j + 1) % s;
      let u = x - i,
        v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      return mix(mix(grid[i + j * s], grid[a + j * s], u), mix(grid[i + b * s], grid[a + b * s], u), v);
    };
  };
  const fields = [5, 11, 23, 58, 93, 188].map(field);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      let [a, b, c, d, e, f] = fields.map((sample) => sample(x, y));
      bytes[i] = 255 * clamp(0.5 + 0.48 * a + 0.31 * b + 0.26 * c + 0.24 * d + 0.22 * e + 0.09 * f);
      bytes[i + 1] = 255 * clamp(0.5 + 0.56 * e + 0.34 * c + 0.25 * d + 0.16 * f);
      bytes[i + 2] = 255 * clamp(0.5 + 0.6 * b + 0.35 * a + 0.25 * f);
      bytes[i + 3] = 255;
    }
  const data = new DataTexture(bytes, n, n);
  data.generateMipmaps = true;
  data.wrapS = data.wrapT = RepeatWrapping;
  data.magFilter = LinearFilter;
  data.minFilter = LinearMipmapLinearFilter;
  data.needsUpdate = true;
  return data;
}
