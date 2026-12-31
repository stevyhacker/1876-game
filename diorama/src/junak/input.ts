import { Controls as Desktop } from '../../../pc/junak/input.ts';
import type { Stage as Classic } from '../../../pc/junak/scene.ts';
import type { Stage as Relief } from './scene.ts';
import type { Party } from '../../../pc/junak/arms.ts';
import { onLetter } from './goals.ts';
import { send } from './orders.ts';
import { markers } from '../../../v5/src/mission.ts';
import { dist2 } from '../../../v5/src/field.ts';
export { focusFirst } from '../../../pc/junak/input.ts';
type Contact = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  travel: boolean;
  pl: number;
  ring: HTMLElement;
  radius: number;
};

function steer(p: Contact, x: number, y: number) {
  const dx = x - p.x,
    dy = y - p.y,
    d = Math.hypot(dx, dy);
  if (!p.travel && d < 8) return;
  p.travel = true;
  p.ring.hidden = false;
  p.ring.classList.add('held');
  // A little play around the centre lets the thumb rest without drifting.
  const scale = d <= 5 ? 0 : Math.min(1, (d - 5) / (p.radius - 5)) / d;
  p.dx = dx * scale;
  p.dy = dy * scale;
  const tip = p.ring.firstElementChild as HTMLElement;
  tip.style.transform = `translate(${p.dx * p.radius}px, ${p.dy * p.radius}px)`;
}

function release({ ring }: Contact) {
  if (ring.classList.contains('d-rest')) {
    ring.classList.remove('held');
    (ring.firstElementChild as HTMLElement).style.transform = '';
  } else ring.remove();
}

// Only the letters are shortcuts. Keep melee available on a guard, even
// inside a ring, and on the whole ring once the player has arrived.
function letterAt(s: Party, stage: Classic | Relief, x: number, y: number) {
  if (!s.quest) return;
  const letters = markers(s).filter((p) => p.kind === 'letter' && !p.lit && dist2(s.hero, p) > 59 ** 2);
  if (!letters.length) return;
  const cursor = { x, y };
  if ('foeAt' in stage) {
    if (stage.foeAt(x, y)) return;
    const floor = stage.v.pick(x, y);
    return letters.find((p) => onLetter(stage.b, p, cursor, floor));
  }
  // The lightweight renderer draws the floating envelope above its shadow.
  for (const m of s.enemies) {
    if (m.hp <= 0) continue;
    const a = stage.locate(m);
    if (Math.abs(x - a.x) < m.r * a.s && Math.abs(y - a.y + 24 * a.s) < 27 * a.s) return;
  }
  const floor = stage.pick(x, y);
  return letters.find((p) => {
    const a = stage.locate(p);
    return dist2(p, floor) <= 59 ** 2 || dist2(cursor, { x: a.x, y: a.y - 31 * a.s }) < (23 * a.s) ** 2;
  });
}

// Touch and mouse share a terrain pick. A drag acts as an analogue stick;
// in co-op each half of the battlefield controls its own hero.
export class Controls extends Desktop {
  private contacts = new Map<number, Contact>();
  private presses = new Map<number, HTMLButtonElement>();
  private flicks = new Map<number, { x: number; y: number; pl: number }>();
  constructor(...args: ConstructorParameters<typeof Desktop>) {
    super(...args);
    const [hooks, canvas] = args;
    const hud = document.querySelector<HTMLElement>('#j-hud')!;
    // Browsers normally only synthesize a click for the first finger. Fire
    // on contact so the other thumb can parry while the stick stays down.
    const ability = (e: Event) => (e.target as Element).closest<HTMLButtonElement>('.j-ability');
    let touch = false;
    hud.addEventListener('pointerdown', (e) => {
      touch = e.pointerType === 'touch';
      const button = ability(e);
      if (!touch || !button || !hooks.active()) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      this.presses.set(e.pointerId, button);
      button.classList.add('held');
      if (button.dataset.actionKey === '0') {
        const pl = button.dataset.pc === 'dash:2' ? 1 : 0;
        const stick = [...this.contacts.values()].find((c) => c.pl === pl && Math.hypot(c.dx, c.dy) > 0.1);
        // Keep two-thumb evasion instant. With the stick at rest the
        // player can flick the ability itself, or lift for a normal tap.
        if (!stick) {
          this.flicks.set(e.pointerId, { x: e.clientX, y: e.clientY, pl });
          return;
        }
        this.tap[pl].evade = Math.atan2(stick.dy, stick.dx);
      }
      button.click();
    });
    const flick = (e: PointerEvent) => {
      const p = this.flicks.get(e.pointerId);
      if (!p || !hooks.active()) return;
      const x = e.clientX - p.x,
        y = e.clientY - p.y;
      if (Math.hypot(x, y) >= 12) this.tap[p.pl].evade = Math.atan2(y, x);
      else if (e.type !== 'pointerup') return;
      this.flicks.delete(e.pointerId);
      this.presses.get(e.pointerId)?.click();
    };
    hud.addEventListener('pointermove', flick);
    hud.addEventListener('click', (e) => {
      // Ignore the delayed compatibility click, keeping keyboard, mouse,
      // assistive activation and the single explicit click above intact.
      if (touch && e.detail && ability(e)) e.stopPropagation();
    });
    const lift = (e: PointerEvent) => {
      if (e.type === 'pointerup') flick(e);
      this.flicks.delete(e.pointerId);
      this.presses.get(e.pointerId)?.classList.remove('held');
      this.presses.delete(e.pointerId);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      hud.addEventListener(type, lift);

    const begin = (e: PointerEvent) => {
      if (!hooks.active()) return;
      const r = canvas.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (e.pointerType !== 'touch') {
        if (e.button !== 0) return;
        const s = hooks.party()!;
        const pin = letterAt(s, hooks.stage()!, x, y);
        if (!pin) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        s.quest!.selected = pin.index;
        send(s, pin);
        canvas.style.cursor = '';
        return;
      }
      e.stopImmediatePropagation();
      e.preventDefault();
      const pl = hooks.party()?.ally && x > r.width / 2 ? 1 : 0;
      if ([...this.contacts.values()].some((c) => c.pl === pl)) return;
      const dock = hud.querySelector<HTMLElement>('.d-rest');
      const box = dock?.getBoundingClientRect();
      // The visible pad has a fixed centre. A press on its rim steers
      // immediately and never issues a tap-to-travel order on release.
      if (
        dock &&
        box?.width &&
        Math.hypot(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2) <= box.width / 2 + 5
      ) {
        const p = {
          x: box.x - r.left + box.width / 2,
          y: box.y - r.top + box.height / 2,
          dx: 0,
          dy: 0,
          travel: true,
          pl,
          ring: dock,
          radius: box.width * 0.31,
        };
        this.contacts.set(e.pointerId, p);
        steer(p, x, y);
      } else {
        const ring = document.createElement('div');
        ring.className = 'd-stick' + (pl ? ' second' : '');
        ring.style.left = x + 'px';
        ring.style.top = y + 'px';
        ring.innerHTML = '<i></i>';
        ring.hidden = true;
        hud.prepend(ring);
        this.contacts.set(e.pointerId, { x, y, dx: 0, dy: 0, travel: false, pl, ring, radius: 30 });
      }
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && hooks.active() && !e.buttons) {
        const r = canvas.getBoundingClientRect();
        const pin = letterAt(hooks.party()!, hooks.stage()!, e.clientX - r.left, e.clientY - r.top);
        canvas.style.cursor = pin ? 'pointer' : '';
      }
      const p = this.contacts.get(e.pointerId);
      if (!p) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      steer(p, e.clientX - r.left, e.clientY - r.top);
    };
    const end = (e: PointerEvent) => {
      const p = this.contacts.get(e.pointerId);
      if (!p) return;
      e.stopImmediatePropagation();
      this.contacts.delete(e.pointerId);
      release(p);
      if (!hooks.active() || e.type !== 'pointerup' || p.travel || p.pl) return;
      const s = hooks.party()!,
        stage = hooks.stage()!;
      if (!s.quest) return;
      const point = stage.pick(p.x, p.y);
      const marker = letterAt(s, stage, p.x, p.y) ?? markers(s).find((m) => !m.lit && dist2(m, point) < 77 ** 2);
      if (marker) s.quest.selected = marker.index;
      send(s, marker ?? point);
    };
    canvas.addEventListener('pointerdown', begin, true);
    canvas.addEventListener('pointermove', move, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(type, end, true);
    window.addEventListener('resize', () => this.releaseTouches());
  }
  private releaseTouches() {
    for (const p of this.contacts.values()) release(p);
    this.contacts.clear();
    for (const button of this.presses.values()) button.classList.remove('held');
    this.presses.clear();
    this.flicks.clear();
  }
  override clear(keepMovement = false) {
    super.clear(keepMovement);
    this.releaseTouches();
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
