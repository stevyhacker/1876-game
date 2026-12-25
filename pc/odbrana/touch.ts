import { el, notify, t } from '../core/desk.ts';

export const touchControls = () =>
  typeof __DIORAMA__ !== 'undefined' && __DIORAMA__ && matchMedia('(pointer: coarse)').matches;

// All map touches, including ones starting on a building, share a single
// gesture. A second finger turns the whole gesture into a camera operation.
type Point = { x: number; y: number };
type Actions = {
  order: () => string | null;
  preview: (event: PointerEvent | null) => void;
  confirm: (event: PointerEvent) => void;
  dismiss: () => void;
  move: (dx: number, dy: number, ratio: number, center: Point) => void;
};

export function mapGestures(field: HTMLElement, actions: Actions) {
  const map = el('.o-map', field);
  const fingers = new Map<number, Point>();
  let start: Point | null = null;
  let aiming: string | null = null;
  let held: { id: number; from: Point; moved: boolean } | null = null;
  const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
  function pinch() {
    const [a, b] = fingers.values();
    const rect = field.getBoundingClientRect();
    return {
      x: (a.x + b.x) * 0.5 - rect.x,
      y: (a.y + b.y) * 0.5 - rect.y,
      d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  function siteAt(p: Point) {
    // Adjacent sites can be closer than one thumb width on a small phone.
    // Prefer the closest center rather than the last button in paint order.
    let best: HTMLButtonElement | null = null;
    let distance = Infinity;
    for (const site of map.querySelectorAll<HTMLButtonElement>('[data-pad]')) {
      const r = site.getBoundingClientRect();
      const dx = p.x - (r.x + r.width / 2);
      const dy = p.y - (r.y + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) <= r.width / 2 && Math.abs(dy) <= r.height / 2 && d < distance) {
        best = site;
        distance = d;
      }
    }
    return best;
  }
  const overMap = (e: PointerEvent) => map.contains(document.elementFromPoint(e.clientX, e.clientY));
  const reset = () => {
    fingers.clear();
    start = null;
    aiming = null;
    actions.preview(null);
  };
  // WebKit can emit a mouse click on the original pad even after pointer
  // capture moved. Suppress only the map's synthetic tap, keeping mouse,
  // keyboard and screen-reader clicks on the actual buttons intact.
  const suppressTap = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault();
  };
  map.addEventListener('touchend', suppressTap, { passive: false });
  map.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    // Capture on the map, not the individual pad. Only a completed tap
    // activates a button, even when the browser also synthesizes a click.
    map.setPointerCapture(e.pointerId);
    if (held || fingers.size >= 2) return;
    fingers.set(e.pointerId, point(e));
    start = fingers.size === 1 ? point(e) : null;
    aiming = start ? actions.order() : null;
    actions.preview(aiming ? e : null);
  });
  map.addEventListener('pointermove', (e) => {
    const prev = fingers.get(e.pointerId);
    if (!prev) return;
    if (aiming) {
      actions.preview(overMap(e) ? e : null);
      return;
    }
    const p = point(e);
    if (start && Math.hypot(p.x - start.x, p.y - start.y) < 8) return;
    start = null;
    const before = fingers.size === 2 ? pinch() : null;
    fingers.set(e.pointerId, p);
    if (before) {
      const after = pinch();
      actions.move(after.x - before.x, after.y - before.y, after.d / before.d, after);
    } else actions.move(p.x - prev.x, p.y - prev.y, 1, p);
  });
  function release(e: PointerEvent) {
    if (!fingers.delete(e.pointerId)) return;
    if (e.type !== 'pointerup' || !start || !overMap(e)) {
      if (!fingers.size) reset();
      return;
    }
    const tap = Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8;
    const order = aiming;
    reset();
    if (order && order === actions.order()) actions.confirm(e);
    else if (!order && tap && !actions.order()) {
      const pad = siteAt(point(e));
      if (pad) pad.click();
      else actions.dismiss();
    }
  }
  map.addEventListener('pointerup', release);
  map.addEventListener('pointercancel', release);
  map.addEventListener('lostpointercapture', release);

  // A targeted power also accepts a single drag straight from its button.
  // Keep tap-then-tap for players who don't want a thumb over the destination.
  const clear = () => {
    held = null;
    reset();
  };
  const deck = field.parentElement!.querySelector('.o-deck');
  for (const button of deck?.querySelectorAll<HTMLButtonElement>('.o-power') ?? []) {
    const targeted = button.dataset.pc !== 'skill';
    button.addEventListener('touchend', suppressTap, { passive: false });
    button.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary || button.disabled || fingers.size) return;
      held = { id: e.pointerId, from: point(e), moved: false };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.moved && Math.hypot(e.clientX - held.from.x, e.clientY - held.from.y) < 10) return;
      held.moved = true;
      if (!targeted) return;
      if (!overMap(e)) return actions.preview(null);
      if (actions.order() !== button.dataset.pc) button.click();
      actions.preview(e);
    });
    const drop = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { moved } = held;
      clear();
      if (moved && !targeted && e.type === 'pointerup' && overMap(e))
        return notify(t('Dodirni moć junaka bez povlačenja.', 'Tap the hero ability without dragging.'));
      if (
        !moved &&
        e.type === 'pointerup' &&
        button.contains(document.elementFromPoint(e.clientX, e.clientY))
      )
        button.click();
      else if (moved && actions.order() === button.dataset.pc) {
        if (e.type === 'pointerup' && overMap(e)) actions.confirm(e);
        else actions.dismiss();
      }
    };
    button.addEventListener('pointerup', drop);
    button.addEventListener('pointercancel', drop);
    button.addEventListener('lostpointercapture', drop);
  }
  return clear;
}

// Match the line weight of the existing brass icons at phone sizes.
export const menuIcon = `<svg class="icon" aria-hidden="true" viewBox="0 0 32 32"><path d="M5 8H27M5 16H27M5 24H27" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
export const rockfall = `<svg class="icon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8">
  <path d="M3 22l5-8 9 2 2 9-7 4-8-2ZM21 16l5-6 4 6-4 4zM15 10l4-7m-8 6 3-6M3 13l3-6"/>
  <path d="m4 22 8 1 5-7m-5 7v5" fill="currentColor"/><path fill="currentColor" opacity=".5" d="m3 22 5-8 9 2-5 7z"/>
</svg>`;
