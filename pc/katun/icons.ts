import { icon } from '../core/desk.ts';
import { plate } from '../../v6/src/models.ts';
import { palettes } from '../../shared/country.ts';
import { spot, type Kind } from '../../v6/src/year.ts';

// Line illustrations for the hand-bound ledger and the planning dock.
const line = {
  tools:
    'M5 3L12 6 10 10 19 19 16 22 7 13 3 15 1 9ZM13 4L19 3 22 6 21 12 18 12 17 8 13 7ZM5 17L2 20 4 22 8 18',
  fair: 'M2 10L5 3H19L22 10Q19 15 15 11Q12 15 9 11Q5 15 2 10ZM4 13V21H20V13M9 5L8 10M15 5L16 10M10 21V16H14V21',
  flock:
    'M4 14Q0 12 4 9Q2 5 7 6Q11 2 14 6Q17 5 18 9Q22 8 22 12L20 15 17 14Q15 18 9 16Q6 18 4 14M6 16V20M14 16V20M19 12H19.2',
  spindle: 'M4 4H20M4 20H20M6 4Q11 12 6 20M18 4Q13 12 18 20M9 9H15M9 12H15M9 15H15M12 2V4M12 20V22',
  pantry: 'M3 7L12 2 21 7V20L12 23 3 20ZM3 7L12 11 21 7M12 11V22M7 5L16 9M16 14L18 13',
  people:
    'M8 12A4 4 0 1 0 7.99 12ZM1.8 21V19Q2 14 8 14Q14 14 14 19V21ZM15 4Q21 4 20 9Q19 12 16 12M17 14Q22 15 22 20H17',
  mail: 'M2 6H22V19H2ZM3 7L12 14 21 7M3 18L8 13M21 18L16 13',
  snow: 'M12 1V23M3 6L21 18M3 18L21 6M8 4L12 7 16 4M8 20L12 17 16 20M4 11V7L8 5M20 13V17L16 19',
  cloud: 'M4 15Q-1 11 5 8Q7 2 14 5Q17 6 17 9Q24 8 22 14L20 15ZM7 18L6 21M13 18L12 21M19 18L18 21',
  warning: 'M12 2L1 21H23ZM12 8V14M12 17.2V17.4',
  arrow: 'M3 12H21M15 6L21 12 15 18',
  wind: 'M2 9H14Q19 9 18 5Q17 2 14 5M1 13H19Q24 13 22 8M4 17H13Q17 17 16 20Q14 23 12 20',
  sun: 'M12 17A5 5 0 1 0 11.99 17ZM12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
};
export const glyph = (k: keyof typeof line) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${line[k]}"/></svg>`;
export const book = () => icon('book');
export const sketch = (k: Kind) => `<canvas width="186" height="167" data-sketch="${k}"></canvas>`;
export function sketches(node: HTMLElement) {
  for (const c of node.querySelectorAll<HTMLCanvasElement>('canvas[data-sketch]')) {
    const ctx = c.getContext('2d')!;
    ctx.save();
    ctx.translate(93, 132);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    plate(ctx, palettes[0], spot(c.dataset.sketch as Kind), false);
    ctx.restore();
  }
}
