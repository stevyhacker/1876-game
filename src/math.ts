export const TAU = Math.PI * 2;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const mod = (v: number, n: number) => ((v % n) + n) % n;

// Stable streams keep weather, decoration and the actual course independent.
export function random(seed: number) {
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
  next.state = () => seed;
  return next;
}
