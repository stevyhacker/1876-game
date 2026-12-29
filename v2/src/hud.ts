import { brush, icon, tool } from '../../src/art/icons.ts';
import warrior from '../../src/art/warrior.svg?raw';
import { clamp } from '../../src/math.ts';
import { buildings, kinds, slowRates, stats } from './battle.ts';
import type { Order, Post } from './battle.ts';
import { training } from './classic.ts';
import type { Classic } from './classic.ts';
import { Board } from './board.ts';
import { ambushStyle } from './terrain.ts';
import type { Focus } from './board.ts';
import { medallion } from './fort.ts';
import { distance } from './field.ts';
import type { Point } from './field.ts';

const coin = `<svg class="coin" aria-hidden="true" viewBox="0 0 32 32"><path fill="#9d5619" stroke="#5d301a" d="M1 16A15 15 0 1 0 31 16A15 15 0 1 0 1 16"/><circle fill="#ef9b1a" stroke="#ffde6a" stroke-width="3.5" cx="15" cy="14.5" r="12"/><path fill="#ffec90" d="M15 5L22 15L15 24L8 15Z"/><path fill="#ffce39" d="M15 5L22 15L15 24Z"/></svg>`;
const aid = `<svg class="command-art" aria-hidden="true" viewBox="0 0 64 64">
 <path fill="#b2763b" d="M0 0H64V64H0Z"/>
 <path fill="#e9af4e" d="M0 0L32 29L22 0L45 0L35 29L64 3L64 45L39 36L32 57L24 36L0 46Z"/>
 ${[0, 1]
   .map(
     (
       i,
     ) => `<g transform="${i ? 'translate(57 9) scale(-.77 .77)' : 'translate(2 5)'}" stroke="#15242d" stroke-width="2" stroke-linejoin="round">
 <path d="M3 60L7 40L18 33H25L41 44L45 62" fill="#df381d"/><path d="M7 59L9 42L15 37L19 44L14 60" fill="#fff0be"/>
 <path d="M17 16L31 18L32 24L36 29L32 30L30 37L20 37L12 31Z" fill="#ffb454"/><path fill="#13202b" d="M13 15L22 18L19 28L15 34L6 35L10 27ZM24 29L31 27L34 31L40 29L35 33Z"/>
 <path d="M10 20L12 10L32 10L34 21L21 20Z" fill="#18222a"/>
 <path fill="none" stroke="#e22b18" stroke-width="4" d="M13 12H31"/><path d="M20 39L25 61M21 44L31 45M22 49L34 51" stroke="#ffdb7c"/>
 </g>`,
   )
   .join('')}</svg>`;
const slide = `<svg class="command-art" aria-hidden="true" viewBox="0 0 64 64" stroke-linejoin="round">
 <path fill="#b43919" d="M0 0H64V64H0Z"/>
 <path fill="#ff8920" d="M2 0H55L28 49L20 54L25 30L17 40Z"/>
 <path fill="#ffe09c" d="M28 46L39 10L19 38L27 17L7 32L28 0H60L40 31L50 3Z"/>
 <g stroke="#101e29" stroke-width="2.5">
 <path fill="#7b6150" d="M6 42L15 29L33 27L43 37L37 51L19 56Z"/>
 <path fill="#bf9b6b" d="M39 21L43 9L56 12L54 24L46 27Z"/>
 <path fill="#8e7156" d="M45 42L52 36L59 42L53 52L47 50Z"/></g>
 <path fill="#ffe489" d="M8 41L16 30L31 28L18 36L15 45ZM41 21L44 11L52 13L47 15Z"/>
 <path fill="#23282b" d="M18 55L24 38L31 31L29 43L41 36L37 51Z"/>
</svg>`;
const art = {
  hero: warrior.replace('viewBox="0 0 820 920"', 'class="command-art" viewBox="170 0 476 476"'),
  aid,
  slide,
};
export const labels = { hero: 'Vuk', aid: 'Pojačanje', slide: 'Odron', rally: 'Zbor' };
export const prompts = {
  hero: 'Dodirni put da premjestiš Vuka.',
  aid: 'Dodirni put za pojačanje.',
  slide: 'Izaberi mjesto za odron.',
  rally: 'Izaberi mjesto u krugu za četu.',
};
const orders = ['hero', 'aid', 'slide'] as const;

export const cleanFocus = (): Focus => ({ site: -1, preview: null, aim: null, order: null });

function controller(k: (typeof orders)[number]) {
  return `<button class="command ${k}" data-action="${k}" aria-label="${labels[k]}" aria-pressed="false">
   <span class="round">${art[k]}<i class="recharge"></i><b></b></span>
   <span class="cmd-label">${labels[k]}</span>
   ${k === 'hero' ? '<span class="health"><i></i></span>' : ''}
  </button>`;
}
function markup(b: Classic) {
  return `<canvas class="terrain" aria-hidden="true"></canvas>
   <canvas class="action" aria-hidden="true"></canvas>
   <div class="touch-layer" role="group" aria-label="Bojno polje">
   ${b.field.sites.map((_, i) => `<button class="site" data-action="site" data-index="${i}"></button>`).join('')}
   </div>
   <div class="hud-top">
     <div class="wealth"><span title="Životi">${icon('heart')}<strong id="hp"></strong></span><span title="Zlatnici">${coin}<strong id="money"></strong></span></div>
     <button class="stage-info" data-action="waves" aria-label="Pregled talasa">
       <strong>${b.field.name}<i aria-hidden="true"></i></strong><span id="wave"></span>
       <span class="segments">${b.endless ? '' : b.field.waves.map(() => '<i></i>').join('')}</span>
     </button>
     <div class="hud-actions"><button class="tool" data-action="speed" aria-label="Ubrzaj">1×</button>${tool('pause', 'Pauza', 'pause')}</div>
   </div>
   <div id="boss" hidden><span>Zapovjednik</span><i></i></div>
   <div class="hud-bottom">
     <div class="commands">${orders.map(controller).join('')}</div>
     <button id="call" class="primary" data-action="call">${brush()}<span><i>${icon('play')}</i><b></b></span><em></em><small></small></button>
   </div>
   <div id="cue" role="status"></div>
   <div class="workshop" hidden></div>
  `;
}
export function seal(kind: Post, level = 1) {
  return `<canvas class="fort" width="156" height="156" data-fort="${kind}" data-rank="${level}" aria-hidden="true"></canvas>`;
}
export function illustrateForts(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLCanvasElement>('[data-fort]'))
    medallion(el, el.dataset.fort as Post, Number(el.dataset.rank));
}
function price(cost: number) {
  return `<span class="price">${coin}${cost}</span>`;
}
const numeral = ['', 'I', 'II', 'III'];
function catalogue(b: Classic, index: number, selling: boolean, choosing: boolean) {
  const base = b.bases[index];
  if (!base) {
    return `<div class="choices">${kinds
      .filter((k) => b.permits(k))
      .map((k) => {
        const spec = buildings[k];
        return `<button class="choice" data-action="build" data-kind="${k}" data-price="${spec.price[0]}" aria-label="${spec.name}, ${spec.price[0]} zlatnika">
        ${seal(k)}<strong>${spec.name}</strong><small>${spec.short}</small>${price(spec.price[0])}</button>`;
      })
      .join('')}</div>${tool('cancel', 'Odustani', 'close')}`;
  }
  const { kind, level } = base;
  if (choosing) {
    return `<div class="training">${training[kind]
      .map(
        ([title, body], n) =>
          `<button data-action="train" data-spec="${n + 1}"><strong>${title}</strong><small>${body}</small></button>`,
      )
      .join('')}</div>${tool('cancel', 'Odustani', 'close')}`;
  }
  const spec = buildings[kind],
    cost = spec.price[level];
  const step = level < 3 ? level + 1 : level;
  const physical = (n: number) => stats(kind, n, b.perks);
  const power = (n: number) =>
    kind === 'bell'
      ? (base.specialization === 1 ? 70 : Math.round(slowRates[n - 1] * 100)) + '%'
      : kind === 'company'
        ? n + 1 + ' × ' + (physical(n).damage + (base.specialization === 2 ? 10 : 0))
        : '' + physical(n).damage;
  const priority = base.priority === 'first' ? 'Prvi' : 'Najjači';
  if (selling)
    return `<div class="sell-choice"><strong>Prodati ${['kulu', 'četu', 'gradinu', 'zvonik'][kinds.indexOf(kind)]}?</strong>
       <button data-action="confirm-sell">Prodaj ${price(b.refund(base))}</button>
       <button data-action="stop-sell">Odustani</button></div>`;
  return `<div class="inspection">
    <div class="info">${seal(kind, level)}<strong>${base.specialization ? training[kind][base.specialization - 1][0] : spec.name + ' ' + numeral[level]}</strong>
    <small>${kind === 'bell' ? 'Usporenje' : 'Šteta'} ${power(level)}${step !== level ? ' → ' + power(step) : ''}</small>
    <small>Domet ${physical(level).range}${step !== level ? ' → ' + physical(step).range : ''}</small></div>
    ${step !== level ? `<button class="upgrade" data-action="upgrade" data-price="${cost}">${icon('next')}Ojačaj${price(cost)}</button>` : !base.specialization ? `<button data-action="specialize">${icon('seal')}Obuka</button>` : ''}
    ${kind === 'company' ? `<button data-action="rally">${icon('flag')}Zbor</button>` : kind === 'bell' ? '' : `<button data-action="priority" aria-label="Promijeni cilj">${icon('target')}${priority}</button>`}
    <button data-action="sell">${icon('exit')}Prodaj${price(b.refund(base))}</button>
    </div>${tool('cancel', 'Odustani', 'close')}`;
}
function put(el: HTMLElement, msg: string) {
  if (el.textContent !== msg) el.textContent = msg;
}
function toggle(el: HTMLElement, key: string, on: boolean) {
  if (el.classList.contains(key) !== on) el.classList.toggle(key, on);
}
function attr(el: HTMLElement, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}
const list = <T extends HTMLElement = HTMLElement>(root: HTMLElement, sel: string) =>
  Array.from(root.querySelectorAll<T>(sel));

export class Controls {
  root: HTMLElement;
  board: Board;
  b: Classic;
  f = cleanFocus();
  selling = false;
  choosing = false;
  speed = 1;
  cue = '';
  until = 0;
  nodes: Record<string, HTMLElement>;
  commands: Record<'hero' | 'slide' | 'aid', { button: HTMLElement; veil: HTMLElement; clock: HTMLElement }>;
  segments: HTMLElement[];
  sites: HTMLButtonElement[];
  money = -1;
  lastTick = -1;
  constructor(root: HTMLElement, b: Classic, reduced: boolean) {
    this.root = root;
    this.b = b;
    root.hidden = false;
    root.innerHTML = markup(b);
    this.board = new Board(root, reduced);
    this.board.dynamic = true;
    const find = (s: string) => root.querySelector<HTMLElement>(s)!;
    this.nodes = Object.fromEntries(
      Object.entries({
        hp: '#hp',
        cash: '#money',
        boss: '#boss',
        bossHP: '#boss i',
        speed: '[data-action="speed"]',
        wave: '#wave',
        call: '#call',
        callName: '#call b',
        bonus: '#call small',
        timer: '#call em',
        cue: '#cue',
        health: '.health i',
        top: '.hud-top',
        bottom: '.hud-bottom',
        tray: '.workshop',
      }).map(([k, v]) => [k, find(v)]),
    );
    const control = (k: (typeof orders)[number]) => ({
      button: find('.' + k),
      veil: find('.' + k + ' .recharge'),
      clock: find('.' + k + ' b'),
    });
    this.commands = { hero: control('hero'), aid: control('aid'), slide: control('slide') };
    for (const key of orders) if (!b.permits(key)) this.commands[key].button.setAttribute('disabled', '');
    this.sites = list<HTMLButtonElement>(root, '.site');
    this.segments = list(root, '.segments i');
    this.resize();
    this.change();
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.root;
    const { top, bottom } = this.nodes;
    const css = getComputedStyle(top);
    const left = Math.max(0, parseFloat(css.paddingLeft) - 10),
      right = Math.max(0, parseFloat(css.paddingRight) - 10);
    const { b } = this;
    const style = b.chapter === 'ambush' ? ambushStyle(b.biome) : undefined;
    this.board.resize(
      w,
      h,
      { top: top.offsetHeight, bottom: bottom.offsetHeight, left, right },
      b,
      b.biome,
      b.mission,
      style,
    );
    this.place();
    this.draw(true);
  }
  place() {
    const a = this.board.a;
    for (const [i, el] of this.sites.entries()) {
      const { x, y } = a.screen(this.b.field.sites[i]);
      const base = this.b.bases[i];
      const ht = base ? (base.kind === 'tower' || base.kind === 'bell' ? 81 : 63) * a.u : 0;
      const size = a.touch;
      el.style.cssText = `left:${x - size * 0.5}px;top:${y - Math.max(size * 0.5, ht)}px;width:${size}px;height:${Math.max(size * 0.5, ht) + size * 0.5}px`;
      const label = base ? buildings[base.kind].name + ' ' + numeral[base.level] : 'Izgradi';
      attr(el, 'aria-label', label + ' · mjesto ' + (i + 1));
      attr(el, 'aria-pressed', String(this.f.site === i));
    }
  }
  notice(msg: string, seconds = 1.72) {
    this.cue = msg;
    this.until = performance.now() + 1000 * seconds;
    this.lastTick = -1;
  }
  change() {
    const { tray } = this.nodes,
      { site, order } = this.f;
    this.until = 0;
    const browse = site >= 0 && !order;
    toggle(this.root, 'browsing', browse);
    toggle(this.root, 'choosing', browse && this.choosing);
    toggle(this.root, 'targeting', !!order);
    tray.hidden = !browse;
    tray.innerHTML = browse ? catalogue(this.b, site, this.selling, this.choosing) : '';
    if (browse) illustrateForts(tray);
    this.money = -1;
    this.place();
    this.draw(true);
  }
  get tactical() {
    return !!this.f.order || this.f.site >= 0;
  }
  get rate() {
    return this.tactical && this.b.mode === 'active' ? 0.32 : this.speed;
  }
  cancel() {
    this.f = cleanFocus();
    this.selling = false;
    this.choosing = false;
    this.change();
  }
  choose(i: number) {
    const close = i === this.f.site;
    this.f = cleanFocus();
    this.selling = false;
    this.choosing = false;
    if (!close) this.f.site = i;
    this.change();
  }
  prepare(order: Order) {
    if (!this.b.permits(order)) return this.notice(this.b.goal);
    const i = this.f.site;
    if (this.f.order === order) {
      this.cancel();
      return;
    }
    if (order === 'hero' && this.b.hero.hp <= 0) {
      this.notice('Vuk se oporavlja.');
      return;
    }
    if (order === 'aid' || order === 'slide') {
      if (!this.b.wave) {
        this.notice('Dostupno čim krene prvi talas.');
        return;
      }
      if (this.b.powers[order] > 0) {
        this.notice('Sačekaj još ' + Math.ceil(this.b.powers[order]) + ' s.');
        return;
      }
    }
    this.f = cleanFocus();
    this.f.order = order;
    if (order === 'rally') this.f.site = i;
    this.change();
  }
  point(clientX: number, clientY: number): Point {
    const rect = this.root.getBoundingClientRect();
    return this.board.a.world({ x: clientX - rect.left, y: clientY - rect.top });
  }
  aim(p: Point) {
    if (this.f.order) this.f.aim = this.board.a.aimPoint(this.b, this.f.order, p);
  }
  send(p: Point) {
    const b = this.b;
    if (this.f.site >= 0 && !this.f.order) {
      this.cancel();
      return;
    }
    if (!this.f.order && distance(p, b.tap(p)) > 58) return;
    const current = this.f.order ?? 'hero';
    if (!this.board.a.aimPoint(b, current, p)) {
      this.f.aim = null;
      this.notice('Predaleko od puta. Pokušaj ponovo.');
      return;
    }
    if (!b.order(current, p, this.f.site)) {
      if (current === 'rally') this.notice('Mjesto mora biti u dometu čete.');
      else this.notice('Vuk se oporavlja.');
      return;
    }
    this.cancel();
  }
  payment(cost: number) {
    if (!cost || this.b.cash >= cost) return true;
    this.notice('Nedostaje zlata · ' + (cost - this.b.cash));
    return false;
  }
  act(k: string, button?: HTMLElement) {
    const { b, f } = this,
      i = f.site,
      base = b.bases[i];
    switch (k) {
      case 'cancel':
        this.cancel();
        break;
      case 'speed':
        this.speed = this.speed === 1 ? 2 : 1;
        if (this.rate < 1) this.notice('Nakon izbora · ' + this.speed + '×');
        this.draw(true);
        break;
      case 'site':
        this.choose(Number(button?.dataset.index));
        break;
      case 'call':
        if (b.available) {
          this.cancel();
          b.call();
          this.draw(true);
        } else if (!b.last) this.notice('Stiže ostatak talasa.');
        break;
      case 'hero':
      case 'rally':
      case 'slide':
      case 'aid':
        this.prepare(k);
        break;
      case 'build':
        if (button && this.payment(Number(button.dataset.price)) && b.build(i, button.dataset.kind as Post))
          this.cancel();
        break;
      case 'upgrade':
        if (base && this.payment(buildings[base.kind].price[base.level]) && b.upgrade(i)) {
          this.cancel();
          if (base.level === 3) this.notice('Obuka je spremna. Dodirni građevinu za izbor.', 3);
        }
        break;
      case 'specialize':
        if (base?.level === 3 && !base.specialization) {
          this.choosing = true;
          this.change();
          this.notice('Izaberi jednu besplatnu prednost.');
        }
        break;
      case 'train':
        if (this.choosing && base && b.specialize(i, Number(button?.dataset.spec))) {
          this.cancel();
          this.notice(training[base.kind][base.specialization! - 1][0]);
        }
        break;
      case 'sell':
      case 'stop-sell':
        this.selling = k === 'sell';
        this.change();
        break;
      case 'confirm-sell':
        if (this.selling && b.sell(i)) this.cancel();
        break;
      case 'priority':
        if (base) {
          base.priority = base.priority === 'first' ? 'strong' : 'first';
          this.change();
        }
        break;
    }
  }
  draw(force = false) {
    const { b, f, nodes: n } = this;
    this.board.paint(b, f);
    const time = performance.now();
    if (!force && time - this.lastTick < 63 && this.money === b.cash) return;
    this.lastTick = time;
    put(n.hp, '' + b.hp);
    if (this.money !== b.cash) {
      put(n.cash, '' + b.cash);
      for (const btn of list(n.tray, '[data-price]')) {
        const low = Number(btn.dataset.price) > b.cash;
        toggle(btn, 'short', low);
        attr(btn, 'aria-disabled', String(low));
      }
      this.money = b.cash;
    }
    put(
      n.wave,
      b.wave
        ? 'Talas ' + b.wave + ' / ' + (b.endless ? '∞' : b.field.waves.length)
        : b.endless
          ? 'Beskrajno'
          : b.field.waves.length + ' talasa',
    );
    for (const [i, el] of this.segments.entries()) {
      toggle(el, 'cleared', i < b.cleared);
      toggle(el, 'now', i === b.wave - 1 && b.cleared <= i);
    }
    const rate = this.rate;
    put(n.speed, String(rate).replace('.', ',') + '×');
    const action = this.speed === 1 ? 'Ubrzaj' : 'Uspori';
    attr(n.speed, 'aria-label', rate < 1 ? action + ' nakon izbora · trenutno usporeno' : action);
    toggle(n.speed, 'fast', rate === 2);
    toggle(n.speed, 'slow', rate < 1);
    const boss = b.boss;
    n.boss.hidden = !boss;
    if (boss) n.bossHP.style.width = clamp((100 * boss.hp) / boss.max, 0, 100) + '%';
    n.health.style.width = clamp((b.hero.hp / b.hero.max) * 100, 0, 100) + '%';
    for (const k of orders) {
      const { button, veil, clock } = this.commands[k];
      const cd = k === 'hero' ? (b.hero.hp > 0 ? 0 : Math.max(0, b.hero.ready - b.time)) : b.powers[k];
      const fraction = cd / (k === 'hero' ? 10 : b.cooldown(k));
      veil.style.setProperty('--turn', (fraction * 360).toFixed(1) + 'deg');
      put(clock, cd > 0 ? '' + Math.ceil(cd) : '');
      attr(button, 'aria-pressed', String(f.order === k));
      toggle(button, 'charging', cd > 0);
      toggle(button, 'sleeping', !b.wave && k !== 'hero');
    }
    const last = b.last;
    put(n.callName, last ? 'Posljednji' : b.wave ? 'Talas ' + (b.wave + 1) : 'Kreni');
    put(
      n.bonus,
      last
        ? 'Preostalo · ' + (b.enemies.length + b.future.length)
        : b.wave
          ? (b.available ? '+' + b.reward + ' zlata · ' : '') + Math.ceil(b.countdown) + ' s'
          : '',
    );
    toggle(n.call, 'waiting', !b.available);
    toggle(n.call, 'first', b.wave === 0);
    attr(
      n.call,
      'aria-label',
      b.available ? (b.wave ? 'Pozovi talas ' + (b.wave + 1) : 'Kreni') : 'Pregled talasa',
    );
    n.timer.style.transform = 'scaleX(' + (b.wave && !last ? clamp(1 - b.countdown / b.span) : 0) + ')';
    let cue = '';
    if (time < this.until) cue = this.cue;
    else if (f.order) cue = prompts[f.order];
    else if (f.site < 0 && !b.wave)
      cue = b.bases.some(Boolean) ? 'Kad budeš spreman, pritisni „Kreni”.' : 'Dodirni + za gradnju.';
    put(n.cue, cue);
    n.cue.hidden = !cue;
  }
}
