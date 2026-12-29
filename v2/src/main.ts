import soundtrack from '../../assets/music/odbrana.mp3?inline';
import { paper } from '../../src/art/cover.ts';
import { icon } from '../../src/art/icons.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import { DefenseSound } from './sound.ts';
import { pages } from '../../src/panels.ts';
import { kinds } from './battle.ts';
import { Classic } from './classic.ts';
import type { Signal, Order, Post } from './battle.ts';
import { Frontispiece, cover } from './cover.ts';
import type { Chapter } from './routes.ts';
import type { Point } from './field.ts';
import { Controls } from './hud.ts';
import * as panels from './panels.ts';
import type { Panel } from './panels.ts';
import { Chronicle } from './records.ts';
import type { Trait } from './records.ts';

function node<T extends HTMLElement = HTMLElement>(sel: string) {
  return document.querySelector<T>(sel)!;
}
const app = node('#app');
const book = new Chronicle();
const music = new DefenseSound(book.data.sound, soundtrack);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
paper();
app.innerHTML = `<section id="cover">${cover()}</section>
<section id="fight" aria-label="Odbrana barjaka" hidden></section>
<div class="grain" aria-hidden="true"></div>
<dialog aria-labelledby="panel-title"><div class="sheet"></div></dialog>`;
const dialog = node<HTMLDialogElement>('dialog'),
  sheet = node('.sheet');
const title = node('#cover'),
  field = node('#fight');
const front = new Frontispiece(title);
let controls: Controls | null = null;
let stack: Panel[] = [];
let page = 0,
  guide = 0;
let chapter: Chapter = 'campaign';
let stamp = performance.now(),
  lastPaint = 0,
  posterTime = 0;
const active = () => stack.at(-1);
const current = () => controls?.b;
const muted = () => !music.enabled;

function syncTools() {
  const update = (button: HTMLElement, name: string, symbol: SymbolName) => {
    button.title = name;
    button.setAttribute('aria-label', name);
    button.innerHTML = icon(symbol);
  };
  const button = node('#cover [data-action="screen"]');
  button.hidden = !document.fullscreenEnabled;
  update(
    button,
    document.fullscreenElement ? 'Izađi iz cijelog ekrana' : 'Cio ekran',
    document.fullscreenElement ? 'collapse' : 'fullscreen',
  );
  update(
    node('#cover [data-action="sound"]'),
    muted() ? 'Uključi zvuk' : 'Isključi zvuk',
    muted() ? 'mute' : 'sound',
  );
  putTitle();
}
function putTitle() {
  const span = node('.start span');
  const next = book.next > 0 && !book.cleared;
  span.innerHTML = icon('play') + (next ? 'Nastavi' : 'Igraj');
}

function layout() {
  if (!app.clientWidth || !app.clientHeight) return;
  if (controls) controls.resize();
  else front.resize(app.clientWidth, app.clientHeight);
}
function scene() {
  music.set(active() ? (active() === 'results' ? 'end' : 'quiet') : controls ? 'run' : 'menu');
}
function closeSheets() {
  stack = [];
  if (dialog.open) dialog.close();
  stamp = performance.now();
  scene();
}
function present(keep = false) {
  const kind = active();
  if (!kind) {
    closeSheets();
    return;
  }
  const focus = keep ? document.activeElement?.closest<HTMLElement>('button')?.dataset : null;
  const old = keep ? sheet.scrollTop : 0;
  let html: string;
  switch (kind) {
    case 'campaign':
      html = panels.chapters(book, chapter);
      break;
    case 'medals':
      html = panels.medals(book);
      break;
    case 'talents':
      html = panels.abilities(book);
      break;
    case 'help':
      html = panels.help(guide);
      break;
    case 'history':
      html = panels.history(page);
      break;
    case 'pause':
      html = panels.pause(current()!, music.enabled, music.score);
      break;
    case 'results':
      html = panels.results(current()!, book);
      break;
    case 'waves':
      html = panels.waves(current()!);
      break;
    case 'leave':
    case 'again':
      html = panels.confirm(kind === 'again');
      break;
  }
  dialog.dataset.panel = kind;
  sheet.innerHTML = html;
  panels.drawPanel(sheet, page);
  if (!dialog.open) dialog.showModal();
  const options = [...sheet.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const target =
    focus && options.find((el) => el.dataset.action === focus.action && el.dataset.trait === focus.trait);
  (target || sheet.querySelector<HTMLElement>('.primary') || options[0])?.focus({ preventScroll: true });
  sheet.scrollTop = old;
  scene();
}
function open(kind: Panel) {
  drag = null;
  if (active() !== kind) stack.push(kind);
  present();
}
function back() {
  if (active() === 'results') return home();
  stack.pop();
  present();
}

function home() {
  controls = null;
  title.hidden = false;
  field.hidden = true;
  field.replaceChildren();
  chapter = 'campaign';
  closeSheets();
  syncTools();
  layout();
}
function launch(stage: number, mode: Chapter = 'campaign') {
  if (!book.canPlay(stage, mode)) return;
  title.hidden = true;
  const b = new Classic(stage, book.data.perks, mode, signal);
  controls = new Controls(field, b, motion.matches);
  closeSheets();
  if (stage > 0 || mode !== 'campaign') controls.notice(b.goal, 3.5);
}

function signal(kind: Signal, p: Point, value: number) {
  if (!controls) return;
  const { b, board } = controls;
  controls.board.event(kind, p, value, b.time);
  if (kind === 'end') {
    book.record(b.mission, b.stars, b.score, b.endless, b.cleared, b.trial);
    music.finish(b.mode === 'won');
    return;
  }
  if (kind === 'boss') controls.notice('Zaustavi zapovjednika!', 2.2);
  if (kind === 'hurt' && value) controls.notice('Vuk se vraća za 10 s.');
  if (kind === 'revive' && value) controls.notice('Vuk je ponovo u boju!');
  if (kind === 'start') {
    const bonus = value > 0 ? ' · +' + value + ' zlata' : '';
    controls.notice('Talas ' + b.wave + ' · ' + b.waveAt(b.wave - 1).title + bonus, 1.7);
  }
  if (!muted()) {
    // Project through the same transform as the board, including portrait rotation.
    const pan = (board.a.screen(p).x / Math.max(1, board.a.width) - 0.5) * 0.85;
    music.signal(kind, pan, value);
  }
}

function execute(action: string, el?: HTMLElement) {
  const b = current();
  music.unlock();
  switch (action) {
    case 'play':
      if (book.cleared) {
        chapter = 'campaign';
        open('campaign');
      } else launch(book.next);
      break;
    case 'screen':
      if (document.fullscreenElement) void document.exitFullscreen().catch(syncTools);
      else if (document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(syncTools);
      break;
    case 'score':
      music.toggleScore();
      if (active() === 'pause') present(true);
      break;
    case 'sound':
      book.data.sound = music.enabled = !music.enabled;
      book.save();
      music.unlock();
      music.level();
      syncTools();
      if (active() === 'pause') present(true);
      break;
    case 'stage':
      launch(Number(el?.dataset.stage), chapter);
      break;
    case 'campaign':
    case 'trials':
    case 'ambush':
    case 'endless':
      chapter = action;
      open('campaign');
      break;
    case 'medals':
      open('medals');
      break;
    case 'talents':
      open('talents');
      break;
    case 'grant':
      if (book.grant(el!.dataset.trait as Trait)) {
        present(true);
        music.flourish();
      }
      break;
    case 'reset':
      book.reset();
      present(true);
      break;
    case 'help':
    case 'basics':
    case 'forts':
    case 'troops':
      guide = action === 'troops' ? 2 : action === 'forts' ? 1 : 0;
      open('help');
      break;
    case 'history':
      page = 0;
      open('history');
      break;
    case 'page-prev':
    case 'page-next':
      page = (page + (action === 'page-prev' ? -1 : 1) + pages) % pages;
      present(true);
      break;
    case 'close':
      back();
      break;
    case 'home':
      home();
      break;
    case 'next':
      if (b) launch(b.mission + 1, b.chapter);
      break;
    case 'call':
      if (b && !b.available && el) open('waves');
      else controls?.act(action);
      break;
    case 'again':
    case 'leave':
    case 'pause':
    case 'waves':
      if (b && !b.over) open(action);
      break;
    case 'retry':
      if (b) launch(b.mission, b.chapter);
      break;
    default:
      if (!active()) controls?.act(action, el);
      break;
  }
  music.tap();
}

interface Drag {
  pointer: number;
  order: Order;
  x: number;
  y: number;
  moving: boolean;
}
let drag: Drag | null = null;
let skipClick = 0;
function pressed(target: EventTarget | null) {
  return (target as Element | null)?.closest<HTMLElement>('button[data-action]');
}
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  music.unlock();
  skipClick = 0;
  if (!controls || active()) return;
  const btn = pressed(e.target),
    key = btn?.dataset.action;
  if (!btn && controls.f.order && field.contains(e.target as Node)) {
    controls.aim(controls.point(e.clientX, e.clientY));
  }
  if (key === 'hero' || key === 'aid' || key === 'slide')
    drag = { pointer: e.pointerId, order: key, x: e.clientX, y: e.clientY, moving: false };
});
document.addEventListener('pointermove', (e) => {
  const ui = controls;
  if (!ui || active() || !e.isPrimary) return;
  if (
    drag &&
    drag.pointer === e.pointerId &&
    !drag.moving &&
    Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 13
  ) {
    drag.moving = true;
    if (ui.f.order !== drag.order) ui.prepare(drag.order);
  }
  if (ui.f.order) ui.aim(ui.point(e.clientX, e.clientY));
  if (ui.f.site >= 0) ui.f.preview = (pressed(e.target)?.dataset.kind as Post) ?? null;
});
document.addEventListener('pointerup', (e) => {
  if (!drag) {
    if (
      e.button === 0 &&
      e.isPrimary &&
      !active() &&
      controls &&
      !pressed(e.target) &&
      field.contains(e.target as Node)
    ) {
      skipClick = performance.now() + 410;
      controls.send(controls.point(e.clientX, e.clientY));
    }
    return;
  }
  if (e.pointerId !== drag.pointer) return;
  if (drag.moving && controls && !active()) {
    skipClick = performance.now() + 440;
    if (
      controls.f.order === drag.order &&
      e.clientY < field.clientHeight - controls.nodes.bottom.offsetHeight
    ) {
      controls.send(controls.point(e.clientX, e.clientY));
    }
  }
  drag = null;
});
document.addEventListener('pointercancel', () => {
  drag = null;
});
document.addEventListener('click', (e) => {
  if (e.detail && performance.now() < skipClick) return;
  const button = pressed(e.target);
  if (button && !button.matches(':disabled')) {
    if (!active() || dialog.contains(button)) execute(button.dataset.action!, button);
    return;
  }
  if (!controls || active() || !field.contains(e.target as Node) || controls.b.over) return;
  controls.send(controls.point(e.clientX, e.clientY));
});
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && active() !== 'results') back();
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if (active()) {
    if (active() === 'history' && ['ArrowLeft', 'ArrowRight'].includes(e.code))
      execute(e.code === 'ArrowLeft' ? 'page-prev' : 'page-next');
    if (active() === 'pause' && e.code === 'KeyP') back();
    return;
  }
  if (!controls) return;
  let action: string | undefined;
  if (e.code === 'Escape') action = controls.tactical ? 'cancel' : 'pause';
  else if (e.code === 'KeyP') action = 'pause';
  else if (e.code === 'KeyF') action = 'speed';
  else if (e.code === 'Space') action = 'call';
  else if (e.code === 'KeyI') action = 'waves';
  else if (/^Digit[123]$/.test(e.code)) action = ['hero', 'aid', 'slide'][+e.code.slice(-1) - 1];
  else if (controls.f.site >= 0) {
    const post = kinds[['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(e.code)];
    if (post) field.querySelector<HTMLButtonElement>('[data-kind="' + post + '"]')?.click();
    if (e.code === 'KeyU') action = 'upgrade';
  }
  if (action) {
    e.preventDefault();
    execute(action);
  }
});
function visible() {
  const asleep = document.hidden || !document.hasFocus();
  music.suspended = asleep;
  music.level();
  if (asleep && controls && !active() && !controls.b.over) open('pause');
  stamp = performance.now();
}
document.addEventListener('visibilitychange', visible);
window.addEventListener('blur', visible);
window.addEventListener('focus', visible);
window.addEventListener('pagehide', () => {
  if (controls && !active() && !controls.b.over) open('pause');
});
document.addEventListener('fullscreenchange', syncTools);
document.addEventListener('contextmenu', (e) => {
  if (field.contains(e.target as Node)) e.preventDefault();
});
motion.addEventListener('change', () => {
  if (controls) controls.board.reduced = motion.matches;
  layout();
});
let sw = app.clientWidth,
  sh = app.clientHeight;
layout();
new ResizeObserver(() => {
  if (app.clientWidth === sw && app.clientHeight === sh) return;
  sw = app.clientWidth;
  sh = app.clientHeight;
  layout();
}).observe(app);

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.11, Math.max(0, (now - stamp) / 1000));
  stamp = now;
  if (document.hidden) return;
  if (active()) return;
  if (!controls) {
    posterTime += dt;
    if (!motion.matches && now - lastPaint > 1000 / 38) {
      front.paint(posterTime);
      lastPaint = now;
    }
    return;
  }
  const { b } = controls;
  b.frame(dt * controls.rate);
  // The results sheet freezes the board, including the last enemy to get through.
  controls.draw(b.over);
  if (b.over) open('results');
}
syncTools();
scene();
requestAnimationFrame(frame);
