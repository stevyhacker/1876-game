import { Cover } from '../../src/art/cover.ts';
import { random } from '../../src/math.ts';
import warrior from '../../src/art/warrior.svg?raw';
import word from './title.svg?raw';
import { poster } from '../../shared/stage.ts';

// A folded relief map with cut-paper hills, inked roads and two field pins.
function map() {
  const r = random(1876);
  let hills = '';
  for (let i = 0; i < 100; i++) {
    const x = Math.floor(r() * 860),
      y = Math.floor(r() * 251);
    const h = 18 + r() * 30;
    if (Math.abs(x * 0.2 + y - 200) < 37) continue;
    hills +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') scale(' +
      (h / 37).toFixed(2) +
      ')"><path fill="#ad7243" d="M-28 11L-6-7L1-21L13-5L34 8L13 4L0 9L-9 4Z"/><path fill="#fce4a8" d="M-27 10L-4-8L1-20L6-6L-2-11L-10 3L-9-4Z"/><path fill="none" stroke="#75452f" stroke-width="1.8" d="M-26 6L-4-9L1-21L11-8L27 2M6-9L20 3M3-4L14 5M1 0L6 6"/></g>';
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" aria-hidden="true">' +
    '<defs><linearGradient id="skin" x2=".17" y2="1"><stop stop-color="#ffe2a0"/><stop offset=".64" stop-color="#e6a758"/><stop offset="1" stop-color="#8e512e"/></linearGradient>' +
    '<linearGradient id="roll" x2="0" y2="1"><stop stop-color="#a56032"/><stop offset=".22" stop-color="#ffe3a6"/><stop offset=".38" stop-color="#eeab5c"/><stop offset=".8" stop-color="#ab5431"/><stop offset="1" stop-color="#512b23"/></linearGradient>' +
    '<clipPath id="land"><path d="M140 262L804 173L1044 397L235 534Z"/></clipPath>' +
    '<g id="pin" stroke="#2b2423" stroke-linejoin="round"><path stroke="none" fill="#70331f" d="M0 0L84 9L81 12L-7 8L-12 2Z"/><ellipse cy="-2" rx="22" ry="7" fill="#8b3523" stroke-width="4"/><ellipse cy="-7" rx="20" ry="6.6" fill="#efb34d" stroke-width="3"/><path fill="#e4a13e" stroke-width="4" d="M-11-10L-6-21L-5-127L5-127L5-21L12-10Q0-5-11-10Z"/><path stroke-width="4" fill="#ffc25c" d="M-6-131L0-150L6-132L0-126Z"/>' +
    '<path fill="#c72415" stroke-width="5" d="M0-122Q62-108 89-135L94-77Q42-62 0-72Z"/><path d="M7-114L32-112L34-79L8-78Z" fill="#e54a19" stroke="none"/><path fill="#ffe9ae" stroke="none" d="M37-116H49V-102L92-108V-98L49-92V-76H37V-92L4-94V-104L37-102Z"/><path fill="#631e1e" opacity=".47" stroke="none" d="M56-120L79-129L77-76L57-72Z"/></g></defs>' +
    '<path fill="#12202a" d="M-95 390L72 287L921 153L1120 310V585H0Z"/>' +
    '<path d="M97 251L814 139L1095 423L204 589Z" fill="url(#skin)" stroke="#291f22" stroke-width="9"/>' +
    '<path d="M167 267L788 173L1014 402L254 527Z" fill="none" stroke="#693720" stroke-width="3"/>' +
    '<g clip-path="url(#land)"><g transform="matrix(.94 -.14 .37 .86 148 277)">' +
    hills +
    '<path d="M27 271Q90 150 165 182T293 179T462 131T630 88T813 14" fill="none" stroke="#ac3121" stroke-width="7" stroke-dasharray="16 7"/>' +
    '<path d="M480 293Q524 210 466 205T431 137Q470 110 428 70T438-19" fill="none" stroke="#508277" stroke-width="9"/>' +
    '<path d="M480 293Q524 210 466 205T431 137Q470 110 428 70T438-19" fill="none" stroke="#fff5bb" stroke-width="2"/>' +
    '<g transform="translate(694 170) scale(1.1 .74)" stroke="#6e3320" fill="none"><circle r="58" stroke-width="4"/><circle r="48" stroke-width="2"/><circle r="53" stroke-width="5" stroke-dasharray="2 5"/><path fill="#883a20" stroke-width="2" d="M0-78L11-12L78 0L12 12L0 70L-13 10L-70 0L-10-10Z"/><path fill="#f9cb74" d="M0 0V-70L-9-8ZM0 0H74L10-10ZM0 0V68L10 9ZM0 0H-68L-10 8Z"/></g>' +
    '</g><path fill="#813b1e" opacity=".27" d="M370 207L565 528L615 501ZM629 161L831 480L892 457Z"/><path fill="#ffedb0" opacity=".47" d="M574 522L365 202L519 552ZM627 160L851 490L815 508Z"/></g>' +
    '<g transform="translate(30 281) rotate(-9)" stroke="#35231f" stroke-width="6"><path fill="url(#roll)" d="M25 0Q-4-26 30-55L655-57L706 0Z"/><path fill="#ffe5a5" d="M0 1Q-8-49 23-56Q48-56 46-11L90 4Z"/><path fill="url(#roll)" d="M67-8L150 291L85 296L3-7Q26-36 67-8Z"/><ellipse cx="117" cy="293" rx="34" ry="22" fill="#ecae5d"/><ellipse cx="119" cy="293" rx="17" ry="11" fill="#592720"/><path fill="#fbe1a2" stroke="none" d="M16-8L29-16L107 251Z"/></g>' +
    '<use href="#pin" transform="translate(601 310) scale(.75)"/><use href="#pin" transform="translate(358 418) scale(1.26)"/>' +
    '<path fill="#fff4b1" d="M351 388H356V266H351Z"/></svg>'
  );
}
export const menu = poster(
  'Vojvoda',
  word,
  '<div class="commander">' + warrior + '</div><div class="map-scroll">' + map() + '</div>',
  [
    ['campaign', 'Pohod', 'map'],
    ['free', 'Slobodna igra', 'flag'],
    ['help', 'Kako igrati', 'gamepad'],
  ],
);
export class Commander extends Cover {
  resize(w: number, h: number) {
    super.resize(w, h);
    const width = this.small ? Math.min(w * 1.19, h * 0.725) : Math.min(w * 0.61, h * 1.08);
    const left = this.small ? w * 0.51 - width * 0.5 : w * 0.749 - width * 0.5;
    const top = this.small ? h * 0.278 : Math.max(h * 0.017, h - width * 1.09);
    this.el.querySelector<HTMLElement>('.portrait')!.style.cssText =
      'width:' + width + 'px;height:' + width * 1.1 + 'px;left:' + left + 'px;top:' + top + 'px';
  }
}
