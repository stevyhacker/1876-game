import { Music as DesktopScore } from '../../src/game/music.ts';
import { step1, step2, step3, step4, board, water, wind } from '../../src/game/clips.ts';
import { onBridge, river } from './land.ts';
import type { Walker } from './path.ts';
import type { Playback, Takes } from '../../src/game/foley.ts';

const grass = [step1, step2, step3, step4];
let mixer: Music | undefined;
// All cues share the stock desktop mixer, pause state and effects slider.
export class Music extends DesktopScore {
  private started = false;
  private clips = new Map<string, string>();
  private pending = new Set<string>();
  private retry = new Map<string, number>();

  constructor(enabled: boolean, url: string) {
    super(enabled, url);
    mixer = this;
  }
  // Unlock Web Audio during the user gesture. Leave the MP3 completely
  // untouched until the first playable scene has had a chance to paint.
  protected override bed() {
    return this.started ? super.bed() : 0;
  }
  override set(scene: DesktopScore['scene']) {
    super.set(scene);
    if (scene === 'run' && !this.started) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (this.scene !== 'run' || this.started) return;
          this.started = true;
          this.level();
        }),
      );
    }
  }
  // The existing PCM mixer also handles the portable data URLs. Fetch
  // each hosted cue only on demand and never replay a backlog of steps.
  override sample(takes: Takes, level: number, options?: Playback) {
    if (!this.ctx || this.suspended || !this.enabled || this.effectsVolume <= 0) return;
    const urls = typeof takes === 'string' ? [takes] : takes;
    const data = urls.map((url) => (url.startsWith('data:') ? url : this.clips.get(url)));
    if (data.every((clip): clip is string => !!clip)) {
      super.sample(data.length === 1 ? data[0] : data, level, options);
      return;
    }
    const key = urls[0];
    if (this.pending.has(key) || performance.now() < (this.retry.get(key) || 0)) return;
    const since = performance.now(),
      scene = this.scene;
    this.pending.add(key);
    void Promise.all(
      urls.map(async (url, i) => {
        if (data[i]) return;
        const res = await fetch(url);
        if (!res.ok) throw Error('Unavailable sound');
        const blob = await res.blob();
        const sound = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        this.clips.set(url, sound);
      }),
    )
      .then(() => {
        if (this.scene === scene && performance.now() - since < 500) this.sample(takes, level, options);
      })
      .catch(() => {
        this.retry.set(key, performance.now() + 15000);
      })
      .finally(() => this.pending.delete(key));
  }
}
export class Footsteps {
  private last = 0;
  private splash = 0;
  private gust = 0;
  play(p: Walker, seconds: number, climate: string) {
    if (!mixer || mixer.suspended || mixer.scene !== 'run') return;
    if (p.contacts !== this.last && p.grounded) {
      this.last = p.contacts;
      const deck = onBridge(p.x, p.z);
      mixer.sample(deck ? board : grass, deck ? 0.076 : 0.168, {
        gap: 0.135,
        rate: deck ? 0.81 : 0.97,
        jitter: 0.105,
      });
    }
    const waterway = river(p.z) - p.x;
    if (seconds > this.splash && Math.abs(waterway) < 3.76 && p.pace > 0.19) {
      mixer.sample(water, 0.106, {
        rate: 0.862,
        pan: Math.max(-0.5, Math.min(0.5, waterway * 0.18)),
        jitter: 0.144,
        gap: 2.7,
      });
      this.splash = seconds + 4.86;
    }
    if (climate === 'wind' && seconds > this.gust) {
      mixer.sample(wind, 0.081, { gap: 7, rate: 0.86, jitter: 0.061 });
      this.gust = seconds + 12.72;
    }
  }
}
