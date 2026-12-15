import { icon, tool, primary } from '../../src/art/icons.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import { bookPanel } from '../../src/panels.ts';
import { illustrate } from '../../src/art/notes.ts';
import { pine, poly, sky, skyline, sun, ridge } from '../../src/art/land.ts';
import type { Point } from '../../src/art/land.ts';
import { banner } from '../../src/art/banner.ts';
import { random } from '../../src/math.ts';
import { formatTime, tracks, stable } from './courses.ts';
import { engraving, shoeIcon } from './cover.ts';
import { paints } from './scenery.ts';
import type { Race } from './race.ts';
import type { Records, Reward } from './records.ts';

export type Panel = 'tracks' | 'stable' | 'help' | 'pause' | 'history' | 'results' | 'again' | 'leave';
const heading = (small: string, title: string, close = true) =>
  `${close ? tool('close', 'Zatvori', 'close') : ''}<header><small>${small}</small><h2 id="panel-title">${title}</h2></header>`;
const link = (action: string, sym: SymbolName, text: string) =>
  `<button class="link" data-action="${action}">${icon(sym)}${text}</button>`;
const warning = (book: Records) =>
  book.persistent ? '' : '<p class="warning">Napredak se čuva samo dok je igra otvorena.</p>';
const medal = (rank: number) => {
  if (!rank || rank > 3) return '';
  const names = ['', 'Zlato', 'Srebro', 'Bronza'];
  return `<span class="medal place-${rank}" aria-label="${names[rank]}" title="${names[rank]}"><i></i><b>${rank}</b></span>`;
};
export function schedule(book: Records, trial: boolean) {
  const hasRun = book.data.scores.some((s) => s.best);
  const note = trial
    ? 'Prati sjenku svog najboljeg nastupa i obori rekord.'
    : 'Uđi među prva tri da otvoriš sljedeću trku.';
  return `${heading('Crna Gora · 1876', 'Izaberi trku')}
    ${
      hasRun
        ? `<div class="race-modes">
      <button data-action="pack" aria-pressed="${!trial}">${icon('flag')}Trke</button>
      <button data-action="trial" aria-pressed="${trial}">${icon('clock')}Protiv sebe</button></div>`
        : ''
    }
    <p class="lead">${book.complete && !trial ? 'Zlatne medalje · ' + book.golds + ' / 4' : note}</p>
    <div class="itinerary">${tracks
      .map((track, i) => {
        const score = book.data.scores[i];
        const locked = i > book.stage || (trial && !score.best);
        return `<button data-action="course" data-track="${i}" ${locked ? 'disabled' : ''}>
        <canvas data-place="${i}" width="262" height="163" role="img" aria-label="${track.quote}"></canvas>
        <span class="route-text"><strong>${track.name}</strong><small>${track.length} m · ${track.time}</small>
        ${score.best ? '<small class="pb">' + icon('clock') + formatTime(score.best.time) + '</small>' : ''}</span>
        <span class="seal">${locked ? icon('lock') : medal(score.place) || icon('play')}</span>
      </button>`;
      })
      .join('')}</div>
    <div class="result-links"><button class="link" data-action="stable">${shoeIcon}${stable[book.data.mount].name}</button>
    ${link('history', 'book', 'Zapisi iz 1876.')}</div>${warning(book)}`;
}
export function mounts(book: Records) {
  return `${heading('Konjušnica', 'Izaberi konja')}
    <div class="herd">${stable
      .map(
        (h, i) => `
      <button data-action="pick" data-horse="${i}" aria-pressed="${i === book.data.mount}">
        <span class="cameo">${engraving(i, true)}</span>
        <span><strong>${h.name}</strong><small>${h.trait}</small><span>${h.note}</span></span>
        <i>${i === book.data.mount ? icon('check') : ''}</i>
      </button>`,
      )
      .join('')}</div>
    ${primary('close', 'Spreman', 'check')}${warning(book)}`;
}
export function guide() {
  const rows = [
    [
      icon('prev'),
      'Skretanje',
      'A · D',
      'Dodirni strelicu ili prevuci prst lijevo ili desno. Obiđi sporije jahače.',
    ],
    [icon('dash'), 'Galop', 'Shift', 'Drži za ubrzanje. Pusti prije nego što se iscrpiš da konj povrati snagu.'],
    [
      icon('jump'),
      'Skok',
      'Space',
      'Kad zasija dugme za skok, dodirni ga ili kucni po stazi. Prepreku možeš i zaobići.',
    ],
    [shoeIcon, 'Potkovice', '', 'Svaka vraća snagu. Pokupi tri zaredom za nalet brzine.'],
  ];
  return `${heading('Galop · 1876', 'Kako igrati')}
    <p class="lead">Konj kreće sam. Završi među prva tri da otvoriš sljedeću trku.</p>
    <div class="help-list">${rows.map(([svg, title, key, copy], i) => `<div><span class="sigil s${i}">${svg}</span><div><strong>${title}</strong>${key ? '<kbd>' + key + '</kbd>' : ''}<p>${copy}</p></div></div>`).join('')}</div>
    <p class="help-note">U zavjetrini drugog jahača sporije trošiš snagu. Izađi iz zavjetrine kad si spreman da ga obiđeš.</p>
    ${primary('close', 'Jasno', 'check')}`;
}
export function history(page: number) {
  return bookPanel(page).replace(
    /<aside>.*?<\/aside>/,
    '<aside>Vuk, ostali jahači i konjičke trke su izmišljeni. Staze su nadahnute krajevima iz pohoda 1876. godine.</aside>',
  );
}

export function pause(game: Race, sound: boolean) {
  return `${heading(game.track.name + ' · ' + game.player.horse.name, 'Pauza')}
    <p class="lead">${game.trial ? 'Protiv sebe' : game.rank + '. mjesto'} · Još ${Math.ceil(game.remaining)} m</p>
    ${primary('close', 'Nastavi')}
    <div class="pause-options">${link('again', 'restart', 'Ponovo')}${link('help', 'gamepad', 'Kako igrati')}
    ${link('sound', sound ? 'sound' : 'mute', sound ? 'Isključi zvuk' : 'Uključi zvuk')}${link('leave', 'home', 'Glavni meni')}</div>`;
}

export function confirm(again: boolean) {
  return `${heading('Trka je u toku', again ? 'Ponovo od starta?' : 'Napusti trku?')}
    <p class="lead">Ova trka se neće sačuvati.</p>
    ${primary(again ? 'restart' : 'home', again ? 'Ponovo' : 'Napusti', again ? 'restart' : 'exit')}
    <div>${link('close', 'prev', 'Nazad')}</div>`;
}
export function results(game: Race, book: Records, reward: Reward) {
  const p = game.player,
    trial = game.trial;
  const final = game.index === tracks.length - 1;
  const won = game.rank <= 3;
  const next = !trial && won && !final;
  const lastGold = reward.newGold && book.golds === tracks.length;
  const title = trial
    ? reward.personal
      ? 'Novi rekord!'
      : 'Na cilju'
    : lastGold
      ? 'Četiri zlata!'
      : game.rank === 1
        ? 'Pobjeda!'
        : game.rank + '. mjesto';
  const delta = reward.previous
    ? Math.abs(reward.previous - p.finish)
        .toFixed(2)
        .replace('.', ',') + ' s'
    : '';
  let message = '';
  if (trial) message = delta + (reward.personal ? ' brže od svog rekorda.' : ' do rekorda.');
  else if (lastGold) message = 'Pobijedio si u sve četiri trke od Grahova do Vučjeg dola.';
  else if (won && final) message = 'Prošao si sve četiri staze! Zlato · ' + book.golds + ' / 4';
  else if (next)
    message = (reward.unlocked ? 'Otključana staza · ' : 'Sljedeća trka · ') + tracks[game.index + 1].name;
  else
    message =
      p.misses >= 2
        ? 'Skoči kad dugme zasija ili zaobiđi prepreku.'
        : 'Uzmi tri potkovice zaredom za dodatnu brzinu.';
  const board = game.standings
    .map(
      (r, i) =>
        `<li class="${r === p ? 'you' : ''}"><b>${i + 1}.</b><span>${r.name}</span><em>${r.finish ? formatTime(r.finish) : '−' + Math.ceil(game.track.length - r.d) + ' m'}</em></li>`,
    )
    .join('');
  return `${heading(game.track.name + ' · ' + p.horse.name, title, false)}
    <div class="podium">
      <div class="trophy">
        ${trial ? icon('clock') : medal(game.rank) || icon('flag')}
        <div class="total-time"><strong>${formatTime(p.finish)}</strong><small>${reward.personal ? (reward.previous ? 'Novi rekord' : 'Lični rekord') : 'Rekord · ' + formatTime(reward.previous)}</small></div>
        <div class="race-stats"><span title="Potkovice" aria-label="Potkovice · ${p.collected}">${shoeIcon}${p.collected}</span><span title="Čisti skokovi" aria-label="Čisti skokovi · ${p.clean}">${icon('jump')}${p.clean}</span></div>
      </div>
      <ol class="finishers">${board}</ol>
    </div>
    <p class="verdict">${message}</p>
    ${primary(next ? 'next' : final && won && !trial ? 'tracks' : 'restart', next ? 'Dalje' : final && won && !trial ? 'Trke' : 'Ponovo', next ? 'next' : final && won && !trial ? 'flag' : 'restart')}
    <div class="result-links">${link('home', 'home', 'Meni')}${next || (!trial && won) ? link('restart', 'restart', 'Ponovo') : link('tracks', 'flag', 'Trke')}
    ${!trial ? link('beat', 'clock', 'Protiv sebe') : link('full', 'play', 'Trka')}</div>${warning(book)}`;
}

export function pictures(sheet: HTMLElement, page: number) {
  const plate = sheet.querySelector<HTMLCanvasElement>('.plate');
  if (plate) illustrate(plate, page);
  for (const canvas of sheet.querySelectorAll<HTMLCanvasElement>('[data-place]')) {
    const n = Number(canvas.dataset.place),
      pal = paints[n],
      r = random(26 + n);
    const c = canvas.getContext('2d')!;
    sky(c, 262, 163, pal.sky, 228 + n, 0.24);
    sun(c, n % 2 ? 77 : 191, 49, 23, pal.sun[0], pal.sun[1]);
    for (let i = 0; i < 3; i++) {
      const contour = skyline(
        Array.from({ length: 8 }, (_, j): Point => [j * 38, 61 + i * 25 + (r() - 0.5) * 54]),
        31,
        i + n,
      );
      ridge(c, contour, 165, pal.ridges[i], 21 + n);
    }
    poly(c, pal.field, [0, 124, 98, 116, 262, 123, 262, 165, 0, 165]);
    poly(c, pal.sand, [141, 119, 90, 145, 142, 164, 201, 164, 121, 143, 148, 119]);
    for (let j = 0; j < 15; j++)
      pine(c, j % 2 ? r() * 79 : 226 + r() * 32, 126 + r() * 42, 26 + r() * 80, pal.pine[0], r, pal.pine[1]);
    c.fillStyle = '#241a2d';
    c.fillRect(72, 43, 4, 104);
    banner(c, 76, 45, 71, 39, 0.55 + n);
  }
}
