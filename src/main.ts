import soundtrack from '../assets/music/vucji-do.mp3?inline';
import { Cover, coverMenu, paper } from './art/cover.ts';
import { icon, tool } from './art/icons.ts';
import { illustrate } from './art/notes.ts';
import { World } from './art/world.ts';
import { actionKeys, Hud } from './game/hud.ts';
import { RunnerSound } from './game/runner-sound.ts';
import { Records } from './game/records.ts';
import { Run, Stepper } from './game/simulation.ts';
import { chapters } from './game/chapters.ts';
import type { Hazard, Move } from './game/chapters.ts';
import { bookPanel, helpPanel, mapPanel, pages, pausePanel, resultsPanel } from './panels.ts';

type Panel = 'pause' | 'campaign' | 'help' | 'history' | 'results';
const records = new Records();
const music = new RunnerSound(records.data.sound, soundtrack);
const app = document.querySelector<HTMLElement>('#app')!;
const canResume = () => records.next > 0 && records.next < chapters.length;
app.innerHTML = `
  <section id="cover" aria-label="Glavni meni">${coverMenu(canResume())}</section>
  <section id="game" aria-label="Igra" hidden>
    <canvas id="playfield" aria-label="Vukov pohod"></canvas><div id="hud"></div>
  </section>
  <div class="tools">${tool('sound', 'Zvuk', 'sound')}${tool('fullscreen', 'Cio ekran', 'fullscreen')}</div>
  <div class="grain"></div>
  <dialog aria-labelledby="panel-title"><div class="sheet"></div></dialog>
`;
const el = <T extends HTMLElement = HTMLElement>(selector: string) => app.querySelector<T>(selector)!;
const cover = new Cover(el('#cover'));
const hud = new Hud(el('#hud'));
const world = new World(el<HTMLCanvasElement>('#playfield'));
const game = el('#game');
const panel = el<HTMLDialogElement>('dialog');
const sheet = el('.sheet');
const sound = el<HTMLButtonElement>('.tools [data-action="sound"]');
const full = el<HTMLButtonElement>('.tools [data-action="fullscreen"]');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const seen = new Set<Hazard>();
// Numeric pointer IDs and keyboard codes can hold the same move simultaneously.
const heldInputs = new Map<number | string, Move>();
const stepper = new Stepper();

let run: Run | null = null;
let screen: Panel | null = null;
let page = 0;
let lastTime = 0;
let lastCover = 0;
let frozen = false;
let returnedFrom: 'pause' | 'results' | null = null;
let heroic = false;

function updateTool(button: HTMLButtonElement, label: string, name: Parameters<typeof icon>[0]) {
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = icon(name);
}
function syncTools() {
  const enabled = music.enabled;
  updateTool(sound, enabled ? 'Isključi zvuk' : 'Uključi zvuk', enabled ? 'sound' : 'mute');
  sound.setAttribute('aria-pressed', String(enabled));
  full.hidden = !document.fullscreenEnabled;
  const expanded = !!document.fullscreenElement;
  updateTool(full, expanded ? 'Izađi iz cijelog ekrana' : 'Cio ekran', expanded ? 'collapse' : 'fullscreen');
}
function syncStart() {
  const text = el('.start .primary span');
  text.innerHTML = icon('play') + (canResume() ? 'Nastavi' : 'Igraj');
}

function resize() {
  const { clientWidth: w, clientHeight: h } = app;
  if (w <= 0 || h <= 0) return;
  if (!run) cover.resize(w, h);
  else {
    world.resize(w, h);
    world.draw(run, 1, 0);
  }
  lastTime = performance.now();
}

function stopInput() {
  run?.releaseAll();
  heldInputs.clear();
}

function liftInput(id: number | string) {
  const move = heldInputs.get(id);
  if (!move) return;
  heldInputs.delete(id);
  if (![...heldInputs.values()].includes(move)) run?.release(move);
}
function closeSheet() {
  if (panel.open) panel.close();
  screen = null;
  returnedFrom = null;
}
function openSheet(type: Panel) {
  stopInput();
  screen = type;
  if (type === 'pause' && run) sheet.innerHTML = pausePanel(run, music.enabled, music.score);
  if (type === 'campaign') sheet.innerHTML = mapPanel(records, heroic);
  if (type === 'help') sheet.innerHTML = helpPanel();
  if (type === 'history') {
    sheet.innerHTML = bookPanel(page);
    illustrate(el<HTMLCanvasElement>('.plate'), page);
  }
  if (type === 'results' && run) sheet.innerHTML = resultsPanel(run, records);
  panel.dataset.panel = type;
  if (!panel.open) panel.showModal();
  sheet.scrollTop = 0;
  const primary = sheet.querySelector<HTMLElement>('.primary, .chapter:not(:disabled), [data-action="page-next"]');
  (primary ?? sheet.querySelector('button'))?.focus({ preventScroll: true });
}
function home() {
  closeSheet();
  stopInput();
  run = null;
  heroic = false;
  game.hidden = true;
  cover.el.hidden = false;
  el('.tools').hidden = false;
  syncStart();
  music.set('menu');
  resize();
}
function launch(stage: number, harder = heroic) {
  if (!Number.isInteger(stage) || stage < 0 || stage >= chapters.length || stage > records.next) return;
  heroic = harder && records.cleared;
  closeSheet();
  stopInput();
  (document.activeElement as HTMLElement)?.blur();
  game.hidden = false;
  cover.el.hidden = true;
  el('.tools').hidden = true;
  stepper.remainder = 0;
  world.open(stage, app.clientWidth, app.clientHeight);
  run = new Run(
    stage,
    (evt, x, y, n) => {
      world.event(evt, x, y, n);
      music.effect(evt, n);
      if (evt === 'win' && run) records.finish(stage, run.result, run.heroic);
    },
    seen,
    heroic ? Math.floor(Math.random() * 2 ** 32) : undefined,
  );
  hud.begin(run);
  world.draw(run, 1, 0);
  music.set('run');
  lastTime = performance.now();
}
function pause() {
  if (!run || run.state !== 'playing' || screen) return;
  music.set('quiet');
  openSheet('pause');
}
function resume() {
  if (!run || run.state !== 'playing') return;
  closeSheet();
  music.set('run');
  lastTime = performance.now();
  (document.activeElement as HTMLElement)?.blur();
}
function dismiss() {
  if (screen === 'pause') return resume();
  if (returnedFrom) {
    const back = returnedFrom;
    returnedFrom = null;
    return openSheet(back);
  }
  if (run && run.state !== 'playing') return home();
  closeSheet();
}
function changePage(dir: number) {
  page = (page + dir + pages) % pages;
  openSheet('history');
}

function activate(action: string) {
  if (!music.ctx && !run) music.set('menu');
  if (action === 'sound' || action === 'score') {
    if (action === 'score') music.toggleScore();
    else {
      music.enabled = !music.enabled;
      records.data.sound = music.enabled;
      records.save();
      music.level();
    }
    syncTools();
    if (screen === 'pause') {
      openSheet('pause');
      sheet.querySelector<HTMLElement>('[data-action="' + action + '"]')?.focus();
    }
  }
  music.unlock();

  switch (action) {
    case 'fullscreen':
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => syncTools());
      else if (document.fullscreenEnabled)
        void document.documentElement.requestFullscreen().catch(() => {
          full.hidden = true;
        });
      break;
    case 'play':
      launch(canResume() ? records.next : 0, false);
      break;
    case 'next':
      if (run) launch(run.stage + 1, run.heroic);
      break;
    case 'restart':
      if (run) launch(run.stage, run.heroic);
      break;
    case 'menu':
      home();
      break;
    case 'pause':
      pause();
      break;
    case 'resume':
      resume();
      break;
    case 'close':
      dismiss();
      break;
    case 'campaign':
      heroic = run?.heroic ?? false;
      if (screen === 'results') returnedFrom = 'results';
      openSheet('campaign');
      break;
    case 'heroic':
    case 'normal':
      heroic = action === 'heroic' && records.cleared;
      openSheet('campaign');
      el<HTMLButtonElement>('[data-action="' + action + '"]').focus();
      break;
    case 'help':
      if (screen === 'pause') returnedFrom = 'pause';
      openSheet('help');
      break;
    case 'history':
      page = 0;
      openSheet('history');
      break;
    case 'note':
      if (screen === 'results' && run) {
        page = run.stage;
        returnedFrom = 'results';
        openSheet('history');
      }
      break;
    case 'page-next':
      changePage(1);
      break;
    case 'page-prev':
      changePage(-1);
      break;
    default:
      if (action.startsWith('stage-')) launch(Number(action.slice(6)));
  }
  music.tap();
}

app.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button || button.disabled) return;
  if (button.dataset.action) activate(button.dataset.action);
  if (button.dataset.move && e.detail === 0 && !screen) {
    const move = button.dataset.move as Move;
    heldInputs.set('click', move);
    run?.press(move);
    liftInput('click');
  }
});
panel.addEventListener('cancel', (e) => {
  e.preventDefault();
  dismiss();
});
panel.addEventListener('click', (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
  }
});

game.addEventListener('pointerdown', (e) => {
  if (!run || screen || run.state !== 'playing' || e.button !== 0) return;
  const target = e.target as HTMLElement;
  if (target.closest('[data-action]')) return;
  e.preventDefault();
  music.unlock();
  const pad = target.closest<HTMLElement>('[data-move]');
  const move = (pad?.dataset.move ?? (e.clientX < app.clientWidth * 0.5 ? 'jump' : 'attack')) as Move;
  heldInputs.set(e.pointerId, move);
  game.setPointerCapture(e.pointerId);
  run.press(move);
});
function liftFinger(e: PointerEvent) {
  liftInput(e.pointerId);
}
game.addEventListener('lostpointercapture', liftFinger);
game.addEventListener('pointerup', liftFinger);
game.addEventListener('pointercancel', liftFinger);
game.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (screen) {
    if (screen === 'history' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))
      changePage(e.code === 'ArrowLeft' ? -1 : 1);
    if (screen === 'pause' && e.code === 'KeyP') resume();
    return;
  }
  if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement instanceof HTMLButtonElement) return;
  if (e.code === 'KeyF') return activate('fullscreen');
  if (e.code === 'KeyM') return activate('sound');
  if (!run) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      activate('play');
    }
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    pause();
    return;
  }
  const move = actionKeys[e.code];
  if (!move) return;
  e.preventDefault();
  music.unlock();
  heldInputs.set(e.code, move);
  run.press(move);
});
window.addEventListener('keyup', (e) => liftInput(e.code));
function visibility() {
  const away = document.hidden || !document.hasFocus();
  music.suspended = away;
  music.level();
  if (away) {
    stopInput();
    pause();
  }
  frozen = document.hidden;
  lastTime = performance.now();
}
window.addEventListener('blur', visibility);
window.addEventListener('focus', visibility);
document.addEventListener('visibilitychange', visibility);
document.addEventListener('fullscreenchange', syncTools);
window.addEventListener('resize', resize);
motionPreference.addEventListener('change', resize);

function loop(now: number) {
  requestAnimationFrame(loop);
  if (frozen) return;
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.1));
  lastTime = now;
  if (screen) return;
  if (run) {
    const alpha = stepper.tick(run, dt);
    world.draw(run, alpha, dt);
    hud.update(run);
    if (run.state !== 'playing' && world.end > (run.state === 'lost' ? 0.89 : run.stage === 3 ? 2.15 : 1.62))
      openSheet('results');
  } else if (now - lastCover >= 1000 / 30 && !motionPreference.matches) {
    cover.paint(now / 1000);
    lastCover = now;
  }
}

syncTools();
resize();
paper();
requestAnimationFrame(loop);
