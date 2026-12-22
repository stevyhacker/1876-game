import { people } from '../../mobile/junak/legacy.ts';
import { cameo } from '../../mobile/core/portraits.ts';
import { icon, t } from '../core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { weapons, type Gunner } from './arms.ts';
export const face = (i: number) => cameo(i, people[i].trim);
export const name = (p: Gunner) =>
  word(p.path ? weapons[p.weapon].paths[p.path - 1].name : weapons[p.weapon].name);
export const stars = (n: number) =>
  [1, 2, 3].map((j) => `<i class="j-star ${j <= n ? 'lit' : ''}">${icon('star')}</i>`).join('');
export const one = t('Jedan igrač', 'Solo');
export const two = t('Dva igrača', 'Local co-op');
export function iron(w: number) {
  // Small hand-drawn, four-colour equipment plates for the inventory.
  const shapes = [
    `<path d="M37 57Q51 44 81 26Q110 8 122 8Q114 25 87 37L43 66Z" fill="#ffeec8"/>
    <path d="M44 59Q100 23 112 20Q104 30 81 38L45 64Z" fill="#93b1ab" stroke="none"/>
    <path d="M45 64L26 78Q20 85 10 81L5 69L13 67L17 70L38 54Z" fill="#d55c29"/>
    <path d="M26 55L35 48Q38 47 41 53L48 65L46 73L40 72L33 58Z" fill="#f5c053"/>
    <path d="M14 71L17 78M23 68L27 73M31 62L35 67" stroke="#ffdb87" stroke-width="2"/>`,
    `<g transform="rotate(-27 64 43)"><path d="M12 30H121V40H46L26 67L14 66L7 60Q23 42 12 30Z" fill="#bd5734"/>
    <path d="M26 28L34 20L36 31L46 31Q42 40 33 42L25 38Z" fill="#f1ae40"/>
    <path d="M45 28L116 26L120 33L46 37Z" fill="#8bb0b5"/>
    <path d="M17 32L34 39L26 55L10 62L23 44Z" fill="#ffce7d" stroke-width="1.4"/>
    <path d="M8 58L25 63L22 71L3 65Z" fill="#e7a73b"/><path d="M39 43Q43 63 57 42M46 40L46 46" stroke-width="3" fill="none"/>
    <path d="M57 29V39M86 28V38M106 28V37" stroke="#ffcf76" stroke-width="4"/></g>`,
    `<g transform="rotate(-29 65 42)"><path d="M1 40L31 34L41 41L126 36L129 43L54 49L36 49L11 60L3 56Z" fill="#a34525"/>
    <path d="M48 36L137 32L137 38L49 42Z" fill="#99c6c5"/>
    <path d="M4 40L9 38L15 58L8 61Z" fill="#f8c468"/>
    <path d="M32 37L30 28L36 28L38 39L52 39L48 45L34 46Z" fill="#ec9c36"/>
    <path d="M42 49C44 62 58 54 58 48M46 48L48 52" fill="none" stroke-width="3"/>
    <path d="M61 38L62 46M86 37L87 44M110 36L111 42" stroke="#ffda93"/>
    <path d="M16 46L23 41L28 47L22 51Z" fill="#fff6ca" stroke="none"/></g>`,
  ];
  return `<svg class="j-iron" aria-hidden="true" viewBox="-3 -3 142 95" stroke="#231f23" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${shapes[w]}</svg>`;
}
