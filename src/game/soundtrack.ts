// Stream one embedded song into the same mixer as the game cues. Holding a
// single media element avoids decoding several minutes of PCM into JS memory
// and preserves the playhead across pauses, retries and changes of level.
export class Soundtrack {
  private ctx: AudioContext;
  private url: string;
  private gain: AudioParam;
  private bus: GainNode;
  private track?: HTMLAudioElement;
  private pauseTimer?: number;
  private volume = 0;

  constructor(ctx: AudioContext, master: GainNode, url: string) {
    this.ctx = ctx;
    this.url = url;
    this.bus = ctx.createGain();
    this.gain = this.bus.gain;
    this.gain.value = 0;
    this.bus.connect(master);
  }

  // Also called on user gestures in case the browser blocked an earlier play.
  play() {
    if (!this.volume || (this.track && !this.track.paused)) return;
    try {
      if (!this.track) {
        const track = new Audio();
        track.loop = true;
        this.ctx.createMediaElementSource(track).connect(this.bus);
        track.src = this.url;
        this.track = track;
      }
      void this.track.play().catch(() => {});
    } catch {
      // An unavailable media decoder must leave effects and controls usable.
    }
  }

  level(volume: number, suspended: boolean) {
    this.volume = volume;
    const now = this.ctx.currentTime;
    this.gain.cancelScheduledValues(now);
    this.gain.setTargetAtTime(volume, now, volume ? 0.08 : 0.018);
    window.clearTimeout(this.pauseTimer);
    if (volume) this.play();
    else if (this.track && !this.track.paused) {
      // Finish the fade first, unless the page is about to freeze its timers.
      if (suspended) this.track.pause();
      else this.pauseTimer = window.setTimeout(() => this.track?.pause(), 115);
    }
  }

  /** Yield briefly to a gameplay signal without altering the tempo. */
  accent() {
    if (!this.volume) return;
    const now = this.ctx.currentTime;
    this.gain.cancelScheduledValues(now);
    this.gain.setTargetAtTime(this.volume * 0.38, now, 0.012);
    this.gain.setTargetAtTime(this.volume, now + 0.16, 0.14);
  }
}
