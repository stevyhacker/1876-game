import soundtrack from '../../assets/music/vojvoda.mp3?inline';
import * as clips from '../../src/game/clips.ts';
import { fieldPaper } from '../../shared/grain.ts';
import { withinPar } from '../../shared/clock.ts';
import { get, text, icon, read, store, primary, link, tool, time, Stage } from '../../shared/stage.ts';
import { good } from '../../shared/goods.ts';
import { chart, stars } from '../../shared/journey.ts';
import { menu, Commander } from './cover.ts';
import {
  kinds,
  roads,
  units,
  valleys,
  unlocked,
  plan,
  roman,
  type Lane,
  type UnitCard,
  type Mode,
} from './valleys.ts';
import { restoreBattle, restoreJournal } from './saves.ts';
import {
  dispatch,
  canSend,
  full,
  limit,
  missing,
  tick,
  rally,
  preserved,
  levelOf,
  upcoming,
  objective,
  battle,
  record,
  outcome,
  leader,
  type Battle,
} from './war.ts';
import { atlas, pick, command, type Board } from './terrain.ts';
import { draw } from './paint.ts';
import { card, printUnit } from './cards.ts';

const key = 'vojvoda-1876:fronts';
const book = restoreJournal(read(key, null));
let saved = restoreBattle(read(key + ':battle', null));
let warned = false;
const field =
  '<canvas class="world" aria-hidden="true"></canvas><div class="field"></div><div class="held" aria-hidden="true"></div>' +
  '<header class="command"><button data-action="speed" aria-label="Promijeni brzinu">1×</button>' +
  '<button data-action="goal"><b></b><span></span></button>' +
  tool('pause', 'Pauza', 'pause') +
  '</header>' +
  roads
    .map(
      (n) =>
        '<button class="deploy lane-' +
        n +
        '" data-action="send-' +
        n +
        '"><span>' +
        icon('dash') +
        '<strong></strong></span><kbd></kbd></button>' +
        '<div class="forecast next-' +
        n +
        '"><span></span><b></b></div>',
    )
    .join('') +
  '<div class="deck"><div class="line"><div class="stock" aria-label="Zalihe">' +
  good('gold') +
  '<b></b><i><span></span></i></div><span class="order" role="status"></span></div>' +
  '<div class="cards">' +
  kinds.map(card).join('') +
  '<button data-action="rally" class="rally" aria-label="Poklič"><span>' +
  good('flag') +
  '<em></em></span><b>Poklič</b><kbd>␣</kbd></button></div></div>';
const ui = new Stage(4, menu, field, soundtrack, Commander);
const held = get('.held'),
  deck = get('.deck'),
  bar = get('.command'),
  area = get('.field'),
  canvas = get<HTMLCanvasElement>('.world');
const speed = get('[data-action="speed"]'),
  title = get('[data-action="goal"] b'),
  task = get('[data-action="goal"] span');
const count = get('.stock b'),
  fill = get('.stock i span'),
  order = get('.order'),
  cry = get('.rally'),
  elapsed = get('.rally em');
const cards = kinds.map((k) => get<HTMLButtonElement>('.card.' + k));
const arrows = roads.map((n) => get('.lane-' + n)),
  forecast = roads.map((n) => get('.next-' + n));
const label = roads.map((n) => get('b', forecast[n])),
  arms = roads.map((n) => get('span', forecast[n]));
let s: Battle,
  board: Board,
  selection: UnitCard = 'band',
  hot: Lane | null = null;
let drag: { id: number; x: number; y: number; active: boolean; kind: UnitCard } | null = null;
let tip = '',
  clearAt = 0,
  skipClick = false;
function start(fight: Battle) {
  s = fight;
  selection = 'band';
  resetInput();
  clearAt = 0;
  tip = '';
  ui.enter();
  ui.save();
}
function begin(n: number, mode: Mode = 'campaign') {
  if (!valleys[n] || (mode === 'campaign' && n > unlocked(book))) return;
  start(battle(n, mode));
}
function note(value: string, seconds = 1.8) {
  tip = value;
  clearAt = ui.clock + seconds;
}
function select(k: UnitCard) {
  selection = k;
  const miss = missing(s, k);
  note(
    miss
      ? 'Nedostaje zaliha · ' + miss
      : k === 'vuk'
        ? s.recall
          ? 'Oporavak · ' + Math.ceil(s.recall) + ' s'
          : leader(s)
            ? 'Izaberi drugi put za Vuka'
            : 'Dodirni put za Vuka'
        : units[k].name + ' · dodirni put',
  );
  refresh();
}
function send(n: Lane) {
  hot = null;
  const problem = canSend(s, selection, n);
  if (problem) {
    note(problem);
    ui.sound.sample(clips.peg, 0.19, { rate: 0.61 });
    refresh();
    return;
  }
  const hero = selection === 'vuk',
    aid = !hero && full(s, n);
  const moving = hero && !!leader(s);
  dispatch(s, selection, n);
  const pan = board.small ? (n ? 0.38 : -0.38) : -0.22;
  ui.sound.sample(moving ? clips.cloth : clips.knock, 0.28, { pan, jitter: 0.06 });
  if (selection === 'horse') {
    ui.sound.sample(clips.hoof1, 0.263, { wait: 0.074, pan });
    ui.sound.sample(clips.hoof4, 0.245, { wait: 0.148, pan });
  }
  if (hero) {
    ui.sound.chime(1.5, 0.21, 0.07);
    selection = 'band';
  }
  if (aid) {
    note('Pojačanje · ' + Math.ceil(s.posts[n].support) + ' s', 1.5);
    ui.sound.sample(clips.silver, 0.232, { wait: 0.045 });
  } else if (moving) note('Vuk prelazi na drugi put', 1.3);
  else if (s.deployed === 1) note(hero ? 'Sada pošalji četu' : 'Pošalji i Vuka na put', 2.6);
  else note('Naprijed!', 0.68);
  ui.save();
  refresh();
}
function shout() {
  if (!rally(s)) {
    note(
      s.boost
        ? 'Poklič traje još ' + Math.ceil(s.boost) + ' s'
        : 'Poklič se puni · ' + Math.floor(s.morale) + '%',
    );
    return;
  }
  clearAt = 0;
  ui.sound.accent();
  ui.sound.sample(clips.roll, 0.396, { rate: 1.29 });
  ui.sound.chime(1.5, 0.25, 0.33);
  ui.save();
  refresh();
}
function attribute(node: HTMLElement, key: string, next: string) {
  if (node.getAttribute(key) !== next) node.setAttribute(key, next);
}
// Follow the player's actual opening, including a Vuk-first start or a
// resumed battle. The second road is a suggestion, never a locked order.
function openingOrder() {
  if (s.mode !== 'campaign' || s.level || book.stars[0] || s.end || s.deployed > 1) return;
  if (!s.started) return { lane: s.orders[0]?.[1] ?? 0, hint: 'Dodirni jednu od strelica' };
  const squad = s.units.find((u) => u.side === 1);
  if (!squad) return;
  const lane: Lane = squad.lane ? 0 : 1;
  if (squad.role !== 'vuk' && selection === squad.role)
    return { lane: undefined, hint: 'Pošalji i Vuka na put' };
  if (canSend(s, selection, lane)) return;
  if (selection === 'vuk')
    return { lane, hint: leader(s) ? 'Izaberi drugi put za Vuka' : 'Dodirni put za Vuka' };
  return { lane, hint: selection === 'band' ? 'Sada pošalji četu' : units[selection].name + ' · dodirni put' };
}
function orderText(hint?: string) {
  if (ui.clock < clearAt) return tip;
  if (s.note && s.now < s.until) return s.note;
  if (hint) return hint;
  if (!s.started) return 'Dodirni jednu od strelica';
  if (s.morale >= 100) return 'Poklič je spreman!';
  if (s.boost) return 'Poklič · ' + Math.ceil(s.boost) + ' s';
  if (selection !== 'vuk' && roads.some((n) => full(s, n) && !s.posts[n].support)) return '+ Pojačaj prvi red';
  if (!leader(s) && !s.recall && s.deployed > 1) return 'Vuk je spreman';
  return units[selection].name + ' · izaberi put';
}
function refresh() {
  const l = levelOf(s);
  text(title, l.name + ' · ' + time(s.now));
  text(task, objective(s));
  text(speed, ui.speed + '×');
  const v = s.supply;
  text(count, Math.floor(v + 0.000001));
  fill.style.transform = 'scaleX(' + v / limit + ')';
  const opening = openingOrder();
  ui.game.classList.toggle('waiting', !s.started && !opening);
  const active = ui.clock < clearAt;
  text(order, orderText(opening?.hint));
  order.classList.toggle('flash', active || !s.started || !!opening || s.morale === 100);
  for (const [i, k] of kinds.entries()) {
    const card = cards[i];
    const delay = k === 'vuk' ? Math.ceil(s.recall || s.crossing) : 0;
    const focus = k === selection;
    attribute(card, 'aria-pressed', String(focus));
    card.classList.toggle('empty', !!missing(s, k) || !!delay);
    card.classList.toggle('around', k === 'vuk' && !delay && !leader(s) && s.started);
    card.classList.toggle('suggested', k === 'vuk' && !!opening && opening.lane === undefined);
    text(get('small', card), delay ? delay + ' s' : '');
  }
  cry.style.setProperty('--charged', Math.round((s.boost ? s.boost / 4.5 : s.morale / 100) * 360) + 'deg');
  cry.classList.toggle('ready', s.morale >= 100);
  cry.classList.toggle('calling', s.boost > 0);
  attribute(cry, 'aria-disabled', String(s.morale < 100));
  text(elapsed, s.boost ? Math.ceil(s.boost) : s.morale >= 100 ? '' : Math.floor(s.morale) + '%');
  for (const lane of roads) {
    const arrow = arrows[lane];
    arrow.classList.toggle('hot', hot === lane);
    arrow.classList.toggle('locked', !!canSend(s, selection, lane));
    arrow.classList.toggle('suggested', opening?.lane === lane);
    const extra = selection !== 'vuk' && full(s, lane);
    const duration = Math.ceil(s.posts[lane].support);
    arrow.classList.toggle('support', extra);
    text(get('strong', arrow), extra ? (duration ? duration + ' s' : '+') : '');
    const nameOfRoad = board.small ? (lane ? 'desni put' : 'lijevi put') : lane ? 'donji put' : 'gornji put';
    attribute(arrow, 'aria-label', (extra ? 'Pojačaj' : 'Pošalji') + ' · ' + nameOfRoad);
    const incoming = upcoming(s, lane),
      next = forecast[lane];
    const hidden = !incoming || incoming[0] - s.now > 8;
    if (next.hidden !== hidden) next.hidden = hidden;
    if (incoming && !next.hidden) {
      const left = Math.ceil(incoming[0] - s.now);
      const name = units[incoming[2]].name;
      text(arms[lane], name);
      text(label[lane], left + ' s');
      next.classList.toggle('soon', left <= 2);
    }
  }
}
ui.layout = () => {
  resetInput();
  const a = bar.getBoundingClientRect(),
    d = deck.getBoundingClientRect();
  const gap = Math.max(1, a.left - 8);
  board = atlas(canvas, levelOf(s), s.level, ui.w, ui.h, {
    top: a.bottom,
    bottom: ui.h - d.top,
    left: gap,
    right: Math.max(1, ui.w - a.right - 8),
  });
  ui.game.classList.toggle('upright', board.small);
  for (const lane of roads) {
    for (const enemy of [false, true]) {
      const el = enemy ? forecast[lane] : arrows[lane];
      const p = command(board, lane, enemy);
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
    }
    const key = board.small ? (lane ? '→' : '←') : lane ? '↓' : '↑';
    text(get('kbd', arrows[lane]), key);
  }
};
ui.paint = () => {
  draw(board, s, ui.clock, hot, ui.low);
  refresh();
};
const battleClashes = [clips.iron3, clips.iron2, clips.iron1];
ui.step = (dt) => {
  tick(s, dt);
  if (s.end) {
    result();
    return;
  }
  // Several lanes can change hands in a single tick. Do not let a minor
  // clash consume the cue for a captured bridge or a breached tower.
  for (const e of s.fx) {
    if (e.age !== 0) continue;
    const pan = board.small ? (e.lane ? 0.39 : -0.39) : (e.at - 50) * 0.008;
    switch (e.type) {
      case 'order':
        // A low, distant answer from the enemy side when a new column arrives.
        if (e.side === -1) ui.sound.sample(clips.skin, 0.161, { pan, rate: 0.84, gap: 1.1, jitter: 0.08 });
        break;
      case 'heal':
        ui.sound.chime(1.5, 0.165);
        break;
      case 'flag':
        ui.sound.accent();
        ui.sound.sample(clips.bell, 0.32, { pan, rate: e.side === 1 ? 1.33 : 0.79, gap: 0.24 });
        break;
      case 'breach':
        ui.sound.accent();
        ui.sound.sample(clips.rumble, 0.42, { pan, gap: 0.36 });
        break;
      case 'rush':
        ui.sound.sample(clips.hoof4, 0.26, { pan, gap: 0.195, jitter: 0.08 });
        ui.sound.sample(clips.hoof1, 0.25, { pan, wait: 0.077, gap: 0.195, jitter: 0.08 });
        break;
      case 'clash':
        ui.sound.sample(battleClashes, 0.158 * e.size, { pan, gap: 0.118, jitter: 0.15 });
        break;
      case 'burst':
        ui.sound.sample(clips.thump, 0.239, { pan, gap: 0.18, rate: 0.92, jitter: 0.17 });
        break;
      case 'fall':
        ui.sound.sample(clips.cloth, 0.125, { pan, gap: 0.199, rate: 0.88, jitter: 0.13 });
        break;
    }
  }
};
ui.save = () => {
  if (!s || s.end) return;
  saved = s;
  if (!store(key + ':battle', s) && !warned) {
    ui.notice('Pregledač ne dozvoljava trajno čuvanje.');
    warned = true;
  }
};
function resetInput() {
  drag = null;
  hot = null;
  ui.game.classList.remove('dragging');
}
function roadAt(e: MouseEvent) {
  // Taps between HUD buttons must not spend supplies. Use the same bounds
  // for hover, taps and card drops, including after a rotation.
  if (e.clientY <= board.top || e.clientY >= board.end) return null;
  return pick(board, e.clientX, e.clientY);
}
// Native Space activates the last clicked button in Chromium. Keep focus
// for keyboard navigation, but return Space to Rally after a pointer order.
ui.game.addEventListener(
  'click',
  (e) => {
    const button = (e.target as Element).closest('button');
    if (e.detail && button && button === document.activeElement) button.blur();
  },
  true,
);
area.addEventListener('pointermove', (e) => {
  if (!drag && e.pointerType === 'mouse') hot = roadAt(e);
});
area.addEventListener('pointerleave', () => {
  if (!drag) hot = null;
});
area.addEventListener('click', (e) => {
  if (drag || ui.dialog.open || !ui.running) return;
  const lane = roadAt(e);
  if (lane !== null) send(lane);
});
function cancelCard(e: PointerEvent) {
  if (drag?.id === e.pointerId) resetInput();
}
for (const [i, card] of cards.entries()) {
  card.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    skipClick = false;
    card.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, kind: kinds[i], active: false };
  });
  card.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.active && Math.hypot(drag.x - e.clientX, drag.y - e.clientY) > 10) {
      drag.active = true;
      select(drag.kind);
      ui.game.classList.add('dragging');
      held.innerHTML = printUnit(drag.kind);
    }
    if (drag.active) {
      hot = roadAt(e);
      held.style.transform =
        'translate3d(' +
        Math.max(1, Math.min(ui.w - 56, e.clientX - 28)) +
        'px,' +
        Math.max(1, e.clientY - 76) +
        'px,0)';
      held.classList.toggle('cancel', hot === null || !!canSend(s, selection, hot));
    }
  });
  card.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.active) {
      skipClick = true;
      const lane = roadAt(e);
      if (lane !== null) send(lane);
      window.setTimeout(() => {
        skipClick = false;
      }, 350);
    }
    resetInput();
  });
  card.addEventListener('pointercancel', cancelCard);
  card.addEventListener('lostpointercapture', cancelCard);
  card.addEventListener(
    'click',
    (e) => {
      if (skipClick) {
        skipClick = false;
        e.stopPropagation();
      }
    },
    true,
  );
}
ui.key = (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') shout();
  else if (k === 'p') ui.pause();
  else if (k === 'f') ui.action('speed');
  // A drag owns its card and can issue only one order, on release.
  else if (drag?.active) return;
  else if (['1', '2', '3', '4'].includes(k)) select(kinds[Number(k) - 1]);
  else if (['q', 'arrowleft', 'arrowup', 'a'].includes(k)) send(0);
  else if (['w', 'arrowright', 'arrowdown', 'd'].includes(k)) send(1);
  else return;
  e.preventDefault();
};
function map() {
  if (ui.running) ui.home(!!saved);
  const next = unlocked(book),
    here = saved?.mode === 'campaign' ? saved.level : next;
  ui.sheet(
    'Crna Gora · 1876',
    'Pohod',
    chart(
      valleys.map((l) => l.name),
      book.stars,
      next,
      here,
    ) +
      '<p class="minor">Izaberi bitku. ' +
      book.stars.reduce((a, b) => a + b, 0) +
      ' od 18 zvjezdica</p>',
    () => ui.close(),
    'atlas',
  );
}
const targets = (n: number) =>
  '<p class="marks">' + icon('clock') + ' ' + time(valleys[n].par) + icon('home') + ' 70% tabora</p>';
function chapter(n: number) {
  if (!valleys[n] || n > unlocked(book)) return;
  const l = valleys[n],
    same = saved?.mode === 'campaign' && saved.level === n;
  ui.sheet(
    roman[n] + ' · ' + l.name,
    l.title,
    stars(book.stars[n]) +
      '<p class="lead">' +
      l.brief +
      '</p><p class="minor">' +
      l.hint +
      '</p>' +
      (book.times[n] ? '<p class="minor">Najbrže vrijeme · ' + time(book.times[n]) + '</p>' : '') +
      targets(n) +
      (saved ? '<p class="minor">Nova bitka zamijeniće nezavršenu.</p>' : '') +
      primary(same ? 'play' : 'start-' + n, same ? 'Nastavi' : 'Kreni') +
      '<div class="links">' +
      link('campaign', 'Karta', 'map') +
      (same
        ? link('start-' + n, 'Ispočetka', 'restart')
        : saved
          ? link('play', 'Nastavi bitku', 'prev')
          : '') +
      '</div>',
    map,
  );
}
function free() {
  ui.sheet(
    'Izvan pohoda',
    'Slobodna igra',
    '<div class="rows">' +
      '<button data-action="try-practice">' +
      icon('flag') +
      '<span><b>Vježba</b><small>Brze zalihe i slabiji protivnik.</small></span>' +
      icon('next') +
      '</button>' +
      '<button data-action="try-frontier">' +
      icon('clock') +
      '<span><b>Bez predaha</b><small>Izdrži što duže. Rekord · ' +
      time(book.record) +
      '</small></span>' +
      icon('next') +
      '</button>' +
      '</div>',
  );
}
function help() {
  ui.sheet(
    'Vojvoda · 1876',
    'Kako igrati',
    '<div class="tips"><p><b>Brani crveni tabor.</b> Izaberi kartu pa dodirni jedan od dva puta. Možeš i povući kartu na put. Igra čeka prvu naredbu.</p>' +
      '<p>Zalihe se obnavljaju. Pređi sredinu puta da istakneš barjak i ubrzaš priliv zaliha. Plave oznake najavljuju protivnika.</p></div>' +
      '<div class="list">' +
      kinds
        .map(
          (k) =>
            '<div><span>' +
            printUnit(k) +
            '</span><p><b>' +
            units[k].name +
            '</b> ' +
            units[k].desc +
            '</p></div>',
        )
        .join('') +
      '</div>' +
      '<p class="minor">Poklič liječi i ubrzava saborce na oba puta. Kad je put pun, znak + šalje pojačanje prvim redovima. Skuplja karta duže pomaže.</p><p class="minor shortcuts">1–4 biraju kartu. Strelice šalju četu, razmak pokreće poklič, F mijenja brzinu, a Esc otvara pauzu.</p>' +
      primary('close', 'U redu', 'check'),
    ui.running ? () => ui.pause() : () => ui.close(),
    'manual',
  );
}
function goal() {
  const l = levelOf(s);
  resetInput();
  ui.sheet(
    l.name + ' · ' + time(s.now),
    objective(s),
    '<p class="lead">' +
      l.hint +
      '</p>' +
      '<div class="stats"><div><b>' +
      preserved(s) +
      '%</b>Tabor</div><div><b>' +
      s.posts.filter((p) => p.owner === 1).length +
      '/2</b>Barjaci</div><div><b>' +
      s.fallen +
      '</b>Poražene čete</div></div>' +
      (s.mode === 'campaign'
        ? targets(s.level) + '<p class="minor">Dodatne zvjezdice donose brzina i očuvan tabor.</p>'
        : '') +
      primary('close', 'Nastavi') +
      '<div class="links">' +
      link('help', 'Kako igrati', 'gamepad') +
      '</div>',
  );
}
ui.pause = () => {
  resetInput();
  ui.save();
  ui.sheet(
    levelOf(s).name + ' · ' + time(s.now),
    'Pauza',
    '<p class="lead">' +
      objective(s) +
      '</p>' +
      ui.settings() +
      primary('close', 'Nastavi') +
      '<div class="links">' +
      link('help', 'Uputstvo', 'gamepad') +
      link('restart', 'Ispočetka', 'restart') +
      link('home', 'Meni', 'home') +
      '</div>',
  );
};
function result() {
  resetInput();
  const win = s.end === 'won',
    l = levelOf(s),
    starsWon = outcome(s);
  const main = s.mode === 'campaign',
    last = s.level === valleys.length - 1;
  const recordMade = s.mode === 'frontier' && s.now > book.record;
  record(book, s);
  store(key, book);
  store(key + ':battle', null);
  saved = null;
  ui.sound.finish(win);
  const title = win
    ? main && last
      ? 'Pohod je završen!'
      : 'Pobjeda!'
    : recordMade
      ? 'Novi rekord!'
      : 'Tabor je pao';
  const report = win && main ? stars(starsWon) : '';
  const next = win && main && !last ? valleys[s.level + 1] : null;
  const note =
    main && win
      ? starsWon === 3
        ? 'Sve tri zvjezdice!'
        : (preserved(s) < 70 ? 'Sačuvaj 70% tabora. ' : '') +
          (!withinPar(s.now, l.par) ? 'Završi za ' + time(l.par) + '.' : '')
      : win
        ? 'Spreman si za pohod.'
        : s.mode === 'frontier'
          ? 'Najbolje vrijeme · ' + time(book.record)
          : l.hint;
  ui.sheet(
    l.name + ' · ' + l.title,
    title,
    report +
      '<div class="stats"><div><b>' +
      time(s.now) +
      '</b>Vrijeme</div><div><b>' +
      preserved(s) +
      '%</b>Tabor</div><div><b>' +
      s.fallen +
      '</b>Poražene čete</div></div>' +
      '<p class="minor">' +
      note +
      '</p>' +
      (next ? `<p class="next-battle"><b>${roman[s.level + 1]} · ${next.name}</b> <span>${next.brief}</span></p>` : '') +
      primary(
        win ? (last || !main ? 'campaign' : 'next') : 'again',
        win ? (last || !main ? 'Pohod' : 'Dalje') : 'Ponovi',
        win ? (last || !main ? 'map' : 'next') : 'restart',
      ) +
      '<div class="links">' +
      (win ? link('again', 'Ponovi', 'restart') : '') +
      (!win || (main && !last) ? link('campaign', 'Karta', 'map') : '') +
      link('home', 'Meni', 'home') +
      '</div>',
    null,
  );
}
ui.action = (a) => {
  if (a === 'play') {
    if (saved) start(saved);
    else if (book.stars.every(Boolean)) map();
    else begin(unlocked(book));
  } else if (a === 'campaign') map();
  else if (a.startsWith('chapter-')) chapter(+a.slice(8));
  else if (a.startsWith('start-')) begin(+a.slice(6));
  else if (a === 'next') begin(s.level + 1);
  else if (a === 'free') free();
  else if (a.startsWith('try-')) {
    const mode = a.slice(4) as Mode;
    if (!saved) begin(0, mode);
    else
      ui.sheet(
        plan(0, mode).title,
        'Nova bitka?',
        '<p class="lead">Nova bitka zamijeniće nezavršenu.</p>' +
          primary('new-' + mode, 'Kreni') +
          link('play', 'Nastavi staru', 'prev'),
        free,
      );
  } else if (a.startsWith('new-')) begin(0, a.slice(4) as Mode);
  else if (a === 'help') help();
  else if (a === 'home') ui.home(!!saved);
  else if (a === 'pause') ui.pause();
  else if (a === 'speed') {
    ui.speed = ui.speed === 1 ? 2 : 1;
    refresh();
  } else if (a === 'goal') goal();
  else if (a === 'restart')
    ui.sheet(
      levelOf(s).name,
      'Kreni ispočetka?',
      '<p class="lead">Izgubićeš napredak u ovoj bici.</p>' +
        primary('again', 'Ponovi', 'restart') +
        link('close', 'Nazad', 'prev'),
      ui.pause,
    );
  else if (a === 'again') begin(s.level, s.mode);
  else if (a.startsWith('card-')) select(a.slice(5) as UnitCard);
  else if (a === 'send-0' || a === 'send-1') send(a === 'send-0' ? 0 : 1);
  else if (a === 'rally') shout();
};
if (saved) get('.start').innerHTML = primary('play', 'Nastavi');
fieldPaper(ui.app);
ui.start();
