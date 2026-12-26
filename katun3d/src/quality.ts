export type Quality = 'low' | 'medium' | 'high';

export function quality(): Quality {
  const requested = window.patch?.quality;
  return requested === 'low' || requested === 'medium' ? requested : 'high';
}

// Patch can lower the quality mid-play without changing devicePixelRatio.
// Honour both limits. One CSS pixel on a desktop need not be supersampled
// on a phone or on a device explicitly asking for fewer pixels.
export function rendering(level: Quality, dpr: number, cap: number, touch: boolean) {
  const limit = level === 'low' ? 0.75 : level === 'medium' ? 1 : touch ? 1.35 : 1.6;
  const ratio = Math.min(limit, cap, level === 'high' && !touch ? Math.max(1.12, dpr) : dpr);
  const tier =
    level === 'low' || cap < 0.85 ? 'low' : level === 'medium' || cap < 1.1 || touch ? 'medium' : 'high';
  const shadow = tier === 'low' ? 512 : tier === 'medium' ? 1024 : 2048;
  return { ratio, shadow, scatter: tier === 'low' ? 1 / 12 : tier === 'medium' ? 1 / 6 : 1 / 4 };
}
