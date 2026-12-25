import { t, button, icon, tool, key, tip, pic, clean } from '../core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { face, sign } from '../../mobile/katun/graphics.ts';
import {
  chief,
  affordable,
  weatherText,
  field,
  recipes,
  craftable,
  contents,
  type Stock,
  type Bill,
  type Words,
} from '../../mobile/katun/household.ts';
import {
  landName,
  description,
  tasks,
  place,
  year,
  journey,
  seasons,
  resource,
  weatherName,
} from '../../mobile/katun/panels.ts';
import { token, weather } from '../../v6/src/produce.ts';
import {
  board,
  capacity,
  has,
  plans,
  wild,
  plotList,
  feedCost,
  heatCost,
  supplies,
  wilds,
  type Kind,
} from '../../v6/src/year.ts';
import { danger, removable, canLeave, type Estate } from './estate.ts';
import { glyph, sketch } from './icons.ts';

export type Side = 'tasks' | 'build' | 'inspect' | 'craft';
export const bill = (price: Bill, s?: Estate) =>
  `<span class="k-bill">${Object.entries(price)
    .map(
      ([k, n]) =>
        `<span class="${s && !s.creative && s.stock[k as Stock] < n ? 'lacks' : ''}" aria-label="${resource(k as Stock)} ${n}">${sign(k as Stock)}${n}</span>`,
    )
    .join('')}</span>`;
export const tiny = (id: string, text: string, disabled = false, selected = false, hint = '') =>
  button(id, text, 'small' + (selected ? ' chosen' : ''), hint, disabled);
export const back = (name: string) =>
  `<div class="k-caption"><h3>${name}</h3>${tool('tasks', 'close', 'Esc')}</div>`;
export const short = (title: string, v: string) => `<div><b>${v}</b><small>${title}</small></div>`;
const flavor: Words[] = [
  [
    'Napasi stado pa prikupi sijeno. Sjenik će čuvati zalihe za zimu.',
    'Graze the flock, then cut hay in a meadow. A hay shed will keep the winter stores dry.',
  ],
  [
    'Na planini je mlijeko obilno. Podigni kolibu i mljekar, pa povedi stado na ispašu.',
    'Raise a hut and a dairy in the highlands. Graze the flock so the dairy can turn milk into cheese.',
  ],
  [
    'Porodica se vratila u selo. Razmijeni sir i podigni staju prije prvog mraza.',
    'Back in the village, trade your cheese and build a barn before the first frost.',
  ],
  [
    'Dani su kratki. Nahrani stado i ugrij dom.',
    'Days are short. Feed the flock in its barn and warm the house.',
  ],
];
export const demoNames = [
  t('Prva ispaša', 'First grazing'),
  t('Izdig', 'Ascent'),
  t('Jesenji pazar', 'Autumn market'),
];
const tabs = () => [
  ['tasks', icon('home'), t('Imanje', 'Estate')],
  ['build', glyph('tools'), t('Gradnja', 'Build')],
  ['craft', glyph('spindle'), t('Zanati', 'Craft')],
  ['market', glyph('fair'), t('Pazar', 'Market')],
  ['flock', glyph('flock'), t('Stado', 'Flock')],
  ['family', glyph('people'), t('Porodica', 'Family')],
  ['journal', icon('book'), t('Ljetopis', 'Journal')],
];
export const tabKeys = () => tabs().map((a) => a[0]);
export function screen(s: Estate) {
  return `<header class="k-top">
    ${tool('pause', 'book', t('Meni', 'Menu') + ' · Esc')}
    <div class="k-town"><b>${place(s)}</b><small id="k-date">${year(s)}</small></div>
    <div class="k-stock">
      ${[...supplies, 'sheep', 'coins'].map((k, i) => `<button data-pc="${k === 'sheep' ? 'flock' : 'pantry'}"${tip(k === 'sheep' ? t('Stado', 'Flock') : resource(k as Stock))}>${k === 'sheep' ? token('sheep') : sign(k as Stock)}<b data-stock="${k}">0</b>${i === 5 ? `<small>/${capacity(s)}</small>` : ''}</button>`).join('')}
    </div>
    <div class="k-speeds">${tiny('clock', icon('pause'), false, false, 'Space')}${[1, 2, 4].map((n) => tiny('pace:' + n, n + '×', false, n === 1, 'F')).join('')}</div>
  </header>
  <section class="k-view"></section>
  <aside class="k-side" data-hints-left><div class="k-sky"></div><div class="k-contents"></div><div class="k-footer"></div></aside>
  <div class="k-dock">${tabs()
    .map(([id, symbol, name], i) =>
      button(id, symbol + '<span>' + name + '</span>' + key(String(i + 1)), 'p-text'),
    )
    .join('')}
   ${button('pantry', glyph('pantry') + key('I'), 'p-text', t('Zalihe', 'Pantry'))}</div>`;
}
export function sky(s: Estate) {
  const image =
    s.climate === 'rain' || s.climate === 'mist'
      ? 'cloud'
      : s.climate === 'snow'
        ? 'snow'
        : s.climate === 'wind'
          ? 'wind'
          : 'sun';
  const dangerNow = danger(s);
  return `<button class="k-weather" data-pc="weather">${glyph(image)}<span><strong>${weatherName(s)}</strong><small>${word(weatherText[s.climate][1])}</small></span>${icon('next')}</button>
    ${dangerNow ? button('weather', glyph('warning') + word(dangerNow.label) + ' <output id="k-storm"></output>', 'k-warning') : ''}`;
}
const travelName = (s: Estate) =>
  __DEMO__ && s.season === 2 ? t('Završi demo', 'Finish demo') : journey[s.season];
export function travelCue(s: Estate) {
  return !s.creative && canLeave(s) ? t('Ciljevi ostvareni', 'Goals complete') + ' · ' + travelName(s) : '';
}
export function tasksPage(s: Estate) {
  const list = tasks(s);
  const title = __DEMO__ ? demoNames[s.season] : place(s);
  const kicker = __DEMO__
    ? t('Poglavlje', 'Chapter') + ' 0' + (s.season + 1) + ' / 03'
    : s.creative
      ? t('Po volji', 'Creative')
      : t('Koljeno', 'Generation') + ' ' + s.house + ' · ' + chief(s).name;
  return `<div class="k-season">${token(weather[s.season])}<div><div class="p-kicker">${kicker}</div><h2>${title}</h2></div></div>
    ${
      s.creative
        ? `<p class="p-sub">${t('Neograničena gradnja. Biraj godišnje doba i preuredi imanje.', 'Build freely, choose the season and rearrange your farm.')}</p><div class="k-tiles">${seasons.map((n, i) => tiny('season:' + i, token(weather[i]) + n, false, i === s.season)).join('')}</div>`
        : `<p class="k-story">${travelCue(s) || word(flavor[s.season])}</p>
      <div class="k-goals">${list.map((g, i) => button('goal:' + i, `<i>${g.done ? icon('check') : i + 1}</i><b>${g.label}</b>${g.done ? '' : icon('next')}`, 'k-goal' + (g.done ? ' complete' : ''))).join('')}</div>`
    }
    <div class="k-chieftain">${button('family', face(s, chief(s)) + `<div>${chief(s).name}<small>${t('Ukućani', 'Family')} ${s.kin.length} · ${t('Kuće', 'Homes')} ${s.families + 1}</small></div>`, 'p-text')}
     ${s.creative ? tiny('theme', icon('flag')) : button('letter', glyph('mail') + (s.choice < 0 ? '<em></em>' : ''), 'k-letter', t('Pismo', 'Letter'))}</div>`;
}
export function catalogue(s: Estate) {
  const items = plotList.filter((k) => (k !== 'home' || s.season !== 1) && (k !== 'hut' || s.season === 1));
  return `${back(t('Gradnja', 'Build'))}
    <div class="k-buildlist">${items.map((k) => `<div ${tip(description(k))}>${button('plan:' + k, sketch(k) + '<b>' + landName(k) + '</b>' + (s.creative ? '' : bill(plans[k].cost, s)), 'k-unit', '', !affordable(s, plans[k].cost))}</div>`).join('')}</div>`;
}
export function placement(s: Estate, k: Kind, from: number) {
  return `${back(from < 0 ? t('Gradnja', 'Build') : t('Premjesti', 'Move'))}
    <div class="k-sample">${sketch(k)}<h2>${landName(k)}</h2>${from < 0 && !s.creative ? bill(plans[k].cost, s) : ''}</div>
    <p>${description(k)}</p><p class="p-sub">${t('Postavi na zeleno mjesto ili pritisni Enter da prihvatiš prijedlog. Desni klik odustaje.', 'Place on a green footprint or press Enter to accept the suggested site. Right-click cancels.')}</p>
    ${button('suggest', key('↵') + t('Predloženo mjesto', 'Suggested site'), 'primary')}${tiny('cancel', t('Odustani', 'Cancel'))}`;
}
export function inspect(s: Estate, i: number) {
  const cell = board(s)[i];
  if (!cell) return tasksPage(s);
  const k = cell.kind;
  if (wild(k))
    return `${back(landName(k))}<div class="k-sample">${sign(wilds[k].good)}${resource(wilds[k].good)} +${wilds[k].n}</div>
    <p class="p-sub">${k === 'pasture' ? t('Kad stado stigne, skupiće mlijeko. Nakon toga samo mijenja pašnjake.', 'The flock gives milk when it arrives, then rotates between rested pastures.') : t('Obnavlja se', 'Recovers in') + ' ' + wilds[k].time + 's'}</p>
    ${button('work:' + i, t('Sakupi', 'Gather'), 'primary', '', cell.wait > 0 || (s.season === 3 && ['pasture', 'grass'].includes(k)))}`;
  const p = plans[k],
    crop = field(s, i),
    win = s.season === 3;
  const job =
    k === 'garden' && !win
      ? crop
        ? `<b>${resource((['rye', 'flax', 'cabbage'] as const)[crop.seed])} · ${Math.floor(crop.age * 100)}%</b>
    ${button('tend:' + i, crop.age >= 1 ? t('Žetva', 'Harvest') : crop.watered ? t('Zaliveno', 'Watered') : t('Zalij', 'Water'), 'primary', '', crop.watered && crop.age < 1)}`
        : `<div class="p-kicker">${t('Sjetva', 'Plant')} · ${bill({ hay: 1 }, s)}</div>${(['rye', 'flax', 'cabbage'] as const).map((food, j) => tiny('plant:' + j, sign(food) + resource(food), !affordable(s, { hay: 1 }))).join('')}`
      : k === 'barn' && win
        ? tiny('feed', t('Nahrani', 'Feed') + bill({ hay: feedCost(s) }, s), s.food)
        : k === 'home' && win
          ? tiny('heat', t('Naloži', 'Light fire') + bill({ wood: heatCost(s) }, s), s.heat)
          : k === 'pen'
            ? tiny('flock', glyph('flock') + t('Stado', 'Flock'))
            : k === 'dairy'
              ? tiny('craft', glyph('spindle') + t('Zanati', 'Craft'))
              : k === 'home'
                ? tiny('family', glyph('people') + t('Porodica', 'Family'))
                : '';
  return `${back(t('Imanje', 'Estate'))}
    <div class="k-sample">${sketch(k)}<h2>${landName(k)} ${p.goods ? 'I'.repeat(cell.level) : ''}</h2></div>
    <p>${description(k)}</p>
    ${
      cell.build > 0
        ? `<div class="p-sub">${t('Gradnja', 'Building')} · ${Math.ceil(cell.build)}s</div>`
        : `${job}
      ${p.goods && cell.level < 3 ? button('improve', icon('star') + t('Poboljšaj', 'Upgrade') + (s.creative ? '' : bill(p.cost, s)), 'small', '', !affordable(s, p.cost)) : ''}
      <div class="k-split">${tiny('move', t('Premjesti', 'Move') + key('M'))}${tiny('remove', t('Ukloni', 'Remove'), !removable(s, i))}</div>`
    }`;
}
export function craft(s: Estate) {
  return `${back(t('Zanati', 'Craft'))}
    <div class="p-kicker">${t('Na radu', 'Work queue')} · ${s.work.length}/3</div>
    <div class="k-queue">${s.work.map((job, i) => tiny('undo:' + i, sign(recipes[job.recipe].key) + Math.ceil(job.left) + 's ×', false, false, t('Otkaži posao', 'Cancel job'))).join('') || '<small>' + t('Odaberi proizvod', 'Choose a product') + '</small>'}</div>
    <div class="k-recipes">${recipes.map((r, i) => button('make:' + i, sign(r.key) + `<span><b>${resource(r.key)}</b>${bill(r.cost, s)}</span><small>${r.station && !has(s, r.station) ? landName(r.station) : '+' + r.seconds + 's'}</small>`, 'k-recipe', '', !craftable(s, i))).join('')}</div>`;
}
export function footer(s: Estate) {
  const label = travelName(s);
  return `${
    s.creative
      ? button('pantry', glyph('pantry') + t('Zalihe', 'Pantry'), 'small')
      : `<div class="k-tally">${t('Ugled', 'Reputation')} <b>${icon('star')} ${s.reputation}</b><span>${glyph('people')} ${s.kin.length + s.families * 3}</span></div>
    ${button('next', pic('next', label) + key('↵'), 'primary', '', !canLeave(s))}`
  }`;
}
export const pantry = (s: Estate) =>
  `<div class="k-pantry">${[...supplies, ...contents].map((k) => `<b>${sign(k)}${resource(k)} <strong>${s.stock[k]}</strong></b>`).join('')}</div>`;
export const seasonMessage = (s: Estate) =>
  `<div class="p-kicker">${year(s)}</div><h2>${clean(place(s))}</h2>`;
export const resources = (s: Estate) => [...supplies.map((k) => s.stock[k]), s.sheep.length, s.stock.coins];
