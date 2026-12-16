import { Music } from '../../src/game/music.ts';
import * as s from '../../src/game/clips.ts';
import { hoofbeats, type Cue, type Race } from './race.ts';
import { clamp } from '../../src/math.ts';

const hooves = [s.hoof1, s.hoof2, s.hoof3, s.hoof4];
const pitch = [0.965, 1.11, 1.045, 0.927];
const weight = [0.281, 0.173, 0.219, 0.263];

export class Sound extends Music {
  previous = 0;
  count = 4;
  warned = false;
  start(index: number) {
    this.previous = 0;
    this.count = 4;
    this.warned = false;
    this.set('quiet', index);
  }
  gallop(race: Race, ready: boolean, dt: number) {
    const p = race.player;
    const count = Math.ceil(-race.elapsed);
    if (count > 0 && count < this.count) {
      this.sample(s.peg, 0.325, { rate: 1.26 });
      this.count = count;
    }
    if (race.phase === 'finish') return;
    if (ready && !this.warned) {
      this.accent();
      this.chime(2.245, 0.26);
    }
    this.warned = ready;
    if (p.speed > 8) {
      const air = clamp((p.speed - 8) / 9);
      this.sample(s.wind, 0.049 * air, { rate: 0.87 + 0.09 * air, jitter: 0.12, gap: 0.614 });
    }
    // The landing already has a pair of contacts in the first 80 ms.
    if (!p.height && p.landed < 0.18 && p.speed > 1.2) {
      const boards = race.track.bridges.some(([a, b]) => a < p.d && p.d < b);
      const pace = clamp(p.speed / 15, 0.35, 1.18);
      hoofbeats(this.previous, p.stride, dt, (i, wait) => {
        const pan = i % 2 ? 0.105 : -0.105;
        const v = weight[i] * pace;
        const rate = pitch[i] * (0.91 + pace * 0.085);
        this.sample(boards ? s.board : hooves[i], v, { rate, jitter: 0.072, pan, wait });
        if (p.wet && !boards && (i === 0 || i === 2))
          this.sample(s.water, 0.12 * pace, { rate: 1.52, jitter: 0.13, pan, wait });
      });
    }
    this.previous = p.stride;
  }
  event(cue: Cue, g: Race) {
    switch (cue) {
      case 'start':
        this.set('run', g.index);
        this.sample(s.bell, 0.334, { rate: 1.42 });
        this.sample(s.skin, 0.28);
        break;
      case 'hit':
        this.sample(s.knock, 0.46, { rate: 0.74, jitter: 0.08 });
        this.sample(s.thump, 0.31, { wait: 0.053 });
        break;
      case 'clean':
        this.chime(2, 0.21);
        break;
      case 'jump':
        this.sample(s.hoof4, 0.29, { rate: 0.85 });
        this.sample(s.cloth, 0.254, { rate: 0.91 });
        break;
      case 'land':
        this.sample(s.thump, 0.29, { rate: 0.85 });
        this.sample(s.hoof1, 0.268, { wait: 0.042, rate: 0.88 });
        break;
      case 'shoe':
        this.sample(s.silver, 0.206, { rate: g.player.chain % 3 === 1 ? 1 : 1.26 });
        break;
      case 'streak':
        this.flourish();
        break;
      case 'splash':
        this.sample(s.water, 0.37, { rate: 0.82 });
        this.sample(s.water, 0.217, { wait: 0.127, rate: 1.27 });
        break;
      case 'pass':
        this.sample(s.cloth, 0.157, { pan: g.player.x > 0 ? -0.5 : 0.5, rate: 1.24, gap: 0.24 });
        break;
      case 'tired':
        this.sample(s.low, 0.23, { rate: 0.72 });
        break;
      case 'last':
        this.sample(s.bell, 0.315);
        this.chime(1.5, 0.21, 0.15);
        break;
      case 'finish':
        this.finish(g.rank <= (g.trial ? 1 : 3));
        break;
    }
  }
}
