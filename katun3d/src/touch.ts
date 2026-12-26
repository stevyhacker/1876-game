import { el, icon, t } from '../../pc/core/desk.ts';
import { glyph } from '../../pc/katun/icons.ts';
import type { Eyes } from './camera.ts';

export const touchMode = () => matchMedia('(pointer: coarse)').matches;

const symbol = (paths: string) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const menu = symbol('<path d="M5 8h22M5 16h22M5 24h22"/>');
const jump = symbol(
  '<circle cx="17" cy="5" r="2.4"/><path d="m6 17 5-7 5 1 4 2 6-9M16 11l-2 7 8-1 4 6M14 18l-4 7-7-2M8 29h16"/>',
);
const more = symbol(
  '<g fill="currentColor" stroke="none"><circle cx="6" cy="16" r="3"/><circle cx="16" cy="16" r="3"/><circle cx="26" cy="16" r="3"/></g>',
);
const camera = symbol('<path d="M3 10h6l3-5h8l3 5h6v16H3z"/><circle cx="16" cy="17" r="5"/>');

// Keep the campaign's original buttons and their command handlers. Only
// the 3D touch view groups them into a thumb dock and a second tray.
export class TouchBar {
  private world: HTMLElement;
  private extra: HTMLElement;
  private more: HTMLButtonElement;
  private cue: HTMLElement;
  private fold: HTMLButtonElement;
  private leap: HTMLButtonElement;
  constructor(world: HTMLElement, close: () => void, signal: AbortSignal) {
    this.world = world;
    world.classList.add('k-touch');
    const dock = el('.k-dock', world);
    const nav = document.createElement('div');
    nav.className = 'k-primary';
    const get = (id: string) => el<HTMLButtonElement>(`[data-pc="${id}"]`, dock);
    const switcher = el<HTMLButtonElement>('.k-switch', world);
    this.more = document.createElement('button');
    this.more.className = 'p-btn k-more';
    this.more.innerHTML = more + '<span>' + t('Više', 'More') + '</span>';
    this.more.setAttribute('aria-controls', 'k-tools');
    this.more.onclick = () => {
      if (world.classList.contains('k-expanded')) close();
      this.tools(this.extra.hidden === true);
    };
    const extra = (this.extra = document.createElement('div'));
    extra.id = 'k-tools';
    extra.className = 'k-extra';
    const zoom = el('.k-zoom', world);
    const pantry = get('pantry');
    pantry.innerHTML += '<span>' + t('Zalihe', 'Pantry') + '</span>';
    const guide = el('.k-help3', zoom);
    guide.innerHTML = icon('book') + '<span>' + t('Vodič', 'Guide') + '</span>';
    const photo = el<HTMLButtonElement>('[data-pc=hide]', zoom);
    photo.innerHTML = camera + '<span>' + t('Sakrij trake', 'Hide controls') + '</span>';
    const weather = document.createElement('button');
    weather.className = 'p-btn';
    weather.dataset.pc = 'weather';
    weather.innerHTML = glyph('cloud') + '<span>' + t('Vrijeme', 'Weather') + '</span>';
    extra.append(get('family'), get('flock'), get('craft'), get('journal'), pantry, weather, guide, photo);
    nav.append(get('tasks'), get('build'), switcher, get('market'), this.more);
    this.cue = el('.k-cue', world);
    dock.append(zoom, nav, this.cue);
    world.append(extra);
    this.tools(false);
    for (const [name, label] of Object.entries({
      out: t('Udalji', 'Zoom out'),
      fit: t('Cijelo imanje', 'Fit farm'),
      in: t('Približi', 'Zoom in'),
    })) {
      const control = get(name);
      control.setAttribute('aria-label', label);
      cameraTap(control);
    }

    const side = el('.k-side', world);
    this.fold = el<HTMLButtonElement>('.k-fold', world);
    this.fold.innerHTML = icon('close');
    this.fold.setAttribute('aria-label', t('Zatvori', 'Close'));
    const head = document.createElement('div');
    head.className = 'k-panelbar';
    head.append(el('.k-sky', side), this.fold);
    side.prepend(head);
    const pause = el('[data-pc=pause]', world);
    pause.innerHTML = menu;
    pause.setAttribute('aria-label', t('Meni', 'Menu'));
    const photoWalk = photo.cloneNode(true) as HTMLButtonElement;
    photoWalk.className = 'p-tool k-photo';
    photoWalk.innerHTML = camera;
    photoWalk.setAttribute('aria-label', t('Sakrij trake', 'Hide controls'));
    pause.after(photoWalk);
    this.leap = el<HTMLButtonElement>('.k-leap', world);
    this.leap.innerHTML = jump + '<span>' + t('Skoči', 'Jump') + '</span>';
    for (const count of world.querySelectorAll<HTMLButtonElement>('.k-stock button')) {
      const value = el('[data-stock]', count);
      const label = document.createElement('span');
      label.className = 'k-good-name';
      label.textContent = (count.dataset.tip || '') + ' ';
      count.insertBefore(label, value);
    }
    this.speeds(signal);

    // Tapping an already open tab closes it without first resetting its
    // contents. A tap outside the tool tray must not also harvest a plot.
    nav.addEventListener('click', (ev) => {
      const tab = (ev.target as Element).closest('button');
      // An inspected building shares the Estate tab. Allow a tap to
      // return to the goals instead of dismissing the inspector.
      const inspecting = tab?.dataset.pc === 'tasks' && side.querySelector('.k-caption');
      if (!inspecting && tab?.matches('.chosen') && world.classList.contains('k-expanded')) {
        ev.stopPropagation();
        close();
      }
    });
    world.addEventListener(
      'click',
      (ev) => {
        if (!this.more.contains(ev.target as Node)) this.tools(false);
      },
      { signal },
    );
  }
  private speeds(signal: AbortSignal) {
    const group = el('.k-speeds', this.world);
    const clock = el('button[data-pc=clock]', group);
    const steps = [...group.querySelectorAll<HTMLButtonElement>('button[data-pc^="pace:"]')];
    const cycle = document.createElement('button');
    cycle.className = 'p-btn k-rate';
    group.append(cycle);
    let step = 0;
    const sync = () => {
      const selected = steps.findIndex((b) => b.classList.contains('chosen'));
      if (selected >= 0) step = selected;
      const stopped = clock.classList.contains('chosen');
      clock.innerHTML = icon(stopped ? 'play' : 'pause');
      clock.setAttribute(
        'aria-label',
        stopped ? t('Pokreni vrijeme', 'Resume time') : t('Zaustavi vrijeme', 'Pause time'),
      );
      clock.setAttribute('aria-pressed', String(stopped));
      cycle.textContent = steps[step].textContent;
      cycle.setAttribute('aria-label', t('Brzina', 'Speed') + ' ' + cycle.textContent);
    };
    cycle.onclick = () => steps[(step + 1) % steps.length].click();
    const observer = new MutationObserver(sync);
    observer.observe(group, { subtree: true, attributes: true, attributeFilter: ['class'] });
    signal.addEventListener('abort', () => observer.disconnect());
    sync();
  }
  startPlan(name: string, cancel: () => void, reset: () => void) {
    this.cue.innerHTML = `<div><b>${name}</b><span role="status"></span></div>
        <button type="button" class="p-tool k-snap" aria-label="${t('Predloži mjesto', 'Suggest a site')}">${icon('restart')}</button>
        <button type="button" data-pc="suggest" class="p-btn p-primary"></button>
        <button type="button" class="p-tool cancel3" aria-label="${t('Odustani', 'Cancel')}">${icon('close')}<span>${t('Odustani', 'Cancel')}</span></button>`;
    el('.cancel3', this.cue).onclick = cancel;
    el('.k-snap', this.cue).onclick = reset;
  }
  preview(manual: boolean, valid: boolean) {
    el('.k-snap', this.cue).hidden = !manual;
    const place = el<HTMLButtonElement>('[data-pc=suggest]', this.cue);
    place.classList.toggle('k-place', manual);
    place.disabled = !valid;
    const command = manual ? t('Postavi', 'Place') : t('Smjesti', 'Auto place');
    if (place.textContent !== command) place.textContent = command;
    const label = el('[role=status]', this.cue);
    const text = !valid
      ? t('Mjesto zauzeto', 'Site blocked')
      : manual
        ? t('Slobodno', 'Clear site')
        : t('Dodirni tlo', 'Tap a site');
    if (label.textContent !== text) label.textContent = text;
  }
  tools(show: boolean) {
    this.extra.hidden = !show;
    this.more.setAttribute('aria-expanded', String(show));
  }
  dismissTools() {
    if (this.extra.hidden) return false;
    this.tools(false);
    return true;
  }
  panel(open: boolean) {
    this.tools(false);
    this.fold.setAttribute('aria-expanded', String(open));
  }
  walk(walk: boolean) {
    this.world.classList.toggle('k-on-foot', walk);
  }
  airborne(value: boolean) {
    this.leap.classList.toggle('airborne', value);
  }
}

function suppressClick(event: TouchEvent) {
  if (event.cancelable) event.preventDefault();
}

// Chromium can suppress a compatibility click just after an orbit drag.
// A tap that starts and ends on the same control commits once on release.
// Keep the normal command dispatcher for audio, keyboard and mouse users.
function cameraTap(control: HTMLButtonElement) {
  let pressed: PointerEvent | undefined;
  control.onpointerdown = (event) => {
    if (event.pointerType === 'touch') pressed = event;
  };
  control.onpointercancel = () => {
    pressed = undefined;
  };
  control.onpointerup = (event) => {
    if (pressed?.pointerId !== event.pointerId) return;
    const start = pressed;
    pressed = undefined;
    if (
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 10 &&
      control.contains(document.elementFromPoint(event.clientX, event.clientY))
    )
      control.click();
  };
  control.addEventListener('touchend', suppressClick, { passive: false });
}

// A second finger may never generate a click. Trigger jump on contact,
// and interact on release so sliding off the button cancels the action.
export function actionButton(button: HTMLElement, action: () => void, onPress = false) {
  button.onclick = (ev) => {
    if (!(ev instanceof PointerEvent) || ev.pointerType !== 'touch') action();
  };
  button.onpointerdown = (ev) => {
    if (ev.pointerType === 'touch' && onPress) action();
  };
  button.onpointerup = (ev) => {
    if (
      ev.pointerType === 'touch' &&
      !onPress &&
      button.contains(document.elementFromPoint(ev.clientX, ev.clientY))
    )
      action();
  };
  button.addEventListener('touchend', suppressClick, { passive: false });
}

// One finger owns the stick. Looking around and jumping are independent.
export function thumbstick(main: HTMLElement, e: Eyes) {
  const stick = el('.k-stick', main);
  const knob = el('i', stick);
  let owner: number | null = null;
  const reset = () => {
    owner = null;
    e.stick.x = e.stick.z = 0;
    e.speed = false;
    stick.classList.remove('active', 'running');
    knob.style.transform = '';
  };
  const pull = (ev: PointerEvent) => {
    if (ev.pointerId !== owner) return;
    const r = stick.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    const z = ((ev.clientY - r.top) / r.height) * 2 - 1;
    const d = Math.hypot(x, z);
    const gain = Math.max(0, Math.min(1, (d - 0.12) / 0.65)) / (d || 1);
    e.stick.x = x * gain;
    e.stick.z = z * gain;
    // Hysteresis keeps a thumb near the rim from flickering between gaits.
    e.speed = d >= (e.speed ? 0.73 : 0.9);
    stick.classList.toggle('running', e.speed);
    const k = 60 / Math.max(1, d);
    knob.style.transform = `translate(${x * k}%,${z * k}%)`;
  };
  stick.onpointerdown = (ev) => {
    if (owner !== null || ev.button !== 0) return;
    ev.preventDefault();
    owner = ev.pointerId;
    stick.setPointerCapture(owner);
    stick.classList.add('active');
    pull(ev);
  };
  stick.onpointermove = pull;
  stick.onlostpointercapture =
    stick.onpointerup =
    stick.onpointercancel =
      (ev) => {
        if (owner === ev.pointerId) reset();
      };
  return reset;
}
