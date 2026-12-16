// The games show whole seconds. Judge the same second the player sees,
// allowing for the small drift from summing a 60 Hz fixed step.
const shown = (t: number) => Math.floor(t + 1e-7);
export function time(t: number) {
  const n = shown(t);
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
export const withinPar = (t: number, target: number) => shown(t) <= target;
