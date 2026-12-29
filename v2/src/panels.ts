import { icon, primary, tool } from '../../src/art/icons.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import { audioOptions, bookPanel } from '../../src/panels.ts';
import { illustrate } from '../../src/art/notes.ts';
import { buildings, kinds } from './battle.ts';
import type { Classic } from './classic.ts';
import { fields, troops } from './field.ts';
import { ambushes, routes, trials } from './routes.ts';
import type { Chapter } from './routes.ts';
import type { Troop } from './field.ts';
import { talents, traits } from './records.ts';
import type { Chronicle } from './records.ts';
import { illustrateForts, seal } from './hud.ts';
import { portrait } from './actors.ts';

export type Panel =
  'campaign' | 'medals' | 'talents' | 'help' | 'history' | 'pause' | 'results' | 'waves' | 'leave' | 'again';
const heading = (kicker: string, title: string, close = true) => `
  ${close ? tool('close', 'Zatvori', 'close') : ''}
  <header><small>${kicker}</small><h2 id="panel-title">${title}</h2></header>`;
const stars = (n: number) =>
  `<div class="stars" aria-label="Zvjezdice · ${n} od 3">${[0, 1, 2].map((i) => `<i class="${i < n ? 'lit' : ''}">${icon('star')}</i>`).join('')}</div>`;
const link = (action: string, glyph: SymbolName, label: string) =>
  `<button class="link" data-action="${action}">${icon(glyph)}${label}</button>`;
function tabs(actions: string[], labels: string[], selected: number) {
  return `<div class="switch">${actions.map((action, i) => `<button data-action="${action}" aria-pressed="${i === selected}">${labels[i]}</button>`).join('')}</div>`;
}
const points = (score: number) => score.toLocaleString('sr-Latn');
const skillButton = (book: Chronicle) =>
  link('talents', 'star', 'Vještine' + (book.available ? ' · ' + book.available : ''));
const art = (idx: number) =>
  `<canvas class="spot" data-picture="${idx}" width="1000" height="256" aria-hidden="true"></canvas>`;
const person = (unit: Troop) =>
  `<canvas data-person="${unit}" width="130" height="130" aria-hidden="true"></canvas>`;
const notice = (book: Chronicle) =>
  book.persistent ? '' : '<p class="session-only">Napredak važi samo dok je igra otvorena.</p>';

function sketch(i: number) {
  const field = ambushes[i];
  const roads = field.roads
    .map((r) => 'M' + r.dots.map((p) => Math.round(p.x) + ' ' + Math.round(p.y)).join('L'))
    .join('');
  const end = field.roads[0].dots.at(-1)!;
  return `<svg class="spot" viewBox="0 0 1000 600" aria-hidden="true">
    <rect width="1000" height="600" fill="${['#766335', '#394c50', '#984d2b'][i]}"/>
    <path d="${roads}" fill="none" stroke="#251711" stroke-width="62"/>
    <path d="${roads}" fill="none" stroke="#ffdc92" stroke-width="34"/>
    ${field.sites.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="22" fill="#ffebb8"/>`).join('')}
    <circle cx="${end.x - 15}" cy="${end.y}" r="55" fill="#c32316" stroke="#fff1c9" stroke-width="18"/>
  </svg>`;
}
export function chapters(book: Chronicle, mode: Chapter) {
  const actions = book.cleared
    ? ['campaign', 'ambush', 'trials', 'endless']
    : ['campaign', 'ambush', 'trials'];
  const side = mode === 'ambush',
    trial = mode === 'trials',
    endless = mode === 'endless';
  const notes = {
    campaign: book.cleared ? '' : 'Poslije Vučjeg dola otključavaš beskrajnu stražu.',
    ambush: book.next
      ? 'Izmišljeni okršaji. Zvjezdice zasjeda ne troše se na vještine.'
      : 'Izmišljeni okršaji. Prva zasjeda se otvara poslije Grahova.',
    trials: book.cleared ? '' : 'Za izazov prvo odbrani isto mjesto u pohodu.',
    endless: '',
  };
  const note = notes[mode];
  return (
    heading(
      'Crna Gora · 1876',
      side ? 'Zasjede' : trial ? 'Izazovi' : endless ? 'Beskrajna straža' : 'Pohod',
    ) +
    tabs(actions, ['Pohod', 'Zasjede', 'Izazovi', 'Straža'], actions.indexOf(mode)) +
    `<div class="locations">${(side ? ambushes : fields)
      .map((f, i) => {
        const mission = side ? i + fields.length : i;
        const locked = !book.canPlay(mission, mode);
        const line = side ? book.data.ambush[i] : book.data.lines[i];
        const desc = trial
          ? trials[i]
          : endless
            ? 'Rekord · ' + book.data.lines[i].bestWave + ' talasa'
            : f.waves.length + ' talasa' + (line.score ? ' · ' + points(line.score) : '');
        const mark = trial
          ? icon(book.data.trials[i] ? 'check' : 'next')
          : endless || !line.stars
            ? icon('next')
            : stars(line.stars);
        return `<button class="location" data-action="stage" data-stage="${mission}" ${locked ? 'disabled' : ''}>
        ${side ? sketch(i) : art(i)}<span class="location-name"><strong>${f.name}${trial && book.data.trials[i] ? ' · ' + points(book.data.trials[i]) : ''}</strong><small>${desc}</small></span>
        ${locked ? icon('lock') : mark}</button>`;
      })
      .join('')}</div>
    <div class="chapter-foot"><span>${icon('star')}${book.stars}/12</span>${skillButton(book)}${link('medals', 'seal', 'Odličja')}</div>
    ${note ? '<small class="unlock">' + note + '</small>' : ''}
    ${notice(book)}`
  );
}
export function medals(book: Chronicle) {
  const list = book.medals;
  return (
    heading('Osvojeno · ' + list.filter((m) => m.done).length + ' / ' + list.length, 'Odličja') +
    '<div class="help-list honors">' +
    list
      .map(
        (m) => `<div>
      <span class="sigil ${m.done ? 'earned' : ''}" aria-label="${m.done ? 'Osvojeno' : 'Zaključano'}">${icon(m.done ? 'seal' : 'lock')}</span>
      <div><strong>${m.name}</strong><p>${m.goal}</p></div></div>`,
      )
      .join('') +
    '</div>' +
    primary('close', 'Nazad', 'prev')
  );
}
export function abilities(book: Chronicle) {
  const icons = ['seal', 'home', 'heart', 'clock'] as const;
  return (
    heading('Slobodne zvjezdice · ' + book.available, 'Vještine') +
    `<p class="lead">Svaka zvjezdica donosi jedno poboljšanje koje važi u svim bitkama.</p>
    <div class="traits">${traits
      .map((id, i) => {
        const n = book.data.perks[id],
          t = talents[id];
        return `<button data-action="grant" data-trait="${id}" ${!book.available || n === 3 ? 'disabled' : ''}>
        <span class="sigil">${icon(icons[i])}</span>
        <span class="trait-desc"><strong>${t.name} · ${n}/3</strong><small>${t.detail}</small></span>
        <span class="learn">${n === 3 ? icon('check') : '+'}</span>
      </button>`;
      })
      .join('')}</div>
    <div class="chapter-foot">${book.available < book.stars ? link('reset', 'restart', 'Vrati zvjezdice') : ''}${link('close', 'check', 'Gotovo')}</div>
    ${notice(book)}`
  );
}
export function help(page: number) {
  let guide = '';
  if (!page) {
    const guides = [
      [
        'flag',
        'Sačuvaj barjak',
        'Osmanska vojska nadire od polumjeseca prema barjaku. Svaki proboj oduzima živote.',
      ],
      [
        'home',
        'Podigni odbranu',
        'Dodirni + i izaberi građevinu. Dodirni je opet za jačanje ili prodaju. Prije prvog talasa dobijaš sav novac nazad, a kasnije 70%.',
      ],
      [
        'target',
        'Povedi Vuka',
        'Dodirni put da pošalješ Vuka. Tokom bitke izaberi pojačanje ili odron i dodirni mjesto na putu.',
      ],
      [
        'clock',
        'Odredi ritam',
        'Pritisni „Kreni”. Dok biraš mjesto ili izdaješ naredbu, bitka se usporava. Pozovi talas ranije za još zlata. Kad put ostane prazan, odbrojavanje se skraćuje.',
      ],
    ] as const;
    guide = `<div class="help-list">${guides.map(([sym, title, text]) => `<div><span class="sigil">${icon(sym)}</span><div><strong>${title}</strong><p>${text}</p></div></div>`).join('')}</div>
      <p class="help-note"><b>Zvjezdice</b> · Jedna za pobjedu, druga za najmanje 14 života, treća za svih 20. Uloži ih u vještine.</p>
      <p class="help-note keys"><kbd>1</kbd> Vuk · <kbd>2</kbd> Pojačanje · <kbd>3</kbd> Odron · <kbd>Razmak</kbd> Talas · <kbd>F</kbd> Brzina · <kbd>Esc</kbd> Pauza</p>`;
  } else if (page === 1) {
    guide = `<div class="help-list">${kinds
      .map((k) => {
        const spec = buildings[k];
        return `<div>${seal(k)}<div><strong>${spec.name} · ${spec.price[0]}</strong><p>${spec.detail}</p></div></div>`;
      })
      .join('')}</div>
      <p class="help-note">Kula i gradina mogu gađati <b>prvog</b> do barjaka ili <b>najjačeg</b> u dometu. Za četu izaberi <b>Zbor</b> pa dodirni put u označenom krugu.</p>
      <p class="help-note">Na trećem nivou dodirni <b>Obuka</b>. Besplatno biraš jednu od dvije trajne prednosti za tu građevinu.</p>`;
  } else {
    guide = `<div class="help-list foes">${(Object.keys(troops) as Troop[])
      .map((k) => {
        const spec = troops[k];
        return `<div>${person(k)}<div><strong>${spec.name} · −${spec.cost} ${icon('heart')}</strong><p>${spec.info}</p></div></div>`;
      })
      .join('')}</div>`;
  }
  return (
    heading('Odbrana', 'Kako igrati') +
    tabs(['basics', 'forts', 'troops'], ['Igra', 'Odbrana', 'Protivnici'], page) +
    guide +
    primary('close', 'Jasno', 'check')
  );
}

export function history(page: number) {
  return bookPanel(page).replace(
    /<aside>.*?<\/aside>/,
    '<aside>Vuk je izmišljeni borac. Raspored puteva, građevine i talasi napada dio su igre.</aside>',
  );
}

export function pause(b: Classic, sound: boolean, score: boolean) {
  return (
    heading(b.field.roman + ' · ' + b.field.name, 'Pauza') +
    `
    <p class="lead">${b.goal}</p>
    ${primary('close', 'Nastavi')}
    <div class="pause-options">${link('again', 'restart', 'Ispočetka')}${link('help', 'gamepad', 'Kako igrati')}${audioOptions(sound, score)}${link('leave', 'home', 'Glavni meni')}</div>`
  );
}
export function confirm(restart: boolean) {
  return (
    heading('Odbrana', restart ? 'Početi iznova?' : 'Napustiti bitku?') +
    `<p class="lead">Gubiš samo napredak u ovoj bici.</p>${primary(restart ? 'retry' : 'home', restart ? 'Ispočetka' : 'Napusti', restart ? 'restart' : 'exit')}
   <div>${link('close', 'prev', 'Nazad')}</div>`
  );
}

export function waves(b: Classic) {
  const n = b.last ? b.wave - 1 : b.wave;
  const info = b.waveAt(n);
  const parts = b.field.roads.map((_, i) => {
    const counts = new Map<Troop, number>();
    for (const [road, unit, count] of info.groups)
      if (road === i) counts.set(unit, count + (counts.get(unit) ?? 0));
    return `<div><span class="route-idx">Put ${i + 1}</span><div class="groups">${counts.size ? [...counts].map(([k, n]) => `<div>${person(k)}<strong>${n} × ${troops[k].name}</strong></div>`).join('') : 'Bez napada'}</div></div>`;
  });
  return (
    heading(b.field.name + ' · Talas ' + (n + 1), info.title) +
    `
    <p class="lead">${b.goal}</p>
    <div class="forecast">${parts.join('')}</div>
    ${b.field.roads.length > 1 ? '<small class="route-note">Putevi se broje slijeva nadesno ili odozgo nadolje.</small>' : ''}
    ${primary('close', 'Nazad', 'prev')}
    <div>${link('troops', 'book', 'Protivnici')}</div>`
  );
}

export function results(b: Classic, book: Chronicle) {
  const win = b.mode === 'won',
    final = win && b.chapter === 'campaign' && b.mission === fields.length - 1;
  const title = b.endless
    ? 'Kraj straže'
    : final
      ? 'Vučji do je odbranjen!'
      : win
        ? b.trial
          ? 'Izazov osvojen!'
          : 'Pobjeda!'
        : 'Barjak je pao';
  const note = b.trial
    ? b.goal
    : win
      ? b.field.after
      : !b.endless
        ? b.stage === 3
          ? 'Zadrži konjicu kod račvanja. Sačuvaj odron za zapovjednika.'
          : 'Postavi četu uz gradinu. Iskoristi odron kad se protivnici zbiju na jednom mjestu.'
        : 'Rekord na ovom mjestu · ' + book.data.lines[b.stage].bestWave;
  return (
    heading(b.field.name + ' · ' + b.field.when, title, false) +
    `
    ${win && !b.trial ? stars(b.stars) : ''}
    <div class="tally"><div><b>${b.cleared}</b>Talasa</div><div><b>${points(b.score)}</b>Bodova</div><div><b>${b.hp}</b>Života</div></div>
    ${win && b.chapter === 'campaign' ? '<strong class="history-label">Istorijski zapis</strong>' : ''}
    <p class="lead">${note}</p>
    ${win && book.available ? '<div>' + skillButton(book) + '</div>' : ''}
    ${book.earned.length ? '<div>' + link('medals', 'seal', book.earned.join(' · ')) + '</div>' : ''}
    ${!win ? primary('retry', 'Ponovi', 'restart') : final ? primary('endless', 'Straža', 'flag') : b.trial ? primary('trials', 'Izazovi', 'map') : b.mission === routes.length - 1 ? primary('ambush', 'Zasjede', 'map') : primary('next', 'Dalje', 'next')}
    ${final ? '<div class="unlock">Otključana je beskrajna straža na svim putevima.</div>' : ''}
    ${win && b.chapter === 'campaign' && !b.mission ? '<div class="unlock">U Pohodu te čekaju Zasjede i Izazovi.</div>' : ''}
    <div class="result-links">${win ? link('retry', 'restart', 'Ponovi') : ''}${link('campaign', 'map', 'Pohod')}${link('home', 'home', 'Meni')}</div>
    ${notice(book)}`
  );
}

export function drawPanel(root: HTMLElement, page: number) {
  illustrateForts(root);
  for (const node of root.querySelectorAll<HTMLCanvasElement>('canvas.spot'))
    illustrate(node, Number(node.dataset.picture));
  for (const node of root.querySelectorAll<HTMLCanvasElement>('[data-person]'))
    portrait(node, node.dataset.person as Troop);
  const note = root.querySelector<HTMLCanvasElement>('.plate');
  if (note) illustrate(note, page);
}
