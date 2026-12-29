import { STEP } from '../../v3/src/courses.ts';
import type { Rider } from '../../v3/src/race.ts';

const lead = Math.round(1.2 / STEP);
// Keep a rolling 1.2 s until the first clean jump, then its landing. A copy of
// the pose preserves vertical speed and hoof phase without changing race saves.
export class JumpReplay {
  private frames: Rider[] = [];
  private count = 0;
  private stop = 0;
  private side = -1;
  get ready() {
    return this.stop > 0 && this.count === this.stop;
  }
  record(rider: Rider) {
    if (this.ready) return;
    const index = this.count++ % (lead * 2);
    if (!this.frames[index]) this.frames[index] = { ...rider };
    else Object.assign(this.frames[index], rider);
    if (rider.clean && !this.stop) {
      this.stop = this.count + lead;
      this.side = rider.x < 0 ? 1 : -1;
    }
  }
  sample(seconds: number) {
    const tick = Math.floor((seconds * 0.5) / STEP);
    if (!this.ready || tick < 0 || tick >= this.frames.length) return;
    return {
      rider: this.frames[(this.count + tick) % this.frames.length],
      progress: tick / (this.frames.length - 1),
      side: this.side,
    };
  }
}
