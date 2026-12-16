import warrior from '../../src/art/warrior.svg?raw';
import { icon } from '../../shared/stage.ts';
import { units, type UnitCard } from './valleys.ts';

const hero = warrior
  .replace('0 0 820 920', '103 -4 512 530')
  .replaceAll('id="', 'id="vuk-')
  .replaceAll('url(#', 'url(#vuk-')
  .replaceAll('href="#', 'href="#vuk-');
// Small ink plates for the deck. At phone sizes the silhouette (caps,
// buff coat, horse or Vuk's profile) is visible before the label.
const head = (x: number, y: number, size: number, sentry = false) =>
  '<g transform="translate(' +
  x +
  ' ' +
  y +
  ') scale(' +
  size +
  ')">' +
  '<path fill="' +
  (sentry ? '#f7da9f' : '#ac2c1c') +
  '" d="M-37 58L-33 32L-14 18L12 16L31 29L40 58Z"/>' +
  '<path fill="#17262e" d="M-18 21L-8 58H17L20 26L6 19Z" stroke="none"/>' +
  '<path fill="#fff0c2" d="M-10 22L2 37L13 18ZM-29 29L-23 27L-17 50Z" stroke="none"/>' +
  '<path fill="none" stroke="#ffb746" stroke-width="3" d="M-15 24L-7 53M19 24L14 53"/>' +
  '<path fill="#f9b760" d="M-15-10L13-12L16 1L22 8L16 10L14 21L3 26L-12 18L-18 8Z"/>' +
  '<path fill="#ae5025" stroke="none" d="M-13-6L-5-5L-1 5L-7 6L-4 13L7 22L-12 16Z"/>' +
  '<path fill="#131e27" d="M-18-9H-7L-11 9L-16 13L-18 4ZM2 3L13-1L11 4ZM-7 14Q-2 7 8 9L21 14L10 15L6 13Q-2 18-9 19Z" stroke="none"/>' +
  (sentry ? '<path fill="#242932" d="M-12 10Q-8 22 15 15L11 27L3 34L-10 26Z"/>' : '') +
  '<path fill="#16232b" d="M-20-8L-16-24Q-4-30 14-23L16-8L-16-5Z"/>' +
  '<path fill="#c92918" d="M-17-21Q-2-32 14-23L11-18Q-9-23-17-17Z"/>' +
  '<path stroke="#f7b448" fill="none" stroke-width="1.5" d="M-13-14L11-16M0-12L5-18M2-18L7-12"/>' +
  '</g>';
const horse =
  '<path fill="#151f2b" d="M7 98L15 65L6 74L14 44L11 46Q21 26 45 22L57 1L60 17L75 6L71 28L94 61Q96 78 79 79L69 70L54 66L46 99Z"/>' +
  '<path fill="#ae4a20" d="M17 95Q27 41 55 27L60 6L63 24L73 16L70 31L91 60L82 74L67 66L54 64L41 95Z"/>' +
  '<path fill="#ffbd59" stroke="none" d="M21 86L32 49L53 30L46 47ZM53 28L62 26L78 48L59 40L55 48L40 58Z"/>' +
  '<path fill="#ffe7ae" stroke="none" d="M67 29L73 45L89 58L84 62L73 55L63 38Z"/>' +
  '<path fill="#15212b" d="M55 40L66 44L63 48L58 46ZM74 68L81 59L93 65L88 75L80 75Z"/>' +
  '<path fill="none" stroke-width="4.8" d="M53 24L50 55L76 68L22 76M71 56L81 49"/>' +
  '<path fill="none" stroke="#ffcf66" stroke-width="2" d="M53 24L50 55L76 68L22 76M71 56L81 49"/>' +
  '<path fill="#f5ac39" d="M46 55L53 47L60 56L54 63Z"/>';
export function printUnit(kind: UnitCard) {
  if (kind === 'vuk') return hero;
  const art =
    kind === 'band'
      ? head(23, 47, 0.72) + head(78, 47, 0.72) + head(50, 41, 1.19)
      : kind === 'guard'
        ? head(49, 39, 1.33, true) +
          '<path fill="#604529" d="M74 54L97 61L93 82L76 99L59 87L56 62Z"/><path fill="#c3391d" stroke="#ffe085" d="M75 60L91 65L88 80L76 92L64 82L61 65Z"/><path fill="#ffdc82" stroke="none" d="M73 64H79V72H86V77H79V86H73V77H66V72H73Z"/>'
        : horse;
  return (
    '<svg viewBox="0 0 100 96" aria-hidden="true" stroke="#12212a" stroke-width="3" stroke-linejoin="round">' +
    art +
    '</svg>'
  );
}
export function card(kind: UnitCard, i: number) {
  const u = units[kind];
  return (
    '<button data-action="card-' +
    kind +
    '" aria-label="' +
    u.name +
    ' · ' +
    (u.cost ? u.cost + ' zaliha' : 'bez troška') +
    '" class="card ' +
    kind +
    '"><span class="print">' +
    printUnit(kind) +
    '</span><b>' +
    u.name +
    '</b><em>' +
    (u.cost || icon('star')) +
    '</em><kbd>' +
    (i + 1) +
    '</kbd><small></small></button>'
  );
}
