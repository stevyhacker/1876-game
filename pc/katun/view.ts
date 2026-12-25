import { button, el, t, icon, reduced, tip, fmt } from '../core/desk.ts';

import { sign, Valley, village } from '../../mobile/katun/graphics.ts';
import { landName, resource } from '../../mobile/katun/panels.ts';
import { field } from '../../mobile/katun/household.ts';
import { board, siteAt, wild, wilds, spot, type Kind, type Point, type Harvest } from '../../v6/src/year.ts';
import { plate } from '../../v6/src/models.ts';
import { fits, suggest, type Estate } from './estate.ts';
import { clamp, mod } from '../../src/math.ts';
import { oval } from '../../src/art/land.ts';
import { box, ink, stroke, path } from '../../v2/src/stone.ts';

type Hooks = {
  pick: (index: number) => void;
  empty: (p: Point) => void;
  drop: (k: Kind, p: Point, from: number) => void;
  cancel: () => void;
};
export type Order = { k: Kind; from: number };
export class HomesteadView {
  private main: HTMLElement;
  private stage: HTMLElement;
  private canvas: HTMLCanvasElement;
  private hints: HTMLElement;
  private f!: Valley;
  private hooks: Hooks;
  private s: Estate;
  private factor = 1;
  private x = 0;
  private y = 0;
  private hover = -1;
  private mouse: Point | null = null;
  private raft: HTMLCanvasElement | null = null;
  private last = '';
  private stamp = 0;
  private clean = false;
  select = -1;
  placing: Order | null = null;
  constructor(parent: HTMLElement, s: Estate, hooks: Hooks) {
    this.main = parent;
    this.s = s;
    this.hooks = hooks;
    parent.innerHTML = `<div class="k-plane"><canvas id="k-world"></canvas><div class="k-fields"></div><div class="k-bursts"></div></div>
    <div class="k-zoom">${button('out', '−', 'small') + button('fit', '100%', 'small', t('Cijelo imanje', 'Entire farm') + ' · 0') + button('in', '+', 'small') + button('hide', icon('fullscreen'), 'small', t('Sakrij trake', 'Hide interface') + ' · H')}</div><div class="k-cue" hidden></div>`;
    this.stage = el('.k-plane', parent);
    this.canvas = el('#k-world', parent);
    this.hints = el('.k-fields', parent);
    this.bind();
    this.resize();
  }
  resize() {
    const w = this.main.clientWidth,
      h = this.main.clientHeight;
    if (!w || !h) return;
    this.f = new Valley(this.canvas, w, h, this.s, {
      top: 0,
      left: 0,
      bottom: Math.min(52, h * 0.074),
      right: 0,
    });
    this.shift();
    this.hints.innerHTML = board(this.s)
      .map((cell, i) => {
        if (!cell) return '';
        const k = cell.kind,
          q = this.f.sites[i],
          a = wild(k);
        const size = Math.max(this.f.scale * 118, 38);
        const text = landName(k) + (a ? ' · ' + resource(wilds[k].good) + ' +' + wilds[k].n : '');
        return `<button type="button" class="k-plot ${a ? 'wild' : ''}" data-plot="${i}" aria-label="${landName(k)}"${tip(text)} style="left:${q.x}px;top:${q.y}px;width:${size}px;height:${size * 0.88}px">
        <span>${a ? sign(wilds[k].good) : icon('check')}<small></small></span>
        </button>`;
      })
      .join('');
    this.last = '';
    this.paint(true);
  }
  private from(e: MouseEvent) {
    const f = this.f,
      r = this.stage.getBoundingClientRect(),
      x = (e.clientX - r.left) / this.factor,
      y = (e.clientY - r.top) / this.factor;
    return {
      x: Math.round((((x - f.left) / f.span - 0.042) * 1000) / 0.856),
      y: Math.round((((y - f.top) / (f.floor - f.top) - 0.009) * 640) / 0.98),
    };
  }
  private bind() {
    const main = this.main,
      target = this.stage;
    let drag:
      | { index: number; id: number; x: number; y: number; startX: number; startY: number; moving: boolean }
      | undefined;
    main.onwheel = (e) => {
      if ((e.target as Element).closest('.k-zoom')) return;
      e.preventDefault();
      const r = main.getBoundingClientRect();
      this.zoom(e.deltaY < 0 ? 1.16 : 1 / 1.16, e.clientX - r.left, e.clientY - r.top);
    };
    main.oncontextmenu = (e) => {
      e.preventDefault();
      drag = undefined;
      this.hooks.cancel();
    };
    target.onpointerdown = (e) => {
      if (e.button === 2 || drag) return;
      const index = (e.target as Element).closest<HTMLElement>('[data-plot]')?.dataset.plot;
      drag = {
        id: e.pointerId,
        index: e.button === 1 ? -2 : index === undefined ? -1 : +index,
        x: e.clientX,
        y: e.clientY,
        startX: this.x,
        startY: this.y,
        moving: false,
      };
      e.preventDefault();
      target.setPointerCapture(e.pointerId);
    };
    target.onpointermove = (e) => {
      const node = (e.target as Element).closest<HTMLElement>('[data-plot]');
      this.hover = node ? Number(node.dataset.plot) : -1;
      this.mouse = this.from(e);
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6 && !drag.moving) {
        drag.moving = true;
        const picked = board(this.s)[drag.index];
        if (!this.clean && picked && !wild(picked.kind) && !picked.build && !this.placing)
          this.order({ k: picked.kind, from: drag.index });
      }
      if (drag.moving && (!this.placing || drag.index === -2)) {
        this.x = drag.startX + dx;
        this.y = drag.startY + dy;
        this.shift();
        target.classList.add('moving');
      }
    };
    target.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const { index, moving } = drag;
      drag = undefined;
      target.classList.remove('moving');
      if (index === -2) return;
      const p = this.from(e);
      if (this.clean) return;
      if (this.placing) this.hooks.drop(this.placing.k, p, this.placing.from);
      else if (!moving && index >= 0) this.hooks.pick(index);
      else if (!moving) this.hooks.empty(p);
    };
    target.onpointercancel = () => {
      drag = undefined;
      target.classList.remove('moving');
    };
    target.onpointerleave = () => {
      this.hover = -1;
      this.mouse = null;
    };
    target.onclick = (e) => {
      const node = (e.target as Element).closest<HTMLElement>('[data-plot]');
      if (e.detail === 0 && node && !this.placing && !this.clean) this.hooks.pick(Number(node.dataset.plot));
    };
  }
  private shift() {
    this.x = clamp(this.x, this.main.clientWidth * (1 - this.factor), 0);
    this.y = clamp(this.y, this.main.clientHeight * (1 - this.factor), 0);
    this.stage.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.factor})`;
    el('[data-pc=fit]', this.main).textContent = Math.round(this.factor * 100) + '%';
  }
  zoom(mult: number, a = this.main.clientWidth / 2, b = this.main.clientHeight / 2) {
    const prev = this.factor;
    this.factor = clamp(prev * mult, 1, 2.65);
    this.x = a - ((a - this.x) * this.factor) / prev;
    this.y = b - ((b - this.y) * this.factor) / prev;
    this.shift();
  }
  pan(dx: number, dy: number) {
    this.x += dx;
    this.y += dy;
    this.shift();
  }
  locate(index: number) {
    const q = this.f.sites[index];
    if (!q) return;
    this.x = this.main.clientWidth / 2 - q.x * this.factor;
    this.y = this.main.clientHeight / 2 - q.y * this.factor;
    this.shift();
    this.select = index;
  }
  hide(value: boolean) {
    this.clean = value;
    this.hover = -1;
    this.resize();
  }
  nearest(k: Kind, from = -1) {
    const f = this.f;
    const x = clamp(
      (((this.main.clientWidth / 2 - this.x) / this.factor / f.span - 0.042) * 1000) / 0.856,
      62,
      935,
    );
    const y = clamp(
      ((((this.main.clientHeight / 2 - this.y) / this.factor - f.top) / (f.floor - f.top) - 0.009) * 640) /
        0.98,
      88,
      585,
    );
    return suggest(this.s, k, { x, y }, from);
  }
  order(plan: Order | null) {
    const msg = el('.k-cue', this.main);
    this.placing = plan;
    this.raft = null;
    this.main.classList.toggle('placing', !!plan);
    msg.hidden = !plan;
    if (!plan) return;
    msg.innerHTML = `<b>${landName(plan.k)}</b>  ·  ${t('Klikni na čistinu', 'Click a clearing')}    <kbd>Esc</kbd>`;
    const raft = (this.raft = document.createElement('canvas'));
    raft.width = 190;
    raft.height = 186;
    const c = raft.getContext('2d')!;
    c.translate(95, 140);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    plate(c, this.f.p, spot(plan.k), this.s.season === 3);
    const p = this.nearest(plan.k, plan.from);
    if (p) this.mouse = p;
  }
  private ghost() {
    if (!this.placing || !this.mouse || !this.raft) return;
    const { k, from } = this.placing,
      valid = fits(this.s, k, this.mouse, from);
    const { x, y } = this.f.map(this.mouse),
      u = this.f.scale,
      c = this.f.c;
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    c.fillStyle = valid ? '#12c28377' : '#d6382877';
    c.beginPath();
    c.ellipse(0, 0, 76, 41, 0, 0, Math.PI * 2);
    c.fill();
    c.setLineDash([9, 4]);
    c.strokeStyle = valid ? '#edffac' : '#ffe0b4';
    c.lineWidth = 3.6;
    c.stroke();
    c.globalAlpha = valid ? 0.84 : 0.57;
    c.drawImage(this.raft, -95, -140);
    c.restore();
  }
  float(e: Harvest) {
    // A player can harvest during tactical pause, when simulation time is frozen.
    this.stamp = -Infinity;
    if (e.i < 0 || this.clean) return;
    const q = this.f.sites[e.i];
    if (!q) return;
    const node = document.createElement('span');
    node.innerHTML =
      (e.value ? '+' + e.value : '') +
      (['sheep', 'done', 'fire'].includes(e.good) ? icon('check') : sign(e.good as 'wood'));
    node.style.left = q.x + 'px';
    node.style.top = q.y + 'px';
    el('.k-bursts', this.main).append(node);
    window.setTimeout(() => node.remove(), 1290);
  }
  private animateTown() {
    if (!this.s.families) return;
    const f = this.f,
      { c, scale: u } = f,
      t = this.s.time;
    const m = board(this.s);
    const houses = m.flatMap((q, i) =>
      q?.kind === (this.s.season === 1 ? 'hut' : 'home') && !q.build ? [i] : [],
    );
    const jobs = m.flatMap((q, i) =>
      q && ['sawmill', 'quarry', 'garden', 'dairy', 'haystack', 'forest'].includes(q.kind) ? [i] : [],
    );
    const colors = ['#b72d16', '#38608a', '#245946', '#cb7429'];
    if (!houses.length || !jobs.length) return;
    for (let i = 0; i < Math.min(this.s.families * 2, 18); i++) {
      const a = siteAt(this.s, houses[(1 + Math.floor(i / 2)) % houses.length]),
        b = siteAt(this.s, jobs[(i + this.s.year) % jobs.length]);
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      const v = mod((t * 53) / (length + 100) + i * 0.27, 2),
        q = clamp((1 - Math.abs(1 - v)) * 1.32 - 0.14);
      const p = f.map({
        x: a.x + (b.x - a.x) * q + Math.sin(i) * 25,
        y: a.y + (b.y - a.y) * q + 21 + 23 * Math.sin(q * Math.PI + i),
      });
      const cycle = Math.sin(t * 10 + i) * Number(q > 0 && q < 1);
      c.save();
      c.translate(p.x, p.y);
      c.scale(u * (a.x < b.x === v < 1 ? 1 : -1), u);
      oval(c, '#29221954', 0, 1, 13, 3.6);
      for (const side of [-1, 1])
        stroke(c, ink, 4, [side * 2, -15, side * (2 + 4 * cycle), -8, side * (3 + 8 * cycle), -1]);
      path(c, 'M-6 -28L5 -28L9 -12L-9 -12Z', colors[i % 4], ink, 2);
      box(c, '#ffca75', -7, -19, 14, 3);
      oval(c, ink, 0, -34, 8, 8);
      oval(c, '#efbe77', 2, -33, 6.4, 6.1);
      stroke(c, ink, 4, [-5, -26, 6 * cycle, -18]);
      path(c, 'M-8-34L-6-41L6-42L8-37Z', '#c9341b', ink, 2);
      if (v > 1) box(c, '#a87339', -14, -27, 8, 11);
      c.restore();
    }
  }
  paint(forced = false) {
    const s = this.s;
    village(this.f, s, this.clean ? -1 : this.hover === -1 ? this.select : this.hover, reduced());
    this.animateTown();
    this.ghost();
    if (!forced && s.time - this.stamp < 0.175 && this.last === s.climate) return;
    this.stamp = s.time;
    this.last = s.climate;
    for (const node of this.hints.querySelectorAll<HTMLElement>('.k-plot')) {
      const i = Number(node.dataset.plot),
        cell = board(s)[i];
      if (!cell) continue;
      const more = field(s, i);
      const unit = node.firstElementChild as HTMLElement;
      const ripe = more?.age >= 1;
      const wait = cell.wait > 0 && wild(cell.kind) && cell.kind !== 'pasture' && cell.wait;
      const winter = s.season === 3 && ['pasture', 'grass'].includes(cell.kind);
      unit.hidden = (!wild(cell.kind) && !ripe) || winter;
      node.classList.toggle('waiting', !!wait);
      node.classList.toggle('ripe', ripe);
      unit.querySelector('small')!.textContent = wait ? fmt(Math.ceil(wait)) : '';
    }
  }
}
