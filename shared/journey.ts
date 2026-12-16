import { icon } from './stage.ts';
import { random } from '../src/math.ts';

// The printed route shares normalized coordinates with the HTML buttons.
const pins = [
  [14, 67],
  [47, 58],
  [82, 71],
  [86, 23],
  [57, 18],
  [20, 25],
];
export function stars(rating: number) {
  return (
    '<span class="route-stars" aria-label="' +
    rating +
    ' od 3">' +
    [1, 2, 3].map((k) => '<i class="' + (rating >= k ? 'lit' : '') + '">' + icon('star') + '</i>').join('') +
    '</span>'
  );
}
function relief(count: number) {
  const r = random(1876);
  let land = '';
  for (let k = 0; k < 150; k++) {
    const x = r() * 720,
      y = r() * 400,
      s = 0.45 + r() * 0.92;
    const tree = k % 3 === 0;
    land +=
      '<g transform="translate(' +
      x.toFixed(1) +
      ' ' +
      y.toFixed(1) +
      ') scale(' +
      s.toFixed(2) +
      ')" opacity="' +
      (0.26 + r() * 0.52).toFixed(2) +
      '">' +
      (tree
        ? '<path d="M0-29L-9-9L-4-11L-13 1L12-1L5-10L8-9Z" fill="#5a632d"/><path d="M0-25V4M0-10L8-2M-5-7L0-13" fill="none" stroke="#363c23" stroke-width="2"/>'
        : '<path d="M-30 10L-12-10L-5-15L0-28L12-13L18-8L31 8Z" fill="#c6904a"/><path d="M-27 8L-12-9L-5-14L0-28L11-12L5-16L-9 8Z" fill="#fff2ba"/><path d="M-30 9L-12-10L-5-15L0-28L12-13L18-8L31 8M1-23L-1-6M6-12L14 2M6-5L9 1M-13-7L-19 6" stroke-width="1.7" stroke="#73471d" fill="none"/>') +
      '</g>';
  }
  const route = pins
    .slice(0, count)
    .map(([x, y]) => (x * 7.2).toFixed(1) + ' ' + y * 4)
    .join(' L');
  return (
    '<svg viewBox="0 0 720 400" preserveAspectRatio="none" class="relief" aria-hidden="true"><defs><linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#36747c"/><stop offset="1" stop-color="#82aca1"/></linearGradient></defs>' +
    '<path d="M484-23Q374 65 471 136T428 246Q312 250 256 296T164 431" stroke="#55351f" fill="none" stroke-width="19"/><path d="M484-23Q374 65 471 136T428 246Q312 250 256 296T164 431" stroke="url(#river)" fill="none" stroke-width="15"/>' +
    land +
    '<path d="M' +
    route +
    '" fill="none" stroke="#f8d196" stroke-linejoin="round" stroke-width="15"/><path d="M' +
    route +
    '" fill="none" stroke="#852614" stroke-dasharray="9 6" stroke-width="4.8" stroke-linejoin="round"/>' +
    '<g transform="translate(46,54)" stroke="#8e491c" fill="none"><circle r="25" stroke-width="2"/><circle r="30" stroke-dasharray="1 3"/><path d="M0-39L6-6L31 0L6 5L0 34L-6 5L-31 0L-5-6Z" fill="#7d3b24"/><path d="M0 0V-35L-5-6ZM0 0L28 0L5-5ZM0 0V31L5 4ZM0 0H-28L-5 4Z" fill="#fff3c2"/></g></svg>'
  );
}
export function chart(levels: string[], scores: number[], open: number, current: number) {
  const controls = levels
    .map((label, i) => {
      const [x, y] = pins[i];
      return (
        '<button data-action="chapter-' +
        i +
        '" style="left:' +
        x +
        '%;top:' +
        y +
        '%" ' +
        (i > open ? 'disabled' : '') +
        ' class="' +
        (i === current ? 'pending' : '') +
        '" aria-label="' +
        (i + 1) +
        '. ' +
        label +
        ' · ' +
        (i > open ? 'Zaključano' : scores[i] + ' od 3') +
        '"><b>' +
        (i > open ? icon('lock') : i + 1) +
        '</b><span>' +
        label +
        '</span>' +
        stars(scores[i]) +
        '</button>'
      );
    })
    .join('');
  return '<div class="trail-map">' + relief(levels.length) + controls + '</div>';
}
