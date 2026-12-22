import { button, clean, t, icon, key, fmt, pic, tool, tip, steam } from '../core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { leaders, conditions, type Captain, type Climate } from '../../mobile/odbrana/campaign.ts';
import { type Chart, troops, width, height } from './chart.ts';

const words = {
  terrain: t('Predio', 'Terrain'),
  roads: t('Putevi', 'Roads'),
  sites: t('Gradilišta', 'Sites'),
  waves: t('Talasi', 'Waves'),
  road: t('Put', 'Road'),
  tools: t('Pribor', 'Tools'),
  wave: t('Talas', 'Wave'),
};
const instructions = [
  t(
    'Odredi uslove odbrane. Oblačići ispod karte prikazuju pravila vremena.',
    'Set the terms of the defence. The forecast below the chart shows the weather effect.',
  ),
  t(
    'Povuci tačku. Klik na prazno dodaje krivinu izabranom putu. Desni klik uklanja tačku.',
    'Drag any knot. Click beside a stretch of the selected road to bend it there. Right-click a knot to remove it.',
  ),
  t(
    'Klik gradi, desni klik uklanja. Ostavi dovoljno mjesta između gradilišta i puta. Potrebno je pet gradilišta.',
    'Click to place a site, drag to move it, right-click to remove it. Leave space by the road. Keep at least five.',
  ),
  t(
    'Izaberi put pa dodaj odred. Svi putevi napadaju u istom talasu. Pritisni znak odreda da ga ukloniš.',
    'Select a road, then add a unit. All roads march in the same wave. Click a unit in the roster to remove it.',
  ),
];
const option = (id: number | string, text: string, current: string | number) =>
  `<option value="${id}"${id === current ? ' selected' : ''}>${text}</option>`;
const select = (title: string, k: string, rows: string) =>
  `<label>${title}<select data-prop="${k}">${rows}</select></label>`;
const names = [
  t('Pješaci', 'Infantry'),
  t('Izviđači', 'Scouts'),
  t('Garda', 'Guards'),
  t('Konjica', 'Cavalry'),
  t('Barjaktar', 'Banner'),
];
const counts = [4, 4, 2, 3, 1];
const troop = (i: number) => icon((['attack', 'jump', 'seal', 'dash', 'flag'] as const)[i]);
export function tools(c: Chart, tab: number, lane: number, wave: number, n: number) {
  const roads = `<div class="o-roadlist">${c.roads.map((_, i) => button('edit-lane:' + i, words.road + ' ' + (i + 1), 'small' + (i === lane ? ' chosen' : ''))).join('')}</div>`;
  const body = [
    `${select(
      t('Predio', 'Landscape'),
      'terrain',
      [
        [0, t('Dolina', 'Valley')],
        [2, t('Prevoj', 'Pass')],
        [3, t('Krš', 'Karst')],
      ]
        .map(([k, v]) => option(k, String(v), c.terrain))
        .join(''),
    )}
      ${select(
        t('Vrijeme', 'Weather'),
        'weather',
        Object.keys(conditions)
          .map((k) => option(k, word(conditions[k as Climate]).split(' · ')[0], c.weather))
          .join(''),
      )}
      ${select(
        t('Zapovjednik na kraju', 'Final commander'),
        'boss',
        option('', t('Nema', 'None'), c.boss ?? '') +
          Object.keys(leaders)
            .map((k) => option(k, word(leaders[k as Captain][0]), c.boss ?? ''))
            .join(''),
      )}
      ${[
        ['money', t('Početno zlato', 'Starting gold'), 100, 950, c.money],
        ['force', t('Snaga vojske', 'Enemy strength'), 60, 280, c.force],
      ]
        .map(
          ([id, name, lo, hi, v]) =>
            `<label>${name}<output>${v}${id === 'force' ? '%' : ''}</output><input type="range" data-prop="${id}" value="${v}" min="${lo}" max="${hi}" step="5"></label>`,
        )
        .join('')}`,
    `${roads}
      ${
        lane
          ? select(
              t('Spoji sa tačkom', 'Join main road at'),
              'join',
              c.roads[0].nodes
                .slice(1, -1)
                .map((_, i) => option(i + 1, fmt(i + 2), c.roads[lane].join))
                .join(''),
            )
          : ''
      }
      <div class="p-strip">${button('edit-addroad', '+ ' + words.road, 'small', '', c.roads.length === 4)}${button('edit-cutroad', '− ' + words.road, 'small', '', !lane)}</div>
      <p class="p-sub">${t('Putevi se spajaju sa glavnim putem i dijele isti barjak. Dodaj do četiri puta.', 'Up to four roads can converge on one flag. Set each branch’s junction using the numbered knots.')}</p>`,
    `<h3>${n} / 22</h3>${button('edit-auto', pic('restart', t('Rasporedi iznova', 'Auto-place sites')), 'small', '', !c.plots)}
      <p class="p-sub">${c.plots ? t('Ručni raspored. Promjene puta moraju zaobići gradilišta.', 'Manual arrangement. Road edits must clear these sites.') : t('Automatski raspored prati put dok ga mijenjaš.', 'Sites will follow the road as you edit it until you place or move one.')}</p>`,
    `<div class="o-wavebar">${button('edit-prev', '‹', 'small', '', wave === 0)}<b>${words.wave} ${wave + 1} / ${c.waves.length}</b>${button('edit-next', '›', 'small', '', wave === c.waves.length - 1)}</div>
      <div class="p-strip">${button('edit-addwave', '+ ' + words.wave, 'small', '', c.waves.length === 12)}${button('edit-cutwave', '− ' + words.wave, 'small', '', c.waves.length === 1)}</div>
      ${roads}
      <div class="o-roster">${
        Array.from(c.waves[wave][lane])
          .map((v, i) =>
            button(
              'edit-delete:' + i,
              troop(troops.indexOf(v)),
              'small',
              t('Ukloni odred', 'Remove squad') + ' · ' + names[troops.indexOf(v)],
            ),
          )
          .join('') || '—'
      }</div>
      <div class="o-invasive">${names.map((s, i) => button('edit-addunit:' + i, troop(i) + s + ' ×' + counts[i], 'small', '', c.waves[wave][lane].length >= 6)).join('')}</div>`,
  ][tab];
  return `<div class="o-editor-tabs">${[words.terrain, words.roads, words.sites, words.waves].map((title, i) => button('edit-tab:' + i, title, 'small' + (i === tab ? ' chosen' : ''))).join('')}</div>
    <div class="o-properties">${body}</div><p class="o-explain">${instructions[tab]}</p>`;
}
export function studio(c: Chart, passed: boolean, undo: boolean, redo: boolean) {
  return `<header class="o-ribbon">
    ${tool('home', 'prev', t('Nazad', 'Back') + ' · Esc')}
    <span class="p-kicker">${t('Kartograf', 'Map editor')}</span>
    <input id="o-mapname" aria-label="${t('Naziv', 'Name')}" maxlength="42" value="${clean(c.name)}">
    <i></i>
    ${button('edit-undo', '↶', 'small', 'Ctrl + Z', !undo)}${button('edit-redo', '↷', 'small', 'Ctrl + Y', !redo)}
    ${button('edit-library', pic('book', t('Zbirka', 'Library')), 'small')}
    ${button('edit-play', pic('play', t('Isprobaj', 'Playtest')) + key('F5'), 'primary')}
  </header>
  <div class="o-studio">
    <div class="o-drafting">
      <div class="o-blueprint">
        <canvas id="o-chart" width="${width}" height="${height}" aria-label="${t('Karta puta', 'Road map')}"></canvas>
        <div class="o-chart-label p-strip"></div>
      </div>
      <div class="o-shelf">
        <div class="p-strip">
        ${button('edit-new', '+ ' + t('Nova karta', 'New map'), 'small')}
        ${button('edit-load', t('Uvezi', 'Import'), 'small')}
        ${button('edit-export', t('Izvezi', 'Export'), 'small')}
        ${steam.workshop ? button('edit-share', 'Steam Workshop', 'small') : ''}
        </div>
        <span class="p-sub"${tip(t('Promjene se čuvaju automatski.', 'Changes save automatically.'))}>${icon(passed ? 'seal' : 'check')} ${passed ? t('Odbranjena', 'Playtest won') : t('Automatsko čuvanje', 'Autosave')}</span>
      </div>
    </div>
    <aside class="o-toolbox" data-hints-left></aside>
  </div>`;
}
