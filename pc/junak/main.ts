import { resumeDuel } from './duel.ts';
import { keepCover } from '../core/cover.ts';
import '../core/entry.ts';
import {
  button,
  pic,
  t,
  el,
  icon,
  modal,
  pauseMenu,
  dismissDesk,
  closeDesk,
  openDesk,
  read,
  write,
  setup,
  earn,
  notify,
  quit,
  reduced,
  english,
} from '../core/desk.ts';
import { titles, frame } from '../core/frontpage.ts';
import { paintAtlas } from '../core/atlas.ts';
import { paper, fit } from '../../src/art/cover.ts';
import { Music } from '../../src/game/music.ts';
import { StreamingMusic } from '../../src/game/streaming.ts';
import { stats } from './insights.ts';
import * as clips from '../../src/game/clips.ts';
import { Dusk } from '../../v5/src/cover.ts';
import { foley } from '../../v5/src/controls.ts';
import top from '../../v5/src/first.svg?raw';
import bottom from '../../v5/src/last.svg?raw';
import theLast from '../../mobile/junak/the-last.svg?raw';
import heroMark from '../../mobile/junak/hero.svg?raw';
import theme from '../../assets/music/posljednji-junak.mp3?inline';
import { word, switchLanguage } from '../../mobile/core/platform.ts';
import { send } from '../../v5/src/navigation.ts';
import { current } from '../../v5/src/mission.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import { type Mode } from '../../v5/src/abilities.ts';
import { equip, hero, learn, reset, relics, evolutions } from '../../mobile/junak/legacy.ts';
import * as lang from '../../mobile/junak/language.ts';
import { chapters } from './catalog.ts';
import { Stage, render } from './scene.ts';
import { Controls, focusFirst } from './input.ts';
import * as hall from './hall.ts';
import { two } from './marks.ts';
import { display, radar, projected } from './hud.ts';
import { choosePath, evolve, weapons, type Party, type Aim, type Arm } from './arms.ts';
import {
  allowed,
  available,
  choice,
  delayed,
  deploy,
  newRoster,
  quantum,
  reroll,
  resolve,
  resumable,
  step,
  validRoster,
  type Roster,
} from './party.ts';
import { clamp } from '../../src/math.ts';

const threeD = typeof __DIORAMA__ !== 'undefined' && __DIORAMA__;
const hasPractice = threeD && !__DEMO__;
const reopenKey = threeD ? (__DEMO__ ? 'junak-3d-trial-load' : 'junak-3d-load') : 'junak-load';
const practiceKey = 'practice';
let practice = false;
const app = el('#app');
paper();
app.innerHTML = `<section id="cover">${frame('')}</section><div id="j-home"></div><section id="j-book" hidden></section>
  <section id="j-field" hidden><canvas id="j-world"></canvas><section id="j-hud"></section><div id="j-curtain" hidden></div></section>
  <div class="grain"></div>`;
const cover = el('#cover'),
  front = el('#j-home'),
  atlas = el('#j-book'),
  field = el('#j-field'),
  canvas = el<HTMLCanvasElement>('#j-world'),
  curtain = el('#j-curtain'),
  hud = el('#j-hud');
const poster = keepCover(cover, new Dusk(cover));
const song = __JUNAK_HOSTED__ ? new StreamingMusic(true, theme) : new Music(true, theme);
const key = 'junak.pc.1.';
const old = read<Roster | null>(key + 'book', null);
const l = validRoster(old) ? old : newRoster();
const commit = () => write(key + 'book', l);
const bookAt = () => Math.floor(id / 6);
let id = unlocked(l);
let s: Party | null = null,
  b: (Stage & { beforeStep?(state: Party): void; fraction?: number }) | null = null,
  drawHud: (pads: number) => void = () => {};
let last = performance.now(),
  accum = 0,
  angle = 0,
  previous = 0,
  written = 0,
  mode: 'menu' | 'atlas' | 'play' = 'menu';
let openPanel = '',
  view = 0,
  player = 0,
  zoom = clamp(read(key + 'zoom', 1), 0.79, 1.25);
let aims: Aim[] = [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
];
const playing = () =>
  !!(s && b && !s.end && !delayed(s) && !openDesk() && !document.hidden && curtain.hidden);
const game = new Controls(
  { party: () => s, stage: () => b, active: playing, pause: hold, dispatch: command, back },
  canvas,
);
document.documentElement.lang = english ? 'en' : 'cnr-Latn';
const slot = (m: Mode) => {
  const saved = read<Party | null>(key + m, null);
  return resumable(saved) && saved.mode === m && available(l, m, saved.quest?.id ?? 0, saved.elite)
    ? saved
    : null;
};
function checkpoint() {
  if (!s || s.end) return;
  if (!write(key + (practice ? practiceKey : s.mode), s))
    notify(t('Nema mjesta za čuvanje.', 'Insufficient storage for save.'));
  written = s.now;
}
function enter(next: typeof mode) {
  mode = next;
  app.dataset.page = next;
  game.clear();
  closeDesk();
  last = performance.now();
  accum = 0;
  openPanel = '';
  atlas.hidden = next !== 'atlas';
  cover.hidden = front.hidden = next !== 'menu';
  field.hidden = next !== 'play';
  front.replaceChildren();
  atlas.replaceChildren();
  curtain.replaceChildren();
  curtain.hidden = true;
  hud.replaceChildren();
  hud.hidden = false;
  if (next !== 'play') {
    practice = false;
    s = null;
    b = null;
    song.set('menu');
  }
  if (next !== 'play') poster.resize(innerWidth, innerHeight);
}
function practiceSlot() {
  if (!hasPractice) return null;
  const run = read<Party | null>(key + practiceKey, null);
  return resumable(run) && run.mode === 'campaign' && run.quest?.id === 1 && !run.elite ? run : null;
}
function practiceRun(restart = false) {
  if (!hasPractice) return;
  // A separate, non-scoring visit to Crni kuk. Keep the campaign profile
  // and suspended campaign entirely out of this save slot.
  const copy = structuredClone(l);
  copy.stars[0] ||= 1;
  const visit = restart ? null : practiceSlot();
  practice = true;
  fight(visit ?? deploy(copy, 'campaign', 1), !!visit);
  checkpoint();
}
function home() {
  checkpoint();
  enter('menu');
  const prev = slot('campaign');
  const quick = __JUNAK_HOSTED__ && !prev && !l.stars[0] && !l.joined;
  const menu =
    (prev || quick ? button('campaign', pic('map', lang.camp), 'p-text') : '') +
    button('company:0', pic('attack', hall.team), 'p-text') +
    (__DEMO__ ? '' : button('challenges', pic('flag', lang.trials), 'p-text'));
  front.innerHTML = titles({
    brand: english ? 'The Last Hero' : 'Posljednji junak',
    logo: english ? theLast + heroMark : top + bottom,
    demo: t('Glasnik', 'The Courier'),
    cta: prev
      ? lang.resume
      : quick
        ? t('Igraj · Grahovo', 'Play · Grahovo')
        : __DEMO__
          ? t('Igraj demo', 'Play demo')
          : lang.camp,
    subtitle: prev ? hall.tagline(prev) : quick ? lang.translate('Pokupi pisma') + ' · ✉ × 3' : undefined,
    menu,
  });
  if (hasPractice) {
    const label = practiceSlot() ? t('Nastavi vježbu', 'Resume practice') : t('Vježba', 'Practice');
    el('.p-launch', front).insertAdjacentHTML(
      'beforeend',
      button('practice', pic('flag', label + ' · Crni kuk'), 'p-text practice'),
    );
  }
  if (l.joined)
    front.insertAdjacentHTML(
      'beforeend',
      `<button class="j-joined" data-pc="company:0">${icon('gamepad')} ${two}</button>`,
    );
  stats?.mark('menu_ready', { resuming: !!prev, quick });
  if (document.documentElement.classList.contains('j-pad')) focusFirst();
}
function map(index = id) {
  if (!chapters[index]) return;
  checkpoint();
  enter('atlas');
  id = index;
  atlas.innerHTML = hall.board(l, id, slot('campaign'));
  paintAtlas(el<HTMLCanvasElement>('.j-paper canvas'), hall.atlasIndex(bookAt()), __DEMO__);
  if (document.documentElement.classList.contains('j-pad')) focusFirst();
}
function closeMenu() {
  game.clear();
  last = performance.now();
  accum = 0;
  openPanel = '';
}
function book(page: string, n = 0, keep = false) {
  const old = keep ? (document.querySelector('.p-inside')?.scrollTop ?? 0) : 0;
  const focus = keep ? (document.activeElement as HTMLElement)?.dataset.pc : '';
  openPanel = page;
  view = n;
  game.clear();
  if (page === 'company') modal(hall.team, hall.company(l, n, player), false, closeMenu);
  if (page === 'records') modal(lang.notes, hall.records(l, n), false, closeMenu);
  if (page === 'manual') modal(hall.guideTitle, hall.help(n), false, closeMenu);
  if (page === 'challenges' && !__DEMO__) modal(lang.trials, hall.challenges(l, slot), false, closeMenu);
  if (!openDesk()) return;
  el('.p-inside').scrollTop = old;
  if (document.documentElement.classList.contains('j-pad')) {
    const b = focus && document.querySelector<HTMLElement>('#p-modal [data-pc="' + focus + '"]:enabled');
    if (b) b.focus();
    else focusFirst();
  }
}
function updateBook() {
  commit();
  if (!openDesk()) {
    if (mode === 'atlas') map();
    else home();
    return;
  }
  const page = openPanel,
    index = view;
  if (mode === 'atlas') {
    const header = el('.j-header', atlas),
      bottom = el('.j-bottom', atlas);
    const next = document.createElement('div');
    next.innerHTML = hall.board(l, id, slot('campaign'));
    header.replaceWith(el('.j-header', next));
    bottom.replaceWith(el('.j-bottom', next));
  } else if (mode === 'menu') {
    front.querySelector('.j-joined')?.remove();
    if (l.joined)
      front.insertAdjacentHTML(
        'beforeend',
        `<button class="j-joined" data-pc="company:0">${icon('gamepad')} ${two}</button>`,
      );
  }
  book(page, index, true);
}
function showOrder() {
  if (!s || s.end) return;
  game.clear();
  checkpoint();
  const p = s;
  modal(hall.tagline(s), hall.orders(s), false, closeMenu);
  const chart = el<HTMLCanvasElement>('#j-route');
  radar(fit(chart, 480, 318, 2), s, 480, 318, true);
  if (p.quest)
    chart.onclick = (e) => {
      const r = chart.getBoundingClientRect();
      send(p, projected((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
      closeDesk();
    };
  if (document.documentElement.classList.contains('j-pad')) focusFirst();
}
function hold() {
  if (!s || openDesk() || s.end) return;
  checkpoint();
  game.clear();
  pauseMenu(t('Predah', 'Paused'), hall.pause(s), closeMenu);
  if (document.documentElement.classList.contains('j-pad')) focusFirst();
}
function back() {
  if (openDesk()) {
    dismissDesk();
    return;
  }
  if (mode === 'play' && s) {
    if (s.end) {
      if (s.quest) map();
      else home();
    } else if (hud.hidden && !delayed(s)) hud.hidden = false;
    else hold();
    return;
  }
  if (mode === 'atlas') {
    home();
    return;
  }
  if (window.highlands)
    modal(t('Izađi iz igre?', 'Quit game?'), button('closeDesk', t('Nazad', 'Back')) + quit(), true);
}
function resize() {
  if (s) {
    b = new Stage(canvas, innerWidth, innerHeight, s);
    b.zoom = zoom;
    render(b, s, 0, reduced(), aims);
  } else poster.resize(innerWidth, innerHeight);
}
function cards() {
  if (!s) return;
  game.clear(true);
  checkpoint();
  accum = 0;
  last = performance.now();
  if (delayed(s)) {
    curtain.hidden = false;
    curtain.innerHTML = hall.offer(s);
    if (document.documentElement.classList.contains('j-pad')) focusFirst();
  } else {
    curtain.hidden = true;
    curtain.replaceChildren();
    canvas.focus({ preventScroll: true });
  }
}
function fight(run: Party, resuming = false) {
  enter('play');
  resumeDuel(run);
  s = run;
  written = run.now;
  if (threeD) field.toggleAttribute('data-practice', practice);
  if (s.quest) id = s.quest.id;
  song.set('run');
  aims = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  resize();
  drawHud = display(s);
  drawHud(game.pads.length);
  cards();
  stats?.ready(run, practice, resuming);
}
function attempt(m: Mode, i: number, elite: boolean, replace = false) {
  if (!available(l, m, i, elite)) return;
  if (!replace && slot(m)) {
    modal(
      t('Započni iznova?', 'Start over?'),
      `<p>${t('Nova igra zamjenjuje sačuvani pokušaj u ovom režimu.', 'Starting again replaces your unfinished run in this mode.')}</p>
      <div class="p-strip">${button('resume:' + m, lang.resume, 'primary') + button('replace:' + m + ':' + i + ':' + Number(elite), t('Počni iznova', 'Start over'))}</div>`,
      true,
    );
    return;
  }
  fight(deploy(l, m, i, elite));
}
function done(run: Party) {
  const previous = [...l.found],
    badges = practice ? [] : resolve(l, run);
  if (!practice) commit();
  write(key + (practice ? practiceKey : run.mode), null);
  game.clear();
  accum = 0;
  curtain.hidden = false;
  curtain.innerHTML = hall.result(
    run,
    l,
    relics.flatMap((v, i) => (!previous[i] && l.found[i] ? [word(v.name)] : [])),
  );
  if (practice) {
    for (const item of curtain.querySelectorAll('[data-pc="continue"], .j-honey')) item.remove();
    el('.j-chapter', curtain).textContent = t('Vježba', 'Practice') + ' · Crni kuk';
  }
  song.finish(run.end === 'won');
  for (const name of badges) earn(name);
  if (document.documentElement.classList.contains('j-pad')) focusFirst();
}
function command(full: string) {
  const [cmd, first, second, third] = full.split(':'),
    n = Number(first);
  if (['begin', 'play', 'practice', 'mode', 'resume', 'heroic'].includes(cmd))
    stats?.mark('start_selected', { choice: cmd });
  switch (cmd) {
    case 'practice':
      practiceRun();
      return;
    case 'home':
      home();
      return;
    case 'begin': {
      const previous = slot('campaign');
      if (previous) fight(previous, true);
      else if (__JUNAK_HOSTED__ && !l.stars[0] && !l.joined) attempt('campaign', 0, false);
      else map();
      return;
    }
    case 'campaign':
      map();
      return;
    case 'pin':
      map(n);
      return;
    case 'book':
      map(Math.min(n * 6 + 5, Math.max(n * 6, unlocked(l))));
      return;
    case 'manual':
    case 'records':
    case 'company':
    case 'challenges':
      book(cmd, n || 0);
      return;
    case 'help':
      book('manual');
      return;
    case 'person':
      player = n;
      book('company', view);
      return;
    case 'hero': {
      if (player && l.joined) {
        if (n === l.hero) {
          const old = l.second;
          if (hero(l, old)) l.second = n;
        } else if (allowed(l, n)) l.second = n;
      } else {
        const old = l.hero;
        if (hero(l, n) && n === l.second) l.second = old;
      }
      updateBook();
      return;
    }
    case 'join':
      l.joined = !l.joined;
      player = 0;
      updateBook();
      return;
    case 'weapon':
      if (weapons[n]) {
        if (player && l.joined) l.reserve = n as Arm;
        else l.weapon = n as Arm;
        updateBook();
      }
      return;
    case 'learn':
      if (learn(l, n)) updateBook();
      return;
    case 'respec':
      reset(l);
      updateBook();
      return;
    case 'equip':
      if (equip(l, n)) updateBook();
      return;
    case 'vow':
      l.vow = n;
      updateBook();
      return;
    case 'play':
    case 'heroic':
      attempt('campaign', n, cmd === 'heroic');
      return;
    case 'mode':
      attempt(first as Mode, 0, false);
      return;
    case 'replace':
      attempt(first as Mode, Number(second), !!Number(third), true);
      return;
    case 'resume': {
      const v = slot(first as Mode);
      if (v) fight(v, true);
      return;
    }
  }
  if (!s) return;
  switch (cmd) {
    case 'retry':
      stats?.mark('retry');
      if (practice) return practiceRun(true);
      attempt(s.mode, id, s.elite, true);
      break;
    case 'continue':
      if (s.quest && s.end === 'won' && chapters[id + 1]) map(id + 1);
      break;
    case 'giftPause':
    case 'pause':
      hold();
      break;
    case 'orders':
      showOrder();
      break;
    case 'navigate': {
      const target = s.quest ? current(s) : null;
      if (target) send(s, target);
      closeDesk();
      break;
    }
    case 'hide':
      hud.hidden = !hud.hidden;
      break;
    case 'closer':
    case 'farther':
    case 'resetZoom':
      if (!b) return;
      b.zoom = zoom = clamp(
        cmd === 'resetZoom' ? 1 : zoom * (cmd === 'closer' ? 1.09 : 1 / 1.09),
        0.79,
        1.25,
      );
      write(key + 'zoom', zoom);
      break;
    case 'cut':
    case 'unleash':
    case 'guard':
      if (threeD && (n === 1 || n === 2)) game.tap[n - 1].action = cmd === 'unleash' ? 'weapon' : cmd;
      break;
    case 'dash':
    case 'call':
      game.tap[n - 1][cmd] = true;
      break;
    case 'card': {
      const p = choosePath(s);
      if (p) {
        if (!evolve(s, n === 0 ? 1 : 2)) return;
      } else if (!choice(s, s.draft[n])) return;
      if (s.herald) {
        notify('✦ ' + word(evolutions[s.herald - 1].name));
        s.herald = 0;
      }
      cards();
      break;
    }
    case 'shuffle':
      if (!choosePath(s) && reroll(s)) cards();
      break;
  }
}
function tick(now: number) {
  const dt = clamp((now - last) / 1000, 0, 0.102);
  last = now;
  game.poll(now);
  if (stats && !playing()) stats.reset();
  if (!document.hidden && !openDesk()) {
    if (!s) {
      if (!reduced() && (threeD || now - previous > 32)) {
        poster.paint((angle += dt * (threeD ? 1 : 1.65)));
        previous = now;
      }
    } else if (b && playing()) {
      const travel = s.hero.travel,
        shots = s.shots;
      accum += dt;
      if (accum >= quantum) {
        aims = game.sample(s, b);
        const a = aims[0];
        stats?.action(s, a);
        // Let a new player read the order. Starting the run, its par
        // clock and the patrol all depend on the first deliberate input.
        if (
          __JUNAK_HOSTED__ &&
          s.tutorial &&
          !s.now &&
          !s.quest?.path.length &&
          !a.x &&
          !a.y &&
          !a.action &&
          !a.dash &&
          !a.call
        )
          accum = 0;
      }
      while (accum >= quantum && !s.end && !delayed(s)) {
        if (threeD && accum < 2 * quantum) b.beforeStep?.(s);
        step(s, aims[0], aims[1]);
        accum -= quantum;
        for (const a of aims) {
          a.dash = a.call = false;
          if (threeD) a.action = undefined;
        }
      }
      foley(song, s, travel);
      s.events.length = 0;
      if (s.shots !== shots) song.sample(clips.crack, 0.148, { gap: 0.14, rate: 1.13, jitter: 0.06 });
      if (threeD && b.beforeStep) b.fraction = Math.min(1, accum / quantum);
      render(b, s, dt, reduced(), aims);
      stats?.frame(now, s);
      drawHud(game.pads.length);
      if (s.end) done(s);
      else if (delayed(s)) {
        song.chime();
        cards();
      } else if (s.now - written >= 6) checkpoint();
    }
  }
  requestAnimationFrame(tick);
}
setup(song, {
  command,
  suspend: checkpoint,
  help: () => book('manual'),
  language: () => {
    checkpoint();
    try {
      if (s && !s.end) sessionStorage.setItem(reopenKey, practice ? practiceKey : s.mode);
      else if (mode === 'atlas') sessionStorage.setItem(reopenKey, 'atlas.' + id);
    } catch {
      // An embed with storage disabled can still switch language.
    }
    switchLanguage();
  },
});
window.addEventListener('resize', resize);
window.addEventListener('blur', hold);
if (threeD) window.addEventListener('diorama-lost', hold);
document.addEventListener('visibilitychange', () => {
  song.suspended = document.hidden;
  song.level();
  if (document.hidden) {
    game.clear();
    checkpoint();
    hold();
  }
  last = performance.now();
});
let again = null;
try {
  again = sessionStorage.getItem(reopenKey);
  if (again) sessionStorage.removeItem(reopenKey);
} catch {
  // A blocked session store must not prevent the main menu from opening.
}
if (hasPractice && again === practiceKey && practiceSlot()) {
  practiceRun();
  hold();
} else if (again?.startsWith('atlas.')) {
  map(Number(again.split('.')[1]));
} else {
  const backTo = again ? slot(again as Mode) : null;
  if (backTo) {
    fight(backTo, true);
    hold();
  } else home();
}
requestAnimationFrame(tick);
