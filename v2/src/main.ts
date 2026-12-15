import { paper } from '../../src/art/cover.ts';
import { icon } from '../../src/art/icons.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import { Music } from '../../src/game/music.ts';
import { pages } from '../../src/panels.ts';
import { Battle, kinds } from './battle.ts';
import type { Signal, Order, Post } from './battle.ts';
import { Frontispiece, cover } from './cover.ts';
import { fields, nextWave } from './field.ts';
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
const music = new Music(book.data.sound);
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
  guide = 0,
  endless = false;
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
  music.set(
    active() ? (active() === 'results' ? 'end' : 'quiet') : controls ? 'run' : 'menu',
    controls?.b.stage ?? 0,
  );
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
      html = panels.chapters(book, endless);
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
      html = panels.pause(current()!, music.enabled);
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
  endless = false;
  closeSheets();
  syncTools();
  layout();
}
function launch(stage: number, infinite = false) {
  if (stage < 0 || stage >= fields.length || stage > book.next || (infinite && !book.cleared)) return;
  title.hidden = true;
  const b = new Battle(stage, book.data.perks, infinite, signal);
  controls = new Controls(field, b, motion.matches);
  closeSheets();
  if (stage > 0 || infinite) controls.notice(infinite ? 'Beskrajna straža' : b.field.aim, 2.8);
}

const sounds = new Map<Signal, number>();
function signal(kind: Signal, p: Point, value: number) {
  if (!controls) return;
  const { b } = controls,
    now = performance.now();
  controls.board.event(kind, p, value, b.time);
  if (kind === 'end') {
    book.record(b.stage, b.stars, b.score, b.endless, b.cleared);
    music.effect(b.mode === 'won' ? 'win' : 'loss', 1);
    return;
  }
  if (kind === 'boss') controls.notice('Zaustavi zapovjednika!', 2.2);
  if (kind === 'hurt' && value) controls.notice('Vuk se vraća za 10 s.');
  if (kind === 'revive' && value) controls.notice('Vuk je ponovo u boju!');
  if (kind === 'start') {
    const bonus = value > 0 ? ' · +' + value + ' zlata' : '';
    controls.notice('Talas ' + b.wave + ' · ' + nextWave(b.stage, b.wave - 1).title + bonus, 1.7);
  }
  const gap = kind === 'ring' ? 390 : kind === 'fall' ? 240 : kind === 'hit' || kind === 'swing' ? 130 : 70;
  if (now - (sounds.get(kind) ?? -1000) < gap || muted()) return;
  sounds.set(kind, now);
  switch (kind) {
    case 'start':
    case 'boss':
      music.tone(147, 151, 0.41, 0.1, 'bow');
      music.tone(221, 220, 0.4, 0.075, 'bow', 0.14);
      break;
    case 'order':
      music.tone(444, 586, 0.16, 0.05, 'triangle');
      break;
    case 'hit':
      music.rustle(1400, 420, 0.075, 0.049);
      break;
    case 'swing':
      music.rustle(2350, 390, 0.12, 0.045);
      music.tone(104, 62, 0.13, 0.04);
      break;
    case 'boom':
      music.tone(146, 42, 0.27, 0.13);
      music.rustle(1020, 52, 0.23, 0.19);
      break;
    case 'build':
    case 'upgrade':
      music.tone(273, 63, 0.17, 0.145);
      music.rustle(460, 152, 0.125, 0.14);
      music.tone(588, 588, 0.16, 0.055, 'triangle', 0.1);
      if (kind === 'upgrade') music.tone(880, 880, 0.26, 0.07, 'triangle', 0.18);
      break;
    case 'fall':
    case 'sell':
      music.tone(975, 1120, 0.085, 0.022);
      break;
    case 'ring':
      music.tone(588, 581, 0.57, 0.046);
      music.tone(1191, 1179, 0.42, 0.02);
      break;
    case 'alert':
      music.effect('wound', 1);
      break;
    case 'ready':
      music.tone(736, 881, 0.15, 0.043, 'triangle');
      break;
  }
}

function execute(action: string, el?: HTMLElement) {
  const b = current();
  music.unlock();
  if (action !== 'sound') music.tap();
  switch (action) {
    case 'play':
      if (book.cleared) {
        endless = false;
        open('campaign');
      } else launch(book.next);
      break;
    case 'screen':
      if (document.fullscreenElement) void document.exitFullscreen().catch(syncTools);
      else if (document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(syncTools);
      break;
    case 'sound':
      book.data.sound = music.enabled = !music.enabled;
      book.save();
      music.unlock();
      music.level();
      syncTools();
      if (active() === 'pause') present(true);
      if (music.enabled) music.tap();
      break;
    case 'stage':
      launch(Number(el?.dataset.stage), endless);
      break;
    case 'campaign':
    case 'endless':
      endless = action === 'endless' && book.cleared;
      open('campaign');
      break;
    case 'talents':
      open('talents');
      break;
    case 'grant':
      if (book.grant(el!.dataset.trait as Trait)) {
        music.effect('seal', 1);
        present(true);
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
      if (b) launch(b.stage + 1);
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
      if (b) launch(b.stage, b.endless);
      break;
    default:
      if (!active()) controls?.act(action, el);
      break;
  }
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
    if (controls.f.order === drag.order && e.clientY < field.clientHeight - controls.nodes.bottom.offsetHeight) {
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
  music.tick();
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
  b.frame(dt * (controls.tactical ? 0.32 : controls.speed));
  controls.draw();
  if (b.over) open('results');
}
syncTools();
scene();
requestAnimationFrame(frame);
