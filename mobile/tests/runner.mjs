import { chapters } from '../junak/chronicle.ts';
import { start, pick, step } from '../junak/adventure.ts';
import { blank } from '../junak/legacy.ts';
import { current } from '../../v5/src/mission.ts';
import { send } from '../../v5/src/navigation.ts';
import { dist2 } from '../../v5/src/field.ts';
export const priorities = [
  ['circle', 'thunder', 'hawk', 'tempo', 'force', 'heart', 'reach'],
  ['thunder', 'tempo', 'circle', 'force', 'wind', 'trail', 'heal'],
  ['hawk', 'reach', 'force', 'circle', 'heart', 'tempo', 'thunder'],
  ['trail', 'wind', 'heart', 'heal', 'cheer', 'force', 'circle'],
];
export function walk(s, frames = 60 * 100, character = 0, seal = true) {
  const order = priorities[character];
  let min = s.hp;
  for (let j = 0; j < frames && !s.end; j++) {
    if (s.draft.length) pick(s, order.find((k) => s.draft.includes(k)) ?? s.draft[0]);
    if (j % 20 === 0) {
      const goal = seal && !s.quest.seal ? chapters[s.quest.id].seal : current(s);
      if (goal && dist2(goal, s.hero) > 48 ** 2) send(s, goal);
    }
    step(s, { x: 0, y: 0, call: true }, 1 / 60);
    min = Math.min(min, s.hp);
    s.events.length = 0;
  }
  return min;
}
export function journey(i, hero = 0, vow = 0, elite = false, progress = false) {
  const l = blank();
  l.hero = hero;
  l.vow = vow;
  if (progress) {
    l.gear = [1, 5, 10];
    l.talents = [2, 3, 3, 2, 3, 2, 3, 2, 2];
  }
  const s = start(l, 'campaign', i, elite);
  const min = walk(s, 60 * 105, hero);
  return { s, min };
}
