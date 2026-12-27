import { clamp } from '../../src/math.ts';
import { touchPress } from '../../shared/touch-press.ts';
import { icon, tool } from '../../src/art/icons.ts';
import { shoeIcon } from './cover.ts';
import { formatTime } from './courses.ts';
import { jumpCue } from './race.ts';
import type { Race, Cue } from './race.ts';

export type Control = 'left' | 'right' | 'sprint' | 'jump';
export const keys: Record<string, Control> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'sprint',
  KeyW: 'sprint',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'jump',
};
function controls() {
  return `<div class="handles">
    <div class="reins">
      <button data-control="left" aria-label="Ulijevo" aria-keyshortcuts="ArrowLeft A">${icon('prev')}<kbd>A</kbd></button>
      <button data-control="right" aria-label="Udesno" aria-keyshortcuts="ArrowRight D">${icon('next')}<kbd>D</kbd></button>
    </div>
    <div class="spurs">
      <button data-control="jump" aria-label="Skok" aria-keyshortcuts="Space">${icon('jump')}<b>Skok</b><kbd>Space</kbd></button>
      <button data-control="sprint" aria-label="Drži za galop" aria-keyshortcuts="ArrowUp Shift W">${icon('dash')}<b>Galop</b><kbd>Shift</kbd></button>
    </div>
  </div>`;
}
const say = (el: HTMLElement, s: string) => {
  if (el.textContent !== s) el.textContent = s;
};
export class Hud {
  root: HTMLElement;
  race: Race;
  node: Record<string, HTMLElement> = {};
  buttons: Record<string, HTMLButtonElement> = {};
  notice = '';
  until = 0;
  nextRepeat = 0;
  held = new Map<number | string, Control>();
  swipe = new Map<number, { x: number; y: number; at: number; action?: 'jump' | 'steer' }>();
  lastMessage = '';
  constructor(root: HTMLElement, game: Race) {
    this.root = root;
    this.race = game;
    root.classList.remove('finished');
    root.innerHTML = `<canvas class="course" aria-label="Konjička trka · ${game.track.name}"></canvas>
      <header class="ribbon">
        <div class="place"><div>${game.trial ? icon('clock') : '<b data-ui="rank"></b><i>/ 6</i>'}</div><small>${game.trial ? 'Rekord' : 'Mjesto'}</small></div>
        <div class="distance"><div><b>${game.track.name}</b><span data-ui="remaining"></span></div>
          <div class="route-bar" role="progressbar" aria-label="Pređeni put" data-ui="road" aria-valuemin="0" aria-valuemax="${game.track.length}"><div data-ui="path"></div>
            ${game.pack
              .slice(1)
              .map((r) => '<i data-ui="opp' + r.id + '"></i>')
              .join('')}
            <b data-ui="me"></b>${icon('flag')}</div>
        </div>
        <div class="settings">${tool('sound', 'Zvuk', 'sound')}${tool('pause', 'Pauza', 'pause')}</div>
      </header>
      <div class="moment" data-ui="moment" role="status" aria-live="polite"></div>
      <div class="caption" data-ui="caption" hidden></div>
      <div class="vitals">
        <div class="clockline"><span>${shoeIcon}<b data-ui="shoes">0</b></span>
          <span class="speed"><b data-ui="speed">0</b> km/h</span><time data-ui="time"></time></div>
        <div class="energy" data-ui="energy" role="meter" aria-label="Snaga" aria-valuemin="0" aria-valuemax="100">
          <i data-ui="level"></i></div>
        <div class="strength" data-ui="strength">Snaga</div>
      </div>
      ${controls()}`;
    touchPress(root.querySelector<HTMLButtonElement>('[data-action="pause"]')!, 'secondary');
    touchPress(root.querySelector<HTMLButtonElement>('[data-action="sound"]')!, 'secondary');
    for (const el of root.querySelectorAll<HTMLElement>('[data-ui]')) this.node[el.dataset.ui!] = el;
    for (const el of root.querySelectorAll<HTMLButtonElement>('[data-control]'))
      this.buttons[el.dataset.control!] = el;
    this.paint();
  }
  private direction() {
    let dir = 0;
    for (const item of this.held.values()) {
      if (item === 'left') dir = -1;
      if (item === 'right') dir = 1;
    }
    return dir;
  }
  private refresh() {
    const set = new Set(this.held.values());
    this.race.boost = set.has('sprint');
    for (const [code, el] of Object.entries(this.buttons)) el.classList.toggle('down', set.has(code as Control));
  }
  press(key: string | number, command: Control) {
    if (this.held.has(key) || this.race.phase === 'finish') return;
    this.held.set(key, command);
    this.refresh();
    if (command === 'jump') this.race.jump();
    if (command === 'left' || command === 'right') {
      this.race.steer(this.direction());
      this.nextRepeat = this.race.elapsed + 0.38;
    }
  }
  release(key: string | number) {
    if (this.held.delete(key)) this.refresh();
    this.swipe.delete(Number(key));
  }
  clear() {
    this.held.clear();
    this.swipe.clear();
    this.refresh();
  }
  down(e: PointerEvent) {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-control]');
    if (!button && e.target !== this.root.querySelector('canvas')) return;
    const target = button || this.root;
    e.preventDefault();
    target.setPointerCapture(e.pointerId);
    if (button) this.press(e.pointerId, button.dataset.control as Control);
    else this.swipe.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
  }
  move(e: PointerEvent) {
    const swipe = this.swipe.get(e.pointerId);
    if (!swipe || swipe.action === 'jump') return;
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y;
    // A fast diagonal flick can cross both thresholds in one frame.
    // Commit to its dominant direction and never steer on the tail of a jump.
    if (!swipe.action && -dy > Math.max(32, Math.abs(dx))) {
      this.race.jump();
      swipe.action = 'jump';
    } else if (Math.abs(dx) > Math.max(24, Math.min(68, this.root.clientWidth * 0.086))) {
      this.race.steer(dx);
      swipe.action = 'steer';
      swipe.x = e.clientX;
    }
  }
  up(e: PointerEvent) {
    const swipe = this.swipe.get(e.pointerId);
    if (swipe && !swipe.action) this.move(e);
    if (
      swipe &&
      !swipe.action &&
      e.timeStamp - swipe.at < 360 &&
      Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) < 26
    )
      this.race.jump();
    this.release(e.pointerId);
  }
  step() {
    if (this.race.elapsed >= this.nextRepeat && this.direction()) {
      this.race.steer(this.direction());
      this.nextRepeat = this.race.elapsed + 0.3;
    }
  }
  react(event: Cue) {
    const race = this.race;
    if (event === 'finish') this.root.classList.add('finished');
    const cues: Partial<Record<Cue, string>> = {
      hit: 'Usporio si',
      splash: 'Kroz vodu',
      clean: 'Čist skok!',
      streak: 'Tri u nizu!  ✦  Ubrzanje',
      pass: race.rank === 1 ? 'Vodiš!' : 'Obilazak!',
      last: 'Još 100 m!',
      tired: 'Odmori konja',
    };
    if (event === 'shoe' && race.player.collected === 1) {
      this.notice = 'Potkovica  ·  +13 snage';
      this.until = race.elapsed + 1.25;
    }
    if (cues[event] && (event !== 'pass' || race.elapsed > this.until)) {
      this.notice = cues[event]!;
      this.until = race.elapsed + (event === 'last' ? 1.45 : 0.93);
    }
  }
  paint() {
    const { node: n, race: g } = this;
    const p = g.player,
      energy = Math.round(p.energy),
      t = g.elapsed;
    if (n.rank) say(n.rank, String(g.rank));
    say(n.remaining, Math.ceil(g.remaining) + ' m');
    const progress = clamp(p.d / g.track.length);
    n.path.style.transform = 'scaleX(' + progress + ')';
    n.me.style.left = progress * 100 + '%';
    n.road.setAttribute('aria-valuenow', String(Math.min(g.track.length, Math.round(p.d))));
    for (const other of g.pack)
      if (other.id) n['opp' + other.id].style.left = clamp(other.d / g.track.length) * 100 + '%';
    say(n.time, formatTime(Math.max(0, p.finish || t)).slice(0, -1));
    say(n.shoes, String(p.collected));
    say(n.speed, String(Math.round(p.speed * 3.6)));
    n.level.style.transform = 'scaleX(' + p.energy * 0.01 + ')';
    n.energy.setAttribute('aria-valuenow', String(energy));
    n.energy.classList.toggle('low', energy < 23 || p.spent);
    say(
      n.strength,
      p.spent
        ? 'Odmor'
        : p.blocked
          ? 'Obiđi jahača'
          : p.draft
            ? 'U zavjetrini'
            : p.kick > 1
              ? 'Ubrzanje'
              : 'Snaga',
    );
    const jump = this.buttons.jump;
    const cue = jumpCue(p, g.next, g.track);
    const now = cue === 'ready';
    jump.classList.toggle('ready', now);
    jump.classList.toggle('soon', cue === 'soon');
    jump.classList.toggle('waiting', p.leapCooldown > 0.15);
    this.buttons.sprint.classList.toggle('waiting', p.spent);
    const big =
      g.phase === 'finish'
        ? g.trial
          ? 'Cilj!'
          : g.rank + '. mjesto'
        : t < 0
          ? String(Math.ceil(-t))
          : t < 0.7
            ? 'Kreni!'
            : '';
    if (this.lastMessage !== big) {
      this.lastMessage = big;
      n.moment.hidden = !big;
      n.moment.innerHTML = big ? '<b>' + big + '</b>' : '';
    }
    let caption = '';
    if (g.phase === 'countdown')
      caption = g.trial ? 'Obori rekord  ·  ' + formatTime(g.trial.time) : 'Uđi među prva tri';
    else if (g.phase === 'race') {
      if (cue) caption = now ? 'Skoči!' : 'Pripremi skok';
      else if (p.blocked) caption = 'Obiđi jahača';
      else if (t > 0.85 && t < 3.2 && !g.boost && g.index === 0) caption = 'Drži GALOP za ubrzanje';
      else if (t < this.until) caption = this.notice;
      else if (p.spent) caption = 'Odmori konja';
      else if (g.trial) {
        const gap = p.d - g.pack[1].d;
        caption = gap < 0 ? 'Zaostatak · ' + Math.ceil(-gap) + ' m' : 'Prednost · ' + Math.floor(gap) + ' m';
      }
    }
    n.caption.hidden = !caption;
    n.caption.classList.toggle('call', now);
    say(n.caption, caption);
  }
}
