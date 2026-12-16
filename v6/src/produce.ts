import { good } from '../../shared/goods.ts';
import { supplies, type Cost, type Good, type Kind } from './year.ts';
const mini = {
  milk: '<path fill="#bb7345" d="M12 5H28L27 11L34 19V32Q20 40 6 32V19L13 11Z"/><path fill="#fff6d2" d="M12 12Q20 15 28 12L34 20V32Q20 39 6 32V20Z"/><path fill="#bc5a2a" d="M7 20Q20 24 33 20V26Q20 30 7 26Z"/><ellipse cx="20" cy="6" rx="10" ry="3" fill="#fffceb"/>',
  hay: '<path fill="#d78522" d="M4 31L14 18L6 8 12 3 16 8 19 2 24 7 28 3 35 9 26 19 38 31Q19 38 4 31Z"/><path stroke="#ffdb67" d="M11 9l7 9-7 12m8-21 1 9-1 14M30 9l-7 9 7 12"/><path fill="#c43a1d" d="M12 17H28V22H12Z"/>',
  cheese:
    '<path fill="#e58419" d="M3 16a17 9 0 0 1 34 0v12Q22 40 3 28Z"/><path fill="#ffe777" d="M19 17l17 2q8-11-15-14Q0 5 3 18Q6 25 20 26Z"/><path d="M20 17v11m0-11 15 4m-16 4v11"/><path stroke="#cf7823" stroke-width="4.5" d="M11 15h1M21 10h1M11 28h1"/>',
  fire: '<path fill="#fb6514" d="M16 2Q34 14 24 18L33 11Q42 31 20 37Q3 36 3 17L12 22Z"/><path fill="#ffe867" stroke="none" d="M12 32Q11 24 19 16L24 23 28 18Q32 36 12 32Z"/>',
  snow: '<path stroke="#c8eeff" stroke-width="4" d="M4 20H36M12 5L28 35M28 5L12 35M30 14L25 20 30 26M10 14L15 20 10 26"/>',
  sun: '<path stroke="#ffde76" stroke-width="3" d="M2 20H38M20 2V38M6 6L34 34M6 34L34 6"/><circle cx="20" cy="20" r="11" fill="#ffbb23"/>',
  leaf: '<path fill="#90bb43" d="M33 4Q-3 3 8 28Q34 38 33 4Z"/><path stroke="#fff4ad" d="M6 33L24 13M15 23V14M15 23H25"/>',
  fall: '<path fill="#e0741e" d="M20 4l5 9 8-3-1 11 5-1-8 11-9-4-10 4-7-11 4-1-1-9 9 3Z"/><path stroke="#ffe597" d="M20 36V12M20 23L12 17M20 23L27 17"/>',
};
export type Token = Good | keyof typeof mini | 'house' | 'sheep';
export function token(k: Token) {
  if (k === 'wood' || k === 'stone' || k === 'house' || k === 'sheep') return good(k);
  return (
    '<svg class="good" aria-hidden="true" viewBox="0 0 40 40" stroke="#272229" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">' +
    mini[k] +
    '</svg>'
  );
}
export const weather: Token[] = ['leaf', 'sun', 'fall', 'snow'];
export const mark: Record<Kind, Token> = {
  home: 'house',
  hut: 'house',
  dairy: 'cheese',
  pen: 'sheep',
  barn: 'house',
  haystack: 'hay',
  sawmill: 'wood',
  quarry: 'stone',
  spring: 'milk',
  orchard: 'fall',
  pine: 'leaf',
  garden: 'leaf',
  wall: 'stone',
  fire: 'fire',
};
export const cost = (c: Cost) =>
  supplies.map((k) => (c[k] ? '<span>' + token(k) + c[k] + '</span>' : '')).join('');
