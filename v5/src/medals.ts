import { icon, type SymbolName } from '../../src/art/icons.ts';
import type { Gift } from './abilities.ts';
const marks: Record<Gift, SymbolName | string> = {
  hawk: 'M16 14L9 7 2 4 7 11 2 9 9 17 13 18 10 26 16 23 22 26 19 18 23 17 30 9 25 11 30 4 22 8 18 13 19 10 23 10 20 8 16 9Z',
  circle: 'M15 1L18 10 26 13 18 16 15 24 12 16 4 13 12 10ZM24 18L26 22 30 24 26 26 24 30 22 26 18 24 22 22Z',
  thunder: 'M16 2H26L16 13 25 12 8 31 14 18 6 19Z',
  trail: 'M15 1Q18 12 8 15L6 11Q-4 26 13 30Q10 25 17 18Q21 23 19 30Q34 24 26 9L23 14Q22 6 15 1Z',
  force: 'attack',
  tempo: 'clock',
  reach: 'target',
  wind: 'dash',
  pull: 'star',
  heart: 'heart',
  heal: 'leaf',
  cheer: 'flag',
  bread: 'heart',
};
export function medal(key: Gift) {
  const mark = marks[key];
  const plate = mark.startsWith('M')
    ? '<svg class="icon" aria-hidden="true" viewBox="0 0 32 32"><path d="' +
      mark +
      '" fill="currentColor"/></svg>'
    : icon(mark as SymbolName);
  return '<span class="medal ' + key + '">' + plate + '</span>';
}
