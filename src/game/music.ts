import type { Effect } from './simulation.ts';
import { random } from '../math.ts';

type Scene = 'quiet' | 'menu' | 'run' | 'end';

// A small original score. Regular accents in groups of 2 + 2 + 3, a low D
// drone, short bowed phrases and footfalls are synthesised in the browser.
const tune = [0, 2, 3, 2, 0, -2, 0, 7, 5, 3, 2, 0, 2, -2, 0, 2, 3, 5, 7, 5, 7, 10, 7, 5, 3, 2, 0, -2];
const note = (steps: number) => 146.83 * 2 ** (steps / 12);

export class Music {
  enabled: boolean;
  scene: Scene = 'quiet';
  ctx?: AudioContext;
  output?: GainNode;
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
    if (!this.enabled || this.ctx?.state === 'running') return;
    try {
      if (!this.ctx) {
        const ctx = new AudioContext();
        this.ctx = ctx;
        this.output = ctx.createGain();
        this.output.gain.value = 0.56;
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -15;
        compressor.ratio.value = 5;
        this.output.connect(compressor).connect(ctx.destination);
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
  level() {
    if (!this.ctx || !this.output) return;
    this.output.gain.setTargetAtTime(this.enabled && !this.suspended ? 0.56 : 0, this.ctx.currentTime, 0.018);
  }
  set(scene: Scene, stage = 0) {
    this.scene = scene;
    this.stage = stage;
    this.next = (this.ctx?.currentTime ?? 0) + 0.05;
    this.step = 0;
  }
  tone(hz: number, to: number, duration: number, volume: number, type: OscillatorType | 'bow' = 'sine', wait = 0) {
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
      voice.detune.setValueCurveAtTime(new Float32Array([-13, -4, 0, 7, -7, 5, -5, 8, -5, 4, 0]), at, duration);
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
    if (!this.ctx || !this.enabled || this.suspended || this.scene === 'quiet' || this.scene === 'end') return;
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
    this.tone(530, 270, 0.073, 0.1, 'triangle');
    this.rustle(1900, 570, 0.065, 0.083);
  }
  effect(name: Effect, value: number) {
    switch (name) {
      case 'step':
        this.rustle(720, 223, 0.1, 0.092);
        this.tone(93, 42, 0.083, 0.07);
        break;
      case 'jump':
        this.rustle(450, 1170, 0.26, 0.21);
        this.tone(144, 79, 0.096, 0.135);
        break;
      case 'land':
        this.rustle(924, 142, 0.27, 0.24 * value);
        this.tone(120, 52, 0.19, 0.22 * value);
        break;
      case 'dash':
        this.rustle(1770, 164, 0.39, 0.36);
        this.tone(287, 64, 0.22, 0.11, 'triangle');
        break;
      case 'attack':
        this.rustle(590, 2420, 0.18, 0.39);
        this.rustle(2104, 460, 0.15, 0.22, 0.09);
        break;
      case 'clash':
        this.tone(197, 48, 0.16, 0.33);
        this.rustle(3580, 508, 0.21, 0.36);
        this.tone(1479, 1420, 0.3, 0.103, 'triangle');
        this.tone(2166, 2160, 0.22, 0.063, 'triangle', 0.014);
        break;
      case 'wound':
        this.tone(110, 35, 0.29, 0.34, 'triangle');
        this.rustle(1167, 80, 0.3, 0.37);
        break;
      case 'shot':
        this.rustle(1643, 121, 0.33, 0.44);
        this.tone(153, 51, 0.24, 0.19);
        break;
      case 'dodge':
      case 'near':
        this.rustle(2823, 620, 0.19, 0.185);
        break;
      case 'duel':
        this.tone(165, 74, 0.82, 0.18, 'bow');
        this.tone(106, 48, 0.52, 0.32);
        break;
      case 'cue':
        this.tone(587, 586, 0.21, 0.12, 'triangle');
        break;
      case 'perfect':
        this.tone(739, 880, 0.16, 0.078, 'triangle', 0.018);
        break;
      case 'seal':
        [587, 880, 1174].forEach((v, i) => this.tone(v, v, 0.39, 0.117, 'sine', 0.061 * i));
        break;
      case 'win':
      case 'loss': {
        this.set('end');
        const melody = name === 'win' ? [0, 7, 12, 14, 15, 19] : [3, 2, -2, -5, -12];
        melody.forEach((n, i) => {
          this.tone(note(n) * 0.97, note(n), 0.6, 0.149, 'bow', i * 0.174);
          this.tone(note(n) / 2, note(n) / 2, 0.76, 0.17, 'triangle', i * 0.174);
        });
        break;
      }
    }
  }
}
