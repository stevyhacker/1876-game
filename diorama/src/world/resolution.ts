// Adapt the world texture to the pixels we actually draw. UI positions,
// the orthographic camera and simulation coordinates stay in CSS units.
export class RenderBudget {
  private area: number;
  private time = 0;
  private count = 0;
  private misses = 0;
  private warmup = 3;
  private readonly software: boolean;
  constructor(software = false) {
    this.software = software;
    this.area = software ? 615000 : 4120000;
  }
  scale(w: number, h: number, dpr: number) {
    const native = this.software ? 0.74 : Math.min(1.5, dpr || 1);
    return Math.min(native, Math.sqrt(this.area / (w * h)));
  }
  observe(dt: number, width: number, height: number) {
    if (dt <= 0 || !Number.isFinite(dt)) return false;
    if (this.warmup > 0) {
      this.warmup--;
      return false;
    }
    this.time += Math.min(dt, 0.067);
    if (dt > 1 / 49) this.misses++;
    if (++this.count < 24) return false;
    const hz = this.count / this.time;
    const overloaded = this.misses >= 3 && hz < 56;
    this.time = this.count = this.misses = 0;
    if (!overloaded) return false;
    // A single expensive menu transition or screenshot shouldn't cause a
    // permanent drop. Use the actual buffer size for Retina and 4K displays.
    const pixels = width * height;
    const target = Math.max(this.software ? 278000 : 1120000, pixels * Math.max(0.56, (0.86 * hz) / 60));
    if (target >= Math.min(this.area, pixels) * 0.97) return false;
    this.area = target;
    this.warmup = 3;
    return true;
  }
}
