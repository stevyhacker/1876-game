import * as clips from './clips.ts';
import { Foley, type Playback, type Takes } from './foley.ts';
import { Soundtrack } from './soundtrack.ts';

type Scene = 'quiet' | 'menu' | 'run' | 'end';

const melodyKey = '1876-melody';
function readScore() {
  try {
    return localStorage.getItem(melodyKey) !== 'false';
  } catch {
    return true;
  }
}

export class Music {
  enabled: boolean;
  effectsVolume = 1;
  musicVolume = 1;
  scene: Scene = 'quiet';
  ctx?: AudioContext;
  private song: string;
  private soundtrack?: Soundtrack;
  private master?: GainNode;
  private foley?: Foley;
  private lastCue = -1;
  score = readScore();
  suspended = false;

  constructor(enabled: boolean, song: string) {
    this.song = song;
    this.enabled = enabled;
  }
  unlock() {
    if (!this.enabled || this.suspended) return;
    if (this.ctx?.state === 'running') {
      this.soundtrack?.play();
      return;
    }
    try {
      if (!this.ctx) {
        const ctx = new AudioContext({ latencyHint: 'interactive' });
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0.78;
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.knee.value = 9;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.125;
        compressor.ratio.value = 6;
        this.master.connect(compressor).connect(ctx.destination);
        this.foley = new Foley(ctx, this.master);
        this.soundtrack = new Soundtrack(ctx, this.master, this.song);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      this.level();
    } catch {
      /* An unsupported or blocked audio context must not prevent play. */
    }
  }
  protected bed() {
    if (!this.score || this.scene === 'quiet' || this.scene === 'end') return 0;
    return this.musicVolume * (this.scene === 'menu' ? 0.39 : 0.275);
  }
  level() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const audible = this.enabled && !this.suspended;
    if (!audible) this.foley?.stop();
    this.master.gain.setTargetAtTime(audible ? 0.78 : 0, now, 0.007);
    this.soundtrack?.level(audible ? this.bed() : 0, this.suspended);
  }
  toggleScore() {
    this.score = !this.score;
    try {
      localStorage.setItem(melodyKey, JSON.stringify(this.score));
    } catch {
      // Private browsing can block persistence. The current session still works.
    }
    this.level();
  }
  set(scene: Scene) {
    if (scene === 'quiet' || scene === 'menu' || (this.scene === 'end' && scene !== 'end')) {
      this.foley?.stop();
      this.lastCue = -1;
    }
    this.scene = scene;
    this.level();
  }
  sample(takes: Takes, level: number, options?: Playback) {
    if (this.enabled && !this.suspended && this.ctx && this.effectsVolume > 0 && this.foley?.play(takes, level * this.effectsVolume, options))
      this.lastCue = this.ctx.currentTime;
  }
  accent() {
    this.soundtrack?.accent();
  }
  tap() {
    // An action with its own feedback (building, trading, etc.) needs no extra click.
    if (this.ctx && this.ctx.currentTime - this.lastCue > 0.035)
      this.sample(clips.tile, 0.138, { jitter: 0.063 });
  }
  chime(rate = 1, level = 0.21, wait = 0) {
    this.sample(clips.pluck, level, { rate, wait });
  }
  flourish(good = true) {
    this.accent();
    this.sample(clips.low, 0.35, { rate: good ? 0.89 : 1 });
    const line = good ? [1, 1.5, 2] : [1.19, 1, 0.75];
    line.forEach((rate, i) => this.chime(rate, 0.33 - i * 0.035, 0.04 + i * (good ? 0.103 : 0.153)));
  }
  finish(won: boolean) {
    this.foley?.stop();
    this.set('end');
    this.sample(clips.skin, 0.41, { rate: won ? 1.02 : 0.79 });
    this.sample(clips.low, 0.4, { rate: won ? 0.89 : 1, wait: 0.015 });
    const line = won ? [1, 1.5, 2, 2.24, 2.52, 2] : [1.19, 1, 0.89, 0.75];
    line.forEach((rate, i) => this.chime(rate, 0.38 - 0.022 * i, 0.05 + i * (won ? 0.126 : 0.212)));
    this.sample(clips.low, 0.28, { rate: won ? 1.333 : 0.667, wait: won ? 0.685 : 0.72 });
  }
}
