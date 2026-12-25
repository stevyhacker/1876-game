import { get, type Stage } from '../../shared/stage.ts';
import { touchPress } from '../../shared/touch-press.ts';
import { clamp } from '../../src/math.ts';
import { markers } from './mission.ts';
import { send } from './navigation.ts';
import type { Run, Point } from './field.ts';
import type { Basin } from './basin.ts';
import * as clips from '../../src/game/clips.ts';

// Follow the movement prompt in Grahovo. Mission updates still take priority.
export function abilityHint(s: Run, moved: boolean, en = false) {
  if (!moved || s.quest?.id !== 0 || s.now < 1 || s.now >= 8) return '';
  if (s.now < 4) {
    if (s.dashId) return '';
    return en ? 'Dash to dodge a hit' : 'Jurišem izbjegni udarac';
  }
  if (s.shoutDelay) return '';
  if (s.power >= 100) return en ? 'Rally to push foes back' : 'Pokličem odbij napadače';
  return en ? 'Defeat foes to charge Rally' : 'Pobjedama puniš poklič';
}

export function controls(ui: Stage, active: () => { s: Run; b: Basin }, objective: () => void) {
  const arena = get('#arena'),
    stick = get('.stick'),
    knob = get('.stick i');
  touchPress(get('[data-action="pause"]', ui.game), 'secondary');
  touchPress(get('[data-action="dash"]', ui.game), 'immediate');
  touchPress(get('[data-action="call"]', ui.game), 'immediate');
  let press: { id: number; at: Point; move: Point; tap: boolean } | null = null;
  const down = new Set<string>();
  let rush = false,
    shout = false,
    used = false;
  function clear() {
    press = null;
    down.clear();
    rush = shout = false;
    stick.classList.remove('active');
    stick.style.left = stick.style.top = '';
    knob.style.transform = '';
  }
  function vector() {
    if (press) return press.move;
    const any = (a: string, b: string) => Number(down.has(a) || down.has(b));
    return {
      x: any('KeyD', 'ArrowRight') - any('KeyA', 'ArrowLeft'),
      y: any('KeyS', 'ArrowDown') - any('KeyW', 'ArrowUp'),
    };
  }
  function drag(e: PointerEvent) {
    if (!press || press.id !== e.pointerId) return;
    const center = press.at;
    const dx = e.clientX - center.x,
      dy = e.clientY - center.y;
    const length = Math.hypot(dx, dy);
    const mag = clamp((length - 4) / Math.max(25, stick.clientWidth * 0.29));
    const ratio = (mag * stick.clientWidth * 0.31) / (length || 1);
    knob.style.transform = 'translate(' + dx * ratio + 'px,' + dy * ratio + 'px)';
    // Inverse-project the stick around Vuk, not around the touch origin.
    const { s, b } = active();
    const foot = b.locate(s.hero),
      a = b.pick(foot.x + dx * ratio, foot.y + dy * ratio);
    const x = a.x - s.hero.x,
      y = a.y - s.hero.y,
      d = Math.hypot(x, y) || 1;
    press.move = { x: (x * mag) / d, y: (y * mag) / d };
    if (mag > 0.05) {
      used = true;
      press.tap = false;
    }
  }
  arena.onpointerdown = (e) => {
    if (press || e.button !== 0) return;
    const home = stick.getBoundingClientRect();
    const cx = home.x + home.width * 0.5,
      cy = home.y + home.height * 0.5;
    const snap = Math.hypot(e.clientX - cx, e.clientY - cy) < home.width * 0.57;
    press = {
      id: e.pointerId,
      tap: !snap,
      at: snap ? { x: cx, y: cy } : { x: e.clientX, y: e.clientY },
      move: { x: 0, y: 0 },
    };
    stick.style.left = press.at.x - home.width * 0.5 + 'px';
    stick.style.top = press.at.y - home.height * 0.5 + 'px';
    stick.classList.add('active');
    arena.setPointerCapture(e.pointerId);
    drag(e);
  };
  arena.onpointermove = drag;
  arena.onpointerup =
    arena.onpointercancel =
    arena.onlostpointercapture =
      (e) => {
        const { s, b } = active();
        if (press?.id !== e.pointerId) return;
        if (press.tap && e.type === 'pointerup' && s.quest) {
          const hit = markers(s).find((pin) => {
            const p = b.locate(pin);
            return Math.abs(p.x - e.clientX) < 46 && p.y - e.clientY < 125 && p.y - e.clientY > -21;
          });
          if (hit && !hit.lit) s.quest.selected = hit.index;
          send(s, hit ?? b.pick(e.clientX, e.clientY));
          used = true;
        }
        clear();
      };

  ui.key = (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'Space') rush = true;
    if (e.code === 'KeyE') shout = true;
    if (e.code === 'KeyM' && active().s.quest) {
      objective();
      return;
    }
    down.add(e.code);
    if (e.code.startsWith('Arrow') || ['KeyA', 'KeyS', 'KeyD', 'KeyW'].includes(e.code)) used = true;
  };
  window.addEventListener('keyup', (e) => down.delete(e.code));

  return {
    get used() {
      return used;
    },
    follow() {
      used = true;
    },
    clear,
    reset() {
      used = false;
      clear();
    },
    dash() {
      rush = true;
    },
    call() {
      shout = true;
    },
    input() {
      const input = { ...vector(), dash: rush, call: shout };
      rush = shout = false;
      return input;
    },
  };
}

const steps = [clips.step3, clips.step1, clips.step4, clips.step2];
const strikes = [clips.iron1, clips.iron2, clips.iron3];
export function foley(a: Stage['sound'], s: Run, travel: number) {
  // Two contacts for each 95-unit run cycle used by the character animation.
  if (!s.dash && Math.floor(s.hero.travel / 47.5) > Math.floor(travel / 47.5))
    a.sample(steps, 0.126, { gap: 0.115, jitter: 0.095, rate: 1.12 });
  for (const cue of new Set(s.events)) {
    switch (cue) {
      case 'goal':
        a.accent();
        a.chime(1.5, 0.3);
        a.chime(2, 0.25, 0.116);
        break;
      case 'seal':
        a.sample(clips.coin, 0.23);
        a.flourish();
        break;
      case 'cut':
        a.sample(clips.swing, 0.191, { pan: s.hero.face * 0.18, jitter: 0.12, gap: 0.092 });
        a.sample(strikes, 0.147, { pan: s.hero.face * 0.18, wait: 0.061, jitter: 0.151, gap: 0.136 });
        break;
      case 'hit':
        a.accent();
        a.sample(clips.thump, 0.326, { rate: 0.82, jitter: 0.07, gap: 0.168 });
        break;
      case 'dash':
        a.sample(clips.cloth, 0.35, { rate: 1.05, pan: 0.32 * Math.cos(s.dashAngle) });
        break;
      case 'wave':
        a.sample(clips.skin, 0.34, { gap: 0.48 });
        break;
      case 'call':
        a.accent();
        a.sample(clips.roll, 0.37, { rate: 1.29 });
        a.chime(1.5, 0.21, 0.21);
        break;
      case 'boss':
        a.accent();
        a.sample(clips.bell, 0.43, { rate: 0.68, gap: 0.55 });
        break;
      case 'loot':
        a.sample(clips.silver, 0.102, { rate: [1, 1.12, 1.334, 1.498][s.xp % 4], gap: 0.132 });
        break;
      case 'heart':
        a.chime(1.333, 0.167);
        a.chime(2, 0.145, 0.09);
        break;
      case 'hawk':
        a.sample(clips.hawk, 0.137, { pan: 0.3, jitter: 0.117, gap: 0.8 });
        break;
      case 'thunder':
        a.sample(clips.rumble, 0.36, { jitter: 0.093, gap: 0.32 });
        break;
    }
  }
  s.events.length = 0;
}
