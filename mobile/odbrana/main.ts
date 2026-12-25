import defence from './defence.svg?raw';
import soundtrack from '../../assets/music/odbrana.mp3?inline';
import { paper } from '../../src/art/cover.ts';
import { icon } from '../../src/art/icons.ts';
import { Frontispiece, cover } from '../../v2/src/cover.ts';
import { DefenseSound } from '../../v2/src/sound.ts';
import type { Sink } from '../../v2/src/battle.ts';
import { blank } from '../../v2/src/records.ts';
import { rankings, retain } from './ranking.ts';
import {
  background,
  bootstrap,
  toggleCameraSpace,
  t,
  english,
  word,
  switchLanguage,
  translatedView,
  languageButton,
  record,
  restore,
  write,
  pulse,
  purchase,
  vibration,
  toggleMetrics,
  online,
  read,
} from '../core/platform.ts';
import { chapters, maps, weekAt, weekly, leaders } from './campaign.ts';
import {
  progress,
  save,
  next,
  saved,
  canPlay,
  owns,
  chapterDone,
  sessions,
  played,
  config,
  card,
  free,
  medals,
  unlockedHero,
  victories,
  rows,
} from './book.ts';
import { Front, type Loadout } from './front.ts';
import { Controls } from './controls.ts';
import { heroes, talents } from './arsenal.ts';
import { iconsWithin, postcard } from './art.ts';
import * as pages from './pages.ts';

const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const app = el('#app');
paper();
app.innerHTML = `<section id="cover">${cover()}</section><section id="arena" hidden></section>
 <div class="grain"></div><section id="library" role="dialog" aria-modal="true" hidden></section><div id="note" role="status"></div>`;
const home = el('#cover'),
  arena = el('#arena'),
  library = el('#library'),
  toast = el('#note');
const music = new DefenseSound(progress.sfx, soundtrack),
  poster = new Frontispiece(home);
music.score = read('1876.music', music.score);
if (english) {
  const heading = el('#cover h1');
  heading.querySelector('svg')!.outerHTML = defence;
  heading.setAttribute('aria-label', 'Defence · Vučji do 1876');
  document.title = 'Odbrana · Defence · 1876';
}
// The illustration is painted only at resize. Software rasterisation avoids
// thousands of separate GPU paths for the still layer on mobile WebViews.
el('#cover')
  .querySelector<HTMLCanvasElement>('canvas.panorama')
  ?.getContext('2d', { willReadFrequently: true });
const motion = matchMedia('(prefers-reduced-motion: reduce)');
type Mode = Loadout['mode'];
type Page =
  | 'sessions'
  | 'vow'
  | 'seals'
  | 'map'
  | 'brief'
  | 'team'
  | 'week'
  | 'settings'
  | 'help'
  | 'credits'
  | 'privacy'
  | 'pause'
  | 'scout'
  | 'results'
  | 'replace';
const stack: { page: Page; y: number }[] = [];
const top = () => stack.at(-1)?.page;
let selected = next(),
  region = maps[selected].chapter,
  face = progress.hero,
  mode: Mode = 'story';
let controls: Controls | null = null,
  disable = false,
  rewards: string[] = [];
let toastId = 0,
  prev = performance.now(),
  angle = 0,
  drawn = 0;
function notify(text: string) {
  toast.textContent = text;
  clearTimeout(toastId);
  toastId = window.setTimeout(() => {
    toast.textContent = '';
  }, 2100);
}
function setButton(action: string, label: string, inner: string) {
  const btn = el('#cover [data-action=' + action + ']');
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.innerHTML = inner;
}
function sync() {
  const resumable = sessions().length > 0;
  const label = resumable ? t('Nastavi', 'Resume') : t('Igraj', 'Play');
  el('#cover .start span').innerHTML = icon('play') + label;
  setButton('sound', t('Zvuk', 'Sound'), icon(music.enabled ? 'sound' : 'mute'));
  languageButton(home.querySelector<HTMLButtonElement>('[data-action=screen]')!);
  home.querySelector('nav')!.setAttribute('aria-label', t('Glavni meni', 'Main menu'));
  home.querySelector('nav')!.innerHTML = [
    ['map', icon('map'), t('Pohod', 'Campaign')],
    ['week', icon('clock'), t('Izazov', 'Challenge')],
    ['settings', icon('settings'), t('Opcije', 'Settings')],
  ]
    .map(([id, glyph, text]) => pages.button(id, glyph + '<span>' + text + '</span>'))
    .join('<i></i>');
}
function size() {
  if (controls) {
    controls.resize();
    controls.draw();
  } else {
    poster.resize(app.clientWidth, app.clientHeight);
    poster.paint(angle);
  }
}
const onCover = () => !controls;
const scene = () => music.set(top() ? (top() === 'results' ? 'end' : 'quiet') : controls ? 'run' : 'menu');
function paint(y = 0) {
  const page = top();
  library.hidden = !page;
  home.inert = !!page;
  arena.inert = !!page;
  scene();
  if (!page) {
    library.replaceChildren();
    return;
  }
  let html = '';
  switch (page) {
    case 'map':
      html = pages.campaign(region);
      break;
    case 'sessions':
      html = pages.saves();
      break;
    case 'vow':
      html = pages.vow(selected);
      break;
    case 'seals':
      html = pages.cabinet();
      break;
    case 'brief':
      html = pages.briefing(selected);
      break;
    case 'team':
      html = pages.company(face);
      break;
    case 'week':
      html = pages.challenge();
      break;
    case 'settings':
      html = pages.options(music.enabled, music.score);
      break;
    case 'help':
      html = pages.guide();
      break;
    case 'privacy':
      html = pages.privacy();
      break;
    case 'credits':
      html = pages.credits();
      break;
    case 'pause':
      html = pages.pause(controls!.b);
      break;
    case 'scout':
      html = pages.scout(controls!.b);
      break;
    case 'results':
      html = pages.results(controls!.b, rewards);
      break;
    case 'replace':
      html = pages.confirmNew(mode, selected);
      break;
  }
  library.innerHTML = html;
  if (page === 'credits')
    el('#legal').textContent = el('#game-license').textContent + '\n' + el('#font-licenses').textContent;
  for (const node of library.querySelectorAll<HTMLCanvasElement>('[data-view]'))
    postcard(node, maps[Number(node.dataset.view)]);
  iconsWithin(library);
  el('.folio .leaf').scrollTop = y;
  if (page === 'week' && online) void rankings();
  if (page === 'settings') el('.folio header .orb:last-child').style.visibility = 'hidden';
}
function refresh() {
  if (top()) paint(el('.folio .leaf').scrollTop);
}
function open(page: Page, replace = false) {
  if (page === top()) return;
  // A wave announcement belongs to the field, never to a modal over it.
  if (controls && !top()) {
    clearTimeout(toastId);
    toast.textContent = '';
  }
  if (page === 'team') face = progress.hero;
  if (stack.length) stack.at(-1)!.y = el('.folio .leaf').scrollTop;
  if (replace) stack.pop();
  stack.push({ page, y: 0 });
  paint();
}
function leave() {
  controls?.checkpoint();
  controls = null;
  stack.length = 0;
  selected = next();
  region = maps[selected].chapter;
  home.hidden = false;
  arena.hidden = true;
  arena.replaceChildren();
  sync();
  paint();
  size();
}
function back() {
  if (!top()) {
    if (!controls) background();
    else if (!controls.cancel()) pause();
    return;
  }
  if (top() === 'results') return leave();
  stack.pop();
  paint(stack.at(-1)?.y ?? 0);
}
function pause() {
  if (!controls || controls.b.over || top()) return;
  controls.cancel();
  controls.checkpoint();
  open('pause');
}
const signal: Sink = (kind, p, v) => {
  if (!controls || kind === 'end') return;
  const { art, b } = controls;
  art.event(kind, p, v, b.time);
  if (kind === 'start') {
    if (b.wave === 1) art.effects = [];
    controls.announce();
  }
  if (kind === 'boss' && b.field.boss) notify(word(leaders[b.field.boss][0]));
  if (kind === 'alert') pulse('firm');
  if (music.enabled) music.signal(kind, (art.a.screen(p).x / art.a.width - 0.5) * 0.85, v);
};
function begin(m: Mode, how: 'new' | 'retry' | 'resume' | 'replace' = 'new', restoringLanguage = false) {
  mode = m;
  const memory = saved(m);
  if (how === 'resume') {
    if (!memory) {
      leave();
      notify(t('Igra je istekla.', 'This session expired.'));
      return;
    }
    selected = memory.config.id;
  }
  if (m === 'weekly') selected = weekly(weekAt()).id;
  else if (!canPlay(selected) || ((m === 'endless' || m === 'valor') && !rows[selected].stars)) return;
  if (memory && how === 'new') return open('replace');
  let b: Front;
  try {
    b = how === 'resume' && memory ? Front.resume(memory, signal) : new Front(config(selected, m), signal);
    if (b.over) throw Error('Over');
  } catch {
    write(card(m), null);
    notify(t('Snimak nije čitljiv. Izaberi novu bitku.', 'Unreadable save. Select a new battle.'));
    leave();
    return;
  }
  played(m);
  selected = b.field.id;
  region = b.field.chapter;
  if (how !== 'resume') write(card(m), null);
  stack.length = 0;
  home.hidden = true;
  // Release both full-screen title bitmaps before allocating the map. The
  // cover is drawn at the current display size again when we leave battle.
  for (const layer of home.querySelectorAll('canvas')) layer.width = 0;
  arena.hidden = false;
  controls = new Controls(arena, b, notify);
  paint();
  if (!restoringLanguage) record(how === 'retry' || how === 'resume' ? 'again' : 'play');
  prev = performance.now();
}
function finished(b: Front) {
  const won = b.mode === 'won',
    id = b.field.id,
    row = rows[id],
    key = b.config.mode;
  write(card(key), null);
  rewards = [];
  const before = victories(),
    points = medals();
  if (key === 'weekly' && won) {
    retain(b);
    if (b.score > (progress.weekly[b.config.week] ?? 0)) {
      progress.weekly[b.config.week] = b.score;
      rewards.push(t('Novi sedmični rekord', 'New weekly best'));
    }
  } else if (key === 'valor' && won) {
    const i = b.field.chapter,
      complete = chapterDone(i);
    if (b.score > row.valor)
      rewards.push(row.valor ? t('Novi rekord', 'Personal best') : t('Zavjet je ispunjen', 'Vow kept'));
    row.valor = Math.max(row.valor, b.score);
    if (!complete && chapterDone(i)) {
      if (!progress.seal) progress.seal = i + 1;
      rewards.push(t('Osvojen pečat', 'Seal earned') + ' · ' + word(chapters[i].name));
    }
  } else if (b.endless) row.record = Math.max(row.record, b.cleared);
  else if (won) {
    row.score = Math.max(row.score, b.score);
    row.stars = Math.max(row.stars, b.stars);
    if (medals() > points) rewards.push(t('Vještine', 'Talents') + ' +' + (medals() - points));
    for (const h of heroes)
      if (before < h.unlock && victories() >= h.unlock)
        rewards.push(t('Otključano', 'Unlocked') + ' · ' + h.name);
    if (id === 29) {
      rewards.push(t('Odbranjen je Vučji do. Pohod je završen!', 'Vučji do stands. Campaign complete!'));
      record('finish');
    } else if (id === 32 || id === 35)
      rewards.push(
        t('Ljetopis završen', 'Chronicle complete') + ' · ' + word(chapters[b.field.chapter].name),
      );
    else if (chapters[b.field.chapter].end === id)
      rewards.push(word(chapters[b.field.chapter + 1].name) + ' · ' + t('novi predio', 'new region'));
  } else
    rewards.push(
      t(
        'Probaj četu pored zvonika ili promijeni bratstvo.',
        'Try a company near a belfry, or switch your guild.',
      ),
    );
  save();
  record(won ? 'win' : 'fail');
  music.finish(won);
  pulse(won ? 'win' : 'firm');
  open('results');
}
function execute(id: string, arg: string) {
  const n = +arg || 0,
    m = arg as Mode;
  const b = controls?.b;
  switch (id) {
    case 'back':
      back();
      break;
    case 'home':
      leave();
      break;
    case 'pause':
      pause();
      break;
    case 'scout':
      if (controls && !controls.b.over && !top()) {
        controls.checkpoint();
        open('scout');
      }
      break;
    case 'play': {
      const list = sessions();
      if (list.length > 1) open('sessions');
      else if (list.length) begin(list[0].mode, 'resume');
      else {
        selected = next();
        region = maps[selected].chapter;
        open('brief');
      }
      break;
    }
    case 'map':
    case 'team':
    case 'week': {
      if (b?.over && id !== 'team') {
        const c = b.field.chapter;
        leave();
        region = c;
      }
      if (id === 'map' && top() === 'brief') return back();
      open(id, top() === 'week' || top() === 'map' || (top() === 'team' && stack.length === 1));
      break;
    }
    case 'settings':
    case 'help':
    case 'privacy':
    case 'credits':
      if (!stack.some((f) => f.page === id)) open(id);
      else {
        while (top() !== id) back();
      }
      break;
    case 'seals':
      open('seals');
      break;
    case 'seal':
      if (chapterDone(n)) {
        progress.seal = progress.seal === n + 1 ? 0 : n + 1;
        save();
        refresh();
        pulse('win');
      }
      break;
    case 'vow':
      if (canPlay(selected) && rows[selected].stars) open('vow');
      break;
    case 'brief':
      if (canPlay(n)) {
        selected = n;
        open('brief');
      } else if (shopItem(n)) purchase(shopItem(n)!);
      break;
    case 'region':
      region = n;
      paint();
      break;
    case 'chapter':
      region = (region + n + chapters.length) % chapters.length;
      paint();
      break;
    case 'start':
      begin(m);
      break;
    case 'replace':
      begin(m, 'replace');
      break;
    case 'continue':
      begin(m, 'resume');
      break;
    case 'retry':
      if (b) begin(b.config.mode, b.over ? 'retry' : 'new');
      break;
    case 'advance':
      if (b?.over) {
        const id = b.field.id + 1;
        leave();
        selected = id;
        region = maps[id].chapter;
        if (canPlay(id)) open('brief');
        else open('map');
      }
      break;
    case 'face':
      face = n;
      refresh();
      break;
    case 'select':
      if (unlockedHero(n)) progress.hero = n;
      save();
      refresh();
      break;
    case 'guild':
      progress.school = n;
      save();
      refresh();
      break;
    case 'add': {
      const k = talents[n].id;
      if (free() && progress.perks[k] < 3) progress.perks[k]++;
      save();
      refresh();
      break;
    }
    case 'reset':
      progress.perks = blank();
      save();
      refresh();
      break;
    case 'sound':
      music.enabled = progress.sfx = !music.enabled;
      music.unlock();
      music.level();
      save();
      sync();
      refresh();
      break;
    case 'melody':
      music.toggleScore();
      write('1876.music', music.score);
      refresh();
      break;
    case 'tactile':
      vibration();
      refresh();
      break;
    case 'camera-space':
      toggleCameraSpace();
      size();
      refresh();
      break;
    case 'screen':
    case 'lang':
      if (b && !b.over) write(card(mode), b.checkpoint());
      switchLanguage(b && !b.over ? mode : top() === 'settings' ? 'settings' : 'menu');
      break;
    case 'analytics':
      toggleMetrics();
      refresh();
      break;
    case 'restore':
      restore();
      break;
    case 'buy':
      purchase(arg === 'campaign' ? 'campaign' : 'chronicles');
      break;
    case 'submit':
      void rankings(true);
      break;
    default:
      if (!top()) controls?.command(id, n);
  }
}
const shopItem = (id: number) => (id >= 30 ? 'chronicles' : id >= 6 ? 'campaign' : null);
app.addEventListener('pointerdown', () => music.unlock(), { passive: true });
app.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('button[data-action]');
  if (!btn || btn.disabled || disable || (top() && !library.contains(btn))) return;
  const [id, arg = ''] = btn.dataset.action!.split(':');
  music.unlock();
  music.tap();
  pulse();
  execute(id, arg);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') back();
});
window.addEventListener('mountain-back', back);
window.addEventListener('mountain-suspend', () => {
  disable = true;
  pause();
  controls?.checkpoint();
  music.suspended = true;
  music.level();
});
function resume() {
  disable = false;
  music.suspended = false;
  music.level();
  prev = performance.now();
  if (top() === 'week' || top() === 'sessions') refresh();
  if (!controls) sync();
}
window.addEventListener('mountain-resume', resume);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) resume();
});
window.addEventListener('mountain-owned', () => {
  const live = controls?.b;
  const active = live && live.config.mode !== 'weekly' && !owns(live.field.id);
  const brief = !live && stack.some((f) => f.page === 'brief') && !owns(selected);
  if (active || brief) {
    const chapter = maps[selected].chapter;
    leave();
    region = chapter;
    open('map');
  } else {
    sync();
    refresh();
  }
});
window.addEventListener('mountain-store-error', () =>
  notify(t('Prodavnica nije dostupna.', 'Store unavailable.')),
);
window.addEventListener('mountain-storage-error', () =>
  notify(t('Nema prostora za čuvanje.', 'Unable to save progress.')),
);
let width = app.clientWidth,
  height = app.clientHeight;
new ResizeObserver(() => {
  if (width === app.clientWidth && height === app.clientHeight) return;
  width = app.clientWidth;
  height = app.clientHeight;
  size();
}).observe(app);
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.11, (now - prev) * 0.001));
  prev = now;
  if (document.hidden || disable || top()) return;
  if (controls) {
    controls.advance(dt);
    if (controls.b.over) finished(controls.b);
  } else if (!motion.matches && onCover() && now - drawn > 26) {
    angle += Math.min(0.12, (now - drawn) * 0.001);
    poster.paint(angle);
    drawn = now;
  }
}
bootstrap('odbrana', size);
sync();
size();
scene();
if (translatedView === 'settings') open('settings');
const previousGame = sessions().find((entry) => entry.mode === translatedView);
if (previousGame) {
  begin(previousGame.mode, 'resume', true);
  pause();
}
requestAnimationFrame(frame);
