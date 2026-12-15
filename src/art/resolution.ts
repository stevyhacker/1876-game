// Limit GPU fill work on dense displays. One long frame during startup or
// rotation cannot trigger a resize. A new chapter tries full detail again.
export class Resolution {
  density: number;
  #elapsed = 0;
  #frames = 0;
  #slow = 0;

  constructor(density: number) {
    this.density = density;
  }

  sample(dt: number) {
    if (dt <= 0 || this.density <= 1.3) return false;
    this.#elapsed += Math.min(dt, 0.05);
    this.#frames++;
    if (dt > 0.024) this.#slow++;
    if (this.#elapsed < 1.6) return false;

    const sustained = this.#frames / this.#elapsed < 53 && this.#slow / this.#frames > 0.12;
    this.#elapsed = this.#frames = this.#slow = 0;
    if (sustained) this.density = Math.max(1.3, this.density * 0.81);
    return sustained;
  }
}
