import { Cover } from '../../src/art/cover.ts';
import { icon, primary, tool } from '../../src/art/icons.ts';
import eagle from '../../src/art/eagle.svg?raw';
import warrior from '../../src/art/warrior.svg?raw';
import horse from './dorat.svg?raw';
import title from './galop.svg?raw';

export const shoeIcon =
  '<svg class="icon" aria-hidden="true" viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd"><path style="fill-rule:evenodd" d="M3 4H12V8H10C4 27 28 27 22 8H20V4H29L28 8C37 38-5 38 4 8ZM6 9v3H8V9ZM5 15v3H7V15ZM8 21l2 2 1-1-2-2ZM15 24v2H17V24ZM21 22l1 1 2-2-1-1ZM25 15v3H27V15ZM24 9v3H26V9Z"/></svg>';
// Reprint just the coat inks to keep the tack and gold fittings intact.
const pigment = [
  ['#e38e42', '#667985', '#eee2cc'],
  ['#ad4f29', '#3c515d', '#cac3b0'],
  ['#76301f', '#22343e', '#9b9e99'],
  ['#391f25', '#17232c', '#586575'],
  ['#562626', '#263543', '#717879'],
  ['#8e3e24', '#344953', '#a7a89f'],
  ['#c8642d', '#415664', '#e5d7b7'],
  ['#e88942', '#6c8392', '#eddbb6'],
  ['#321f23', '#0e1d29', '#6b6668'],
  ['#652b23', '#1a2d38', '#757779'],
  ['#e47b35', '#536b7a', '#ffebc1'],
  ['#ffc363', '#a2a7a0', '#fff4d4'],
  ['#f7a04f', '#7e939e', '#faf1dd'],
  ['#793321', '#263947', '#979e9e'],
  ['#c9612a', '#475a60', '#c6c7bd'],
  ['#f48c3b', '#475f6e', '#dfd5c2'],
  ['#ae4e2b', '#283f4a', '#a9aeaa'],
  ['#ee823a', '#51646e', '#e4d8c1'],
  ['#421f21', '#14232f', '#6c7071'],
  ['#9e4324', '#2b404f', '#aaa89f'],
  ['#d7692f', '#45535a', '#cec6b7'],
  ['#c16132', '#495e6a', '#dedbc8'],
  ['#bd5728', '#4d5d6a', '#d1cdbd'],
];
export function engraving(coat: number, miniature = false) {
  let svg = horse;
  if (coat) for (const row of pigment) svg = svg.replaceAll(row[0], row[coat]);
  if (miniature)
    svg = svg
      .replace('0 0 900 820', '0 60 550 620')
      .replace(/(id="|href="#|url\(#)(boss|burr|fret|bay)/g, '$1horse' + coat + '-$2');
  return svg;
}
export function coverMenu(horseId: number) {
  return `<canvas class="panorama" aria-hidden="true"></canvas><canvas class="wind" aria-hidden="true"></canvas>
    <div class="portrait" aria-hidden="true"><div class="vuk">${warrior}</div><div class="mount">${engraving(horseId)}</div></div>
    <div class="footshade"></div>
    <div class="mast"><div class="crest">${eagle}</div>
        <h1 aria-label="Galop · Crna Gora 1876">${title}<span class="date">CRNA GORA <b>✦</b> 1876</span></h1>
    </div>
    <div class="start">${primary('play', 'Igraj')}</div>
    <nav aria-label="Glavni meni">
      <button data-action="tracks">${icon('flag')}<span>Trke</span></button><i></i>
      <button data-action="stable">${shoeIcon}<span>Konji</span></button><i></i>
      <button data-action="help">${icon('gamepad')}<span>Kako igrati</span></button>
    </nav>
    <div class="tools">${tool('sound', 'Zvuk', 'sound')}${tool('screen', 'Cijeli ekran', 'fullscreen')}</div>`;
}

export class Poster extends Cover {
  resize(w: number, h: number) {
    super.resize(w, h);
    const width = this.small ? Math.min(w * 1.17, h * 0.815) : Math.min(w * 0.67, h * 1.2);
    const top = this.small ? h * 0.275 : Math.max(0, h - width * 0.96);
    const left = this.small ? w * 0.57 - width * 0.48 : Math.max(w * 0.45, w - width * 0.984);
    this.el.querySelector<HTMLElement>('.portrait')!.style.cssText =
      'width:' + width + 'px;height:' + (width * 820) / 900 + 'px;left:' + left + 'px;top:' + top + 'px';
  }
}
