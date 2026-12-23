import { Raycaster, Vector2, Mesh, Object3D } from 'three';
import { el, icon, t, tip, notify, reduced, openDesk, read, write } from '../../pc/core/desk.ts';
import { logical, legend } from '../../pc/core/keys.ts';
import { sign } from '../../mobile/katun/graphics.ts';
import { landName, resource } from '../../mobile/katun/panels.ts';
import { field } from '../../mobile/katun/household.ts';
import { board, wild, wilds, spot, type Kind, type Point, type Harvest } from '../../v6/src/year.ts';
import { fits, suggest, type Estate } from '../../pc/katun/estate.ts';
import type { Ink } from './ink.ts';
import { mount, wantsWalk } from './stage.ts';
import { estateLand, landscape, point, X, Z } from './land.ts';
import { Brush, clamp, disposeTree, group } from './geometry.ts';
import { makePlot } from './buildings.ts';
import { Footsteps } from './music.ts';
import { Eyes } from './camera.ts';
import { gap } from './path.ts';
import { Fields, Flock, birds, Weather, type Plot } from './world.ts';
import { Bells } from './bells.ts';
import { walkLabel, tray, help } from './tools.ts';

type Hooks = {
  pick: (index: number) => void;
  empty: (p: Point) => void;
  drop: (k: Kind, p: Point, from: number) => void;
  cancel: () => void;
};
export type Order = { k: Kind; from: number };
type Touch = {
  x: number;
  y: number;
  sx: number;
  sy: number;
  pan: boolean;
  drag: boolean;
  plot: number;
  relocating?: boolean;
};
const narrow = () => matchMedia('(max-width: 860px), (max-height: 505px), (max-aspect-ratio: 1/1)').matches;
const touchMode = () => matchMedia('(pointer: coarse)').matches;
const at = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
const movement = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyQ',
  'KeyE',
  'ShiftLeft',
  'ShiftRight',
]);
export class HomesteadView {
  // The farm clock can be paused while the player explores. Synchronize
  // inventory, audio and the current save on the same frame as a rescue.
  static afterRescue?: (estate: Estate) => void;
  select = -1;
  placing: Order | null = null;
  private main: HTMLElement;
  private s: Estate;
  private eyes: Eyes;
  private ink: Ink;
  private fields: Fields;
  private players: Flock;
  private bells: Bells;
  private weather: Weather;
  private birds: (time: number) => void;
  private hooks: Hooks;
  private signal: AbortSignal;
  private stage: HTMLElement;
  private markers = new Map<number, HTMLButtonElement>();
  private ray = new Raycaster();
  private cursor = new Vector2();
  private mouse: Point | null = null;
  private hover = -1;
  private near = -1;
  private steps = new Footsteps();
  private ghost: Object3D | null = null;
  private positive?: Mesh;
  private negative?: Mesh;
  private clean = false;
  private w = 1;
  private h = 1;
  private stamp = 0;
  private age = 0;
  private refresh = 0;
  private tutorial = 0;
  private mobile = false;
  private moving = false;
  private foldOpen = false;
  private touched = false;
  private distance = '';
  private aim: HTMLElement;
  private keyboard = new Map<string, string>();
  constructor(parent: HTMLElement, s: Estate, hooks: Hooks) {
    this.s = s;
    this.main = parent;
    this.hooks = hooks;
    parent.innerHTML = tray();
    this.stage = el('.k-plane', parent);
    this.aim = el('.k-cue', parent);
    const { ink, signal } = mount(el('.k-gl', parent), false);
    this.ink = ink;
    this.signal = signal;
    ink.canvas.setAttribute('aria-label', t('Imanje u tri dimenzije', '3D farm'));
    const l = estateLand(s);
    this.eyes = new Eyes(ink.camera, l);
    landscape(ink, l);
    ink.climate(s.climate, true);
    this.fields = new Fields(ink, this.eyes, s);
    this.eyes.person.teleport({ x: -5.34, z: 11.31 }, l, this.eyes.hits);
    this.players = new Flock(ink, this.eyes, s);
    this.birds = birds(ink);
    this.weather = new Weather(ink);
    this.bells = new Bells(ink, this.eyes, s, el('.k-bells', parent));
    this.bind();
    this.sync();
    this.resize();
    this.walk(wantsWalk());
    this.paint();
  }
  private sync() {
    const s = this.s;
    this.markers.clear();
    const layer = el('.k-fields', this.main);
    layer.replaceChildren();
    for (const [i, p] of this.fields.plots) {
      const k = p.k,
        available = wild(k);
      const info = landName(k) + (wild(k) ? ' · ' + resource(wilds[k].good) + ' +' + wilds[k].n : '');
      layer.insertAdjacentHTML(
        'beforeend',
        `<button type="button" class="k-plot ${available ? 'wild' : 'built'}" data-plot="${i}" aria-label="${landName(k)}"${tip(info)}>
       <span>${wild(k) ? sign(wilds[k].good) : icon('check')}<small></small></span>
     </button>`,
      );
      const marker = layer.lastElementChild as HTMLButtonElement;
      marker.querySelector('span')!.hidden = !available;
      marker.disabled = !board(s)[i];
      this.markers.set(i, marker);
    }
  }
  resize() {
    const { main, ink, eyes } = this;
    this.w = main.clientWidth;
    this.h = main.clientHeight;
    if (!(this.w && this.h)) return;
    this.mobile = narrow();
    this.drawer(this.foldOpen);
    ink.fit(this.w, this.h);
    eyes.resize();
    if (this.fields.reconcile()) this.sync();
    this.refresh = 0;
    eyes.update(0, true);
    this.project();
  }
  private drawer(value: boolean) {
    const world = this.main.parentElement!;
    this.foldOpen = value && this.mobile && !this.clean;
    world.classList.toggle('k-expanded', this.foldOpen);
    const toggle = el('.k-fold', this.main);
    toggle.setAttribute('aria-expanded', String(this.foldOpen));
    el('span', toggle).textContent = this.foldOpen ? t('Zatvori', 'Close') : t('Imanje', 'Estate');
  }
  private tour() {
    const walk = this.eyes.walking,
      tipBox = el('.k-tour', this.main);
    const id = 'katun.3d.intro.' + Number(walk);
    const seen = read(id, false);
    tipBox.hidden = seen || this.clean || !!this.placing;
    this.tutorial = seen ? 0 : 8.9;
    if (seen) return;
    const text = walk
      ? touchMode()
        ? t('Povuci za pogled · Dodirni tlo za šetnju', 'Drag to look · Tap the ground to walk')
        : t(
            'WASD za šetnju · Povuci za pogled · Shift za trčanje',
            'WASD to walk · Drag to look · Shift to run',
          )
      : touchMode()
        ? t(
            'Dodirni šumu · Povuci za okret · Primakni prste za zum',
            'Tap a forest · Drag to orbit · Pinch to zoom',
          )
        : t('Povuci za okret · Točkić za zum · V za šetnju', 'Drag to orbit · Scroll to zoom · V to walk');
    el('span', tipBox).textContent = legend(text);
    el('button', tipBox).onclick = () => {
      tipBox.hidden = true;
      write(id, true);
    };
  }
  private walk(value: boolean) {
    if (value && this.placing) this.hooks.cancel();
    this.eyes.toggle(value);
    this.hover = -1;
    this.near = -1;
    this.main.classList.toggle('walking', value);
    this.main.dataset.mode = value ? 'walk' : 'farm';
    const toggle = el('.k-switch', this.main);
    toggle.innerHTML = walkLabel(value);
    toggle.setAttribute('aria-pressed', String(value));
    this.drawer(false);
    this.distance = '';
    this.tour();
    this.eyes.update(0, true);
    this.project();
  }
  hide(value: boolean) {
    this.clean = value;
    this.hover = -1;
    this.resize();
  }
  zoom(mult: number) {
    if (!mult) {
      this.eyes.fit();
      if (this.eyes.walking) this.walk(false);
    } else this.eyes.dolly(mult);
  }
  pan(dx: number, dy: number) {
    this.eyes.move((-dx * this.eyes.scale) / this.h, (-dy * this.eyes.scale) / this.h);
  }
  locate(index: number) {
    const p = this.fields.plots.get(index);
    if (!p) return;
    if (this.eyes.walking) this.walk(false);
    this.select = index;
    if (wild(p.k) && this.position(p).visible) return;
    this.eyes.x = p.x;
    this.eyes.z = p.z;
    this.eyes.zoom = clamp(this.eyes.zoom, 1.73, 3.5);
  }
  nearest(k: Kind, from: number) {
    return suggest(this.s, k, point(this.eyes.x, this.eyes.z), from);
  }
  order(plan: Order | null) {
    const e = this.eyes;
    this.placing = plan;
    this.main.classList.toggle('placing', !!plan);
    this.aim.hidden = !plan;
    if (this.ghost) {
      disposeTree(this.ghost);
      this.ghost.removeFromParent();
      this.ghost = null;
    }
    if (!plan) return;
    if (e.walking) this.walk(false);
    this.drawer(false);
    this.endGuide();
    const ghost = (this.ghost = group(this.ink.actors));
    const { b } = makePlot(estateLand(this.s), spot(plan.k));
    b.mesh(ghost, this.ink.mat.stone);
    const ring = (col: number) => {
      const b = new Brush();
      b.join(b.ring(0.024, 2.77, 2.367, 0, 0, 0, 30), b.ring(0.045, 3.025, 2.631, 0, 0, 0, 30), col);
      for (let i = 0; i < 4; i++) {
        const x = i < 2 ? 2.29 : -2.29,
          z = i % 2 ? 1.993 : -1.993;
        b.rod([x, -0.21, z], [x, 0.816, z], 0.068, 0.068, col);
      }
      return b.mesh(ghost, this.ink.mat.flat);
    };
    this.positive = ring(0xbafa6e);
    this.negative = ring(0xf8471b);
    this.mouse = this.nearest(plan.k, plan.from);
    this.aim.innerHTML = `<b>${landName(plan.k)}</b><span>${t('Izaberi čistinu', 'Pick a clearing')}</span>
   ${this.mobile ? `<button data-pc="suggest" class="p-btn small">${t('Smjesti', 'Auto place')}</button><button type="button" class="cancel3">${icon('close')}</button>` : '<kbd>Esc</kbd>'}`;
    const close = this.aim.querySelector<HTMLButtonElement>('.cancel3');
    if (close) close.onclick = this.hooks.cancel;
    this.preview();
  }
  private preview() {
    const { ghost, placing, mouse, eyes } = this;
    if (!ghost || !placing) return;
    ghost.visible = !!mouse;
    if (!mouse) return;
    const valid = fits(this.s, placing.k, mouse, placing.from);
    this.positive!.visible = valid;
    this.negative!.visible = !valid;
    this.aim.classList.toggle('invalid', !valid);
    const x = X(mouse),
      z = Z(mouse);
    ghost.position.set(x, eyes.l.y(x, z) + 0.136, z);
  }
  private endGuide() {
    const node = el('.k-tour', this.main);
    if (!node.hidden) {
      node.hidden = true;
      write('katun.3d.intro.' + Number(this.eyes.walking), true);
    }
    this.tutorial = 0;
  }
  float(event: Harvest) {
    if (event.i < 0 || this.clean) return;
    const q = this.fields.plots.get(event.i);
    if (!q) return;
    this.fields.burst(event.i);
    const node = document.createElement('span');
    node.innerHTML =
      (event.value ? '+' + event.value : '') +
      (['sheep', 'done', 'fire'].includes(event.good) ? icon('check') : sign(event.good as 'wood'));
    const p = this.position(q);
    node.style.left = clamp(p.x, 44, this.w - 44) + 'px';
    node.style.top = clamp(p.y, 95, this.h - 26) + 'px';
    el('.k-bursts', this.main).append(node);
    setTimeout(() => node.remove(), 1280);
  }
  private position(q: Plot) {
    return this.eyes.project(q.x, q.y + q.h + 0.15, q.z, this.w, this.h);
  }
  private project() {
    const e = this.eyes,
      walk = e.walking;
    const text = walk ? t('Mapa', 'Map') : Math.round(e.zoom * 100) + '%';
    if (text !== this.distance) {
      el('[data-pc=fit]', this.main).textContent = this.distance = text;
    }
    if (this.clean) return;
    const s = this.s,
      stock = board(s);
    let next = -1,
      dist = 5.17;
    for (const [i, b] of this.markers) {
      const q = this.fields.plots.get(i)!,
        cell = stock[i];
      if (!cell) continue;
      if (walk) {
        const d = gap(e.person, q);
        if (d < dist) {
          next = i;
          dist = d;
        }
        b.hidden = true;
        continue;
      }
      const p = this.position(q);
      b.hidden = !p.visible;
      if (b.hidden) continue;
      const f = this.eyes.project(q.x, q.y, q.z, this.w, this.h);
      const width = clamp((this.h * 5.33) / e.scale, 28, 133);
      const top = clamp(p.y, 24, this.h - 14);
      b.style.width = width + 'px';
      b.style.height = clamp(f.y - top + width * 0.332, 25, 205) + 'px';
      b.style.left = p.x + 'px';
      b.style.top = top + 'px';
      const span = b.firstElementChild as HTMLElement;
      const active = !!cell.build,
        ripe = field(s, i)?.age >= 1;
      const can = wild(q.k);
      const winter = s.season === 3 && (q.k === 'pasture' || q.k === 'grass');
      const wait = (can && q.k !== 'pasture' && cell.wait > 0 ? cell.wait : 0) || cell.build;
      span.hidden = (!can && !ripe && !active) || winter;
      b.classList.toggle('waiting', !!wait);
      b.classList.toggle('ripe', !!ripe);
      b.classList.toggle('selected', this.select === i || this.hover === i);
      const clock = span.lastElementChild!,
        caption = wait ? String(Math.ceil(wait)) : '';
      if (clock.textContent !== caption) clock.textContent = caption;
    }
    const near = el<HTMLButtonElement>('.k-near', this.main);
    near.hidden = !walk || next < 0;
    if (next !== this.near) {
      this.near = next;
      if (next >= 0) {
        const k = stock[next]!.kind;
        near.innerHTML =
          (wild(k) ? sign(wilds[k].good) : icon('next')) + landName(k) + (touchMode() ? '' : ' <kbd>R</kbd>');
      }
    }
  }
  private selectPlot(i: number) {
    const item = board(this.s)[i];
    if (!item) return;
    this.endGuide();
    if (this.mobile && wild(item.kind) && item.wait > 0) {
      notify(landName(item.kind) + ' · ' + t('Obnova za ', 'Recovers in ') + Math.ceil(item.wait) + ' s');
      return;
    }
    const inspect =
      !wild(item.kind) || item.wait > 0 || (this.s.season === 3 && ['pasture', 'grass'].includes(item.kind));
    this.hooks.pick(i);
    this.drawer(inspect);
  }
  private uv(x: number, y: number) {
    const r = this.stage.getBoundingClientRect();
    return [(x - r.left) / r.width, (y - r.top) / r.height] as const;
  }
  private floor(x: number, y: number) {
    return this.eyes.ground(...this.uv(x, y));
  }
  private plot(x: number, y: number) {
    const [u, v] = this.uv(x, y);
    this.cursor.set(u * 2 - 1, 1 - v * 2);
    this.ray.setFromCamera(this.cursor, this.ink.camera);
    let closest = Infinity,
      id = -1;
    for (const [i, p] of this.fields.plots) {
      const hit = this.ray.intersectObject(p.body, false)[0];
      if (hit && hit.distance < closest) {
        closest = hit.distance;
        id = i;
      }
    }
    return id;
  }
  private tap(x: number, y: number, id: number) {
    if (this.clean) {
      el('[data-pc=hide]', this.main).click();
      return;
    }
    if (this.foldOpen) {
      this.drawer(false);
      return;
    }
    const q = this.floor(x, y);
    if (this.placing) {
      if (q) this.hooks.drop(this.placing.k, point(q.x, q.z), this.placing.from);
      return;
    }
    const i = id < 0 ? this.plot(x, y) : id;
    if (i >= 0) {
      this.selectPlot(i);
    } else if (q) {
      if (this.eyes.walking) this.eyes.person.go(q, this.eyes.hits);
      else {
        this.endGuide();
        this.hooks.empty(point(q.x, q.z));
        this.drawer(true);
      }
    }
  }
  private bind() {
    const e = this.eyes,
      main = this.main,
      stage = this.stage,
      { signal } = this;
    const pointers = new Map<number, Touch>();
    const zoom = el('.k-zoom', main);
    el('.k-switch', zoom).onclick = () => this.walk(!e.walking);
    el('.k-help3', zoom).onclick = () => {
      e.release();
      help();
    };
    el('.k-near', main).onclick = () => this.selectPlot(this.near);
    el('.k-leap', main).onclick = () => e.person.jump();
    el('.k-fold', main).onclick = () => this.drawer(!this.foldOpen);
    const stop = () => {
      pointers.clear();
      this.moving = false;
      e.release();
      this.keyboard.clear();
      stage.classList.remove('moving');
    };
    window.addEventListener('blur', stop, { signal });
    document.addEventListener('visibilitychange', stop, { signal });
    const world = main.parentElement!;
    const onPanel = new MutationObserver(() => {
      if (openDesk()) stop();
    });
    onPanel.observe(el('#p-modal'), { attributes: true, attributeFilter: ['open'] });
    const size = new ResizeObserver(() => {
      if (this.w !== main.clientWidth || this.h !== main.clientHeight) this.resize();
    });
    size.observe(main);
    signal.addEventListener('abort', () => {
      size.disconnect();
      onPanel.disconnect();
      stop();
    });
    document.addEventListener(
      'click',
      (ev) => {
        const b = (ev.target as Element).closest<HTMLButtonElement>('button[data-pc]');
        if (!b || !b.isConnected || !world.contains(b) || !this.mobile) return;
        const cmd = b.dataset.pc!;
        if (['build', 'tasks', 'craft'].includes(cmd) && !this.placing) this.drawer(true);
        if (this.placing || openDesk()) this.drawer(false);
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      (ev) => {
        if (openDesk() || ev.metaKey || ev.ctrlKey || ev.altKey || ev.target instanceof HTMLInputElement)
          return;
        const k = logical(ev.code);
        if (movement.has(k)) {
          e.keys.add(k);
          this.keyboard.set(ev.code, k);
        } else if (k === 'KeyV') {
          if (!ev.repeat) this.walk(!e.walking);
        } else if (k === 'KeyJ' && e.walking) {
          if (!ev.repeat) e.person.jump();
        } else if (k === 'KeyR' && e.walking && !this.clean && this.near >= 0) {
          if (!ev.repeat) this.selectPlot(this.near);
        } else if (k === 'Slash') {
          if (!ev.repeat) help();
        } else if (k === 'Escape' && this.foldOpen) {
          this.drawer(false);
        } else return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
      },
      { signal, capture: true },
    );
    window.addEventListener(
      'keyup',
      (ev) => {
        e.keys.delete(this.keyboard.get(ev.code) ?? logical(ev.code));
      },
      { signal, capture: true },
    );
    main.addEventListener(
      'wheel',
      (ev) => {
        if ((ev.target as Element).closest('.k-zoom')) return;
        ev.preventDefault();
        this.zoom(Math.exp(-clamp(ev.deltaY * (ev.deltaMode ? 14 : 1), -151, 151) * 0.00185));
      },
      { signal, passive: false },
    );
    stage.oncontextmenu = (ev) => ev.preventDefault();
    stage.onpointerdown = (ev) => {
      const marker = (ev.target as HTMLElement).closest<HTMLElement>('[data-plot]')?.dataset.plot;
      if (pointers.size >= 2) return;
      const p = at(ev);
      pointers.set(ev.pointerId, {
        ...p,
        sx: p.x,
        sy: p.y,
        pan: ev.button === 1 || ev.button === 2 || ev.shiftKey,
        drag: false,
        plot: marker === undefined ? -1 : +marker,
      });
      if (pointers.size > 1) for (const q of pointers.values()) q.drag = true;
      stage.setPointerCapture(ev.pointerId);
      this.touched = ev.pointerType === 'touch';
    };
    stage.onpointermove = (ev) => {
      const q = pointers.get(ev.pointerId),
        p = at(ev);
      if (!q) {
        if (!this.touched) {
          if (this.placing) {
            const v = this.floor(p.x, p.y);
            this.mouse = v ? point(v.x, v.z) : null;
            this.preview();
          } else if (!e.walking) {
            const m = (ev.target as Element).closest<HTMLElement>('[data-plot]');
            this.hover = m ? Number(m.dataset.plot) : -1;
          }
        }
        return;
      }
      const dx = p.x - q.x,
        dy = p.y - q.y;
      if (!q.drag && Math.hypot(p.x - q.sx, p.y - q.sy) > (this.touched ? 10 : 5)) {
        q.drag = true;
        const item = board(this.s)[q.plot];
        if (
          !q.pan &&
          item &&
          !wild(item.kind) &&
          !item.build &&
          !e.walking &&
          !this.clean &&
          !this.placing &&
          pointers.size === 1
        ) {
          q.relocating = true;
          this.order({ k: item.kind, from: q.plot });
        }
      }
      if (q.drag) {
        this.moving = true;
        stage.classList.add('moving');
        const other = [...pointers.values()].find((a) => a !== q);
        if (other) {
          const before = Math.hypot(q.x - other.x, q.y - other.y),
            after = Math.hypot(p.x - other.x, p.y - other.y);
          if (before > 14 && after > 14) this.zoom(after / before);
          if (!e.walking) this.pan(dx * 0.53, dy * 0.53);
        } else if (q.relocating) {
          const at = this.floor(p.x, p.y);
          this.mouse = at ? point(at.x, at.z) : null;
          this.preview();
        } else if (q.pan && !e.walking) this.pan(dx, dy);
        else e.rotate(dx, dy);
      }
      q.x = p.x;
      q.y = p.y;
    };
    const finish = (ev: PointerEvent, doTap: boolean) => {
      const q = pointers.get(ev.pointerId);
      if (!q) return;
      pointers.delete(ev.pointerId);
      if (!pointers.size) {
        this.moving = false;
        stage.classList.remove('moving');
      }
      if (q.relocating && this.placing && pointers.size === 0) {
        if (!doTap) this.hooks.cancel();
        else this.tap(ev.clientX, ev.clientY, -1);
        return;
      }
      if (q.drag || !doTap) return;
      if (q.pan) {
        if (this.placing) this.hooks.cancel();
      } else this.tap(ev.clientX, ev.clientY, q.plot);
    };
    stage.onpointerup = (ev) => finish(ev, true);
    stage.onpointercancel = (ev) => finish(ev, false);
    stage.onlostpointercapture = (ev) => finish(ev, false);
    stage.onpointerleave = () => {
      this.hover = -1;
      this.touched = false;
    };
    stage.onclick = (ev) => {
      const id = (ev.target as Element).closest<HTMLElement>('[data-plot]')?.dataset.plot;
      if (ev.detail === 0 && id !== undefined && !this.placing && !this.clean) this.selectPlot(+id);
    };
    const stick = el('.k-stick', main),
      knob = el('i', stick);
    const reset = () => {
      e.stick.x = e.stick.z = 0;
      e.speed = false;
      knob.style.transform = 'none';
    };
    const pull = (ev: PointerEvent) => {
      const r = stick.getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width) * 2 - 1,
        z = ((ev.clientY - r.top) / r.height) * 2 - 1;
      const k = Math.max(1, Math.hypot(x, z));
      e.stick.x = x / k;
      e.stick.z = z / k;
      e.speed = k > 1.1;
      knob.style.transform = `translate(${(x / k) * 59}%,${(z / k) * 59}%)`;
    };
    stick.onpointerdown = (ev) => {
      stick.setPointerCapture(ev.pointerId);
      pull(ev);
    };
    stick.onpointermove = (ev) => {
      if (stick.hasPointerCapture(ev.pointerId)) pull(ev);
    };
    stick.onlostpointercapture = reset;
    stick.onpointerup = reset;
    stick.onpointercancel = reset;
  }
  paint() {
    const now = performance.now();
    const dt = this.stamp ? Math.min(0.097, (now - this.stamp) / 1e3) : 1 / 60;
    this.stamp = now;
    this.age += dt;
    if (this.tutorial > 0 && (this.tutorial -= dt) <= 0) this.endGuide();
    if (this.age >= this.refresh) {
      this.refresh = this.age + 0.22;
      if (this.fields.reconcile()) this.sync();
    }
    const calm = reduced(),
      s = this.s,
      tick = calm ? 0 : s.time;
    this.eyes.update(dt);
    this.players.update(s.time, dt, this.age);
    if (this.eyes.walking) this.steps.play(this.eyes.person, this.age, s.climate);
    this.fields.update(
      tick,
      dt,
      this.clean ? -1 : this.hover >= 0 && !this.moving ? this.hover : this.select,
      calm,
    );
    const before = s.events.length;
    this.bells.update(this.age, dt);
    if (s.events.length > before) HomesteadView.afterRescue?.(s);
    this.birds(tick);
    this.weather.update(this.eyes, tick, s.climate);
    this.ink.climate(s.climate);
    this.ink.draw(tick, this.eyes.walking ? 0 : this.eyes.distance);
    this.project();
  }
}
