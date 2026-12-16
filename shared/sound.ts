import { Music } from '../src/game/music.ts';
import { random } from '../src/math.ts';

// A responsive acoustic sketch. The melody carries across phrases and rests
// between them. Each edition has its own pulse, register and accompaniment.
export class Sound extends Music {
  edition: number;
  rng = random(1876);
  nextBeat = 0;
  beat = 0;
  prev = 3;
  constructor(n: number, effects: boolean) {
    super(effects);
    this.edition = n;
  }
  private pluck(root: number, gain = 0.075, wait = 0, ring = 1) {
    const c = this.ctx;
    if (!c || !this.enabled || this.suspended || !this.output) return;
    // Damped, fractional-period delay line, excited with a short pick transient.
    const samples = Math.ceil(c.sampleRate * ring);
    const buf = c.createBuffer(1, samples, c.sampleRate),
      a = buf.getChannelData(0);
    const d = c.sampleRate / root - 0.5,
      N = Math.floor(d),
      f = d - N;
    let v = 0;
    for (let i = 0; i < samples; i++) {
      if (i < N + 2) v = 0.65 * v + 0.35 * (Math.random() * 2 - 1);
      else v = 0.497 * ((1 - f) * a[i - N] + a[i - N - 1] + f * a[i - N - 2]);
      a[i] = v;
    }
    const s = c.createBufferSource(),
      g = c.createGain(),
      now = c.currentTime + wait;
    s.buffer = buf;
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.00001, now + ring);
    s.connect(g).connect(this.output);
    s.start(now);
  }
  private drum(volume: number) {
    this.tone(132, 49, 0.18, volume, 'sine');
    this.rustle(240, 82, 0.17, volume * 0.45);
  }
  play(intensity = 0) {
    const c = this.ctx;
    if (
      !this.enabled ||
      !this.score ||
      this.suspended ||
      !c ||
      c.state !== 'running' ||
      c.currentTime < this.nextBeat
    )
      return;
    const k = this.beat++,
      r = this.rng,
      calm = this.edition === 6,
      sprint = this.edition === 5,
      bar = Math.floor(k / 8),
      i = k % 8;
    const chords = calm ? [0, 3, 4, 0, 5, 4, 1, 0] : [0, 5, 3, 4, 0, 2, 1, 4, 5, 3, 4, 0];
    const base = chords[bar % chords.length],
      scale = calm ? [0, 2, 4, 7, 9, 12, 14] : [0, 2, 3, 5, 7, 8, 10];
    const hz = (degree: number) => 146.83 * 2 ** (Math.floor(degree / 7) + scale[degree % 7] / 12);
    const interval = (calm ? 0.37 : sprint ? 0.195 : 0.28) * (1 - intensity * 0.12);
    this.nextBeat = c.currentTime + interval * (i % 2 ? 0.956 : 1.044);
    if (bar % 7 === 6) return;
    if (i === 0 || (i === 5 && r() > 0.3)) {
      const root = hz(base + (i ? 4 : 0)) / 2;
      this.tone(root, root, 1.25, 0.036, 'sine');
      this.pluck(root * 2, 0.23, 0, 1.9);
      if (i === 0) this.pluck(hz(base + 4), 0.13, 0.04, 1.5);
    }
    if (!calm && (i === 0 || i === 5 || r() < intensity * 0.225)) this.drum(0.044 + intensity * 0.037);
    if ((i % 2 === 1 && r() > 0.35) || r() < 0.18) return;
    const variant = bar % 4,
      notes = [base, base + 2, base + 4, base + 7];
    if (i === 0 || i === 4) this.prev = notes[Math.floor(r() * 3.99)];
    else this.prev = Math.min(12, Math.max(1, this.prev + (r() > 0.56 ? 1 : -1) * (r() > 0.64 ? 2 : 1)));
    const freq = hz(this.prev) * (calm ? 1.5 : 1);
    if (variant < 2) this.pluck(freq, 0.22 + intensity * 0.07, 0, 1.4);
    else if (calm || !sprint) {
      this.tone(freq * 0.992, freq, interval * 2, 0.027, 'sine');
      this.tone(freq * 2, freq * 2.002, interval, 0.008, 'sine');
    } else this.pluck(freq * 2, 0.2, 0, 0.74);
  }
}
