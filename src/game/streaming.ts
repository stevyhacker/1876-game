import { Music as DesktopScore } from './music.ts';
import type { Playback, Takes } from './foley.ts';

// All cues share the stock desktop mixer, pause state and effects slider.
export class StreamingMusic extends DesktopScore {
  private started = false;
  private clips = new Map<string, string>();
  private pending = new Set<string>();
  private retry = new Map<string, number>();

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
