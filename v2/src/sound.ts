import { Music } from '../../src/game/music.ts';
import * as s from '../../src/game/clips.ts';
import type { Signal } from './battle.ts';

const strikes = [s.iron2, s.iron3, s.iron1];

export class DefenseSound extends Music {
  signal(kind: Exclude<Signal, 'end'>, pan: number, value: number) {
    switch (kind) {
      case 'start':
        this.accent();
        this.sample(s.roll, 0.34, { rate: 1.19 });
        break;
      case 'boss':
        this.accent();
        this.sample(s.bell, 0.48, { pan, rate: 0.7 });
        this.sample(s.skin, 0.34, { wait: 0.16, rate: 0.87 });
        break;
      case 'order':
        this.sample(s.peg, 0.235, { pan, rate: 1.1, jitter: 0.05 });
        if (value === 55) this.chime(1.5, 0.22, 0.055);
        break;
      case 'hit':
        this.sample(s.crack, 0.131, { pan, rate: 1.32, jitter: 0.15, gap: 0.116 });
        break;
      case 'swing':
        this.sample(strikes, value ? 0.186 : 0.142, { pan, jitter: 0.11, gap: 0.14 });
        break;
      case 'boom':
        this.sample(s.rumble, 0.31, { pan, rate: 1.17, jitter: 0.12, gap: 0.23 });
        break;
      case 'build':
      case 'upgrade':
        this.sample(s.knock, 0.32, { rate: 0.83, pan, jitter: 0.05 });
        this.sample(s.knock, 0.245, { rate: 1.19, pan, wait: 0.089 });
        if (kind === 'upgrade') {
          this.chime(1.5, 0.22, 0.156);
          this.chime(2, 0.2, 0.253);
        }
        break;
      case 'fall':
        this.sample(s.coin, 0.074, { pan, rate: 0.9, jitter: 0.12, gap: 0.285 });
        break;
      case 'sell':
        this.sample(s.coin, 0.24, { pan, rate: 0.81 });
        this.sample(s.coin, 0.12, { pan, rate: 1.13, wait: 0.088 });
        break;
      case 'ring':
        this.sample(s.bell, 0.18, { pan, gap: 0.46, rate: 1.05 });
        break;
      case 'alert':
        this.accent();
        this.sample(s.low, 0.36, { rate: 0.68, gap: 0.39 });
        this.sample(s.skin, 0.27, { rate: 0.83, gap: 0.26 });
        break;
      case 'hurt':
        if (value) this.sample(s.skin, 0.33, { rate: 0.71, gap: 0.26 });
        break;
      case 'revive':
        if (value) this.chime(2, 0.23);
        break;
      case 'ready':
        this.sample(s.silver, 0.15, { rate: value ? 1.122 : 1, gap: 0.13 });
        break;
    }
  }
}
