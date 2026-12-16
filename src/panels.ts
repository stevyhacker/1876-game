import { icon, primary, tool } from './art/icons.ts';
import { chapters } from './game/chapters.ts';
import type { Records } from './game/records.ts';
import type { Run } from './game/simulation.ts';
import { format, keyNames } from './game/hud.ts';

const museum = 'https://narodnimuzej.me/2026/07/28/bitka-na-vucjem-dolu/';
const flag = 'https://narodnimuzej.me/2020/10/23/krstas-barjak-sa-vucjeg-dola/';
const campaign =
  'https://www.vojnodelo.mod.gov.rs/multimedia/file/vojna_biblioteka/irpnn-45-1963-Gopcevic-1_deo.pdf';
const history = 'https://srpskaenciklopedija.rs/books/slovo-v/page/vucji-do';
const textiles =
  'https://media.cgo-cce.org/2024/04/Mostovi-multikulturalizma-kroz-muzejsko-obrazovanje-publikacija-web.pdf#page=12';
const architecture = 'https://leks.canu.ac.me/web/lcd.php?OID=5450';
const dispatch = 'https://www.dlib.me/fajlovi/p1e9qdtcaf16gqiva1un61sqlr14.pdf#page=2';

const leaves = [
  {
    title: 'Put preko Grahova',
    when: '3. jul 1876.',
    body: 'Knjaz Nikola je početkom jula s vojskom stigao u Grahovo. Tu su već bile spremne mazge za prenos hrane.',
    extra:
      'Kod Crnog kuka crnogorski bataljoni susreli su se s hercegovačkim ustanicima. Zajedno su krenuli prema Nevesinju.',
    sources: [
      [campaign + '#page=43', 'S. Gopčević, Crnogorsko-turski rat'],
      [history, 'Srpska enciklopedija'],
    ],
  },
  {
    title: 'Bišina',
    when: 'Jul 1876.',
    body: 'Sjeverni odred stigao je do Nevesinjskog polja. Poslije neuspjeha na Bišini počelo je povlačenje prema granici Crne Gore.',
    extra:
      'Borci su u povratku prelazili krš po ljetnjoj vrućini. Odluka o povlačenju omogućila je da se snage ponovo okupe kod Vrbice.',
    sources: [
      [campaign + '#page=73', 'S. Gopčević, Crnogorsko-turski rat'],
      [history, 'Srpska enciklopedija'],
    ],
  },
  {
    title: 'Uoči bitke',
    when: '27. jul 1876.',
    body: 'Crnogorski borci i hercegovački ustanici noć su dočekali kod sela Vrbice. Pred njima je bila visoravan Vučji do, istočno od Bileće.',
    extra:
      'Osmanska vojska pod Muktar-pašom stigla je u Bileću. Poslije bitke cetinjski „Glas Crnogorca“ objavio je brzojave koji su s Vrbice stigli preko Grahova.',
    sources: [
      [campaign + '#page=76', 'S. Gopčević, Crnogorsko-turski rat'],
      [dispatch, 'Glas Crnogorca, br. 36'],
    ],
  },
  {
    title: 'Vučji do',
    when: '28. jul 1876.',
    body: 'Pod vođstvom knjaza Nikole I Petrovića Njegoša, crnogorska vojska i hercegovački ustanici pobijedili su osmanske snage. Među zarobljenicima je bio i Osman-paša.',
    extra:
      'Bitka je ostala upamćena kao jedna od najvećih pobjeda u Veljem ratu, koji je trajao od 1876. do 1878. godine.',
    sources: [
      [museum, 'Narodni muzej Crne Gore'],
      [history, 'Srpska enciklopedija'],
    ],
  },
  {
    title: 'Nošnja i barjak',
    when: 'Iz muzejskih zbirki',
    body: 'Na Vuku se prepoznaju crnogorska kapa, crveni džamadan, široke gaće, bijele dokoljenice i opanci. Odjeća se razlikovala od kraja do kraja i prema imovnom stanju.',
    extra:
      'Na Cetinju se čuva krstaš-barjak sa Vučjeg dola. Na crvenom platnu s bijelim rubom nalazi se krst s inicijalima knjaza Nikole.',
    sources: [
      [flag, 'Narodni muzej Crne Gore'],
      [textiles, 'Muzejska građa o nošnji'],
    ],
  },
  {
    title: 'Kamen Grahovca',
    when: 'Crkva Svetog Spasa',
    body: 'Na uzvišenju na Grahovcu, u blizini Grahova, knjaz Nikola je 1864. podigao crkvu u spomen na pobjedu iz 1858. godine.',
    extra:
      'U crtežu prvog poglavlja potraži njene prepoznatljive oblike. Kamena crkva ima polukružnu apsidu, zvonik s jednim otvorom i rozetu iznad vrata.',
    sources: [[architecture, 'Crnogorska akademija nauka i umjetnosti']],
  },
];

function heading(kicker: string, title: string, close = true) {
  return `${close ? tool('close', 'Zatvori', 'close') : ''}
    <header><small>${kicker}</small><h2 id="panel-title">${title}</h2></header>`;
}
function stars(n: number) {
  return `<div class="stars" aria-label="${n} od 3 zvjezdice">${[0, 1, 2].map((i) => `<i class="${i < n ? 'lit' : ''}">${icon('star')}</i>`).join('')}</div>`;
}

export function mapPanel(records: Records, heroic: boolean) {
  const table = records.table(heroic);
  const total = table.reduce((a, b) => a + b.stars, 0);
  const points = table.reduce((a, b) => a + b.score, 0);
  const switcher = records.cleared
    ? `<div class="modes">
    <button data-action="normal" aria-pressed="${!heroic}">Osnovni</button>
    <button data-action="heroic" aria-pressed="${heroic}">Junački</button>
  </div>`
    : '';
  const note =
    total === 12
      ? `Sve zvjezdice! Ukupno ${format(points)} bodova.`
      : heroic
        ? 'Dva srca, brži ritam i novi raspored pri svakom pokušaju.'
        : 'Napredak se čuva na ovom uređaju.';
  return `${heading('Velji rat · 1876', 'Pohod')}${switcher}
    <div class="pathway">${chapters
      .map((ch, i) => {
        const line = table[i];
        const open = i <= records.next;
        return `<button class="chapter ${open ? '' : 'locked'}" ${open ? '' : 'disabled'} data-action="stage-${i}">
        <span class="numeral">${ch.numeral}</span>
        <span><strong>${ch.name}</strong><small>${line.stars ? format(line.score) + ' bodova' : ch.when}</small></span>
        ${line.stars ? stars(line.stars) : ''}${icon(open ? 'next' : 'lock')}</button>`;
      })
      .join('')}</div>
    <div class="summary">${icon('star')}${total} / 12 <i></i>
      <span>${records.persistent ? note : 'Napredak važi dok je igra otvorena.'}</span></div>`;
}

export function helpPanel() {
  const rows = [
    ['jump', 'Skok', 'Dodirni lijevu polovinu ekrana da preskočiš suvozid. Zadrži dodir za duži skok.'],
    ['attack', 'Napad', 'Dodirni desnu polovinu ekrana kad se osmanski vojnik približi.'],
    ['dash', 'Izmak', 'Sagni se u trku kad ugledaš plavi znak.'],
  ] as const;
  return `${heading('Vučji do · 1876', 'Kako igrati')}
    <p class="lead">Vuk trči sam. Prati znakove i pritisni dugme kad mu obod zasija.</p>
    <div class="help-list">${rows
      .map(
        ([id, label, text]) => `
      <div><span class="sigil ${id}">${icon(id)}</span><div><strong>${label}</strong> <kbd>${keyNames[id]}</kbd><p>${text}</p></div></div>`,
      )
      .join('')}</div>
    <p class="help-note"><b>U dvoboju</b> ponovi prikazani potez prije nego što istekne vrijeme. Svaki zlatni pečat vraća jedno srce.</p>
    <p class="help-note"><b>Zvjezdice</b> dobijaš za dolazak do barjaka, sva tri pečata i prolazak bez povrede. Svaki četvrti uspješni potez u nizu povećava množilac do ×5.</p>
    ${primary('close', 'Jasno', 'check')}`;
}

export function bookPanel(page: number) {
  const leaf = leaves[page];
  return `${heading('Istorijski zapisi', leaf.title)}
    <article class="story">
      <canvas class="plate" width="1000" height="256" aria-hidden="true"></canvas>
      <strong>${leaf.when}</strong><p>${leaf.body}</p><p>${leaf.extra}</p>
      <aside>Vuk, njegovi zadaci i pojedinačni okršaji su izmišljeni.</aside>
      <footer>${leaf.sources.map(([url, name]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('')}</footer>
    </article>
    <div class="pager">
      ${tool('page-prev', 'Prethodna strana', 'prev')}
      <span>${page + 1} / ${leaves.length}</span>
      ${tool('page-next', 'Sljedeća strana', 'next')}
    </div>`;
}
export const pages = leaves.length;

function link(action: string, sym: Parameters<typeof icon>[0], text: string) {
  return `<button class="link" data-action="${action}">${icon(sym)}${text}</button>`;
}
export function audioOptions(sound: boolean, score: boolean) {
  return `<button class="link" data-action="sound" aria-pressed="${sound}">${icon(sound ? 'sound' : 'mute')}Zvuk · ${sound ? 'da' : 'ne'}</button>
    <button class="link" data-action="score" aria-pressed="${score}">${icon('music')}Muzika · ${score ? 'da' : 'ne'}</button>`;
}
export function pausePanel(run: Run, sound: boolean, score: boolean) {
  return `${heading((run.heroic ? 'Junački · ' : '') + run.chapter.numeral + ' · ' + run.chapter.name, 'Pauza')}
    <p class="lead">${run.chapter.mission}</p>
    ${primary('resume', 'Nastavi')}
    <div class="pause-options">${link('restart', 'restart', 'Ispočetka')}${link('help', 'gamepad', 'Kako igrati')}${audioOptions(sound, score)}${link('menu', 'home', 'Glavni meni')}</div>`;
}

const tips = {
  jump: 'Pritisni skok malo prije zida i zadrži ga dok ne pređeš preko kamenja.',
  attack: 'Pritisni napad kad zasija crveni znak nad vojnikom.',
  dash: 'Pritisni izmak kad plavo dugme zasija.',
};
export function resultsPanel(run: Run, records: Records) {
  const done = run.state === 'won';
  const last = run.stage === chapters.length - 1;
  const { score, bestChain, seals, stars: n } = run.result;
  const record = done && records.previousBest > 0 && score > records.previousBest;
  const title = done ? (last ? 'Pobjeda na Vučjem dolu' : 'Poglavlje završeno') : 'Pokušaj ponovo';
  const guide = run.duel
    ? 'U dvoboju sačekaj znak pa brzo pritisni odgovarajuće dugme.'
    : tips[run.lastMistake ?? 'jump'];
  const kicker = done && last ? '28. jul 1876.' : run.chapter.numeral + ' · ' + run.chapter.name;
  return `${heading((run.heroic ? 'Junački · ' : '') + kicker, title, false)}
    ${done ? stars(n) : ''}
    <div class="stats">
      <span><small>${record ? 'Novi rekord' : 'Bodovi'}</small><b>${format(score)}</b></span>
      <span><small>Pečati</small><b>${seals} / 3</b></span>
      <span><small>Najduži niz</small><b>${bestChain}</b></span>
    </div>
    <p class="lead">${done ? run.chapter.note : guide}</p>
    ${done && last && !run.heroic ? '<strong class="unlock">Otključan je junački pohod.</strong>' : ''}
    ${!records.persistent ? '<small>Napredak važi samo dok je igra otvorena.</small>' : ''}
    ${!done ? primary('restart', 'Ponovi', 'restart') : last ? primary('campaign', 'Pohod', 'map') : primary('next', 'Dalje', 'next')}
    <div class="result-links">${done ? link('restart', 'restart', 'Ponovi') + link('note', 'book', 'Zapis') : link('campaign', 'map', 'Pohod')}${link('menu', 'home', 'Glavni meni')}</div>`;
}
