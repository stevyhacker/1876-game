import soundtrack from '../../assets/music/galop.mp3?inline';
import { paper } from '../../src/art/cover.ts';
import { icon } from '../../src/art/icons.ts';
import { pages } from '../../src/panels.ts';
import { coverMenu, Poster, engraving } from './cover.ts';
import { Race } from './race.ts';
import { Records } from './records.ts';
import type { Reward } from './records.ts';
import { Scene } from './scene.ts';
import { Sound } from './sound.ts';
import { Hud, keys } from './hud.ts';
import { STEP, tracks, stable } from './courses.ts';
import * as sheets from './panels.ts';
import type { Panel } from './panels.ts';

const root = document.querySelector<HTMLElement>('#app')!;
const store = new Records();
const audio = new Sound(store.data.sound, soundtrack);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
paper();
root.innerHTML = `<section id="cover">${coverMenu(store.data.mount)}</section>
<section class="racing" aria-label="Konjička trka" hidden></section>
<div class="grain" aria-hidden="true"></div>
<dialog aria-labelledby="panel-title"><div class="sheet"></div></dialog>`;
const title = root.querySelector<HTMLElement>('#cover')!;
const poster = new Poster(title);
const field = root.querySelector<HTMLElement>('.racing')!;
const dialog = root.querySelector('dialog')!;
const sheet = root.querySelector<HTMLElement>('.sheet')!;
const stack: Panel[] = [];
const active = () => stack.at(-1);
type Run = { game: Race; scene: Scene; hud: Hud; reward?: Reward };
let run: Run | undefined,
  trial = false,
  page = 0;
let last = performance.now(),
  coverTime = 0,
  coverPaint = 0,
  bank = 0,
  after = 0;

function tools() {
  for (const button of root.querySelectorAll<HTMLButtonElement>('.tool[data-action="sound"]')) {
    button.setAttribute('aria-label', (button.title = audio.enabled ? 'Isključi zvuk' : 'Uključi zvuk'));
    button.innerHTML = icon(audio.enabled ? 'sound' : 'mute');
  }
  const screen = title.querySelector<HTMLButtonElement>('[data-action="screen"]')!;
  screen.hidden = !document.fullscreenEnabled;
  screen.setAttribute(
    'aria-label',
    (screen.title = document.fullscreenElement ? 'Izađi iz cijelog ekrana' : 'Cijeli ekran'),
  );
  screen.innerHTML = icon(document.fullscreenElement ? 'collapse' : 'fullscreen');
  title.querySelector('.start span')!.innerHTML = icon('play') + (store.next ? 'Nastavi' : 'Igraj');
}
function layout() {
  if (!root.clientWidth || !root.clientHeight) return;
  if (run) {
    run.scene.resize();
    run.scene.draw(0);
  } else poster.resize(root.clientWidth, root.clientHeight);
  last = performance.now();
}
function sound() {
  if (active()) audio.set(active() === 'results' ? 'end' : 'quiet');
  else if (!run) audio.set('menu');
  else audio.set(run.game.phase === 'finish' ? 'end' : 'run');
}
function close() {
  stack.length = 0;
  if (dialog.open) dialog.close();
  sound();
  last = performance.now();
}
function present(keep = false) {
  const which = active();
  if (!which) return close();
  const focused = keep ? (document.activeElement as HTMLElement)?.dataset : null;
  let html: string;
  switch (which) {
    case 'tracks':
      html = sheets.schedule(store, trial);
      break;
    case 'stable':
      html = sheets.mounts(store);
      break;
    case 'help':
      html = sheets.guide();
      break;
    case 'history':
      html = sheets.history(page);
      break;
    case 'pause':
      html = sheets.pause(run!.game, audio.enabled, audio.score);
      break;
    case 'again':
    case 'leave':
      html = sheets.confirm(which === 'again');
      break;
    case 'results':
      html = sheets.results(run!.game, store, run!.reward!);
      break;
  }
  const scroll = keep ? sheet.scrollTop : 0;
  dialog.dataset.panel = which;
  sheet.innerHTML = html;
  sheets.pictures(sheet, page);
  if (!dialog.open) dialog.showModal();
  const buttons = [...sheet.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const same =
    focused && buttons.find((b) => b.dataset.action === focused.action && b.dataset.horse === focused.horse);
  (same || sheet.querySelector<HTMLElement>('.primary') || buttons[0])?.focus({ preventScroll: true });
  sheet.scrollTop = scroll;
  sound();
}
function show(kind: Panel) {
  run?.hud.clear();
  if (active() !== kind) stack.push(kind);
  present();
}
function back() {
  if (active() === 'results') return home();
  stack.pop();
  present();
}
function home() {
  run?.hud.clear();
  run = undefined;
  field.hidden = true;
  field.replaceChildren();
  title.hidden = false;
  close();
  tools();
  layout();
}
function start(index: number, solo = false) {
  if (!tracks[index] || index > store.stage) return;
  const best = store.data.scores[index].best;
  if (solo && !best) return;
  close();
  title.hidden = true;
  field.hidden = false;
  const game = new Race(index, store.data.mount, solo ? best : undefined);
  const hud = new Hud(field, game);
  const scene = new Scene(field.querySelector('canvas')!, game, motion.matches);
  run = { game, hud, scene };
  after = 0;
  bank = 0;
  audio.start();
  tools();
  scene.draw(0);
  last = performance.now();
}
function action(name: string, el?: HTMLElement) {
  const g = run?.game;
  audio.unlock();
  switch (name) {
    case 'screen': {
      const request = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      void request.catch(() => {});
      break;
    }
    case 'score':
      audio.toggleScore();
      if (active() === 'pause') present(true);
      break;
    case 'sound':
      audio.enabled = !audio.enabled;
      store.data.sound = audio.enabled;
      store.save();
      audio.unlock();
      audio.level();
      tools();
      if (active() === 'pause') present(true);
      break;
    case 'play':
      start(store.next);
      break;
    case 'tracks':
      trial = false;
      show('tracks');
      break;
    case 'pack':
    case 'trial':
      trial = name === 'trial';
      present(true);
      break;
    case 'course':
      start(Number(el?.dataset.track), trial);
      break;
    case 'stable':
    case 'help':
    case 'leave':
    case 'again':
      show(name);
      break;
    case 'pick': {
      const id = Number(el?.dataset.horse);
      if (stable[id]) {
        store.data.mount = id;
        store.save();
        title.querySelector('.mount')!.innerHTML = engraving(id);
        present(true);
      }
      break;
    }
    case 'history':
      page = 0;
      show('history');
      break;
    case 'page-prev':
    case 'page-next':
      page = (page + (name === 'page-prev' ? -1 : 1) + pages) % pages;
      present();
      break;
    case 'home':
      home();
      break;
    case 'close':
      back();
      break;
    case 'pause':
      if (g && g.phase !== 'finish' && !active()) show('pause');
      break;
    case 'restart':
      if (g) start(g.index, !!g.trial);
      break;
    case 'next':
      if (g) start(g.index + 1);
      break;
    case 'beat':
      if (g) start(g.index, true);
      break;
    case 'full':
      if (g) start(g.index);
      break;
  }
  audio.tap();
}
root.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
  if (b && !b.disabled) action(b.dataset.action!, b);
  else if (e.target === dialog) back();
});
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
field.addEventListener('pointerdown', (e) => {
  if (run && !active() && e.button === 0) {
    audio.unlock();
    run.hud.down(e);
  }
});
field.addEventListener('pointermove', (e) => run?.hud.move(e));
field.addEventListener('pointerup', (e) => run?.hud.up(e));
field.addEventListener('pointercancel', (e) => run?.hud.release(e.pointerId));
field.addEventListener('lostpointercapture', (e) => run?.hud.release(e.pointerId));
field.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (active()) {
    if (e.repeat) return;
    if (active() === 'pause' && e.code === 'KeyP') back();
    if (active() === 'history' && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      action(e.code === 'ArrowLeft' ? 'page-prev' : 'page-next');
    }
    return;
  }
  if (e.code === 'KeyM' && !e.repeat) {
    action('sound');
    return;
  }
  if (e.code === 'KeyF' && !e.repeat && document.fullscreenEnabled) {
    action('screen');
    return;
  }
  if (!run) {
    if (e.code === 'Enter' && !(e.target as HTMLElement).closest('button') && !e.repeat) {
      e.preventDefault();
      action('play');
    }
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    if (!e.repeat) action('pause');
    return;
  }
  const command = keys[e.code];
  if (command) {
    e.preventDefault();
    if (!e.repeat) {
      audio.unlock();
      run.hud.press(e.code, command);
    }
  }
});
window.addEventListener('keyup', (e) => run?.hud.release(e.code));
function visibility() {
  const inactive = document.hidden || !document.hasFocus();
  audio.suspended = inactive;
  audio.level();
  if (inactive && run && !active() && run.game.phase !== 'finish') show('pause');
  last = performance.now();
}
document.addEventListener('visibilitychange', visibility);
window.addEventListener('blur', visibility);
window.addEventListener('focus', visibility);
window.addEventListener('pagehide', () => {
  if (run && !active() && run.game.phase !== 'finish') show('pause');
});
document.addEventListener('fullscreenchange', tools);
motion.addEventListener('change', () => {
  if (run) run.scene.reduced = motion.matches;
  layout();
});
let width = root.clientWidth,
  height = root.clientHeight;
new ResizeObserver(() => {
  if (width === root.clientWidth && height === root.clientHeight) return;
  width = root.clientWidth;
  height = root.clientHeight;
  layout();
}).observe(root);
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = clampDelta((now - last) / 1000);
  last = now;
  if (document.hidden) return;
  if (active()) return;
  if (!run) {
    if (!motion.matches && now - coverPaint > 26) {
      coverTime += Math.min(0.1, (now - coverPaint) / 1000);
      poster.paint(coverTime);
      coverPaint = now;
    }
    return;
  }
  const { game, hud, scene } = run;
  if (game.phase === 'finish') {
    after += dt;
    if (!motion.matches) scene.draw(dt);
    if (after > 1) show('results');
    return;
  }
  bank += dt;
  while (bank >= STEP) {
    hud.step();
    game.step();
    bank -= STEP;
    if (game.player.finish) break;
  }
  for (const event of game.events) {
    scene.effect(event);
    hud.react(event);
    audio.event(event, game);
    if (event === 'finish') {
      hud.clear();
      run.reward = store.result(game);
    }
  }
  game.events.length = 0;
  scene.draw(dt);
  hud.paint();
  audio.gallop(game, hud.buttons.jump.classList.contains('ready'), dt);
}
const clampDelta = (n: number) => Math.max(0, Math.min(0.14, n));
tools();
layout();
sound();
requestAnimationFrame(frame);
