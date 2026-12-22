import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { random, mix, clamp } from './carve.ts';

// Each tile is seamless in both directions. RG stores the local slope,
// B the albedo variation and A the wear mask. No external texture fetches.
const dimension = 512;
const mask = dimension - 1;
const area = dimension * dimension;
const smooth = (a: number) => a * a * (3 - 2 * a);
const index = (x: number, y: number) => (x & mask) + (y & mask) * dimension;

function tile(h: Float32Array, colour: Float32Array, wear: Float32Array, bump: number) {
  const image = new Uint8Array(area * 4);
  for (let i = 0; i < area; i++) {
    const x = i & mask,
      y = i >> 9;
    const dx = h[index(x - 1, y)] - h[index(x + 1, y)],
      dy = h[index(x, y - 1)] - h[index(x, y + 1)];
    image[i * 4] = 255 * clamp(0.5 + dx * bump);
    image[i * 4 + 1] = 255 * clamp(0.5 + dy * bump);
    image[i * 4 + 2] = 255 * clamp(colour[i]);
    image[i * 4 + 3] = 255 * clamp(wear[i]);
  }
  const data = new DataTexture(image, dimension, dimension);
  data.generateMipmaps = true;
  data.wrapS = data.wrapT = RepeatWrapping;
  data.magFilter = LinearFilter;
  data.minFilter = LinearMipmapLinearFilter;
  data.needsUpdate = true;
  return data;
}
export function patina() {
  const r = random(15822);
  const grid = Float32Array.from({ length: area }, () => r() - 0.5);
  const sample = (x: number, y: number, u: number, v = u) => {
    const ax = (x * u) / dimension,
      ay = (y * v) / dimension,
      i = Math.floor(ax),
      j = Math.floor(ay);
    const a = smooth(ax - i),
      b = smooth(ay - j);
    const start = (i + u) % u,
      end = (start + 1) % u,
      row = ((j + v) % v) * dimension,
      next = ((((j + v) % v) + 1) % v) * dimension;
    return mix(mix(grid[start + row], grid[end + row], a), mix(grid[start + next], grid[end + next], a), b);
  };
  const height = new Float32Array(area),
    value = new Float32Array(area),
    wear = new Float32Array(area);
  const cells = 7;
  const set = () => Float32Array.from({ length: cells * cells }, () => r());
  const sx = set(),
    sy = set();
  for (let i = 0; i < area; i++) {
    const x = i & mask,
      y = i >> 9;
    const a = sample(x, y, 6),
      b = sample(x + 41, y, 16),
      c = sample(x, y, 27),
      d = sample(x, y + 24, 70),
      e = sample(x, y, 124),
      f = sample(x, y, 292);
    // Fractures between warped Voronoi cells, masked to leave unbroken areas.
    const u = ((x + 21 * a + 6 * c + 3 * d + 2 * e + f) * cells) / dimension,
      v = ((y + 18 * b + 5 * d + 4 * e + f) * cells) / dimension;
    let first = 8,
      second = 8;
    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
      for (let k = Math.floor(u) - 1; k <= Math.floor(u) + 1; k++) {
        const at = ((j + cells) % cells) * cells + ((k + cells) % cells);
        const dx = u - k - sx[at],
          dy = v - j - sy[at],
          dst = dx * dx + dy * dy;
        if (dst < first) {
          second = first;
          first = dst;
        } else if (dst < second) second = dst;
      }
    const seam = Math.sqrt(second) - Math.sqrt(first);
    const grain = grid[i],
      vein = clamp(1 - 14 * seam) * clamp(0.32 - 2.6 * b + 1.2 * d);
    const fissure = vein * vein;
    const chisels = clamp(-(f + 0.24 * grain + e * 0.61 + 0.15) * 4);
    const shelf = 0.105 * Math.tanh(19 * (c + 0.23 * e + 0.24 * b));
    const mineral = clamp(
      2.36 * (b * 0.36 + c * 0.21 + d * 0.47 + e * 0.68 + f * 0.76 + 0.33 * grain - 0.16),
    );
    height[i] =
      0.37 * a +
      0.32 * b +
      shelf +
      0.197 * c +
      0.15 * d +
      0.102 * e +
      0.064 * f -
      0.3 * vein -
      0.12 * chisels -
      0.23 * fissure +
      0.022 * grain;
    value[i] =
      0.502 +
      0.15 * a +
      0.164 * b +
      0.141 * c +
      0.133 * d +
      0.143 * e +
      0.146 * f +
      0.225 * grain -
      0.25 * vein -
      0.42 * fissure +
      0.48 * shelf -
      0.194 * chisels +
      0.123 * mineral;
    wear[i] = clamp(0.49 + 0.45 * a + 0.41 * b + 0.46 * c + 0.38 * d + 0.22 * e + 0.14 * grain - 0.48 * vein);
  }
  const limestone = tile(height, value, wear, 1.26);
  for (let i = 0; i < area; i++) {
    const x = i & mask,
      y = i >> 9;
    const broad = sample(x, y, 5, 8),
      shrink = sample(x, y, 7, 19);
    // Follow annual rings around knots and splits, with cut fibres on top.
    const cut = (x + 37 * Math.sin((6.283185 * y) / dimension)) / dimension;
    const knot = sample(x + 21, y, 5, 13);
    const bend = 14 * broad + 6 * shrink + 1.85 * sample(x, y, 11, 54) + 2.03 * Math.sin(6.283185 * cut);
    const h = y + bend + 25 * smooth(clamp(6 * (knot - 0.27)));
    const a = sample(x, h, 7, 49),
      b = sample(x, h, 11, 122),
      c = sample(x, h, 26, 236),
      d = sample(x, h, 58, 497);
    const layers = Math.sin(h * 0.5645 + 1.14 * a + 0.72 * b);
    const ring = clamp(2.4 * (layers - 0.56));
    const crack = clamp((-0.282 - b - 0.34 * a - 0.4 * d) * 4.2);
    const core = clamp((knot - 0.39) * 13.01);
    const grain = grid[i];
    height[i] =
      0.12 * broad +
      0.19 * a +
      0.15 * b +
      0.13 * c +
      0.058 * d +
      0.033 * grain -
      0.158 * ring -
      0.33 * crack -
      0.25 * core;
    value[i] =
      0.53 +
      0.226 * broad +
      0.227 * a +
      0.213 * b +
      0.181 * c +
      0.161 * d +
      0.192 * grain -
      0.128 * ring -
      0.36 * crack -
      0.43 * core;
    wear[i] = 0.55 + 0.43 * broad + 0.41 * shrink + 0.23 * d + 0.25 * grain - 0.26 * crack;
  }
  return { limestone, timber: tile(height, value, wear, 0.794) };
}
