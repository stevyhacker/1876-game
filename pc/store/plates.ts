// The store art uses the same draw calls and letterpress cuts as the games.
// Compose for each crop instead of stretching a landscape title screen.
import { paper } from '../../src/art/cover.ts';
import { Frontispiece } from '../../v2/src/cover.ts';
import { Pasture } from '../../v6/src/cover.ts';
import { Dusk } from '../../v5/src/cover.ts';
import odbrana from '../../v2/src/odbrana.svg?raw';
import planinka from '../../v6/src/planinka.svg?raw';
import katun from '../../v6/src/title.svg?raw';
import theLast from '../../mobile/junak/the-last.svg?raw';
import hero from '../../mobile/junak/hero.svg?raw';
import first from '../../v5/src/first.svg?raw';
import last from '../../v5/src/last.svg?raw';
import eagle from '../../src/art/eagle.svg?raw';
import { brush } from '../../src/art/icons.ts';
import { badge, type Emblem } from '../core/engraving.ts';
type Game = 'odbrana' | 'junak' | 'katun';
type Request = { game: Game; en: boolean; demo: boolean; format: string };

paper();
async function plate({ game, en, demo, format }: Request) {
  const { innerWidth: w, innerHeight: h } = window;
  const portrait = w < h,
    tiny = format === 'small',
    logo = format === 'logo',
    wide = format === 'hero',
    dusk = game === 'junak';
  const mark = { odbrana, katun, junak: en ? theLast + hero : first + last }[game];
  document.body.className = [game, format, portrait ? 'tall' : 'wide', demo ? 'trial' : ''].join(' ');
  document.body.innerHTML = '';
  if (!logo) {
    document.body.innerHTML = `<div id="cover"><canvas class="panorama"></canvas>
      <div class="portrait">${game === 'katun' ? planinka : ''}</div>
      <canvas class="wind"></canvas><div class="motes"></div></div>
      <div class="edge"></div><div class="grain"></div>`;
    const Cover = { odbrana: Frontispiece, katun: Pasture, junak: Dusk }[game];
    const scene = new Cover(document.querySelector<HTMLElement>('#cover')!);
    const focus = wide
      ? { odbrana: 0.55, katun: 0.51, junak: 0.52 }[game]
      : portrait
        ? undefined
        : { odbrana: 0.784, katun: 0.72, junak: 0.765 }[game];
    scene.resize(w, h, focus);
    scene.paint(demo ? 4.1 : 1.84);
    if (wide) return;
  }
  const title = document.createElement('div');
  title.id = 'letterpress';
  title.innerHTML = `<div class="crest">${eagle}</div><div class="mark">${mark}</div>
    <div class="year">${game === 'katun' ? '' : (en ? 'Montenegro' : 'Crna Gora') + ' <span>✦</span> '}1876</div>`;
  const width = logo
    ? 0.936
    : portrait
      ? dusk
        ? 0.755
        : 0.864
      : tiny
        ? dusk
          ? 0.52
          : 0.552
        : dusk
          ? 0.448
          : 0.494;
  title.style.width = width * w + 'px';
  title.style.fontSize = (width * w) / 100 + 'px';
  document.body.append(title);
  if (demo) {
    const stripe = document.createElement('div');
    stripe.className = 'trial-mark';
    stripe.innerHTML = brush() + '<b>DEMO</b>';
    if (portrait) document.body.append(stripe);
    else title.append(stripe);
  }
  await document.fonts.ready;
  const available = logo
    ? 0.91
    : portrait
      ? dusk
        ? 0.263
        : game === 'katun'
          ? 0.212
          : 0.248
      : tiny
        ? 0.79
        : 0.634;
  const scale = Math.min(1, (h * available) / title.offsetHeight);
  const x = portrait || logo ? 0.5 : tiny ? 0.307 : 0.289;
  const y = logo ? 0.5 : portrait ? (game === 'katun' ? 0.127 : 0.154) : tiny ? 0.39 : dusk ? 0.316 : 0.276;
  title.style.left = x * w + 'px';
  title.style.top = Math.max(y * h, scale * title.offsetHeight * 0.5 + h * (tiny ? 0.055 : 0.031)) + 'px';
  title.style.transform = 'translate(-50%,-50%) scale(' + scale + ')';
  for (const item of document.querySelectorAll('.mark,.trial-mark,.year,.crest')) {
    const box = item.getBoundingClientRect();
    if (box.width > 0 && (box.x < 4 || box.y < 4 || box.right > w - 4 || box.bottom > h - 4))
      throw Error('Clipped ' + format + ' ' + game + ' ' + item.className);
  }
}
function stamp({ id, unlocked }: { id: Emblem; unlocked: boolean }) {
  document.body.className = 'achievement';
  document.body.innerHTML = badge(id, unlocked);
}
Object.assign(window, { plate, stamp });
