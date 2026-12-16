import { clamp } from '../math.ts';
import type { Effect } from './simulation.ts';
import { Music } from './music.ts';
import * as s from './clips.ts';

const steps = [s.step1, s.step2, s.step3, s.step4];
const metal = [s.iron1, s.iron2, s.iron3];

export class RunnerSound extends Music {
  private foot = 1;

  effect(name: Effect, value: number) {
    switch (name) {
      case 'step':
        this.foot *= -1;
        this.sample(steps, 0.161 * clamp(value / 344, 0.4, 1.15), {
          jitter: 0.072,
          pan: this.foot * 0.088,
          gap: 0.078,
        });
        break;
      case 'jump':
        this.sample(steps, 0.225, { rate: 0.86, jitter: 0.04 });
        this.sample(s.cloth, 0.17, { rate: 1.22, wait: 0.019 });
        break;
      case 'land':
        this.sample(s.thump, 0.083 + 0.197 * value, { rate: 1.23 - 0.32 * value, jitter: 0.05 });
        this.sample(steps, 0.19 * value, { wait: 0.029, rate: 0.9 });
        break;
      case 'dash':
        this.sample(s.cloth, 0.274, { rate: 0.87, jitter: 0.055 });
        this.sample(steps, 0.18, { wait: 0.128, rate: 0.82 });
        break;
      case 'attack':
        this.sample(s.swing, 0.226, { pan: value * 0.14, jitter: 0.105 });
        break;
      case 'clash':
        this.sample(metal, 0.38, { jitter: 0.083 });
        this.sample(s.thump, 0.27, { wait: 0.008, jitter: 0.073 });
        break;
      case 'wound':
        this.accent();
        this.sample(s.thump, 0.35, { rate: 0.77, jitter: 0.07 });
        this.sample(s.low, 0.27, { rate: 0.65, wait: 0.05 });
        break;
      case 'shot':
        this.sample(s.crack, 0.39, { pan: 0.28, jitter: 0.06 });
        break;
      case 'dodge':
      case 'near':
        this.sample(s.swing, 0.19, { rate: 1.38, pan: -0.19, jitter: 0.1 });
        break;
      case 'leap':
        this.sample(s.cloth, 0.13, { rate: 1.41 });
        break;
      case 'duel':
        this.accent();
        this.sample(s.skin, 0.5, { rate: 0.84 });
        this.sample(s.low, 0.31, { wait: 0.08, rate: 0.89 });
        break;
      case 'cue':
        this.accent();
        this.sample(s.silver, 0.305);
        break;
      case 'perfect':
        this.chime(2, 0.21, 0.017);
        break;
      case 'seal':
        this.sample(s.coin, 0.23);
        this.chime(1.5, 0.23, 0.036);
        this.chime(2, 0.18, 0.12);
        break;
      case 'win':
      case 'loss':
        this.finish(name === 'win');
        break;
    }
  }
}
