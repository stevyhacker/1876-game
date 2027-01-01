import {
  button,
  el,
  icon,
  pic,
  t,
  key,
  fmt,
  english,
  quit,
  badgeCount,
  locale,
  gold,
  status,
  wishlist,
  tool,
  tip,
} from '../core/desk.ts';
import { brush } from '../../src/art/icons.ts';
import { word } from '../../mobile/core/platform.ts';
import { heroes, doctrines, talents, designs } from '../../mobile/odbrana/arsenal.ts';
import {
  chapters,
  conditions,
  maps,
  leaders,
  titleOf,
  weekAt,
  weekly,
} from '../../mobile/odbrana/campaign.ts';
import { vows, vowOf, seal } from '../../mobile/odbrana/vows.ts';
import { iconsWithin, portrait, postcard } from '../../mobile/odbrana/art.ts';
import { today } from './company.ts';
import { ribbon as watchRibbon } from './watchbook.ts';
import { weeklySky } from './highlands.ts';
import { building } from './battle.ts';
import { touchControls } from './touch.ts';
import { paintAtlas, markers } from './cartography.ts';
import {
  total,
  stars,
  heroOpen,
  team,
  sessions,
  rows,
  group,
  unlocked,
  modeName,
  free,
  victories,
  isStart,
} from './profile.ts';
import eagle from '../../src/art/eagle.svg?raw';
import logo from '../../v2/src/odbrana.svg?raw';

const name = (id: number) => titleOf(id, english);
export const medalsBar = (n: number) =>
  `<span class="o-stars">${[0, 1, 2].map((i) => `<i class="${n > i ? 'bright' : ''}">${icon('star')}</i>`).join('')}</span>`;
export const gear =
  '<svg viewBox="0 0 32 32" class="icon" stroke="currentColor" fill="none" stroke-width="2.5"><circle cx="16" cy="16" r="5"/><circle cx="16" cy="16" r="11"/><path d="M16 1V6M16 26V31M1 16H6M26 16H31M5 5L9 9M23 23L27 27M5 27L9 23M23 9L27 5" stroke-width="4"/></svg>';
export function home() {
  const slot = sessions()[0];
  const quick = valley && !__DEMO__ && !slot && !victories();
  const primary = slot
    ? t('Nastavi', 'Continue')
    : __DEMO__
      ? t('Igraj demo', 'Play demo')
      : quick ? t('Odbrani mlin', 'Defend the mill') : t('Pohod', 'Campaign');
  const act = slot ? 'resume:' + slot.save.config.mode : quick ? 'mill' : 'campaign';
  return `<div class="o-cover-shade"></div><div class="o-print">
    <div class="o-arms">${eagle}</div><h1 aria-label="Odbrana">${logo}</h1>
    <div class="o-year">${t('Crna Gora', 'Montenegro')}  <em>✦</em> 1876</div>
    ${__DEMO__ ? `<div class="o-trial">${t('Tri straže', 'Three watches')}  ·  Demo</div>` : ''}
    </div>
    <nav class="o-play">
    <button class="primary" data-pc="${act}">${brush()}<span>${icon('play')} ${primary}</span></button>
    ${slot ? `<small>${modeName(slot.save.config.mode)} · ${name(slot.save.config.id)}</small>` : ''}
    <div class="o-paths">${slot || quick ? button('campaign', pic('map', t('Pohod', 'Campaign')), 'p-text') : ''}
    ${button('company', pic('flag', t('Družina', 'Company')), 'p-text')}
    ${
      __DEMO__
        ? button('help', pic('book', t('Priručnik', 'Field guide')), 'p-text')
        : button(
            'weekly',
            pic('clock', valley ? t('Izazovi', 'Challenges') : t('Izazov', 'Weekly')),
            'p-text',
          ) + button('editor', pic('map', t('Kartograf', 'Map editor')), 'p-text')
    }
    </div>
    ${valley && !__DEMO__ ? watchRibbon() : ''}
    </nav>
    <div class="o-tools">${locale()}${tool('screen', 'fullscreen', t('Cijeli ekran', 'Fullscreen') + ' · F11')}
    <button class="p-tool" data-pc="settings" aria-label="${t('Podešavanja', 'Settings')}"${tip(t('Podešavanja', 'Settings'))}>${gear}</button></div>
    <div class="o-homefoot"><div class="p-strip">${__DEMO__ ? wishlist() : button('achievements', pic('seal', t('Odlikovanja', 'Achievements') + '  ' + badgeCount()), 'p-text small') + button('help', pic('book', t('Priručnik', 'Field guide')), 'p-text small', 'F1')}
    ${sessions().length > 1 ? button('saves', pic('restart', t('Snimci', 'Saves')), 'p-text small') : ''}</div>
    <div class="p-strip"><small>${status()} &nbsp; · &nbsp; v${__BUILD__}</small>${quit()}</div></div>`;
}
function ribbon(title: string, back = 'home') {
  return `<header class="o-ribbon">${tool(back, 'prev', t('Nazad', 'Back') + ' · Esc')}<div class="p-kicker">${title}</div><i></i><span class="o-total">${icon('star')} ${stars()} / ${total * 3}</span>${button('company', portrait(team.hero) + ' ' + heroes[team.hero].name + (free() ? ` <sup>+${free()}</sup>` : ''), 'small')}${tool('help', 'book', t('Vodič', 'Guide') + ' · F1')}</header>`;
}
export function atlas(ch: number, id: number) {
  const part = chapters[ch],
    area = maps[id],
    locked = !unlocked(id),
    row = rows[id],
    done = row.stars > 0;
  const choices = chapters
    .map(
      (
        c,
        i,
      ) => `<button class="o-tab ${ch === i ? 'current' : ''}" data-pc="region:${i}" ${ch === i ? '' : tip(word(c.note))}>
   <small>${group(i).sealed ? '✦' : group(i).cleared ? '✓' : fmt(i + 1)}</small><b>${word(c.name)}</b></button>`,
    )
    .join('');
  const map = markers(ch)
    .map(([x, y], i) => {
      const k = i + part.start,
        available = unlocked(k);
      return `<button class="o-marker ${id === k ? 'selected' : ''} ${rows[k].stars ? 'won' : ''} ${available ? '' : 'unopened'}" style="left:${x}%;top:${y}%" data-pc="pick:${k}" aria-label="${name(k)}" aria-pressed="${id === k}">
     <i>${available ? i + 1 : icon('lock')}</i><span>${name(k)}</span>${rows[k].stars ? medalsBar(rows[k].stars) : ''}</button>`;
    })
    .join('');
  return (
    ribbon(__DEMO__ ? t('Tri straže · Demo', 'Three watches · Demo') : t('Karta pohoda', 'Campaign atlas')) +
    `<div class="o-page">
    ${__DEMO__ ? '' : `<div role="navigation" class="o-regions">${choices}</div>`}
    <section class="o-atlas">
      <div class="o-paper-area">
        <div class="o-papertitle"><h2>${word(part.name)}</h2><em>✦</em><b>${part.year}</b></div>
        <div class="o-paper"><canvas id="o-atlas"></canvas>${map}</div>
        <p>${word(part.note)}</p>
      </div>
      <div class="o-dispatch">
        <div class="o-caption"><span class="p-kicker">${t('Bitka', 'Battle')} ${fmt(id - part.start + 1)} / ${fmt(part.end - part.start + 1)}</span>${medalsBar(row.stars)}</div>
        <h2>${name(id)}</h2>
        <canvas width="700" height="334" data-road="${id}"></canvas>
        <div class="o-facts">${gold(area.money + team.perks.coins * 25)}<b>${icon('flag')} ${area.waves.length} ${t('talasa', 'waves')}</b><b>${icon('map')} ${area.sites.length} ${t('mjesta', 'sites')}</b></div>
        <p>${word(conditions[area.weather])}</p>
        ${valley && !__DEMO__ && today().map === id ? '<p class="p-gold">✦ ' + t('Dnevna straža', 'Daily watch') + ' · ' + today().description + (today().done ? ' ✓' : '') + '</p>' : ''}
        ${area.boss ? `<div class="o-danger">${icon('attack')}<span><b>${word(leaders[area.boss][0])}</b> · ${word(leaders[area.boss][1])}</span></div>` : ''}
        <div class="o-dispatch-actions">
        ${done && !__DEMO__ ? `<div class="p-strip">${button('launch:valor', pic('seal', t('Zavjet', 'Vow')) + (row.vow ? ' ✓' : ''), 'small', word(vows[vowOf(id)].detail))}${button('launch:endless', pic('clock', t('Straža', 'Endless')) + (row.watch ? ' · ' + row.watch : ''), 'small')}</div>` : ''}
        ${locked ? `<div class="o-locked">${icon('lock')} ${t('Prvo pobijedi', 'First clear')} · ${name(id - 1)}</div>` : button('launch:story', pic('play', done ? t('Ponovi bitku', 'Replay battle') : t('Odbrani put', 'Defend the pass')) + key('↵'), 'primary')}
        </div>
      </div>
    </section></div>`
  );
}
export function engrave(root: HTMLElement, ch: number) {
  const map = el<HTMLCanvasElement>('#o-atlas', root);
  if (map) paintAtlas(map, ch);
  for (const preview of root.querySelectorAll<HTMLCanvasElement>('[data-road]'))
    postcard(preview, maps[+preview.dataset.road!]);
  iconsWithin(root);
}
const valley = typeof __DIORAMA__ !== 'undefined' && __DIORAMA__;
export function company(from: string) {
  return `<header class="o-ribbon">${tool(from, 'prev', t('Nazad', 'Back'))}<div class="p-kicker">${t('Družina', 'Company')}</div><i></i>${valley ? button('armory', pic('seal', t('Oprema', 'Equipment')), 'small') : ''}<span class="o-victories">${t('Pobjede', 'Victories')}  ${victories()}  /  ${total}</span></header>
    <div class="o-guild">
      <div class="o-heroes">${heroes
        .map((h, i) => {
          const ready = heroOpen(i);
          return button(
            'lead:' + i,
            portrait(i) +
              `<div><h3>${h.name}</h3><small>${word(h.from)}</small></div>
        <div class="o-ability"><b>${word(h.ability)}  ·  ${h.wait}s</b>${ready ? word(h.tip) : __DEMO__ && i > 1 ? t('Puna igra', 'Full game') : t('Pobjede', 'Wins') + ' · ' + (__DEMO__ ? 1 : h.unlock)}</div>` +
              icon(ready ? (team.hero === i ? 'check' : 'next') : 'lock'),
            'o-hero ' + (team.hero === i ? 'chosen' : ''),
            '',
            !ready,
          );
        })
        .join('')}</div>
      <div class="o-skill"><h3>${t('Cehovi', 'Guilds')}</h3>
      ${doctrines.map((d, j) => button('guild:' + j, icon(team.school === j ? 'check' : 'seal') + `<span><b>${word(d.name)}</b><small>${word(d.tip)}</small></span>`, 'o-group ' + (team.school === j ? 'chosen' : ''))).join('')}
      <div class="o-caption"><h3>${t('Vještine', 'Talents')} · ${free()}</h3>${button('reset', pic('restart', t('Vrati poene', 'Refund')), 'p-text small')}</div>
      ${talents.map((k, j) => `<div class="o-talent"><b>${word(k.name)}<small>${word(k.info)}</small></b><span>${'◆'.repeat(team.perks[k.id])}<i>${'◇'.repeat(3 - team.perks[k.id])}</i></span>${button('assign:' + j, '+', 'small', '', free() === 0 || team.perks[k.id] >= 3)}</div>`).join('')}
      <p class="p-sub">${t('Poen za svake dvije zvijezde. Najviše osam poena.', 'One point for every two stars, up to eight points.')}</p>
      </div>
      <div class="o-guild-bottom"><div class="o-seals">${chapters.map((c, i) => `<button data-pc="crest:${i}" class="${team.seal === i ? 'worn' : ''}" aria-label="${word(c.name)}" ${tip(word(c.name))} ${group(i).sealed ? '' : 'disabled'}>${seal(i % 7)}</button>`).join('')}</div>
      ${button('campaign', pic('map', t('Na kartu', 'Campaign atlas')), 'primary')}</div>
    </div>`;
}
function touchGuide() {
  return [
    [
      t('Gradnja', 'Build'),
      t(
        'Dodirni + i izaberi građevinu. Dodirni je ponovo za poboljšanja ili prodaju.',
        'Tap + and choose a building. Tap it again to upgrade or sell.',
      ),
    ],
    [
      t('Junak', 'Hero'),
      t(
        'Prevuci dugme Junak na put ili dodirni dugme pa put.',
        'Drag Hero onto the road, or tap Hero and then tap the road.',
      ),
    ],
    [
      t('Moći', 'Powers'),
      t(
        'Moć junaka djeluje odmah. Prevuci Pojačanje ili Odron na put i pusti. Dodirni × za odustajanje.',
        'The hero skill works instantly. Drag Recruits or Rockfall onto the road and release. Tap × to cancel an order.',
      ),
    ],
    [
      t('Talas', 'Wave'),
      t(
        'Dodirni najavu talasa da zaustaviš vrijeme i izvidiš neprijatelje. Crveno dugme poziva talas.',
        'Tap the wave preview to stop time and inspect the approaching troops. The red button calls the wave.',
      ),
    ],
    [
      t('Vrijeme', 'Time'),
      t(
        'Dodirni 1× za promjenu brzine. Dugme za pauzu zaustavlja vrijeme dok izdaješ naređenja.',
        'Tap 1× to change speed. Use pause to stop time while you give orders.',
      ),
    ],
    [
      t('Karta', 'Map'),
      t(
        'Raširi dva prsta za uvećanje i povuci kartu. Dodirni procenat za cijelu kartu.',
        'Pinch to zoom, drag to move the map and tap the percentage to fit it all on screen.',
      ),
    ],
  ];
}
export function help() {
  const touch = touchControls();
  const keyboard = [
    [
      'H · ' + t('Desni klik', 'Right click'),
      t('Pošalji junaka na put.', 'Send the hero to a point on the road.'),
    ],
    [
      '1 – 8',
      t(
        'Odaberi + pa broj. Pređi mišem preko ponude za domet.',
        'Select a + then a building. Hover a choice to see its range.',
      ),
    ],
    ['[   ]', t('Prethodno ili sljedeće gradilište.', 'Select the previous or next site.')],
    ['Q · W · E', t('Moć junaka, pojačanje, odron.', 'Hero ability, recruits, rockfall.')],
    ['U · 1 / 2', t('Unaprijedi i izaberi posljednju granu.', 'Upgrade, then choose a final branch.')],
    ['T · R · X', t('Cilj, zborno mjesto, prodaja.', 'Target priority, rally point, sell.')],
    [
      'Space · F · P',
      t('Pozovi talas, promijeni brzinu, zaustavi vrijeme.', 'Call a wave, change speed, freeze time.'),
    ],
    [
      t('Točkić', 'Mouse wheel') + ' · 0',
      t(
        'Zumiraj, povuci srednjim tasterom, vrati prikaz.',
        'Zoom, drag with the middle button to pan, reset view with 0.',
      ),
    ],
    ['Esc · F11', t('Odustani ili pauziraj. Cijeli ekran.', 'Cancel or pause. Toggle fullscreen.')],
  ];
  const rows = touch ? touchGuide() : keyboard;
  return `<p>${t('Sačuvaj barjak do kraja. Za drugu zvijezdu treba ti 14 srca, za treću svih 20. Pozovi sljedeći talas ranije za više zlata.', 'Keep the flag standing. Finish with 14 hearts for a second star or all 20 for three. Call waves early for extra gold.')}</p>
    ${
      valley
        ? '<p>' +
          t(
            'Odron na zlatnoj oznaci zatvara put na pet sekundi. Zaustavi naredbu zapovjednika junakom ili odronom. Štitove razbij topovima, raštrkane trupe gađaj kulama, a izviđače zadrži junakom.',
            'Use Rockfall on the gold marker to block the road for five seconds. Send your hero near a commander or hit him with Rockfall to interrupt an order. Counter shields with artillery, scattered troops with rapid fire and infiltrators with your hero.',
          ) +
          '</p>'
        : ''
    }
    <div class="o-bindings">${rows.map(([k, s]) => `<div>${touch ? '<b>' + k + '</b>' : key(k)}<span>${s}</span></div>`).join('')}</div>
    <div class="o-manual">${designs.map((d, i) => `<article>${building(i)}<div><b>${word(d.title)}</b><p>${touch ? word(d.description) : word(d.description).replace('Tap', 'Click').replace('Dodirni', 'Klikni')}</p></div></article>`).join('')}</div>`;
}
export function challenge() {
  const week = weekAt(),
    w = weekly(week),
    day = today();
  return `<div class="o-week"><canvas width="740" height="330" data-road="${w.id}"></canvas>
    <h3>${name(w.id)} · ${heroes[w.hero].name}</h3>
    <p>${t('Svake sedmice drugi put. Za sve igrače jednaka družina.', 'A new road every week. Everyone commands the same company.')}</p>
    <p>${t('Bez građevine', 'Unavailable')} · ${word(designs[w.banned].title)}</p>
    ${valley ? '<p>' + word(conditions[weeklySky(week)]) + '</p>' : ''}
    <p>${t('Lični rekord', 'Personal best')} · ${team.week === week ? team.high : 0}</p>
    <div class="p-strip">${button('launch:weekly', pic('play', t('Počni', 'Start')), 'primary')}${valley ? button('scores', pic('star', t('Poredak', 'Standings'))) : ''}</div>
    ${
      valley && !__DEMO__
        ? `<div class="o-daily"><div class="p-kicker">${t('Dnevna straža', 'Daily watch')} · ${day.count} ✦</div>
      <h3>${name(day.map)}${day.done ? ' ✓' : ''}</h3><p>${day.description}</p>
      <small>${t('Znak junaka za 1, 3 i 7 straža. Novi zadatak u ponoć po UTC.', 'Earn hero insignia for 1, 3 and 7 watches. Resets at midnight UTC.')}</small>
      ${button('daily', pic('map', t('Na kartu', 'View map')), 'small')}</div>`
        : ''
    }</div>`;
}
export function afterWin(id: number) {
  if (__DEMO__ && id === 2)
    return `<p>${t('Glasnik je stigao do zore. U punoj igri čeka te 48 bitaka, sedmični izazovi i kartograf.', 'The courier arrived before dawn. The full game has 48 battles, weekly challenges and a map editor.')}</p>${wishlist()}`;
  return id + 1 < total && !isStart(id + 1)
    ? button('following', pic('next', t('Sljedeća bitka', 'Next battle')), 'primary')
    : '';
}
