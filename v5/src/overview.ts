import { icon } from '../../shared/stage.ts';
import { chapters } from './chapters.ts';
import { markers, type Marker } from './mission.ts';
import type { Run, Point } from './field.ts';
import { palettes } from '../../shared/country.ts';

const titles = {
  letter: 'Pismo',
  fire: 'Ognjište',
  scout: 'Izviđač',
  chief: 'Tabor',
  home: 'Odredište',
  cart: 'Karavan',
  flag: 'Barjak',
  seal: 'Pečat',
};
const symbol = (p: Marker) =>
  icon(
    p.kind === 'seal'
      ? 'seal'
      : p.kind === 'chief'
        ? 'attack'
        : p.kind === 'home' || p.kind === 'flag'
          ? 'flag'
          : p.lit
            ? 'check'
            : 'target',
  );
export function overview(s: Run, labels = titles) {
  const q = s.quest!,
    a = chapters[q.id],
    p = palettes[a.tone];
  const pos = (v: Point) => 'left:' + (6 + v.x / 21.25 + 44) + '%;top:' + (50 + v.y / 15.62) + '%';
  const roads = a.roads
    .map(
      (line) =>
        '<polyline points="' +
        line.map((v) => v.x + ',' + v.y).join(' ') +
        '" fill="none" stroke="#ffdfa2" stroke-width="39" stroke-linejoin="round"/>',
    )
    .join('');
  const peaks = a.rocks
    .map(
      (v) =>
        '<g transform="translate(' +
        v.x +
        ' ' +
        v.y +
        ')"><path d="M-61 12L-14-46L13-98L53 1Z" fill="' +
        p.rock[0] +
        '"/><path d="M-61 12L13-98L0-25Z" fill="' +
        p.rock[2] +
        '"/></g>',
    )
    .join('');
  const groups = s.enemies
    .map(
      (v) =>
        '<circle cx="' +
        v.x +
        '" cy="' +
        v.y +
        '" r="' +
        (v.type === 'chief' ? 36 : 17) +
        '" fill="#c62c1c" stroke="#3e1110" stroke-width="6"/>',
    )
    .join('');
  const pins = markers(s)
    .map(
      (pin) =>
        '<button data-action="walk-' +
        pin.index +
        '" style="' +
        pos(pin) +
        '" class="pin-' +
        pin.kind +
        '" aria-label="' +
        labels[pin.kind] +
        '" ' +
        (pin.lit ? 'disabled' : '') +
        '>' +
        symbol(pin) +
        '</button>',
    )
    .join('');
  return (
    '<div class="overview" style="background:' +
    p.field[1] +
    '"><svg viewBox="-1062 -781 2124 1562" preserveAspectRatio="none" aria-hidden="true">' +
    roads +
    peaks +
    groups +
    '</svg>' +
    pins +
    '<span style="' +
    pos(s.hero) +
    '"></span></div>'
  );
}
