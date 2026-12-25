import theLast from './the-last.svg?raw';
import titleHero from './hero.svg?raw';
import soundtrack from '../../assets/music/posljednji-junak.mp3?inline';
import * as clips from '../../src/game/clips.ts';
import { fieldPaper } from '../../shared/grain.ts';
import { get, tool, icon, primary, time } from '../../shared/stage.ts';
import { MobileStage, button, action } from '../core/shell.ts';
import {
  read,
  write,
  t,
  word,
  full,
  record,
  purchase,
  pulse,
  english,
  translatedView,
} from '../core/platform.ts';
import { menu, Dusk } from '../../v5/src/cover.ts';
import { today, type Mode, type Gift } from '../../v5/src/abilities.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import { Basin } from '../../v5/src/basin.ts';
import { controls, foley } from '../../v5/src/controls.ts';
import { markers } from '../../v5/src/mission.ts';
import { send } from '../../v5/src/navigation.ts';
import { books, chapters } from './chronicle.ts';
import { start, step, pick, shuffle, finish, validJourney, type Journey } from './adventure.ts';
import {
  blank,
  validLegend,
  hero,
  equip,
  learn,
  reset,
  people,
  relics,
  freePoints,
  value,
  type Legend,
  unlocked as available,
} from './legacy.ts';
import { arena, hud } from './hud.ts';
import { draw } from './art.ts';
import * as p from './pages.ts';
import * as lang from './language.ts';

const key = 'junak:mobile:1:';
const old = read<Legend | null>(key + 'profile', null);
const l = validLegend(old) ? old : blank();
const commit = () => write(key + 'profile', l);
const open = (i: number) => i < 6 || full('adventure');
const nextChapter = () => Math.min(unlocked(l), full('adventure') ? chapters.length - 1 : 5);
const slot = (m: Mode) => {
  const run = read<Journey | null>(key + m, null);
  if (!validJourney(run) || run.mode !== m || (m === 'daily' && run.day !== today())) return null;
  if (run.quest && !open(run.quest.id)) return null;
  return run;
};
const ui = new MobileStage('junak', menu, arena, soundtrack, Dusk);
if (english) {
  const heading = get('h1', ui.cover.el);
  const lines = heading.querySelectorAll('svg');
  lines[0].outerHTML = theLast;
  lines[1].outerHTML = titleHero;
  heading.setAttribute('aria-label', 'The Last Hero · Montenegro 1876');
  document.title = 'Posljednji junak · The Last Hero · 1876';
}
const bar = hud(ui.game);
const nav = get('nav', ui.cover.el);
nav.innerHTML = (
  [
    ['campaign', 'map', lang.camp],
    ['heroes:0', 'seal', lang.roster],
    ['modes', 'flag', lang.trials],
  ] as const
)
  .map(([id, g, label]) => button(id, icon(g) + '<span>' + label + '</span>'))
  .join('<i></i>');
get('.tools', ui.cover.el).insertAdjacentHTML('beforeend', tool('options', lang.settings, 'settings'));
let s: Journey,
  b: Basin,
  minute = 0,
  page = 0,
  book = Math.floor(nextChapter() / 6),
  item = 0;
let previous: () => void = () => ui.close(),
  teamBack: () => void = () => ui.close(),
  detailsBack: () => void = () => ui.close();
const pilot = controls(ui, () => ({ s, b }), objective);
function home() {
  pilot.clear();
  if (ui.running && !s.end) ui.save();
  ui.home(!!slot('campaign'));
  previous = () => ui.close();
}
function sheet(kicker: string, title: string, body: string, back?: () => void, style = '', keep = false) {
  const old = keep ? ui.dialog.querySelector('.sheet')?.scrollTop : 0;
  ui.sheet(kicker, title, body, back, 'log ' + style);
  get('.sheet', ui.dialog).scrollTop = old ?? 0;
}
function campaign(view?: number) {
  if (ui.running) home();
  if (!ui.dialog.open && view === undefined)
    book = Math.floor((slot('campaign')?.quest?.id ?? nextChapter()) / 6);
  if (view !== undefined) book = Math.max(0, Math.min(view, books.length - 1));
  const current = slot('campaign')?.quest?.id ?? nextChapter();
  previous = () => campaign(book);
  sheet(
    lang.camp + ' · ' + (book + 1) + ' / 3',
    word(books[book]),
    p.map(l, book, current),
    undefined,
    'j-atlas',
  );
}
function brief(id: number) {
  if (!chapters[id]) return;
  book = Math.floor(id / 6);
  if (!open(id) || id > unlocked(l)) return campaign(book);
  previous = () => brief(id);
  sheet(
    p.missionCaption(id),
    p.missionTitle(id),
    p.brief(l, id, slot('campaign')),
    () => campaign(book),
    'j-page',
  );
}
function modes() {
  if (ui.running) home();
  previous = modes;
  sheet('1876 · ' + people[l.hero].name, lang.trials, p.challenge(l, slot));
}
function team(tab = 0, keep = false) {
  page = tab;
  sheet(
    value(l) + ' ✦ · ' + people[l.hero].name,
    p.teamName(tab),
    p.bio(l, tab, item),
    teamBack,
    'j-team',
    keep,
  );
}
function details(next: () => void, kind: string) {
  detailsBack = next;
  if (kind === 'records') sheet('1876 · ' + people[l.hero].name, lang.notes, p.library(l), detailsBack);
  if (kind === 'bonds')
    sheet(lang.trials, lang.links, p.codex(l, ui.running && !s.end ? s : undefined), detailsBack);
}
function offer() {
  pilot.clear();
  sheet(
    lang.level + ' ' + s.level + ' · ' + time(s.now),
    t('Izaberi moć', 'Choose a gift'),
    p.options(s),
    () => ui.pause(),
    'j-draft',
  );
  ui.save();
}
// A level-up can interrupt a thumb moving towards Dash or Rally. Keep
// the choice open for taps on the backdrop. Close and Back still pause.
ui.dialog.addEventListener('click', (event) => {
  if (event.target === ui.dialog && ui.dialog.classList.contains('j-draft')) event.stopPropagation();
});
function select(k: Gift) {
  if (!pick(s, k)) return;
  bar.tokens(s);
  ui.close();
  ui.sound.flourish();
  if (s.herald) {
    ui.notice('✦ ' + bar.discover(s));
    s.herald = 0;
    pulse('win');
  }
  ui.save();
}
function objective() {
  if (!s?.quest || s.end) return;
  pilot.clear();
  sheet(p.missionCaption(s.quest.id), lang.objective(s), p.goals(s), undefined, 'mission-chart');
}
function summary() {
  if (!s || s.end) return;
  pilot.clear();
  sheet(lang.modeName(s.mode) + ' · ' + time(s.now), t('Moći', 'Powers'), p.gearRun(s), undefined, 'j-powers');
}
function options() {
  const playing = ui.running;
  const back = () => {
    if (playing && s.draft.length) offer();
    else ui.close();
  };
  sheet(
    playing
      ? lang.modeName(s.mode) + ' · ' + time(s.now)
      : t('Posljednji junak · 1876', 'The Last Hero · 1876'),
    playing ? t('Pauza', 'Pause') : lang.settings,
    ui.settings() +
      (playing ? primary('close', lang.resume) : '') +
      p.line(
        action('help', lang.help, 'book'),
        ...(playing
          ? [
              action('restart', t('Ispočetka', 'Restart'), 'restart'),
              action('home', t('Sačuvaj i izađi', 'Save and exit'), 'home'),
            ]
          : [action('records', lang.notes, 'star')]),
      ),
    back,
    'j-options',
  );
}
ui.settingsChanged = options;
ui.activeSave = () => s.mode;
ui.pause = () => {
  if (!s || s.end) return;
  pilot.clear();
  ui.save();
  options();
};
ui.entitlementChanged = () => {
  if (ui.running && !s.end && s.quest && !open(s.quest.id)) {
    ui.save();
    home();
    campaign(book);
  } else if (!ui.running) {
    ui.playLabel(!!slot('campaign'));
    if (
      ui.dialog.open &&
      (ui.dialog.querySelector('.highlands') || (!open(book * 6) && ui.dialog.querySelector('.j-page')))
    )
      campaign(book);
  }
};
function enter(run: Journey, resumed = false, restoringLanguage = false) {
  s = run;
  pilot.reset();
  bar.setup(s);
  if (s.quest) book = Math.floor(s.quest.id / 6);
  minute = ui.clock;
  ui.enter();
  if (s.draft.length) offer();
  ui.save();
  if (!restoringLanguage) record(resumed ? 'again' : 'play');
}
function create(m: Mode, id = 0, elite = false) {
  if (m === 'campaign') {
    if (!open(id) || id > unlocked(l) || !chapters[id] || (elite && !l.stars[id]))
      return campaign(Math.floor(id / 6));
    enter(start(l, 'campaign', id, elite));
  } else {
    const seed = m === 'daily' ? today() : crypto.getRandomValues(new Uint32Array(1))[0];
    enter(start(l, m, 0, false, seed));
  }
}
function replace(id: number, elite = false) {
  if (!open(id)) return campaign(Math.floor(id / 6));
  const old = slot('campaign');
  if (!old && !elite) return create('campaign', id);
  const intro = elite
    ? p.lead(
        t(
          'Jači protivnici, češći odroni i još jedna zvijezda za pobjedu.',
          'Stronger foes, more rockfalls and an extra star for victory.',
        ),
      )
    : '';
  const warning = old
    ? p.note(
        t('Novi početak zamijeniće nezavršeno poglavlje', 'A new start replaces your unfinished chapter') +
          ' · ' +
          p.missionCaption(old.quest!.id),
      )
    : '';
  sheet(
    p.missionCaption(id),
    elite ? lang.elite : t('Novi početak?', 'Start over?'),
    intro +
      warning +
      primary((elite ? 'elite:' : 'start:') + id, t('Kreni', 'Start')) +
      (old ? p.line(action('resume:campaign', lang.resume, 'prev')) : ''),
    () => brief(id),
  );
}
function play() {
  const old = slot('campaign');
  if (old) return enter(old, true);
  if (l.stars[nextChapter()]) return campaign();
  if (!l.stars[0]) return create('campaign', 0);
  brief(nextChapter());
}
// The first terrain is drawn synchronously. Give WebKit a paint between the
// touch and that work, and ignore a second Play tap while the map is prepared.
function playFromCover() {
  const start = get<HTMLButtonElement>('.start button', ui.cover.el);
  if (start.disabled || ui.running) return;
  const label = get('span', start);
  const previous = label.innerHTML;
  start.disabled = true;
  start.setAttribute('aria-busy', 'true');
  label.innerHTML = icon('clock') + t('Učitavanje…', 'Loading…');
  // A system interruption can pause animation frames until the app is
  // visible again. The stage cannot pause a fight that hasn't started yet.
  let interrupted = false;
  const interrupt = () => {
    interrupted = true;
  };
  window.addEventListener('mountain-suspend', interrupt);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.removeEventListener('mountain-suspend', interrupt);
      try {
        if (!interrupted && !ui.running && !ui.dialog.open && !document.hidden) play();
      } finally {
        label.innerHTML = previous;
        start.removeAttribute('aria-busy');
        start.disabled = false;
      }
    });
  });
}
function retry() {
  const mode = s.mode,
    id = s.quest?.id ?? 0,
    hard = s.elite;
  if (s.mode !== 'daily' && s.first && s.mode !== 'campaign') return enter(start(l, mode, 0, false, s.first));
  create(mode, id, hard);
}
function result() {
  pilot.clear();
  const won = s.end === 'won',
    q = s.quest;
  const before = l.found.slice(),
    heroes = people.map((_, i) => available(l, i));
  if (!finish(l, s)) return;
  commit();
  write(key + s.mode, null);
  record(won ? 'win' : 'fail');
  if (q && won && q.id === chapters.length - 1) record('finish');
  const awards: string[] = [];
  for (const [i, r] of relics.entries())
    if (!before[i] && l.found[i]) awards.push(lang.gear + ' · ' + word(r.name));
  for (const [i, r] of people.entries())
    if (!heroes[i] && available(l, i)) awards.push(lang.guard + ' · ' + r.name);
  if (q && won && freePoints(l) > 0) awards.push(lang.learn + ' · ' + freePoints(l) + ' ✦');
  ui.sound.finish(won);
  pulse(won ? 'win' : 'firm');
  const title = won
    ? q
      ? q.id === chapters.length - 1
        ? t('Pohod je završen!', 'Campaign complete!')
        : t('Pobjeda!', 'Victory!')
      : t('Svanulo je!', 'Dawn breaks!')
    : s.mode === 'endless'
      ? t('Kraj izazova', 'Run complete')
      : t('Poraz', 'Defeat');
  sheet(
    (q ? p.missionCaption(q.id) : lang.modeName(s.mode)) + ' · ' + time(s.now),
    title,
    p.result(s, l, awards),
    home,
    'j-result',
  );
}
ui.layout = () => {
  pilot.clear();
  b = new Basin(get<HTMLCanvasElement>('canvas.world'), ui.w, ui.h, s);
  // On short phones extra camera clearance can push the health bar over
  // the approach to a seal. Adjust the shared draw and tap projection only
  // when the HUD uses more than the top 15% of the portrait field.
  if (ui.h > ui.w) {
    const bottom = get('.status', ui.game).getBoundingClientRect().bottom;
    b.focus += Math.min(ui.h * 0.06, Math.max(0, bottom - ui.h * 0.15));
  }
};
ui.step = (dt) => {
  const travel = s.hero.travel;
  step(s, pilot.input(), dt);
  if (s.events.includes('hit')) pulse('firm');
  else if (s.events.includes('seal') || s.events.includes('goal')) pulse('win');
  foley(ui.sound, s, travel);
  if (ui.clock - minute >= 60) {
    record('minutes');
    minute = ui.clock;
  }
  if (s.end) result();
  else if (s.draft.length) {
    offer();
    ui.sound.sample(clips.silver, 0.245, { rate: 1.336 });
  }
};
ui.paint = (dt) => {
  draw(b, s, dt, ui.low);
  bar.refresh(s, pilot.used);
};
ui.save = () => {
  if (!ui.running || !s || s.end || s.claimed) return;
  write(key + s.mode, { ...s, fx: [], events: [] });
};
ui.action = (actionId) => {
  const [id, key = ''] = actionId.split(/[:-]/),
    n = Number(key);
  switch (id) {
    case 'play':
      playFromCover();
      return;
    case 'campaign':
      campaign();
      return;
    case 'book':
      campaign(n);
      return;
    case 'brief':
      brief(n);
      return;
    case 'unlock':
      purchase('adventure');
      return;
    case 'begin':
      replace(n);
      return;
    case 'hard':
      replace(n, true);
      return;
    case 'start':
    case 'elite':
      create('campaign', n, id === 'elite');
      return;
    case 'resume':
    case 'mode': {
      const m = key as Mode,
        old = slot(m);
      if (old) enter(old, true);
      else if (m === 'campaign') play();
      else create(m);
      return;
    }
    case 'forward': {
      const chapter = s.quest!.id + 1;
      home();
      brief(chapter);
      return;
    }
    case 'repeat':
      retry();
      return;
    case 'restart':
      sheet(
        lang.modeName(s.mode),
        t('Ispočetka?', 'Start over?'),
        p.note(t('Trenutna igra će biti izgubljena.', 'This run will be lost.')) +
          primary('repeat', lang.again, 'restart'),
        options,
      );
      return;
    case 'modes':
      modes();
      return;
    case 'options':
      options();
      return;
    case 'help':
      sheet('1876', lang.help, p.guide(), options);
      return;
    case 'heroes':
      if (ui.running && s.end) home();
      if (!ui.dialog.open) teamBack = () => ui.close();
      else if (!ui.dialog.classList.contains('j-team')) teamBack = previous;
      team(n);
      return;
    case 'slot':
      item = n;
      team(1);
      return;
    case 'vow':
      l.vow = n;
      break;
    case 'hero':
      if (!hero(l, n)) return;
      break;
    case 'equip':
      if (!equip(l, n)) return;
      break;
    case 'learn':
      if (!learn(l, n)) return;
      break;
    case 'reset':
      reset(l);
      break;
    case 'records':
    case 'bonds': {
      const cls = ui.dialog.classList;
      const callback = cls.contains('j-team')
        ? () => team(page)
        : cls.contains('j-options')
          ? options
          : cls.contains('j-powers')
            ? summary
            : cls.contains('j-draft')
              ? offer
              : modes;
      details(callback, id);
      return;
    }
    case 'pause':
      ui.pause();
      return;
    case 'home':
      home();
      return;
    case 'goals':
      if (s.quest) objective();
      else summary();
      return;
    case 'objective':
      objective();
      return;
    case 'stats':
      summary();
      return;
    case 'walk': {
      const pin = markers(s).find((p) => p.index === n && !p.lit);
      if (pin && s.quest) {
        s.quest.selected = n;
        send(s, pin);
        pilot.follow();
        ui.close();
        ui.save();
      }
      return;
    }
    case 'dash':
      pilot.dash();
      return;
    case 'call':
      pilot.call();
      return;
    case 'pick':
      select(key as Gift);
      return;
    case 'shuffle':
      if (shuffle(s)) offer();
      return;
    default:
      return;
  }
  commit();
  ui.sound.flourish();
  team(page, true);
};
window.addEventListener('keydown', (e) => {
  if (
    !e.repeat &&
    ui.running &&
    ui.dialog.open &&
    ui.dialog.classList.contains('j-draft') &&
    s.draft[+e.key - 1]
  )
    select(s.draft[+e.key - 1]);
});
ui.playLabel(!!slot('campaign'));
fieldPaper(ui.app);
ui.start();
if (translatedView === 'settings') options();
const previousMode = (['campaign', 'story', 'daily', 'endless'] as const).find((m) => m === translatedView);
const previousRun = previousMode && slot(previousMode);
if (previousRun) {
  enter(previousRun, true, true);
  ui.pause();
}
