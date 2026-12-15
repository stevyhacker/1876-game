import type { Post } from '../src/battle.ts';
const names: Record<string, Post> = { t: 'tower', k: 'keep', b: 'bell', c: 'company' };
// Repeat a location to request the next level. Bought with actual earned coins.
export const plans = [
  '1t 3k 6c 1t 3k 5b 6c 3k 1t 5b',
  '6k 5c 4t 6k 6k 5c 4t 4t 8t 8t 5c 8t 7b 7b 7b',
  '2k 4k 5k 7c 6t 2k 4k 5k 4k 5k 6t 7c 8t 8t 8t 7c 6t 2k 3b 3b 3b',
  '6k 8k 7t 9t 5b 6k 8k 5b 6k 8k 7t 7t 9t 9t 5b 4t 4t 4t 3t 3t 3t 1t 1t 1t 2t 2t 2t 0t 0t 0t',
].map((line) => line.split(' ').map((token) => ({ site: Number(token[0]), kind: names[token[1]] })));
