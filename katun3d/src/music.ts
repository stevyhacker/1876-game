import { Music as DesktopScore } from '../../src/game/music.ts';
import { step1, step2, step3, step4, board, water, wind } from '../../src/game/clips.ts';
import { onBridge, river } from './land.ts';
import type { Walker } from './path.ts';

const grass = [step1, step2, step3, step4];
let mixer: Music | undefined;
// All cues share the stock desktop mixer, pause state and effects slider.
export class Music extends DesktopScore {
  constructor(enabled: boolean, url: string) {
    super(enabled, url);
    mixer = this;
  }
}
export class Footsteps {
  private last = 0;
  private splash = 0;
  private gust = 0;
  play(p: Walker, seconds: number, climate: string) {
    if (!mixer || mixer.suspended || mixer.scene !== 'run') return;
    if (p.distance - this.last > 0.978 && p.pace > 0.22 && p.grounded) {
      this.last = p.distance;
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
