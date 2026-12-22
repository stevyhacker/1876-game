import { random } from '../../src/math.ts';
import { button } from '../core/shell.ts';
import { icon } from '../../shared/stage.ts';
import { t } from '../core/platform.ts';
import { chapters } from './chronicle.ts';
import { type Legend } from './legacy.ts';
import { unlocked } from '../../v5/src/chapters.ts';

const positions = [
  [
    [18, 76],
    [47, 58],
    [80, 77],
    [78, 25],
    [49, 19],
    [17, 31],
  ],
  [
    [19, 72],
    [20, 21],
    [48, 40],
    [47, 78],
    [81, 63],
    [77, 17],
  ],
  [
    [18, 22],
    [21, 69],
    [48, 78],
    [49, 29],
    [79, 19],
    [80, 70],
  ],
];
const rivers = [
  'M559 -32Q444 46 498 130T422 276T331 554',
  'M-40 332Q106 219 262 261T514 170T735 110',
  'M242 -50Q105 65 330 206T471 520',
];
const colours = [
  ['#eac480', '#825529', '#746525', '#674127', '#357573'],
  ['#e4bc7b', '#985d31', '#476749', '#905834', '#186071'],
  ['#dfcfa8', '#807259', '#31575a', '#665342', '#286481'],
];
const cache: string[] = [];
function landscape(book: number) {
  if (cache[book]) return cache[book];
  const rnd = random(187616 + book * 64);
  const [pale, shadow, tree, edge, water] = colours[book];
  const paths = positions[book].map(([x, y]) => x * 6.8 + ' ' + y * 4.8).join(' L');
  let contours = '',
    hills = '',
    pines = '';
  for (let i = 0; i < 26; i++) {
    const y = (i - 3) * 23,
      u = i * 8;
    contours += `<path d="M-30 ${y}Q${190 - u} ${y + 123} 324 ${y - 20}T730 ${y + 15}" stroke="${shadow}" stroke-width="2" opacity=".15" fill="none"/>`;
  }
  for (let i = 0; i < 116; i++) {
    const x = Math.floor(rnd() * 680),
      y = Math.floor(rnd() * 525),
      z = 0.43 + rnd() * 0.57;
    pines += `<g transform="translate(${x},${y}) scale(${z.toFixed(2)})"><path fill="${tree}" stroke="${edge}" stroke-width="1.5" d="M0 -34L-9 -13L-5 -14L-13 0L-2 -4L0 5L2 -4L13 0L5 -12L9 -11Z"/><path stroke="#ffecb6" d="M0 -29L-1 -9L-6 -7" fill="none"/></g>`;
  }
  for (const [x, y, s] of [
    [81, 208, 1],
    [24, 195, 0.75],
    [218, 137, 0.68],
    [496, 259, 0.86],
    [587, 232, 1],
    [440, 409, 0.57],
    [238, 399, 0.97],
    [632, 85, 0.78],
    [329, 43, 0.85],
  ]) {
    hills += `<g transform="translate(${x},${y}) scale(${s * (book === 2 ? 1.26 : 1)})">
  <path fill="${pale}" stroke="${edge}" stroke-width="3" stroke-linejoin="round" d="M-66 0L-35 -37L-24 -31L-6 -82L18 -42L22 -48L43 -22L50 -19L72 1L26 -7L5 -1L-35 -10Z"/>
  <path fill="${shadow}" d="M-6 -82L-17 -20L-32 -9L-55 -8L-28 -24L-25 -19ZM12 -50L4 -26L36 -13L21 -46Z"/>
  <path fill="#fff4d2" d="M-10 -67L-6 -82L18 -42L9 -43L4 -53L-1 -44L-6 -60L-14 -45Z"/>
  <path d="M-28 -26L-39 -14M-35 -30L-44 -20M22 -31L34 -21M21 -39L37 -25" stroke="${edge}" stroke-width="2"/></g>`;
  }
  return (cache[book] =
    `<svg aria-hidden="true" class="old-paper" viewBox="0 0 680 480" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
 <rect width="680" height="480" fill="${pale}"/>${contours}
 <g opacity=".63">${pines}${hills}</g>
 <g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="${rivers[book]}" stroke="${edge}" stroke-width="22"/>
 <path d="${rivers[book]}" stroke="${water}" stroke-width="18"/>
 <path d="${rivers[book]}" stroke="#fff4cd" opacity=".6" stroke-width="2" stroke-dasharray="11 8"/>
 <path d="M${paths}" stroke="#ac672f" opacity=".68" stroke-width="21"/>
 <path d="M${paths}" stroke="#ffe5a5" stroke-width="17"/>
 <path d="M${paths}" stroke="#8a3323" stroke-width="5" stroke-dasharray="9 13"/>
 </g></svg>`);
}
export const rating = (n: number) =>
  `<span class="chapter-stars" aria-label="${n} ${t('od', 'of')} 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'earned' : ''}">${icon('star')}</i>`).join('')}</span>`;
export function atlas(l: Legend, book: number, pending: number, locked: boolean) {
  const last = unlocked(l);
  const pins = positions[book]
    .map(([x, y], i) => {
      const id = 6 * book + i,
        disabled = locked || id > last;
      const title = chapters[id].place;
      return (
        `<div style="left:${x}%;top:${y}%" class="chapter-marker">` +
        button(
          'brief:' + id,
          `<b>${disabled ? icon('lock') : id + 1}</b><span>${title}</span>${rating(l.stars[id])}`,
          (id === pending ? 'pending ' : '') + (l.elite[id] ? 'royal' : ''),
          disabled,
          `${id + 1}. ${title} · ${disabled ? t('Zaključano', 'Locked') : l.stars[id] + ' / 3'}`,
        ) +
        '</div>'
      );
    })
    .join('');
  return `<div class="highlands">${landscape(book)}${pins}</div>`;
}
