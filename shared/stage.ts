import { Cover, paper } from '../src/art/cover.ts';
import eagle from '../src/art/eagle.svg?raw';
import { icon, primary, tool, type SymbolName } from '../src/art/icons.ts';
import { Sound } from './sound.ts';

export { icon, primary, tool };
export const get = <T extends HTMLElement = HTMLElement>(selector: string, el: ParentNode = document) =>
  el.querySelector<T>(selector)!;
export const text = (el: HTMLElement, s: string | number) => {
  if (el.textContent !== String(s)) el.textContent = String(s);
};
export { time } from './clock.ts';
// Keep this tab playable when local files or a full quota prevent persistent saves.
// The map only holds failed writes and never outlives the document.
const temporary = new Map<string, string>();
export function read<T>(key: string, otherwise: T): T {
  try {
    return JSON.parse(temporary.get(key) ?? localStorage.getItem(key) ?? 'null') ?? otherwise;
  } catch {
    return otherwise;
  }
}
export function store(key: string, obj: unknown) {
  try {
    const json = JSON.stringify(obj);
    try {
      if (obj === null) localStorage.removeItem(key);
      else localStorage.setItem(key, json);
      temporary.delete(key);
      return true;
    } catch {
      temporary.set(key, json);
      return false;
    }
  } catch {
    return false;
  }
}
export function link(id: string, label: string, glyph: SymbolName) {
  return '<button class="link" data-action="' + id + '">' + icon(glyph) + label + '</button>';
}
type Button = [string, string, SymbolName];
export function poster(name: string, word: string, portrait: string, menu: Button[]) {
  return (
    '<canvas class="panorama" aria-hidden="true"></canvas><canvas class="wind" aria-hidden="true"></canvas>' +
    '<div class="portrait" aria-hidden="true">' +
    portrait +
    '</div><div class="footshade"></div>' +
    '<div class="mast"><div class="crest">' +
    eagle +
    '</div><h1 aria-label="' +
    name +
    ' · Crna Gora 1876">' +
    word +
    '<span class="date">CRNA GORA <b>✦</b> 1876</span></h1></div>' +
    '<div class="start">' +
    primary('play', 'Igraj') +
    '</div><nav aria-label="Glavni meni">' +
    menu
      .map(
        ([a, label, g]) =>
          '<button data-action="' + a + '">' + icon(g) + '<span>' + label + '</span></button>',
      )
      .join('<i></i>') +
    '</nav><div class="tools">' +
    tool('sound', 'Zvuk', 'sound') +
    tool('screen', 'Cijeli ekran', 'fullscreen') +
    '</div>'
  );
}

export class Stage {
  app = get('#app');
  game: HTMLElement;
  cover: Cover;
  dialog: HTMLDialogElement;
  sound: Sound;
  low = matchMedia('(prefers-reduced-motion: reduce)').matches;
  running = false;
  speed = 1;
  w = 0;
  h = 0;
  clock = 0;
  lag = 0;
  snap = 0;
  last = 0;
  private back: () => void = () => {};
  private free = false;
  constructor(edition: number, html: string, content: string, Frame: typeof Cover = Cover) {
    this.app.className = 'edition e' + edition;
    this.app.innerHTML =
      '<section id="cover">' +
      html +
      '</section><section id="game" hidden>' +
      content +
      '</section><div class="grain"></div><dialog aria-labelledby="sheet-title"></dialog>';
    this.cover = new Frame(get('#cover'));
    this.game = get('#game');
    this.dialog = get('dialog');
    this.sound = new Sound(edition, read('1876-effects', true));
    this.sync();
    this.dialog.oncancel = (e) => {
      e.preventDefault();
      this.back();
    };
    this.dialog.addEventListener('pointerdown', (e) => {
      this.free = e.target === this.dialog;
    });
    this.app.addEventListener('pointerdown', () => this.sound.unlock(), { passive: true });
    this.app.addEventListener('click', (e) => {
      if (e.target === this.dialog && this.free) {
        this.back();
        return;
      }
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-action]');
      if (!b || b.disabled || b.closest('[hidden]')) return;
      const a = b.dataset.action!;
      this.sound.unlock();
      if (a === 'sound') {
        this.sound.enabled = !this.sound.enabled;
        store('1876-effects', this.sound.enabled);
        this.sound.unlock();
        this.sound.level();
        this.sync();
      } else if (a === 'score') {
        this.sound.toggleScore();
        this.sync();
      } else if (a === 'screen') void this.fullscreen();
      else if (a === 'close') this.back();
      else this.action(a);
      this.sound.tap();
    });
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || this.dialog.open) return;
      if (!e.repeat) this.sound.unlock();
      if (e.key === 'Escape' && this.running) {
        e.preventDefault();
        this.pause();
        return;
      }
      if (
        e.target instanceof HTMLButtonElement &&
        (e.key === 'Enter' || e.key === ' ') &&
        e.target.matches(':focus-visible')
      )
        return;
      if (this.running) this.key(e);
    });
    // Mobile browsers can dispatch resize before the viewport unit changes.
    // Watch the actual drawing surface as well as the window on rotation.
    const resizeIfNeeded = () => {
      if (this.app.clientWidth !== this.w || this.app.clientHeight !== this.h) this.resize();
    };
    new ResizeObserver(resizeIfNeeded).observe(this.app);
    window.addEventListener('resize', resizeIfNeeded);
    document.addEventListener('fullscreenchange', () => {
      this.resize();
      this.sync();
    });
    document.addEventListener('visibilitychange', () => {
      this.sound.suspended = document.hidden;
      this.sound.level();
      if (document.hidden) this.suspend();
      this.last = 0;
    });
    window.addEventListener('pagehide', () => this.suspend());
    window.addEventListener('blur', () => {
      if (!document.fullscreenElement) this.suspend();
    });
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      this.notice('Cijeli ekran nije dostupan u ovom pregledaču.');
    }
  }
  sync() {
    const buttons = (action: string) =>
      this.app.querySelectorAll<HTMLButtonElement>('button[data-action="' + action + '"]');
    for (const b of buttons('sound')) {
      b.innerHTML = icon(this.sound.enabled ? 'sound' : 'mute');
      b.setAttribute('aria-pressed', String(this.sound.enabled));
    }
    for (const b of buttons('score')) {
      b.textContent = 'Muzika · ' + (this.sound.score ? 'da' : 'ne');
      b.setAttribute('aria-pressed', String(this.sound.score));
    }
    for (const b of buttons('screen')) {
      b.hidden = !document.fullscreenEnabled;
      b.innerHTML = icon(document.fullscreenElement ? 'collapse' : 'fullscreen');
    }
  }
  start() {
    paper();
    this.resize();
    requestAnimationFrame(this.frame);
  }
  resize() {
    this.w = this.app.clientWidth;
    this.h = this.app.clientHeight;
    if (!this.w || !this.h) return;
    if (this.running) {
      this.layout();
      this.paint(0);
    } else this.cover.resize(this.w, this.h);
  }
  enter() {
    this.close();
    this.running = true;
    this.sound.set('run');
    this.game.hidden = false;
    this.cover.el.hidden = true;
    this.speed = 1;
    this.snap = 0;
    this.lag = 0;
    this.last = 0;
    this.resize();
  }
  home(again = false) {
    this.close();
    this.running = false;
    this.sound.set('menu');
    this.game.hidden = true;
    this.cover.el.hidden = false;
    get('.start', this.cover.el).innerHTML = primary('play', again ? 'Nastavi' : 'Igraj');
    this.resize();
  }
  close() {
    this.dialog.close();
    if (this.running) this.sound.set('run');
    this.last = 0;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  sheet(
    eyebrow: string,
    title: string,
    body: string,
    back: (() => void) | null = () => this.close(),
    kind = '',
  ) {
    if (this.sound.scene !== 'end') this.sound.set('quiet');
    this.back = back ?? (() => {});
    this.dialog.className = kind;
    this.dialog.innerHTML =
      '<div class="sheet">' +
      (back ? tool('close', 'Zatvori', 'close') : '') +
      '<header><small>' +
      eyebrow +
      '</small><h2 id="sheet-title">' +
      title +
      '</h2></header>' +
      body +
      '</div>';
    this.sync();
    if (!this.dialog.open) this.dialog.showModal();
    get('.sheet', this.dialog).scrollTop = 0;
  }
  settings() {
    return (
      '<div class="mix">' +
      tool('sound', 'Zvuk', 'sound') +
      '<button data-action="score">Muzika</button>' +
      tool('screen', 'Cijeli ekran', 'fullscreen') +
      '</div>'
    );
  }
  notice(s: string) {
    const el = document.createElement('div');
    el.className = 'notice';
    el.setAttribute('role', 'status');
    el.textContent = s;
    const target = this.dialog.open ? this.dialog : this.app;
    target.querySelector('.notice')?.remove();
    target.append(el);
    window.setTimeout(() => el.remove(), 2500);
  }
  suspend() {
    if (this.running && !this.dialog.open) {
      this.pause();
    }
  }
  action: (a: string) => void = () => {};
  pause: () => void = () => {};
  key: (e: KeyboardEvent) => void = () => {};
  layout: () => void = () => {};
  step: (dt: number) => void = () => {};
  paint: (dt: number) => void = () => {};
  music: () => number = () => 0;
  save: () => void = () => {};
  frame = (now: number) => {
    const dt = this.last ? Math.min(0.105, Math.max(0, (now - this.last) / 1000)) : 0;
    this.last = now;
    if (!this.dialog.open && !document.hidden) {
      this.clock += dt;
      if (this.running) {
        this.lag += dt * this.speed;
        while (this.lag >= 1 / 60 && this.running && !this.dialog.open) {
          this.lag -= 1 / 60;
          this.step(1 / 60);
        }
        this.paint(dt);
        this.snap += dt;
        if (this.snap > 4) {
          this.snap = 0;
          this.save();
        }
        if (!this.dialog.open) this.sound.play(this.music());
      } else if (!this.low) this.cover.paint(this.clock);
    }
    requestAnimationFrame(this.frame);
  };
}
