import { clamp, random } from '../math.ts';

export type Takes = string | readonly string[];
export type Playback = {
  /** Speed multiplier. Leave pitched signals in tune and vary physical sounds slightly. */
  rate?: number;
  jitter?: number;
  wait?: number;
  pan?: number;
  /** Minimum real seconds between repeats, regardless of simulation speed. */
  gap?: number;
};
type Voice = { source: AudioBufferSourceNode; gain: GainNode; level: number; until: number };
const limit = 12;

// These are short, bundled, 24 kHz mono PCM16 WAVs. Their header and fades are
// checked by the release tests. Reading a clip once on demand keeps even the first tap
// synchronous on iOS, with no fetch, media permission or asynchronous codec work.
function unpack(ctx: AudioContext, url: string) {
  const bytes = atob(url.slice(url.indexOf(',') + 1));
  const buffer = ctx.createBuffer(1, (bytes.length - 44) / 2, 24000);
  const frames = buffer.getChannelData(0);
  for (let i = 0, j = 44; i < frames.length; i++, j += 2) {
    const pcm = bytes.charCodeAt(j) | (bytes.charCodeAt(j + 1) << 8);
    frames[i] = ((pcm << 16) >> 16) / 32768;
  }
  return buffer;
}

export class Foley {
  private ctx: AudioContext;
  private bus: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private voices = new Set<Voice>();
  private next = new Map<string, number>();
  private previous = new Map<string, number>();
  private vary = random(2304);

  constructor(ctx: AudioContext, bus: GainNode) {
    this.ctx = ctx;
    this.bus = bus;
  }

  private release(voice: Voice, now: number) {
    voice.gain.gain.setTargetAtTime(0, now, 0.003);
    voice.source.stop(now + 0.016);
    this.voices.delete(voice);
  }

  stop() {
    for (const voice of this.voices) this.release(voice, this.ctx.currentTime);
    this.next.clear();
  }

  play(takes: Takes, level: number, { rate = 1, jitter = 0, wait = 0, pan = 0, gap = 0 }: Playback = {}) {
    const ctx = this.ctx,
      now = ctx.currentTime;
    const first = typeof takes === 'string' ? takes : takes[0];
    if (!first || level <= 0 || (gap && now < (this.next.get(first) ?? 0))) return;

    // Make room for important feedback in a busy battle. Evict a quiet or
    // nearly finished sound first, and taper the old voice to avoid a click.
    if (this.voices.size >= limit) {
      let quiet: Voice | undefined;
      let weight = level;
      for (const voice of this.voices) {
        const remaining = voice.level * clamp((voice.until - now) / 0.12);
        if (remaining <= weight) {
          quiet = voice;
          weight = remaining;
        }
      }
      if (!quiet) return;
      this.release(quiet, now);
    }
    let clip = first;
    if (typeof takes !== 'string' && takes.length > 1) {
      const pick =
        ((this.previous.get(first) ?? -1) + 1 + Math.floor(this.vary() * (takes.length - 1))) % takes.length;
      this.previous.set(first, pick);
      clip = takes[pick];
    }
    let buffer = this.buffers.get(clip);
    if (!buffer) {
      buffer = unpack(ctx, clip);
      this.buffers.set(clip, buffer);
    }
    if (gap) this.next.set(first, now + gap);
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    const speed = clamp(rate * (1 + jitter * (2 * this.vary() - 1)), 0.42, 2.7);
    source.playbackRate.value = speed;
    gain.gain.value = level;
    source.connect(gain);
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      gain.connect(panner).connect(this.bus);
    } else gain.connect(this.bus);
    const at = now + Math.max(0, wait);
    const voice = { source, gain, level, until: at + buffer.duration / speed };
    this.voices.add(voice);
    source.onended = () => {
      this.voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    source.start(at);
    return true;
  }
}
