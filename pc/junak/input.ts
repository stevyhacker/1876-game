import { manual } from './duel.ts';
import { logical } from '../core/keys.ts';
import type { Aim, Party } from './arms.ts';
import type { Stage } from './scene.ts';
import { openDesk, t, notify } from '../core/desk.ts';
import { send } from '../../v5/src/navigation.ts';
import { markers } from '../../v5/src/mission.ts';
import { dist2 } from '../../v5/src/field.ts';

const fresh = (): Aim => ({ x: 0, y: 0 });
export const touchControls = () => manual && matchMedia('(pointer: coarse)').matches;
type Hooks = {
  party: () => Party | null;
  stage: () => Stage | null;
  active: () => boolean;
  pause: () => void;
  dispatch: (id: string) => void;
  back: () => void;
};
const pressed = (p: Gamepad, i: number) => !!(p.buttons[i]?.pressed || p.buttons[i]?.value > 0.55);
const stick = (x = 0, y = 0) => {
  const d = Math.hypot(x, y);
  if (d < 0.2) return fresh();
  const k = Math.min(1, (d - 0.2) / 0.72) / d;
  return { x: x * k, y: y * k };
};
function scan() {
  const layer = document.querySelector<HTMLElement>('dialog[open],#j-curtain:not([hidden])');
  const root =
    document.querySelector<HTMLElement>('dialog[open]') ?? layer ?? document.getElementById('app')!;
  const nodes = [
    ...root.querySelectorAll<HTMLElement>('button:not(:disabled), input[type=range],summary'),
  ].filter((x) => x.offsetWidth && x.offsetHeight);
  const here = nodes.find((q) => q === document.activeElement);
  const first =
    nodes.find((q) => q.hasAttribute('data-first')) ??
    nodes.find((q) => q.matches('.primary,.p-primary')) ??
    nodes[0];
  return { nodes, here, first };
}
export function focusFirst() {
  const el = scan().first;
  el?.focus({ preventScroll: true });
}
function navigate(dx: number, dy: number) {
  const { nodes, here, first } = scan();
  if (!here) {
    first?.focus();
    return;
  }
  if (dx && here instanceof HTMLInputElement) {
    if (dx > 0) here.stepUp();
    else here.stepDown();
    for (const type of ['input', 'change']) here.dispatchEvent(new Event(type, { bubbles: true }));
    return;
  }
  // Prefer buttons on the same row or column. A secondary angular cost
  // allows movement between an irregular set of pins and the briefing.
  const r = here.getBoundingClientRect(),
    cx = r.x + r.width / 2,
    cy = r.y + r.height / 2;
  let next: HTMLElement | undefined,
    best = Infinity;
  for (const el of nodes) {
    if (el === here) continue;
    const q = el.getBoundingClientRect(),
      x = q.x + q.width / 2 - cx,
      y = q.y + q.height / 2 - cy;
    const along = x * dx + y * dy,
      cross = Math.abs(x * dy - y * dx);
    if (along < 3) continue;
    const score = along + cross * 2.7 + Math.max(0, cross - along) * 2;
    if (score < best) {
      next = el;
      best = score;
    }
  }
  if (!next) {
    const i = nodes.indexOf(here),
      n = nodes.length;
    next = nodes[(i + dx + dy + n) % n];
  }
  next?.focus({ preventScroll: true });
  next?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function cycle(direction: number) {
  const { nodes, here } = scan();
  if (!nodes.length) return;
  const i = here ? nodes.indexOf(here) : -1;
  nodes[(i + direction + nodes.length) % nodes.length]?.focus();
}
export class Controls {
  hooks: Hooks;
  keys = new Set<string>();
  pads: Gamepad[] = [];
  last = new Map<number, boolean[]>();
  tap = [fresh(), fresh()];
  previous = { dx: 0, dy: 0, repeat: 0 };
  manual = false;
  cursor = { x: 0, y: 0 };
  constructor(hooks: Hooks, canvas: HTMLCanvasElement) {
    this.hooks = hooks;
    document.addEventListener(
      'pointermove',
      () => {
        document.documentElement.classList.remove('j-pad');
      },
      { passive: true },
    );
    canvas.onpointerdown = (e) => {
      if (!hooks.active()) return;
      const s = hooks.party()!,
        b = hooks.stage()!,
        r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (e.button === 0) {
        this.manual = true;
        this.cursor = { x, y };
        if (manual) {
          const q = b.pick(x, y);
          this.tap[0].look = Math.atan2(q.y - s.hero.y, q.x - s.hero.x);
          this.tap[0].action = 'cut';
        }
        canvas.setPointerCapture(e.pointerId);
      } else if (e.button === 2 && s.quest) {
        const target = b.pick(x, y);
        const pin = markers(s).find((p) => !p.lit && dist2(p, target) < 67 ** 2);
        if (pin) s.quest.selected = pin.index;
        send(s, pin ?? target);
      }
    };
    canvas.onpointermove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.cursor = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    canvas.onpointercancel =
      canvas.onlostpointercapture =
      canvas.onpointerup =
        () => {
          this.manual = false;
        };
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onwheel = (e) => {
      if (hooks.active()) {
        e.preventDefault();
        hooks.dispatch(e.deltaY < 0 ? 'closer' : 'farther');
      }
    };
    window.addEventListener('blur', () => this.clear());
    window.addEventListener('keyup', (e) => {
      this.keys.delete(logical(e.code));
    });
    window.addEventListener('keydown', (e) => {
      if (
        e.defaultPrevented ||
        (e.ctrlKey && e.code !== 'ControlRight') ||
        e.metaKey ||
        e.altKey ||
        openDesk() ||
        e.code === 'F1'
      )
        return;
      const code = hooks.active() ? logical(e.code) : e.code;
      if (code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) hooks.back();
        return;
      }
      if (hooks.active()) {
        const team = !!hooks.party()?.ally;
        if (
          ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(code)
        ) {
          this.keys.add(code);
          e.preventDefault();
          return;
        }
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        if (manual) {
          const second = ['Comma', 'Period', 'Slash', 'Numpad1', 'Numpad2', 'Numpad3'].includes(code);
          const action = ['KeyJ', 'Comma', 'Numpad1'].includes(code)
            ? 'cut'
            : ['KeyK', 'KeyF', 'Period', 'Numpad2'].includes(code)
              ? 'guard'
              : ['KeyL', 'KeyQ', 'Slash', 'Numpad3'].includes(code)
                ? 'weapon'
                : null;
          if (action) {
            this.tap[team && second ? 1 : 0].action = action;
            e.preventDefault();
            return;
          }
        }
        const index =
          team &&
          (code === 'ShiftRight' || code === 'Enter' || code === 'NumpadEnter' || code === 'ControlRight')
            ? 1
            : 0;
        if (['Space', 'ShiftLeft', 'ShiftRight'].includes(code)) {
          const tap = this.tap[index];
          tap.dash = true;
          // A quick sidestep can start and end between two render frames.
          // Snapshot only the heading, never the movement keys themselves.
          if (manual) {
            const { x, y } = this.direction(team, index);
            tap.evade = x || y ? Math.atan2(y, x) : undefined;
          }
        } else if (['KeyE', 'KeyQ', 'Enter', 'NumpadEnter', 'ControlRight'].includes(code))
          this.tap[index].call = true;
        else {
          const cmd = (
            {
              KeyM: 'orders',
              KeyG: manual && !__PHONE3D__ ? 'navigate' : '',
              Tab: 'orders',
              KeyH: 'hide',
              KeyP: 'pause',
              Minus: 'farther',
              Equal: 'closer',
              Digit0: 'resetZoom',
            } as Record<string, string>
          )[code];
          if (cmd) hooks.dispatch(cmd);
          else return;
        }
        e.preventDefault();
        return;
      }
      if (document.querySelector('[data-pc="giftPause"]')) {
        const action = logical(code);
        if (action === 'KeyP') {
          e.preventDefault();
          if (!e.repeat) hooks.pause();
          return;
        }
        // Arrow keys still navigate cards. Keep movement held across the choice
        // even on devices that never send a repeating keydown.
        if (!code.startsWith('Arrow') && ['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(action)) {
          this.keys.add(action);
          e.preventDefault();
          return;
        }
      }
      // A remapped redraw may use Enter or an arrow, which would otherwise
      // activate or move focus in the gift chooser before the binding runs.
      if (logical(code) === 'KeyR') {
        const redraw = document.querySelector<HTMLButtonElement>(
          '#j-curtain:not([hidden]) [data-pc="shuffle"]',
        );
        if (redraw) {
          e.preventDefault();
          if (!e.repeat) redraw.click();
          return;
        }
      }
      if (code === 'Tab') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(code)) {
        navigate(
          code === 'ArrowRight' ? 1 : code === 'ArrowLeft' ? -1 : 0,
          code === 'ArrowDown' ? 1 : code === 'ArrowUp' ? -1 : 0,
        );
        e.preventDefault();
        return;
      }
      if (code === 'Enter' && !(e.target as Element).closest('button')) {
        e.preventDefault();
        if (!e.repeat) scan().first?.click();
        return;
      }
      if (!e.repeat && /^Digit[123]$/.test(code)) {
        const el = document.querySelector<HTMLElement>(
          '#j-curtain:not([hidden]) button[data-pc="card:' + (Number(code.at(-1)) - 1) + '"]',
        );
        el?.click();
      }
    });
  }
  clear(keepMovement = false) {
    if (!keepMovement) this.keys.clear();
    this.manual = false;
    this.tap = [fresh(), fresh()];
  }
  poll(now: number) {
    const active = this.hooks.active(),
      joined = !!this.hooks.party()?.ally;
    // An embedding page can disallow the Gamepad API. Keep keyboard and
    // touch input working instead of letting SecurityError kill the loop.
    const list = this.gamepads().filter((p): p is Gamepad => !!p && p.connected);
    if (list.length < this.pads.length && active) {
      this.hooks.pause();
      notify(t('Kontroler je isključen.', 'Controller disconnected.'));
    }
    for (const old of this.pads) if (!list.some((q) => q.index === old.index)) this.last.delete(old.index);
    this.pads = list;
    for (const [n, p] of list.slice(0, 2).entries()) {
      const current = p.buttons.map((_, i) => pressed(p, i)),
        prev = this.last.get(p.index) ?? [];
      const just = (k: number) => current[k] && !prev[k];
      this.last.set(p.index, current);
      if (document.hidden) continue;
      const input = stick(p.axes[0], p.axes[1]);
      if (current.some((v, i) => v && !prev[i]) || Math.abs(input.x) + Math.abs(input.y) > 0.4)
        document.documentElement.classList.add('j-pad');
      if (active && this.hooks.active()) {
        if (just(9)) {
          this.hooks.pause();
          continue;
        }
        if (just(3) || just(8)) {
          this.hooks.dispatch('orders');
          continue;
        }
        const who = joined ? (list.length === 1 ? 1 : n) : 0;
        if (manual) {
          if (just(0)) this.tap[who].dash = true;
          if (just(2) || just(4)) this.tap[who].call = true;
          if (just(7)) this.tap[who].action = 'cut';
          if (just(5)) this.tap[who].action = 'weapon';
          if (just(6) || just(1)) this.tap[who].action = 'guard';
          continue;
        }
        if (just(0) || just(5) || just(7)) this.tap[who].dash = true;
        if (just(2) || just(4) || just(6)) this.tap[who].call = true;
        continue;
      }
      if (just(1) || just(9)) {
        this.hooks.back();
        continue;
      }
      if (just(0)) {
        const { first, here } = scan();
        (here ?? first)?.click();
        continue;
      }
      if (just(4) || just(5)) {
        cycle(just(5) ? 1 : -1);
        continue;
      }
      if (just(2) && !openDesk())
        document.querySelector<HTMLElement>('#j-curtain:not([hidden]) [data-pc=shuffle]')?.click();
      const x = +pressed(p, 15) - Number(pressed(p, 14)) || input.x,
        y = +pressed(p, 13) - Number(pressed(p, 12)) || input.y;
      const dx = Math.abs(x) > 0.45 && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0,
        dy = !dx && Math.abs(y) > 0.45 ? Math.sign(y) : 0;
      if (!dx && !dy) {
        if (list.length === 1 || !this.previous.repeat || now >= this.previous.repeat)
          this.previous = { dx: 0, dy: 0, repeat: 0 };
        continue;
      }
      const changed = dx !== this.previous.dx || dy !== this.previous.dy;
      if (changed || now >= this.previous.repeat) {
        navigate(dx, dy);
        this.previous = { dx, dy, repeat: now + (changed ? 305 : 155) };
      }
    }
  }
  private gamepads() {
    try {
      return navigator.getGamepads?.() ?? [];
    } catch {
      this.gamepads = () => [];
      return [];
    }
  }
  private direction(team: boolean, player: number) {
    const held = (code: string) => Number(this.keys.has(code));
    const arrows = team ? player : 1;
    return {
      x: (player ? 0 : held('KeyD') - held('KeyA')) + arrows * (held('ArrowRight') - held('ArrowLeft')),
      y: (player ? 0 : held('KeyS') - held('KeyW')) + arrows * (held('ArrowDown') - held('ArrowUp')),
    };
  }
  sample(s: Party, b: Stage) {
    const a = this.tap[0],
      p = this.tap[1];
    Object.assign(a, this.direction(!!s.ally, 0));
    if (s.ally) Object.assign(p, this.direction(true, 1));
    if (this.manual) {
      const q = b.pick(this.cursor.x, this.cursor.y);
      a.look = Math.atan2(q.y - s.hero.y, q.x - s.hero.x);
    }
    for (const [index, pad] of this.pads.slice(0, 2).entries()) {
      const input = s.ally && (index === 1 || this.pads.length === 1) ? p : a;
      const move = stick(pad.axes[0], pad.axes[1]),
        aim = stick(pad.axes[2], pad.axes[3]);
      if (move.x || move.y) {
        input.x = move.x;
        input.y = move.y;
      }
      if (aim.x || aim.y) input.look = Math.atan2(aim.y, aim.x);
    }
    this.tap = [fresh(), fresh()];
    return [a, p];
  }
}
