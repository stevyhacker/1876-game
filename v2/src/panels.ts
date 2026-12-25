import { icon, primary, tool } from '../../src/art/icons.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import { audioOptions, bookPanel } from '../../src/panels.ts';
import { illustrate } from '../../src/art/notes.ts';
import { buildings, kinds } from './battle.ts';
import type { Battle } from './battle.ts';
import { fields, nextWave, troops } from './field.ts';
import type { Troop } from './field.ts';
import { talents, traits } from './records.ts';
import type { Chronicle } from './records.ts';
import { illustrateForts, seal } from './hud.ts';
import { portrait } from './actors.ts';

export type Panel =
  | 'campaign'
  | 'talents'
  | 'help'
  | 'history'
  | 'pause'
  | 'results'
  | 'waves'
  | 'leave'
  | 'again';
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

export function chapters(book: Chronicle, endless: boolean) {
  return (
    heading('Crna Gora · 1876', 'Pohod') +
    (book.cleared ? tabs(['campaign', 'endless'], ['Pohod', 'Beskrajna straža'], Number(endless)) : '') +
    `<div class="locations">${fields
      .map((f, i) => {
        const locked = i > book.next,
          line = book.data.lines[i];
        const desc = endless
          ? 'Rekord · ' + line.bestWave + ' talasa'
          : f.waves.length + ' talasa' + (line.score ? ' · ' + points(line.score) : '');
        return `<button class="location" data-action="stage" data-stage="${i}" ${locked ? 'disabled' : ''}>
        ${art(i)}<span class="location-name"><strong>${f.name}</strong><small>${desc}</small></span>
        ${locked ? icon('lock') : endless || !line.stars ? icon('next') : stars(line.stars)}</button>`;
      })
      .join('')}</div>
    <div class="chapter-foot"><span>${icon('star')}${book.stars} / 12</span>${skillButton(book)}</div>
    ${book.cleared ? '' : '<small class="unlock">Poslije Vučjeg dola otključavaš beskrajnu stražu.</small>'}
    ${notice(book)}`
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
      <p class="help-note">Kula i gradina mogu gađati <b>prvog</b> do barjaka ili <b>najjačeg</b> u dometu. Za četu izaberi <b>Zbor</b> pa dodirni put u označenom krugu.</p>`;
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

export function pause(b: Battle, sound: boolean, score: boolean) {
  return (
    heading(b.field.roman + ' · ' + b.field.name, 'Pauza') +
    `
    <p class="lead">${b.endless ? 'Izdrži što više talasa.' : b.field.aim}</p>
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

export function waves(b: Battle) {
  const n = b.last ? b.wave - 1 : b.wave;
  const info = nextWave(b.stage, n);
  const parts = b.field.roads.map((_, i) => {
    const counts = new Map<Troop, number>();
    for (const [road, unit, count] of info.groups)
      if (road === i) counts.set(unit, count + (counts.get(unit) ?? 0));
    return `<div><span class="route-idx">Put ${i + 1}</span><div class="groups">${counts.size ? [...counts].map(([k, n]) => `<div>${person(k)}<strong>${n} × ${troops[k].name}</strong></div>`).join('') : 'Bez napada'}</div></div>`;
  });
  return (
    heading(b.field.name + ' · Talas ' + (n + 1), info.title) +
    `
    <p class="lead">${b.endless ? 'Izdrži što duže.' : b.field.aim}</p>
    <div class="forecast">${parts.join('')}</div>
    ${b.field.roads.length > 1 ? '<small class="route-note">Putevi se broje slijeva nadesno ili odozgo nadolje.</small>' : ''}
    ${primary('close', 'Nazad', 'prev')}
    <div>${link('troops', 'book', 'Protivnici')}</div>`
  );
}

export function results(b: Battle, book: Chronicle) {
  const win = b.mode === 'won',
    final = win && b.stage === fields.length - 1;
  const title = b.endless ? 'Kraj straže' : final ? 'Vučji do je odbranjen!' : win ? 'Pobjeda!' : 'Barjak je pao';
  const note = win
    ? b.field.after
    : !b.endless
      ? b.stage === 3
        ? 'Zadrži konjicu kod račvanja. Sačuvaj odron za zapovjednika.'
        : 'Postavi četu uz gradinu. Iskoristi odron kad se protivnici zbiju na jednom mjestu.'
      : 'Rekord na ovom mjestu · ' + book.data.lines[b.stage].bestWave;
  return (
    heading(b.field.name + ' · ' + b.field.when, title, false) +
    `
    ${win ? stars(b.stars) : ''}
    <div class="tally"><div><b>${b.cleared}</b>Talasa</div><div><b>${points(b.score)}</b>Bodova</div><div><b>${b.hp}</b>Života</div></div>
    ${win ? '<strong class="history-label">Istorijski zapis</strong>' : ''}
    <p class="lead">${note}</p>
    ${win && book.available ? '<div>' + skillButton(book) + '</div>' : ''}
    ${final ? primary('endless', 'Straža', 'flag') : win ? primary('next', 'Dalje', 'next') : primary('retry', 'Ponovi', 'restart')}
    ${final ? '<div class="unlock">Otključana je beskrajna straža na svim putevima.</div>' : ''}
    <div class="result-links">${win ? link('retry', 'restart', 'Ponovi') : ''}${link('campaign', 'map', 'Pohod')}${link('home', 'home', 'Meni')}</div>
    ${notice(book)}`
  );
}

export function drawPanel(root: HTMLElement, page: number) {
  illustrateForts(root);
  for (const node of root.querySelectorAll<HTMLCanvasElement>('.spot'))
    illustrate(node, Number(node.dataset.picture));
  for (const node of root.querySelectorAll<HTMLCanvasElement>('[data-person]'))
    portrait(node, node.dataset.person as Troop);
  const note = root.querySelector<HTMLCanvasElement>('.plate');
  if (note) illustrate(note, page);
}
