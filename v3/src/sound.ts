import { Music } from '../../src/game/music.ts';
import type { Cue, Race } from './race.ts';
import { clamp } from '../../src/math.ts';

export class Sound extends Music {
  previous = 0;
  count = 4;
  warned = false;
  lastWind = 0;
  start(index: number) {
    this.previous = 0;
    this.count = 4;
    this.warned = false;
    this.lastWind = 0;
    this.set('quiet', index);
  }
  gallop(race: Race, ready: boolean) {
    const p = race.player;
    const count = Math.ceil(-race.elapsed);
    if (count > 0 && count < this.count) {
      this.tone(392, 392, 0.15, 0.16, 'triangle');
      this.count = count;
    }
    if (ready && !this.warned) this.tone(630, 870, 0.13, 0.12, 'triangle');
    this.warned = ready;
    if (!p.height && p.speed > 1.2) {
      const boards = race.track.bridges.some(([a, b]) => a < p.d && p.d < b);
      for (const [i, at] of [0, 0.165, 0.407, 0.585].entries()) {
        if (Math.floor(this.previous - at) >= Math.floor(p.stride - at)) continue;
        const f = boards ? 1.66 : 1;
        const v = (i === 0 || i === 3 ? 0.15 : 0.103) * clamp(p.speed / 15, 0.35, 1.18);
        this.tone((118 + i * 14) * f, (52 + i * 4) * f, 0.102, v, 'sine');
        this.tone(333 * f, 167 * f, 0.047, v * 0.53, 'triangle');
        this.rustle(p.wet ? 1876 : 1140, 312, 0.09, v * (p.wet ? 1.9 : 0.94));
        if (boards) this.tone(555, 386, 0.113, 0.049, 'triangle');
      }
    }
    if (race.elapsed > this.lastWind + 0.42) {
      this.rustle(505, 943, 0.69, clamp((p.speed - 9) * 0.006, 0.003, 0.062));
      this.lastWind = race.elapsed;
    }
    this.previous = p.stride;
  }
  event(cue: Cue, g: Race) {
    switch (cue) {
      case 'start':
        this.set('run', g.index);
        this.tone(587, 587, 0.35, 0.21, 'triangle');
        this.tone(878, 878, 0.45, 0.12, 'triangle', 0.07);
        break;
      case 'hit':
        this.rustle(1544, 158, 0.35, 0.45);
        this.tone(140, 44, 0.26, 0.23, 'triangle');
        break;
      case 'clean':
        this.effect('perfect', 1);
        break;
      case 'jump':
      case 'land':
        this.effect(cue, 0.92);
        break;
      case 'shoe': {
        const note = g.player.chain % 3 === 1 ? 880 : 1108;
        this.tone(note, note, 0.27, 0.126);
        this.tone(note * 1.51, note * 1.51, 0.23, 0.076, 'sine', 0.042);
        break;
      }
      case 'streak':
        this.effect('seal', 1);
        break;
      case 'splash':
        this.rustle(1900, 310, 0.45, 0.45);
        this.rustle(260, 3500, 0.53, 0.23, 0.09);
        break;
      case 'pass':
        this.rustle(763, 1669, 0.21, 0.086);
        break;
      case 'tired':
        this.tone(164, 106, 0.3, 0.094, 'triangle');
        break;
      case 'last':
        [392, 494, 587].forEach((f, i) => this.tone(f, f, 0.31, 0.1, 'bow', 0.121 * i));
        break;
      case 'finish':
        this.effect(g.rank <= (g.trial ? 1 : 3) ? 'win' : 'loss', 1);
        break;
    }
  }
}
