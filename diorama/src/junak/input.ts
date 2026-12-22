import { Controls as Desktop } from '../../../pc/junak/input.ts';
import { send } from './orders.ts';
import { current, markers } from '../../../v5/src/mission.ts';
import { dist2 } from '../../../v5/src/field.ts';
import { t } from '../../../pc/core/desk.ts';
export { focusFirst } from '../../../pc/junak/input.ts';
type Contact = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  travel: boolean;
  pl: number;
  ring: HTMLElement;
};

// Touch and mouse share a terrain pick. A drag acts as an analogue stick;
// in co-op each half of the battlefield controls its own hero.
export class Controls extends Desktop {
  private contacts = new Map<number, Contact>();
  constructor(...args: ConstructorParameters<typeof Desktop>) {
    super(...args);
    const [hooks, canvas] = args;
    const begin = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !hooks.active()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const r = canvas.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      const pl = hooks.party()?.ally && x > r.width / 2 ? 1 : 0;
      if ([...this.contacts.values()].some((c) => c.pl === pl)) return;
      const ring = document.createElement('div');
      ring.className = 'd-stick' + (pl ? ' second' : '');
      ring.style.left = x + 'px';
      ring.style.top = y + 'px';
      ring.innerHTML = '<i></i>';
      ring.hidden = true;
      canvas.parentElement?.append(ring);
      this.contacts.set(e.pointerId, { x, y, dx: 0, dy: 0, travel: false, pl, ring });
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const p = this.contacts.get(e.pointerId);
      if (!p) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const r = canvas.getBoundingClientRect(),
        dx = e.clientX - r.left - p.x,
        dy = e.clientY - r.top - p.y;
      const d = Math.hypot(dx, dy);
      if (!p.travel && d < 8) return;
      p.travel = true;
      p.ring.hidden = false;
      const divisor = Math.max(d, 36);
      p.dx = dx / divisor;
      p.dy = dy / divisor;
      const tip = p.ring.firstElementChild as HTMLElement;
      tip.style.transform = 'translate(' + p.dx * 33 + 'px,' + p.dy * 33 + 'px)';
    };
    const end = (e: PointerEvent) => {
      const p = this.contacts.get(e.pointerId);
      if (!p) return;
      e.stopImmediatePropagation();
      this.contacts.delete(e.pointerId);
      p.ring.remove();
      if (!hooks.active() || e.type !== 'pointerup' || p.travel || p.pl) return;
      const s = hooks.party()!,
        stage = hooks.stage()!;
      if (!s.quest) return;
      const point = stage.pick(p.x, p.y);
      const marker = markers(s).find((m) => !m.lit && dist2(m, point) < 77 ** 2);
      if (marker) s.quest.selected = marker.index;
      send(s, marker ?? point);
    };
    canvas.addEventListener('pointerdown', begin, true);
    canvas.addEventListener('pointermove', move, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(type, end, true);
    // Real labels, including an accessible shortcut to the next objective.
    if (matchMedia('(pointer:coarse)').matches) {
      const next = document.createElement('button');
      next.className = 'd-next';
      next.ariaLabel = t('Prati cilj', 'Travel to objective');
      next.innerHTML =
        '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="m4 14 22-10-10 22-2-10z" fill="currentColor"/></svg>';
      next.onclick = () => {
        const s = hooks.party();
        if (s?.quest && hooks.active()) {
          const p = current(s);
          if (p) send(s, p);
        }
      };
      document.querySelector('#j-field')!.insertBefore(next, document.querySelector('#j-curtain'));
      const hud = document.querySelector('#j-hud')!;
      new MutationObserver(() => {
        const s = hooks.party();
        next.hidden = !s?.quest || hud.hasAttribute('hidden');
        const msg = hud.querySelector('#j-message');
        if (msg && msg.textContent?.startsWith('WASD'))
          msg.textContent = s?.quest
            ? t('Povuci za kretanje · Dodirni cilj', 'Drag to move · Tap a destination')
            : t('Povuci za kretanje', 'Drag to move');
      }).observe(hud, { subtree: true, childList: true, attributeFilter: ['hidden'] });
    }
  }
  override clear() {
    super.clear();
    for (const p of this.contacts.values()) p.ring.remove();
    this.contacts.clear();
  }
  override sample(...args: Parameters<Desktop['sample']>) {
    const a = super.sample(...args);
    for (const p of this.contacts.values())
      if (p.travel) {
        a[p.pl].x = p.dx;
        a[p.pl].y = p.dy;
      }
    return a;
  }
}
