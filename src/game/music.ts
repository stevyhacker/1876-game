import * as clips from './clips.ts';
import { Foley, type Playback, type Takes } from './foley.ts';
import { random } from '../math.ts';

type Scene = 'quiet' | 'menu' | 'run' | 'end';

// A small original score. Regular accents in groups of 2 + 2 + 3, a low D
// drone and short bowed phrases are synthesised in the browser.
const melodyKey = '1876-melody';
function readScore() {
  try {
    return localStorage.getItem(melodyKey) !== 'false';
  } catch {
    return true;
  }
}
const tune = [0, 2, 3, 2, 0, -2, 0, 7, 5, 3, 2, 0, 2, -2, 0, 2, 3, 5, 7, 5, 7, 10, 7, 5, 3, 2, 0, -2];
const note = (steps: number) => 146.83 * 2 ** (steps / 12);

export class Music {
  enabled: boolean;
  scene: Scene = 'quiet';
  ctx?: AudioContext;
  /** The accompaniment can be turned down without losing game cues. */
  output?: GainNode;
  private master?: GainNode;
  private foley?: Foley;
  private lastCue = -1;
  score = readScore();
  noise?: AudioBuffer;
  strings?: PeriodicWave;
  step = 0;
  next = 0;
  stage = 0;
  suspended = false;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }
  unlock() {
    if (!this.enabled || this.suspended || this.ctx?.state === 'running') return;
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
        this.output = ctx.createGain();
        this.output.gain.value = this.bed();
        this.output.connect(this.master);
        const r = random(133);
        this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const frames = this.noise.getChannelData(0);
        for (let i = 0; i < frames.length; i++) frames[i] = r() * 2 - 1;
        this.strings = ctx.createPeriodicWave(
          new Float32Array(11),
          new Float32Array([0, 0.86, 0.62, 0.31, 0.49, 0.32, 0.11, 0.17, 0.08, 0.04, 0.05]),
        );
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      this.level();
    } catch {
      /* An unsupported or blocked audio context must not prevent play. */
    }
  }
  private bed() {
    if (!this.score || this.scene === 'quiet' || this.scene === 'end') return 0;
    return this.scene === 'menu' ? 0.59 : 0.43;
  }
  level() {
    if (!this.ctx || !this.master || !this.output) return;
    const now = this.ctx.currentTime;
    const audible = this.enabled && !this.suspended;
    if (!audible) this.foley?.stop();
    this.master.gain.setTargetAtTime(audible ? 0.78 : 0, now, 0.007);
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setTargetAtTime(this.bed(), now, 0.026);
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
  set(scene: Scene, stage = 0) {
    if (scene === 'quiet' || scene === 'menu' || (this.scene === 'end' && scene !== 'end')) {
      this.foley?.stop();
      this.lastCue = -1;
    }
    this.scene = scene;
    this.stage = stage;
    this.next = (this.ctx?.currentTime ?? 0) + 0.05;
    this.step = 0;
    this.level();
  }
  sample(takes: Takes, level: number, options?: Playback) {
    if (this.enabled && !this.suspended && this.ctx && this.foley?.play(takes, level, options))
      this.lastCue = this.ctx.currentTime;
  }
  /** Yield briefly to a gameplay signal. Only the score is ducked. */
  accent() {
    if (!this.ctx || !this.output || !this.enabled || this.suspended || !this.bed()) return;
    const now = this.ctx.currentTime;
    const g = this.output.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(this.bed() * 0.38, now, 0.012);
    g.setTargetAtTime(this.bed(), now + 0.16, 0.14);
  }
  tone(
    hz: number,
    to: number,
    duration: number,
    volume: number,
    type: OscillatorType | 'bow' = 'sine',
    wait = 0,
  ) {
    if (!this.ctx || !this.output || !this.enabled || this.suspended) return;
    const c = this.ctx,
      at = c.currentTime + Math.max(0, wait);
    const voice = c.createOscillator();
    if (type === 'bow' && this.strings) voice.setPeriodicWave(this.strings);
    else voice.type = type === 'bow' ? 'triangle' : type;
    const env = c.createGain();
    const bow = type === 'bow';
    voice.frequency.setValueAtTime(hz, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + duration * (bow ? 0.23 : 0.8));
    if (bow) {
      voice.detune.setValueCurveAtTime(
        new Float32Array([-13, -4, 0, 7, -7, 5, -5, 8, -5, 4, 0]),
        at,
        duration,
      );
    }
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(volume, at + Math.min(duration * 0.25, bow ? 0.059 : 0.009));
    if (bow) env.gain.linearRampToValueAtTime(volume * 0.71, at + duration * 0.66);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    voice.connect(env).connect(this.output);
    voice.start(at);
    voice.stop(at + duration + 0.003);
  }
  rustle(freq: number, to: number, duration: number, level: number, delay = 0) {
    if (!this.ctx || !this.output || !this.noise || !this.enabled || this.suspended) return;
    const c = this.ctx,
      start = c.currentTime + Math.max(0, delay);
    const source = c.createBufferSource();
    source.buffer = this.noise;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    filter.Q.value = 0.86;
    const vol = c.createGain();
    vol.gain.setValueAtTime(0.0001, start);
    vol.gain.linearRampToValueAtTime(level, start + duration * 0.13);
    vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(vol).connect(this.output);
    source.start(start, (c.currentTime * 0.721) % Math.max(0.01, 0.95 - duration));
    source.stop(start + duration);
  }
  tick() {
    if (
      !this.ctx ||
      !this.enabled ||
      !this.score ||
      this.suspended ||
      this.scene === 'quiet' ||
      this.scene === 'end'
    )
      return;
    const now = this.ctx.currentTime;
    if (this.next < now - 0.1) this.next = now;
    const play = this.scene === 'run';
    const beat = play ? 0.237 - this.stage * 0.015 : 0.346;
    while (this.next <= now + 0.125) {
      const dt = this.next - now;
      const i = this.step % 7,
        phrase = this.step % 28;
      if (i === 0 || i === 4 || (i === 2 && play)) {
        const strong = i === 0;
        this.tone(strong ? 134 : 181, strong ? 48 : 67, 0.42, strong ? 0.148 : 0.08, 'sine', dt);
        this.rustle(883, 131, 0.175, play ? 0.105 : 0.058, dt);
      }
      if (play && (i === 3 || i === 6)) this.rustle(3100, 911, 0.094, 0.046, dt);
      if (i === 0) {
        this.tone(73.4, 73, beat * 7.7, 0.054, 'bow', dt);
        this.tone(109.7, 110.04, beat * 7.1, 0.042, 'triangle', dt);
        if (this.stage === 1) this.rustle(1080, 1340, 0.88, 0.016, dt);
      }
      if (i === 0 || i === 2 || i === 4 || i === 6 || (play && phrase % 9 === 1)) {
        const v = note(tune[phrase]);
        const vol = this.step % 56 < 28 ? 0.072 : 0.049;
        this.tone(v * 0.955, v, (i === 6 ? 1.09 : 2.22) * beat, vol, 'bow', dt);
        this.tone(v * 2, v * 2.004, 0.55, vol * 0.38, 'triangle', dt + 0.088);
      }
      this.step++;
      this.next += beat;
    }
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
