import { policy, policyBody } from '../core/privacy.ts';
import { icon, type SymbolName } from '../../src/art/icons.ts';
import {
  t,
  word,
  english,
  analyticsButton,
  tactile,
  cameraLabel,
  cameraValue,
  changeLanguageLabel,
  online,
  shop,
} from '../core/platform.ts';
import { maps, chapters, leaders, conditions, weekly, weekAt, titleOf, waveName, type Stage } from './campaign.ts';
import type { Troop } from '../../v2/src/field.ts';
import { designs, heroes, talents, doctrines } from './arsenal.ts';
import type { Front, Loadout } from './front.ts';
import {
  chapterStars,
  free,
  medals,
  next,
  progress,
  rows,
  stars,
  victories,
  canPlay,
  owns,
  unlockedHero,
  saved,
} from './book.ts';
import { invite } from './ranking.ts';
import { portrait } from './art.ts';
import { vows, vowOf, seal, sealNames } from './vows.ts';
import { seals, equipped, chapterDone, sessions } from './book.ts';
export const button = (id: string, label: string, cl = '', disabled = false, aria = '') =>
  `<button data-action="${id}" class="${cl}" ${disabled ? 'disabled' : ''} ${aria ? 'aria-label="' + aria + '"' : ''}>${label}</button>`;
export const pic = (id: number, level = 1) =>
  `<canvas width="116" height="100" data-post="${id}" data-lv="${level}"></canvas>`;
export const money = (n: number) => `<span class="cash"><i></i>${n}</span>`;
export const small = (id: string, s: SymbolName, label: string) => button(id, icon(s), 'orb', false, label);
const rating = (count: number) =>
  `<span class="rating">${[0, 1, 2].map((i) => `<i class="${i < count ? 'got' : ''}">${icon('star')}</i>`).join('')}</span>`;
const mini = (m: Stage) => `<canvas class="view" width="460" height="276" data-view="${m.id}"></canvas>`;
const trophies = t('Pečati', 'Seals');
const vowLabel = t('Zavjet', 'Vow');
const award = (id: number) => seal(maps[id].chapter);
const back = t('Natrag', 'Back');
const play = t('Igraj', 'Play');
const title = (n: number) => titleOf(n, english);
const main = t('Pohod', 'Campaign'),
  team = t('Družina', 'Company'),
  week = t('Izazov', 'Challenge');
const cards = (selected: string) =>
  `<div class="sections">${[
    ['map', main, 'map'],
    ['team', team, 'seal'],
    ['week', week, 'clock'],
  ]
    .map(([id, label, s]) => button(id, icon(s as SymbolName) + label, selected === id ? 'picked' : ''))
    .join('')}</div>`;
function sheet(eyebrow: string, name: string, content: string, footer = '', close = 'back') {
  return `<div class="folio"><header>${small(close, 'prev', back)}<div><em>${eyebrow}</em><h2>${name}</h2></div>${small('settings', 'music', t('Opcije', 'Settings'))}</header><div class="leaf">${content}</div>${footer}</div>`;
}
export function campaign(index: number) {
  const c = chapters[index],
    current = next();
  const map = maps
    .slice(c.start, c.end + 1)
    .map((m) => {
      const open = canPlay(m.id),
        row = rows[m.id];
      return button(
        'brief:' + m.id,
        `<span class="picture">${mini(m)}<b>${m.id - c.start + 1}</b>${row.valor ? award(m.id) : ''}${m.boss ? icon('flag') : ''}</span>
   <span class="spot">${title(m.id)}${open ? (row.stars ? rating(row.stars) : icon('play')) : icon('lock')}</span>`,
        'pass ' + (!open ? 'closed' : current === m.id ? 'destination' : ''),
        !open && owns(m.id),
      );
    })
    .join('');
  const pick = `<div class="select">${button('chapter:-1', icon('prev'), 'orb', false, t('Prethodni predio', 'Previous region'))}
 <div>${word(c.name)}<small>${index < 5 ? t('Pohod', 'Campaign') + ' ' + (index + 1) + '/5' : t('Ljetopis', 'Chronicles')} · ${c.year} <b>★ ${chapterStars(index)}/${(c.end + 1 - c.start) * 3}</b></small></div>
 ${button('chapter:1', icon('next'), 'orb', false, t('Sljedeći predio', 'Next region'))}</div>`;
  return sheet(
    '★ ' + stars() + ' / 108',
    main,
    `${pick}<div class="passes">${map}</div>
 ${!owns(c.start) ? button('buy:' + (index < 5 ? 'campaign' : 'chronicles'), icon('lock') + t('Otključaj priču', 'Unlock story'), 'ruby') : ''}
 <p class="caption">${word(c.note)}</p>
 ${rows[c.start].stars ? button('seals', seal(index) + '<span><b>' + trophies + ' · ' + word(c.name) + '</b><small>' + word(sealNames[index]) + '</small></span><strong>' + seals(index) + ' / ' + (c.end - c.start + 1) + '</strong>', 'strip') : ''}
 <div class="pager">${chapters.map((ch, i) => button('region:' + i, `<i class="${i === index ? 'bright' : ''}"></i>`, '', false, word(ch.name))).join('')}</div>`,
    cards('map'),
    'home',
  );
}
const climate = (m: Stage) => `<div class="condition">${icon('leaf')}${word(conditions[m.weather])}</div>`;
const foe = (m: Stage) =>
  m.boss ? `<p class="notice"><b>${word(leaders[m.boss][0])}</b> · ${word(leaders[m.boss][1])}</p>` : '';
export function briefing(id: number) {
  const points = free();
  const m = maps[id],
    c = chapters[m.chapter],
    hero = heroes[progress.hero],
    row = rows[id];
  const cont = saved('story'),
    long = saved('endless');
  return sheet(
    word(c.name) + '  ·  ' + c.year,
    title(id),
    `<div class="split"><div><div class="printing">${mini(m)}</div>
 <div class="figures"><b>${t('Talasi', 'Waves')} · ${m.waves.length}</b>${money(m.money + 25 * progress.perks.coins)}${rating(row.stars)}</div>
 ${climate(m)}${foe(m)}</div>
 <div>${button('team', portrait(progress.hero) + `<span><b>${hero.name} · ${word(hero.ability)}</b><small>${word(doctrines[progress.school].name)} · ${points} ${points === 1 ? t('slob. poen', 'point free') : t('slob. poena', 'points free')}</small></span>` + icon('next'), 'strip')}
 ${id === 0 && !row.stars ? `<p>${t('Dodirni znak + kraj puta i podigni dvije kule. Sačuvaj crveni barjak od prvog talasa.', 'Tap + by the road and place two towers. Protect the red flag through the first wave.')}</p>` : ''}
 ${cont?.config.id === id ? button('continue:story', icon('play') + t('Nastavi', 'Continue'), 'ruby') : ''}
 ${button('start:story', icon('flag') + (cont?.config.id === id ? t('Od početka', 'Start over') : play), cont?.config.id === id ? 'stroke' : 'ruby')}
 ${row.stars ? button('vow', award(id) + '<span><b>' + vowLabel + ' · ' + word(vows[vowOf(id)].name) + '</b><small>' + (row.valor ? t('Osvojeno', 'Completed') + ' · ' + row.valor : word(vows[vowOf(id)].detail)) + '</small></span>' + icon(row.valor ? 'check' : 'next'), 'strip') : ''}
 ${row.stars ? button('start:endless', '∞ ' + t('Straža', 'Endless') + (row.record ? ' · ' + row.record : ''), 'stroke') : ''}
 ${long?.config.id === id ? button('continue:endless', t('Nastavi stražu', 'Resume endless'), 'stroke') : ''}
 ${row.score ? `<small>${t('Rekord', 'Best')} · ${row.score}</small>` : ''}</div></div>`,
  );
}
export function company(chosen: number) {
  const h = heroes[chosen],
    won = victories();
  return sheet(
    t('Pobjede', 'Victories') + ' · ' + won,
    team,
    `<div class="split"><div>
 <div class="roster">${heroes.map((h, i) => button('face:' + i, portrait(i) + h.name + (i === progress.hero ? icon('check') : !unlockedHero(i) ? icon('lock') : ''), chosen === i ? 'picked' : '')).join('')}</div>
 <div class="bio"><b>${h.name} · ${word(h.from)}</b><em>${word(h.ability)} · ${h.wait}s</em><p>${word(h.tip)}</p></div>
 ${button('select:' + chosen, !unlockedHero(chosen) ? icon('lock') + t('Pobjede', 'Victories') + ' ' + won + '/' + h.unlock : chosen === progress.hero ? icon('check') + t('U družini', 'In company') : t('Izaberi', 'Select'), 'stroke', !unlockedHero(chosen) || chosen === progress.hero)}
 <h3>${t('Jedno bratstvo', 'Choose one guild')}</h3>
 ${doctrines.map((d, i) => button('guild:' + i, icon(progress.school === i ? 'check' : 'seal') + `<span><b>${word(d.name)}</b><small>${word(d.tip)}</small></span>`, 'strip ' + (i === progress.school ? 'picked' : ''))).join('')}</div>
 <div><h3>${t('Vještine', 'Talents')} · ${free()}/${medals()}</h3><p>${t('Dvije zvjezdice daju jedan poen, do najviše osam. Promjene važe od sljedeće bitke.', 'Two stars earn a point, up to eight. Changes apply from the next battle.')}</p>
 ${talents.map(({ id, name, info }, i) => button('add:' + i, `<span><b>${word(name)}</b><small>${word(info)}</small></span><strong>${'◆'.repeat(progress.perks[id]) + '◇'.repeat(3 - progress.perks[id])}</strong>` + icon('jump'), 'strip', !free() || progress.perks[id] >= 3)).join('')}
 ${button('seals', equipped() >= 0 ? seal(equipped()) + trophies : icon('seal') + trophies, 'stroke')}
 ${button('reset', icon('restart') + t('Vrati poene', 'Refund points'), 'stroke', free() === medals())}</div></div>`,
    cards('team'),
  );
}
export function challenge() {
  const w = weekAt(),
    { id, banned, hero } = weekly(w),
    m = maps[id],
    best = progress.weekly[w] ?? 0,
    cont = saved('weekly');
  const expiry = new Date((4 + 7 * (w + 1)) * 86400000);
  return sheet(
    t('Sedmični izazov', 'Weekly challenge'),
    title(id),
    `<div class="split"><div>
 <div class="printing">${mini(m)}</div>${climate(m)}${foe(m)}
 <p>${t('Ista oprema za sve. Ponedjeljkom stiže nova mapa.', 'Identical loadouts. A new map every Monday.')} · ${expiry.getUTCDate()}.${expiry.getUTCMonth() + 1}. UTC</p>
 </div><div>
 <div class="strip">${portrait(hero)}<span><b>${heroes[hero].name} · ${word(doctrines[2].name)}</b><small>${t('Zabranjeno', 'Unavailable')} · ${word(designs[banned].title)}</small></span></div>
 <div class="figures"><b>${t('Lični rekord', 'Personal best')}</b><b>${best || '—'}</b></div>
 ${cont ? button('continue:weekly', icon('play') + t('Nastavi', 'Continue'), 'ruby') : ''}
 ${button('start:weekly', icon('flag') + (cont ? t('Od početka', 'Start over') : play), cont ? 'stroke' : 'ruby')}
 ${invite() ? button('submit', invite(), 'stroke') : ''}
 ${online ? `<h3>${t('Rang lista', 'Rankings')}</h3><div id="scores">…</div>` : ''}</div></div>`,
    cards('week'),
    'home',
  );
}
export function options(sound: boolean, score: boolean) {
  const toggle = (id: string, name: string, on: boolean) =>
    button(id, `${name}<strong>${on ? t('Da', 'On') : t('Ne', 'Off')}</strong>`, 'strip');
  return sheet(
    '1876',
    t('Opcije', 'Settings'),
    `<div class="column">
 ${button('lang', t('Jezik', 'Language') + ' → ' + changeLanguageLabel(), 'stroke')}
 ${toggle('sound', t('Zvuk', 'Sound'), sound)}${toggle('melody', t('Muzika', 'Music'), score)}${toggle('tactile', t('Vibracija', 'Haptics'), tactile())}
 ${button('camera-space', cameraLabel() + '<strong>' + cameraValue() + '</strong>', 'strip')}
 ${online ? button('analytics', analyticsButton(), 'stroke') + `<p>${t('Samo dnevni zbir pokretanja, povrataka, minuta i ishoda. Bez imena i oznaka uređaja.', 'Daily counts of sessions, returns, minutes and results. No names or device IDs.')}</p>` : ''}
 ${button('help', icon('book') + t('Vodič', 'Field guide'), 'stroke')}
 ${shop ? button('restore', t('Obnovi kupovine', 'Restore purchases'), 'stroke') : ''}
 ${!online && !shop ? button('privacy', t(policy.cnr.title, policy.en.title), 'stroke') : ''}
 ${button('credits', t('Zapisi i licence', 'Credits and licences'), 'stroke')}</div>`,
  );
}
export function guide() {
  return sheet(
    '1876',
    t('Kako igrati', 'Field guide'),
    `<div class="guidebook"><article><h3>${t('Sačuvaj barjak', 'Defend the flag')}</h3>
 <p>${t('Dodirni + za gradnju. Vrijeme staje dok biraš građevinu. Prije prvog talasa vraća se sva cijena prodate zgrade.', 'Tap + to build. Time stops while you choose. Selling refunds the full cost before the first wave.')}</p>
 <p>${t('Dodirni broj talasa ili crveni znak na početku puta da vidiš ko dolazi. Vrijeme miruje dok gledaš.', 'Tap the wave counter or a red road marker to see incoming troops. The battle pauses while you look.')}</p>
 <p>${t('Ponovo dodirni zgradu za poboljšanje. Na trećem nivou biraš jednu od dvije grane. Dodirni junaka pa put da ga pomjeriš.', 'Tap a building again to improve it. At tier three, choose one of two paths. Tap the hero and then the road to move.')}</p>
 <p>${t('Dodirni znak moći za pomoć. Pojačanje i odron traže mjesto na putu. Rani poziv sljedećeg talasa donosi zlato.', 'Use the hero power for help. Reinforcements and rockfall need a target on the road. Calling the next wave early pays gold.')}</p>
 <p>${t('Za tri zvjezdice sačuvaj svih 20 srca. Za dvije sačuvaj 14. Poslije pobjede na mapi otvara se beskrajna straža.', 'Keep all 20 hearts for three stars or 14 for two. Victory opens endless watch for that map.')}</p></article>
 ${designs.map((d, i) => `<article>${pic(i, 3)}<h3>${word(d.title)} · ${word(d.role)}</h3><p>${word(d.description)}</p>${d.forks.map((f) => `<small><b>${word(f.name)}</b> · ${word(f.tip)}</small>`).join('')}</article>`).join('')}</div>`,
  );
}
export function privacy() {
  return sheet('1876', t(policy.cnr.title, policy.en.title), policyBody(english));
}
export function credits() {
  return sheet(
    t('Crna Gora', 'Montenegro'),
    t('Zapisi', 'Chronicles'),
    `<div class="column"><p>${t('Bitke su inspirisane istorijom. Putevi, moći, junaci i pojedinačni okršaji su izmišljeni.', 'Inspired by history. Roads, characters, powers and individual encounters are fictional.')}</p>${chapters.map((c) => `<p><b>${word(c.name)} · ${c.year}</b><br>${word(c.note)}</p>`).join('')}<details><summary>${t('Licence', 'Licences')}</summary><pre id="legal"></pre></details></div>`,
  );
}
const formations: Record<Troop, [SymbolName, string, string]> = {
  line: ['attack', t('Pješaci', 'Infantry'), t('Napreduju u grupama.', 'Advance in groups.')],
  scout: ['jump', t('Izviđači', 'Scouts'), t('Brzi, ali slabi.', 'Fast but fragile.')],
  guard: ['seal', t('Garda', 'Guards'), t('Otporni na vatru kula.', 'Resist tower fire.')],
  horse: ['dash', t('Konjica', 'Cavalry'), t('Brzi i snažni.', 'Fast and hard-hitting.')],
  standard: ['flag', t('Barjaktari', 'Banners'), t('Ubrzavaju obližnje jedinice.', 'Speed up nearby troops.')],
  chief: ['star', t('Zapovjednik', 'Commander'), t('Prolazi kroz obruč.', 'Breaks through a blockade.')],
};
export function scout(b: Front) {
  const next = b.upcoming;
  const counts = new Map<Troop, number>();
  const add = (kind: Troop, count: number) => counts.set(kind, (counts.get(kind) ?? 0) + count);
  if (next) {
    for (const [, kind, count] of next.groups) add(kind, count);
  } else {
    // After the last call, include both the road and troops still waiting to enter.
    for (const e of b.enemies) if (e.hp > 0) add(e.kind, 1);
    for (const e of b.future) add(e.kind, 1);
  }
  const rows = Array.from(counts, ([kind, count]) => {
    const [glyph, label, trait] = formations[kind];
    return `<div class="figures"><span>${icon(glyph)}<span>${label}<small>${trait}</small></span></span><b>× ${count}</b></div>`;
  }).join('');
  const name = b.wave < b.field.waves.length ? waveName(b.wave, english) : t('Straža', 'Watch');
  const active = b.enemies.filter((e) => e.hp > 0).length;
  const road = next && active ? `<p class="notice">${t('Na putu', 'On the road')} · ${active}</p>` : '';
  return sheet(
    next ? t('Sljedeći talas', 'Next wave') + ' ' + (b.wave + 1) : t('Posljednji talas', 'Final wave'),
    next ? name : t('Preostali neprijatelji', 'Remaining enemies'),
    `<div class="column scouting">${road}${rows}${counts.has('chief') ? foe(b.field) : ''}
     ${button('back', icon('prev') + t('Na bojište', 'Back to battle'), 'ruby')}</div>`,
  );
}
export function pause(b: Front) {
  return sheet(
    title(b.field.id),
    t('Predah', 'Paused'),
    `<div class="column">${climate(b.field)}${foe(b.field)}${b.vow >= 0 ? rule(b.field.id) : ''}
 ${button('back', icon('play') + t('Nastavi', 'Continue'), 'ruby')}
 ${button('help', icon('book') + t('Vodič', 'Guide'), 'stroke')}
 ${button('retry', icon('restart') + t('Ponovi', 'Restart'), 'stroke')}
 ${button('home', icon('home') + t('Sačuvaj i izađi', 'Save and exit'), 'stroke')}</div>`,
  );
}
export function confirmNew(mode: Loadout['mode'], id: number) {
  const old = saved(mode);
  return sheet(
    title(id),
    t('Ispočetka?', 'Start over?'),
    `<div class="column"><p>${t('Ova bitka zamijeniće sačuvanu igru.', 'This battle replaces the saved session.')} ${old ? title(old.config.id) : ''}</p>
 ${button('back', t('Odustani', 'Cancel'), 'stroke')}${button('replace:' + mode, t('Započni', 'Start'), 'ruby')}</div>`,
  );
}
export function results(b: Front, rewards: string[]) {
  const won = b.mode === 'won',
    m = b.field,
    id = m.id,
    featured = b.config.mode === 'weekly';
  const valor = b.vow >= 0;
  const canMove = won && !valor && !featured && ![29, 32, 35].includes(id);
  return sheet(
    title(id),
    b.endless ? t('Straža', 'Endless watch') : won ? t('Pobjeda', 'Victory') : t('Poraz', 'Defeat'),
    `<div class="column endpaper">${won ? (valor ? `<div class="trophy">${award(id)}</div>` : rating(b.stars)) : icon('flag')}
 ${valor ? `<b>${vowLabel} · ${word(vows[b.vow].name)}</b>` : ''}
 <div class="figures">${icon('heart')}${b.hp}<b>${b.score} ${t('bod.', 'pts')}</b>${t('Talasi', 'Waves')} · ${b.cleared}</div>
 ${rewards.map((text) => `<p class="notice">${text}</p>`).join('')}
 ${featured && won && invite() ? button('submit', invite(), 'stroke') : ''}
 ${valor && won ? button('seals', icon('seal') + trophies, 'ruby') : ''}
 ${canMove ? button('advance', icon('next') + title(id + 1), 'ruby') : ''}
 ${button('retry', icon('restart') + t('Ponovi', 'Retry'), canMove ? 'stroke' : 'ruby')}
 ${button(featured ? 'week' : 'map', icon('map') + (featured ? week : main), 'stroke')}
 ${won && !valor && !featured ? button('vow', icon('seal') + vowLabel + ' · ' + word(vows[vowOf(id)].name), 'stroke') : ''}
 ${!featured ? button('team', icon('seal') + team + (free() ? ' · +' + free() : ''), 'stroke') : ''}</div>`,
    '',
    'home',
  );
}

function rule(id: number) {
  return `<p class="notice"><b>${word(vows[vowOf(id)].detail)}</b><br>${t('Svaki protivnik je 12% brži.', 'Every opponent moves 12% faster.')}</p>`;
}
export function vow(id: number) {
  const current = saved('valor')?.config.id === id,
    m = maps[id],
    c = chapters[m.chapter];
  return sheet(
    vowLabel + ' · ' + title(id),
    word(vows[vowOf(id)].name),
    `<div class="split"><div>
  <div class="printing">${mini(m)}</div>${climate(m)}${foe(m)}
  </div><div>${rule(id)}
  ${button(
    'seals',
    award(id) +
      '<span><b>' +
      word(sealNames[m.chapter]) +
      '</b><small>' +
      word(c.name) +
      ' · ' +
      seals(m.chapter) +
      ' / ' +
      (c.end - c.start + 1) +
      '</small></span>' +
      icon('next'),
    'strip',
  )}
  ${current ? button('continue:valor', icon('play') + t('Nastavi', 'Continue'), 'ruby') : ''}
  ${button('start:valor', icon('flag') + (current ? t('Ispočetka', 'Start over') : play), current ? 'stroke' : 'ruby')}
  <p>${t('Za pečat ispuni sve zavjete u ovom kraju. Igra se čuva odvojeno od pohoda.', 'Keep every vow in this region to earn its seal. This run saves separately from the campaign.')}</p>
  ${button('team', portrait(progress.hero) + heroes[progress.hero].name + ' · ' + word(doctrines[progress.school].name), 'stroke')}</div></div>`,
  );
}
export function cabinet() {
  const chosen = equipped();
  return sheet(
    t('Zavjeti', 'Vows') + ' · ' + rows.filter((r) => r.valor).length + ' / ' + maps.length,
    trophies,
    `
 <p class="caption">${t('Pobijedi na mapi pa je odigraj sa zavjetom. Ispuni sve zavjete jednog kraja i ponesi njegov pečat uz barjak.', 'Win a map to open its vow. Keep every vow in one region to wear its seal beside the flag.')}</p>
 <div class="cabinet">
 ${chapters
   .map((c, i) => {
     const owned = chapterDone(i),
       count = seals(i),
       on = i === chosen;
     return button(
       'seal:' + i,
       seal(i) +
         `<span><b>${word(sealNames[i])}</b><small>${word(c.name)} · ${c.year}</small>
     <div class="beads">${rows
       .slice(c.start, c.end + 1)
       .map((row) => `<i class="${row.valor ? 'got' : ''}"></i>`)
       .join('')}</div></span>` +
         (on ? icon('check') : owned ? icon('seal') : `<strong>${count} / ${c.end + 1 - c.start}</strong>`),
       'strip ' + (on ? 'worn' : '') + (owned ? '' : ' faded'),
       !owned,
       word(c.name) +
         ' · ' +
         word(sealNames[i]) +
         ' · ' +
         (on ? t('Skini', 'Remove') : owned ? t('Ponesi', 'Equip') : count + '/' + (c.end + 1 - c.start)),
     );
   })
   .join('')}</div>
 ${chapters.some((_, i) => chapterDone(i)) ? `<p class="caption">${t('Dodirni osvojeni pečat da ga poneseš ili skineš.', 'Tap a seal you have earned to wear it or remove it.')}</p>` : ''}`,
  );
}

export function saves() {
  const modes = { story: main, weekly: week, valor: vowLabel, endless: t('Straža', 'Endless watch') };
  const list = sessions();
  return sheet(
    t('Sačuvane igre', 'Saved games'),
    t('Nastavi', 'Resume'),
    `<div class="column">
 ${list
   .map(({ mode, id, seconds }, index) =>
     button(
       'continue:' + mode,
       `<div class="printing">${mini(maps[id])}</div>
 <span><b>${title(id)}</b><small>${modes[mode]} · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}</small></span>${icon('play')}`,
       'strip save-entry ' + (index === 0 ? 'latest' : ''),
     ),
   )
   .join('')}
 ${button('map', icon('map') + main, 'stroke')}</div>`,
  );
}
