import { observe } from './insights.ts';
import { ValleyFront } from './highlands.ts';
import { mapGestures, menuIcon, rockfall, touchControls } from './touch.ts';
import { scenery } from './scenery.ts';
import { legend } from '../core/keys.ts';
import {
  button,
  clean,
  el,
  fmt,
  gold,
  icon,
  key,
  notify,
  pic,
  reduced,
  t,
  tip,
  tool,
  english,
  time,
} from '../core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { FieldArt, iconsWithin, portrait } from '../../mobile/odbrana/art.ts';
import { conditions, leaders, waveName } from '../../mobile/odbrana/campaign.ts';
import { heroes, designs } from '../../mobile/odbrana/arsenal.ts';
import { vows, seal } from '../../mobile/odbrana/vows.ts';
import type { Front } from '../../mobile/odbrana/front.ts';
import type { Order } from '../../v2/src/battle.ts';
import type { Focus } from '../../v2/src/board.ts';
import type { Troop } from '../../v2/src/field.ts';
import { mark, modeName, rows, team, total } from './profile.ts';
import { today } from './company.ts';
import { dayNumber } from './daily.ts';
import { credit, dailyName, pennant, rank, saveSortie } from './watchbook.ts';
import { clamp } from '../../src/math.ts';

export const building = (id: number, level = 1) =>
  `<canvas data-post="${id}" data-lv="${level}" width="116" height="114"></canvas>`;
const units: Record<Troop, string> = {
  line: t('Pješaci', 'Infantry'),
  horse: t('Konjica', 'Cavalry'),
  standard: t('Barjaktari', 'Banners'),
  chief: t('Zapovjednik', 'Commander'),
  guard: t('Garda', 'Guards'),
  scout: t('Izviđači', 'Scouts'),
};
const typeIcons: Record<Troop, Parameters<typeof icon>[0]> = {
  line: 'attack',
  horse: 'dash',
  guard: 'seal',
  standard: 'flag',
  scout: 'jump',
  chief: 'star',
};
const orderTitle = (k: Order) =>
  ({
    hero: t('Premjesti junaka', 'Move hero'),
    rally: t('Zborno mjesto', 'Rally point'),
    aid: t('Pojačanje', 'Recruits'),
    slide: t('Odron', 'Rockfall'),
  })[k];
const emptyFocus = (): Focus => ({ site: -1, order: null, aim: null, preview: null });
function power(id: string, keyName: string, art: string, title: string, help: string) {
  return button(id, art + `<span>${title}</span><output></output>` + key(keyName), 'o-power', help);
}
// An optional projection owns its camera and pick coordinates at every zoom.
// The original painted board keeps its CSS transform.
interface Projection {
  viewport(zoom: number, x: number, y: number): void;
}
export class Battlefield {
  root: HTMLElement;
  field: HTMLElement;
  pane: HTMLElement;
  map: HTMLElement;
  private insights: ReturnType<typeof observe>;
  art: FieldArt & { rendered?: boolean; beforeStep?: () => void; fraction?: number };
  b: Front;
  focus: Focus = emptyFocus();
  speed = 1;
  frozen = false;
  private readonly touch = touchControls();
  private resetGesture?: () => void;
  private view: ReturnType<typeof scenery>;
  private overSite = -1;
  private lastSave = 0;
  private lastUI = '';
  private lastLane = '';
  private zoom = 1;
  private camera?: Projection;
  private x = 0;
  private y = 0;
  private readonly opening: boolean;
  readonly watchDay?: number;
  renown = 0;
  constructor(root: HTMLElement, b: Front, watchDay?: number) {
    this.watchDay = watchDay;
    this.root = root;
    this.b = b;
    this.opening = !__DEMO__ && b instanceof ValleyFront && b.config.mode === 'story' &&
      b.field.id === 0 && !rows[0].stars;
    const h = heroes[b.config.hero];
    const m = b.field;
    const touch = this.touch;
    if (b instanceof ValleyFront) this.insights = observe(b, touch);
    const zoom = `<div class="o-zoom">${button('minus', '−', 'small', '−')}${button('fit', '100%', 'small', t('Prikaži sve', 'Fit map') + ' · 0')}${button('plus', '+', 'small', '+')}</div>`;
    const belt = `<div class="o-belt">${power('hero', 'H', portrait(b.config.hero), touch ? t('Junak', 'Hero') : h.name, touch ? t('Dodirni put da pomjeriš junaka.', 'Tap the road to move your hero.') : t('Desni klik na put pomjera junaka.', 'Right-click the road to move your hero.'))}
        ${power('skill', 'Q', icon('seal'), word(h.ability), word(h.tip))}
        ${power('aid', 'W', icon('flag'), orderTitle('aid'), t('Tri borca čuvaju put 13 sekundi.', 'Three fighters guard a section of road for 13 seconds.'))}
        ${power('slide', 'E', touch ? rockfall : icon('dash'), orderTitle('slide'), t('Obruši kamenje na okupljene jedinice.', 'Bring rocks down on a group of enemies.'))}
      </div>`;
    const next = button(
      'send',
      '',
      'primary o-next',
      t('Ranim pozivom dobijaš zlato.', 'Call waves early to earn extra gold.'),
    );
    root.innerHTML = `<div class="o-theatre${touch ? ' touch' : ''}">
    <div class="o-stage">
      <div class="o-map"><canvas class="terrain"></canvas><canvas class="action"></canvas>
      <div class="o-pads">${m.sites.map((_, i) => `<button aria-label="${t('Gradilište', 'Build site')} ${i + 1}" class="o-pad" data-pad="${i}" data-pc="pad:${i}"></button>`).join('')}</div></div>
      <div class="o-topline">
        ${touch ? `<button type="button" class="p-tool" data-pc="pause" aria-label="${t('Meni', 'Menu')}">${menuIcon}</button>` : tool('pause', 'pause', t('Pauza', 'Pause') + ' · Esc')}
        <div class="o-meters">
          <span>${icon('heart')}<b id="o-hp"></b></span>${gold('<b id="o-gold"></b>')}
          <span>${icon('flag')}<b id="o-wave"></b></span>
        </div>
        <div class="o-speeds">${button('freeze', key('P') + icon('pause'), 'small', t('Taktička pauza', 'Tactical pause'))}${button('speed', '1×', 'small', (touch ? '' : 'F · ') + t('Promijeni brzinu', 'Change speed'))}</div>
      </div>
      <div class="o-message"></div>
      <div class="o-boss" hidden><strong></strong><progress max="1"></progress></div>
      ${touch ? '' : zoom + belt}
    </div>
    ${
      touch
        ? `<div class="o-deck">
      ${zoom}
      <button type="button" class="o-brief" data-pc="brief" aria-expanded="false" aria-controls="o-intel"></button>
      ${button('cancel', '', 'o-abort')}
      ${belt}${next}
    </div>`
        : ''
    }
    <aside class="o-sidebar" id="o-intel" data-hints-left>
      <header><div class="p-kicker">${m.id >= total ? t('Slobodna karta', 'Custom map') : modeName(b.config.mode)} · ${m.when}</div>
      <h2>${clean(english ? m.en : m.name)}</h2><small>${word(conditions[m.weather])}</small>
      ${touch ? tool('cancel', 'close', t('Zatvori', 'Close')) : ''}</header>
      <div class="o-supply"></div><footer>
      <div class="o-counter"></div>
      ${touch ? '' : next}
      </footer>
    </aside></div>`;
    this.field = el('.o-stage', root);
    this.map = el('.o-map', root);
    this.pane = el('.o-supply', root);
    if (!__DEMO__ && b instanceof ValleyFront && m.id < total) this.paintRank();
    if (touch) {
      for (const [id, label] of Object.entries({
        minus: t('Umanji', 'Zoom out'),
        plus: t('Uvećaj', 'Zoom in'),
        fit: t('Prikaži sve', 'Fit map'),
        speed: t('Promijeni brzinu', 'Change speed'),
        freeze: t('Taktička pauza', 'Tactical pause'),
        hero: orderTitle('hero') + ' · ' + h.name,
      }))
        el(`[data-pc="${id}"]`, root).setAttribute('aria-label', label);
    }
    this.art = new FieldArt(this.map, reduced());
    if (typeof __DIORAMA__ !== 'undefined' && __DIORAMA__ && 'viewport' in this.art) {
      this.camera = this.art as FieldArt & Projection;
    }
    this.field.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const r = this.field.getBoundingClientRect();
        this.magnify(this.zoom * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX - r.x, e.clientY - r.y);
      },
      { passive: false },
    );
    this.field.oncontextmenu = (e) => {
      e.preventDefault();
      if (this.touch) return;
      if (this.focus.order || this.focus.site !== -1) {
        this.cancel();
        return;
      }
      if (!(e.target as Element).closest('.o-map')) return;
      const q = this.point(e);
      if (b.act('hero', q.x, q.y)) this.save();
    };
    let drag: { x: number; y: number; id: number } | null = null;
    if (this.camera || this.touch) {
      this.resetGesture = mapGestures(this.field, {
        order: () => this.focus.order,
        preview: (e) => {
          this.focus.aim = e ? this.aim(e) : null;
        },
        confirm: (e) => this.issue(e),
        dismiss: () => this.cancel(),
        move: (dx, dy, ratio, center) => {
          if (ratio === 1 && this.zoom === 1) return;
          this.x += dx;
          this.y += dy;
          this.magnify(this.zoom * ratio, center.x, center.y);
        },
      });
    }
    this.field.onpointerdown = (e) => {
      if (this.resetGesture && e.pointerType === 'touch') return;
      if (e.button === 1 && this.zoom > 1) {
        e.preventDefault();
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
        this.field.setPointerCapture(e.pointerId);
        this.field.classList.add('o-moving');
        return;
      }
      if (
        e.button === 0 &&
        (e.target as Element).closest('.o-map') &&
        !(e.target as Element).closest('[data-pad]')
      ) {
        if (this.focus.order) this.issue(e);
        else this.cancel();
      }
    };
    this.field.onlostpointercapture =
      this.field.onpointerup =
      this.field.onpointercancel =
        (e) => {
          if (drag && drag.id === e.pointerId) {
            drag = null;
            this.field.classList.remove('o-moving');
          }
        };
    this.field.onpointermove = (e) => {
      if (this.resetGesture && e.pointerType === 'touch') return;
      if (drag && drag.id === e.pointerId) {
        this.x += e.clientX - drag.x;
        this.y += e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        this.shift();
        return;
      }
      if (this.focus.order) this.focus.aim = this.aim(e);
      const pad = (e.target as Element).closest<HTMLElement>('[data-pad]');
      this.overSite = pad ? Number(pad.dataset.pad) : -1;
    };
    this.field.onpointerleave = () => {
      this.overSite = -1;
      this.focus.aim = null;
    };
    this.pane.onpointerover = (e) => {
      const ctrl = (e.target as Element).closest<HTMLElement>('[data-pc^="build:"]');
      if (!ctrl || this.focus.site < 0) return;
      const i = Number(ctrl.dataset.pc!.split(':')[1]);
      this.focus.radius = b.radius(i, 1, m.sites[this.focus.site]);
    };
    this.resize();
    this.scout();
    this.draw();
    if (touch) {
      // On rotation WebKit can send window.resize before the safe insets
      // and command strip settle. Keep the picking atlas tied to the map.
      const layout = new ResizeObserver(() => {
        if (!this.field.isConnected) return layout.disconnect();
        const { width, height } = this.art.a;
        if (width === this.field.clientWidth && height === this.field.clientHeight) return;
        this.resize();
        this.draw();
      });
      layout.observe(this.field);
    }
  }
  private aim(e: MouseEvent) {
    return this.art.a.aimPoint(this.b, this.focus.order, this.point(e));
  }
  private issue(e: MouseEvent) {
    if (!this.focus.order) return;
    const p = this.aim(e);
    if (!p) {
      this.focus.aim = null;
      this.focus.missed = true;
      return this.info();
    }
    if (this.b.act(this.focus.order, p.x, p.y, this.focus.site)) {
      this.cancel();
      if (this.touch) this.updateHud();
      this.save();
    } else notify(t('Odaberi put u dometu.', 'Choose a road in range.'));
  }
  private point(e: MouseEvent) {
    const r = this.map.getBoundingClientRect();
    const scale = this.camera ? 1 : this.zoom;
    const p = this.art.a.world({ x: (e.clientX - r.x) / scale, y: (e.clientY - r.y) / scale });
    return {
      x: clamp(p.x, 0, this.b.field.size?.width ?? 1000),
      y: clamp(p.y, 0, this.b.field.size?.height ?? 600),
    };
  }
  private shift() {
    this.x = clamp(this.x, this.field.clientWidth * (1 - this.zoom), 0);
    this.y = clamp(this.y, this.field.clientHeight * (1 - this.zoom), 0);
    if (this.camera) this.camera.viewport(this.zoom, this.x, this.y);
    else this.map.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.zoom})`;
    el('[data-pc="fit"]', this.root).textContent = Math.round(this.zoom * 100) + '%';
    if (this.touch) {
      el<HTMLButtonElement>('[data-pc="minus"]', this.root).disabled = this.zoom <= 1;
      el<HTMLButtonElement>('[data-pc="plus"]', this.root).disabled = this.zoom >= 2.8;
      this.placePanel();
    }
  }
  private placePanel() {
    if (!this.root.classList.contains('o-choice')) return;
    const pad = el(`[data-pad="${this.focus.site}"]`, this.map).getBoundingClientRect();
    const sheet = el('.o-sidebar', this.root);
    // Keep the selected tower and its range in view. Never move or resize
    // the battlefield underneath a finger when a sheet opens.
    sheet.style.removeProperty('--room');
    if (this.field.clientHeight === this.root.clientHeight) {
      // Each side panel fits inside half of the usable width. Exclude
      // asymmetric cutouts when deciding which half the tower is on.
      const left = this.field.getBoundingClientRect().left;
      const right = el('.o-deck', this.root).getBoundingClientRect().right;
      sheet.classList.toggle('o-opposite', pad.left + pad.right > left + right);
      return;
    }
    // Prefer the bottom edge for thumb reach. On very short screens
    // constrain the scrollable sheet rather than hiding the selected site.
    const y = (pad.top + pad.bottom) / 2;
    const above = y - el('.o-topline', this.field).getBoundingClientRect().bottom - 8;
    const below = this.root.clientHeight - y;
    const flip = above > below && below < sheet.offsetHeight + 24;
    sheet.classList.toggle('o-opposite', flip);
    const room = (flip ? above : below) - 12;
    if (room < sheet.offsetHeight) sheet.style.setProperty('--room', Math.floor(room) + 'px');
  }
  private magnify(value: number, x = this.field.clientWidth / 2, y = this.field.clientHeight / 2) {
    const before = this.zoom;
    this.zoom = clamp(value, 1, 2.8);
    this.x = x - ((x - this.x) * this.zoom) / before;
    this.y = y - ((y - this.y) * this.zoom) / before;
    this.shift();
  }
  resize() {
    this.resetGesture?.();
    const area = this.field,
      w = area.clientWidth,
      h = area.clientHeight;
    if (!w || !h) return;
    const landscape = w > h;
    const wasLandscape = this.art.a && this.art.a.width > this.art.a.height;
    if (this.touch && this.art.a && landscape !== wasLandscape) {
      this.zoom = 1;
      this.x = this.y = 0;
    }
    const f = this.b.field;
    const look = (this.view = __DEMO__ ? undefined : scenery(f));
    const top = this.touch ? el('.o-topline', area).getBoundingClientRect().bottom : 0;
    const zoomBar = this.touch ? el('.o-zoom', this.root).getBoundingClientRect() : null;
    this.art.resize(
      w,
      h,
      {
        top: this.touch ? top + 3 : Math.max(h * (look ? 0.13 : 0.085), 58),
        bottom: zoomBar ? (zoomBar.left < w ? h - zoomBar.top + 4 : 22) : Math.max(h * 0.101, 64),
        left: 0,
        right: 0,
        world: f.size,
      },
      this.b,
      f.terrain,
      1876 + f.id,
      look,
    );
    if (!this.camera)
      for (const [i, node] of this.map.querySelectorAll<HTMLElement>('[data-pad]').entries()) {
        const pos = this.art.a.screen(f.sites[i]);
        const size = clamp(72 * this.art.a.u, 30, 148);
        Object.assign(node.style, {
          left: pos.x + 'px',
          top: pos.y + 'px',
          width: size + 'px',
          height: size + 'px',
        });
      }
    this.shift();
  }
  save() {
    if (!this.b.over && this.b.field.id < total) {
      if (this.watchDay !== undefined) saveSortie(this.watchDay, this.b.snapshot());
      else mark(this.b.config.mode, this.b);
    }
    this.lastSave = this.b.clock;
  }
  private paintRank() {
    const r = rank();
    const hero = el('[data-pc="hero"]', this.root);
    hero.querySelector('.o-pennant')?.remove();
    if (r.level) hero.insertAdjacentHTML('beforeend', pennant(r.level));
    return r;
  }
  cancel() {
    const active = this.focus.site !== -1 || !!this.focus.order || this.root.classList.contains('o-scout');
    this.focus = emptyFocus();
    this.overSite = -1;
    this.root.classList.remove('o-aim', 'o-choice', 'o-scout');
    if (active) {
      this.lastUI = '';
      this.scout();
    }
    return active;
  }
  private scout() {
    const b = this.b,
      wave = b.upcoming,
      intro =
        b.vow !== -1
          ? word(vows[b.vow].detail)
          : b.config.mode === 'weekly'
            ? t('Nedostupno', 'Unavailable') + ' · ' + word(designs[b.limit].title)
            : this.opening
              ? t('Odbrani mlin od četiri talasa. Sačuvaj svih 20 srca za tri zvjezdice.', 'Hold the mill for four waves. Keep all 20 hearts for three stars.')
              : t(
                'Izvidi prilaze. Odaberi znak + da podigneš građevinu.',
                'Scout the approaches. Select a + to build beside the road.',
              );
    const counts: Partial<Record<Troop, number>> = {};
    for (const [, type, count] of wave?.groups ?? []) counts[type] = (counts[type] ?? 0) + count;
    const heading = wave
      ? t('Sljedeći talas', 'Next wave') + ' ' + fmt(b.wave + 1)
      : t('Posljednji talas', 'Final wave');
    const title = wave ? waveName(b.wave, english) : t('Sačuvaj barjak', 'Hold the flag');
    if (this.touch) {
      const preview = el('.o-brief', this.root);
      const total = Object.values(counts).reduce((n, count) => n + count, 0);
      preview.innerHTML = `<span><small>${heading}</small><b>${title}</b></span>${wave ? `<strong>${icon('attack')} ${total}</strong>` : ''}${icon('next')}`;
      preview.setAttribute('aria-expanded', String(this.root.classList.contains('o-scout')));
      el('.o-sidebar', this.root).classList.remove('o-opposite');
    }
    this.pane.innerHTML = `<div class="o-orders"><div class="p-kicker">${heading}</div>
      <h3>${title}</h3>
      ${Object.entries(counts)
        .map(
          ([type, n]) =>
            `<div class="o-unit">${icon(typeIcons[type as Troop])} <span>${units[type as Troop]}</span><b>× ${n}</b></div>`,
        )
        .join('')}
      ${b.field.boss ? `<div class="o-advice"><b>${word(leaders[b.field.boss][0])}</b>${word(leaders[b.field.boss][1])}</div>` : ''}
      <p>${b.wave && b.vow === -1 && b.config.mode !== 'weekly' ? (this.touch ? t('Dodirni dugme Junak, pa mjesto na putu. Dodirni kulu da je poboljšaš.', 'Tap Hero, then a spot on the road. Tap a tower to upgrade it.') : t('Desni klik pomjera junaka. Izaberi kulu za poboljšanja.', 'Right-click to move your hero. Select a tower to upgrade it.')) : intro}</p>
      ${this.watchDay === dayNumber() ? `<p class="p-gold">${dailyName()} · ${today().description}</p>` : ''}
      ${this.touch ? `<p><b>${word(heroes[b.config.hero].ability)}</b> · ${word(heroes[b.config.hero].tip)}</p>` : ''}
      ${team.seal >= 0 && team.seal < 7 ? seal(team.seal) : ''}</div>`;
    this.lastLane = String(b.wave);
  }
  private choose(i: number) {
    const b = this.b,
      s = b.bases[i],
      p = b.field.sites[i];
    if (!p) return;
    this.focus = {
      ...emptyFocus(),
      site: i,
      radius: b.radius(s?.variant ?? 0, s?.level ?? 1, p, s?.fork ?? -1),
    };
    this.root.classList.remove('o-aim', 'o-scout');
    this.root.classList.add('o-choice');
    let title, body;
    if (!s) {
      title = this.opening && !b.wave && !b.bases.some(Boolean)
        ? t('Počni kulom', 'Start with a tower') : t('Gradnja', 'Construction');
      body = `<div class="o-market">${designs
        .map((d, j) => {
          const cost = b.cost(j);
          return `<div ${tip(this.touch ? word(d.description) : word(d.description).replace('Tap', 'Click').replace('Dodirni', 'Klikni'))}>
          ${button('build:' + j, key(String(j + 1)) + building(j) + '<b>' + word(d.title) + '</b>' + (b.limited(j) ? icon('lock') : gold(cost)), 'o-product', '', b.limited(j) || cost > b.cash)}</div>`;
        })
        .join('')}</div>`;
    } else {
      const v = s.variant,
        d = designs[v],
        price = b.cost(v, s.level);
      title = word(s.level === 3 ? d.forks[s.fork].name : d.title) + ' ' + ['I', 'II', 'III'][s.level - 1];
      const power = s.level === 3 ? word(d.forks[s.fork].tip) : word(d.role);
      const improve = (branch: number, name: string, detail: string) =>
        button(
          'raise:' + branch,
          `<b>${key(String(branch + 1))} ${name}</b><small>${detail}</small>${gold(price)}`,
          'o-upgrade' + (b instanceof ValleyFront && s.level === 2 ? ' o-branch-' + branch : ''),
          '',
          price > b.cash,
        );
      const detail = this.touch
        ? t('Domet', 'Range') + ' ' + Math.round(this.focus.radius!) + ' → ' + Math.round(b.radius(v, 2, p))
        : word(d.role);
      body = `<div class="o-fort">${building(v, s.level)}<b>${power}</b>
        <small>${t('Domet', 'Range')} ${Math.round(this.focus.radius!)}  ·  ${t('Pogoci', 'Hits')} ${s.hits}</small>
        ${s.level === 1 ? improve(0, t('Poboljšaj', 'Improve'), detail) : s.level === 2 ? (b.levelCap === 2 ? word(vows[b.vow].detail) : d.forks.map((f, k) => improve(k, word(f.name), word(f.tip))).join('')) : ''}
        ${[0, 2, 4].includes(v) ? button('target', key('T') + pic('target', s.priority === 'first' ? t('Prvi', 'First') : t('Najjači', 'Strongest')), 'small') : v === 1 ? button('rally', key('R') + orderTitle('rally'), 'small') : ''}
        ${button('sell', key('X') + t('Prodaj', 'Sell') + ' ' + gold(b.refund(s)), 'small')}</div>`;
    }
    this.pane.innerHTML = `<div class="o-buytitle"><b>${title}</b>${this.touch ? gold(b.cash) : ''}${tool('cancel', 'close', this.touch ? t('Zatvori', 'Close') : 'Esc')}</div>${body}`;
    iconsWithin(this.pane);
    this.pane.scrollTop = 0;
    if (this.touch) this.placePanel();
    this.lastUI = '';
  }
  private freeze(value: boolean) {
    this.frozen = value;
    const button = el('[data-pc="freeze"]', this.field);
    button.classList.toggle('chosen', value);
    if (this.touch) {
      button.innerHTML = icon(value ? 'play' : 'pause');
      button.setAttribute(
        'aria-label',
        value ? t('Nastavi', 'Resume') : t('Taktička pauza', 'Tactical pause'),
      );
    }
  }
  command(id: string, n: number) {
    const b = this.b,
      site = this.focus.site;
    switch (id) {
      case 'brief':
        if (!this.touch) return;
        if (this.root.classList.contains('o-scout')) this.cancel();
        else {
          this.cancel();
          this.root.classList.add('o-scout');
          this.scout();
          this.pane.scrollTop = 0;
        }
        break;
      case 'cancel':
        this.cancel();
        break;
      case 'pad':
        if (site === n) this.cancel();
        else this.choose(n);
        break;
      case 'speed':
        this.speed = (this.speed % 3) + 1;
        el('[data-pc="speed"]', this.field).textContent = this.speed + '×';
        break;
      case 'freeze':
        this.freeze(!this.frozen);
        break;
      case 'plus':
        this.magnify(this.zoom * 1.24);
        break;
      case 'minus':
        this.magnify(this.zoom / 1.24);
        break;
      case 'fit':
        this.magnify(1);
        break;
      case 'aid':
      case 'slide':
      case 'rally':
      case 'hero': {
        const was = this.focus.order === id;
        this.cancel();
        if (!was) {
          this.focus.order = id;
          if (id === 'rally') this.focus.site = site;
          this.root.classList.add('o-aim');
        }
        break;
      }
      case 'send':
        if (!b.wave && !b.bases.some(Boolean)) return notify(t('Prvo podigni kulu.', 'Build a tower first.'));
        if (b.act('send')) {
          this.freeze(false);
          this.cancel();
          this.save();
        }
        break;
      case 'build':
      case 'raise':
      case 'sell':
      case 'target':
      case 'skill':
        if (b.act(id === 'build' ? 'place' : id === 'sell' ? 'remove' : id, site, n)) {
          if (id === 'target') this.choose(site);
          else this.cancel();
          this.save();
        }
        break;
    }
    this.lastUI = '';
    // A frame can be expensive on phones. Show selection and cooldowns
    // synchronously so the next tap sees the current command state.
    if (this.touch) this.updateHud();
  }
  input(code: string) {
    const i = this.focus.site,
      order = this.focus.order;
    if (code === 'BracketLeft' || code === 'BracketRight') {
      const count = this.b.bases.length;
      const next =
        i === -1
          ? code === 'BracketLeft'
            ? count - 1
            : 0
          : (i + (code === 'BracketLeft' ? -1 : 1) + count) % count;
      this.magnify(1);
      this.choose(next);
      return true;
    }
    let command = (
      {
        KeyH: 'hero',
        KeyQ: 'skill',
        KeyW: 'aid',
        KeyE: 'slide',
        KeyP: 'freeze',
        KeyF: 'speed',
        Space: 'send',
        KeyT: 'target',
        KeyR: 'rally',
        KeyX: 'sell',
        Equal: 'plus',
        Minus: 'minus',
        Digit0: 'fit',
        KeyU: 'raise:0',
      } as Record<string, string>
    )[code];
    if (!order && i >= 0 && /^Digit[1-8]$/.test(code))
      command = (this.b.bases[i] ? 'raise:' : 'build:') + (Number(code.slice(-1)) - 1);
    if (!command) return false;
    const b = this.root.querySelector<HTMLButtonElement>('[data-pc="' + command + '"]');
    if (b && !b.disabled) b.click();
    return true;
  }
  // One optional cue at a time. Choosing another pad, aiming or taking
  // tactical pause must still leave all the usual controls available.
  private guide(hint: string) {
    const { b, focus, root } = this;
    let action = '';
    if (!focus.order && !this.frozen && !root.classList.contains('o-scout')) {
      if (!b.wave && !b.bases.some(Boolean)) {
        if (focus.site < 0) {
          action = 'pad:0';
          hint = this.touch ? t('Dodirni + na krivini', 'Tap + at the bend') : t('Izaberi + na krivini', 'Click + at the bend');
        } else {
          action = 'build:0';
          if (!this.touch) hint = t('Podigni kulu', 'Build a tower') + ' · 1';
        }
      } else if (!b.wave && focus.site < 0) {
        action = 'send';
        if (this.touch) hint = t('Pozovi prvi talas', 'Start the first wave');
      } else if (b.wave === 1 && focus.site < 0 && b.cleared && b.available && b.reward > 0) {
        action = 'send';
        hint = t('Pozovi ranije za zlato', 'Call early for gold');
      } else if (this.touch && b.wave === 1 && focus.site < 0 && b.time < 5 && this.watchDay === undefined) {
        hint = t('20 srca za tri zvjezdice', '20 hearts for three stars');
      } else if (b.wave === 1 && b.time >= 5 && b.cleared === 0 && b.bases[0]?.variant === 0 &&
                 b.bases[0].level === 1 && b.cash >= b.cost(0, 1)) {
        if (focus.site < 0) {
          action = 'pad:0';
          hint = this.touch ? t('Dodirni kulu za poboljšanje', 'Tap the tower to upgrade') : t('Izaberi kulu za poboljšanje', 'Select the tower to upgrade');
        } else if (focus.site === 0) {
          action = 'raise:0';
          if (!this.touch) hint = t('Poboljšaj kulu', 'Upgrade the tower') + ' · U';
        }
      }
    }
    const old = root.querySelector<HTMLElement>('.o-guide');
    if (old?.dataset.pc !== action) {
      old?.classList.remove('o-guide');
      if (action) root.querySelector(`[data-pc="${action}"]`)?.classList.add('o-guide');
    }
    return hint;
  }
  private info() {
    const b = this.b,
      h = b.hero,
      order = this.focus.order;
    el('#o-hp').textContent = String(b.hp);
    el('#o-gold').textContent = String(b.cash);
    el('#o-wave').textContent = String(b.wave) + (b.endless ? '' : ' / ' + b.field.waves.length);
    for (const [i, id] of (['hero', 'skill', 'aid', 'slide'] as const).entries()) {
      const cool = [h.hp <= 0 ? h.ready - b.time : 0, b.skill, b.powers.aid, b.powers.slide][i],
        node = el<HTMLButtonElement>('[data-pc="' + id + '"]', this.root);
      node.disabled =
        (i === 2 && b.restricted('aid')) ||
        (i === 3 && b.restricted('slide')) ||
        cool > 0.01 ||
        (i <= 1 && h.hp <= 0) ||
        (i > 0 && !b.wave);
      node.classList.toggle('chosen', order === id);
      if (this.touch && id !== 'skill') node.setAttribute('aria-pressed', String(order === id));
      el('output', node).textContent = cool > 0.01 ? Math.ceil(cool) + 's' : '';
    }
    let hint = this.touch
      ? this.touchHint()
      : order
        ? orderTitle(order) + ' · ' + this.aimPrompt()
        : this.frozen || this.focus.site >= 0
          ? this.pauseHint()
          : !b.wave
            ? !b.bases.some(Boolean)
              ? t('Klikni + za gradnju', 'Click + to build')
              : t('Pozovi prvi talas', 'Call the first wave') + '  ·  ' + legend('Space')
            : '';
    if (this.opening && b.wave < 3) hint = this.guide(hint);
    if (
      !hint &&
      !order &&
      this.focus.site < 0 &&
      b instanceof ValleyFront &&
      !b.boss &&
      b.time - b.report.notice < 4
    ) {
      hint =
        b.report.last === 'shield'
          ? t('Štitovi · koristi topove', 'Shields · use artillery')
          : b.report.last === 'scatter'
            ? t('Raštrkani · koristi kule', 'Spread out · use towers')
            : t('Prodor · pošalji junaka', 'Infiltrators · send hero');
    }
    if (!hint && this.watchDay === dayNumber() && !order && this.focus.site < 0 &&
        !this.root.classList.contains('o-scout') && b.wave === 1 && b.time < 5) hint = today().description;
    const message = el('.o-message', this.field);
    message.hidden = !hint;
    message.textContent = hint;
    const badge = el('.o-boss', this.field);
    badge.hidden = !b.boss || !!hint;
    if (b.boss) {
      let name = word(leaders[b.field.boss ?? 'ram'][0]);
      if (b instanceof ValleyFront && b.boss) {
        const e = b.boss;
        const threat =
          e.cast === 'charge'
            ? t('Juriš', 'Charge')
            : e.cast === 'barrage'
              ? t('Paljba', 'Barrage')
              : t('Zbor', 'Rally');
        name = e.cast
          ? threat + ' · ' + t('Junak ili odron', 'Hero or Rockfall')
          : (e.interrupted ?? 0) > b.time
            ? t('Prekinuto', 'Interrupted')
            : name + ' · ' + ['I', 'II', 'III'][(e.phase ?? 1) - 1];
        badge.classList.toggle('o-warning', !!e.cast);
      }
      el('strong', badge).textContent = name;
    }
    if (this.lastLane !== String(b.wave) && !this.root.classList.contains('o-choice')) this.scout();
    const send = el<HTMLButtonElement>('[data-pc="send"]', this.root);
    send.disabled = !b.available || (this.touch && !b.wave && !b.bases.some(Boolean));
    send.innerHTML =
      (this.touch ? '' : key('Space')) +
      (b.available
        ? b.wave
          ? t('Talas', 'Wave') + ' ' + (this.touch ? gold('+' + b.reward) : '+' + b.reward)
          : t('Kreni', 'Start wave')
        : b.last
          ? t('Posljednji', 'Final wave')
          : (this.touch ? icon('clock') : '') + 'Auto · ' + Math.ceil(b.countdown) + 's');
    el('.o-counter', this.root).innerHTML =
      icon('clock') + ' ' + time(b.time) + ' <span>' + t('Bodovi', 'Score') + '  ' + b.score + '</span>';
  }
  private aimPrompt() {
    if (this.focus.missed) return t('Ciljaj bliže putu', 'Aim closer to the road');
    if (this.focus.order === 'slide' && this.b instanceof ValleyFront)
      return this.touch
        ? t('◆ Blokiraj 5 s', '◆ Block 5s')
        : t('Ciljaj ◆ za prepreku od 5 s', 'Aim at ◆ to block the road for 5s');
    return this.touch ? t('Dodirni put', 'Tap the road') : t('Odaberi put', 'Select a road');
  }
  private pauseHint() {
    return this.b.available && this.b.wave
      ? t('Pauza · Pozovi talas za nastavak', 'Paused · Calling a wave resumes play')
      : t('Taktička pauza', 'Tactical pause');
  }
  private touchHint() {
    const { b, focus } = this;
    if (focus.order) {
      const undo = el('.o-abort', this.root);
      undo.innerHTML = `<span><small>${orderTitle(focus.order)}</small><b>${this.aimPrompt()}</b></span>${icon('close')}`;
      undo.setAttribute('aria-label', t('Otkaži', 'Cancel') + ' · ' + orderTitle(focus.order));
      return '';
    }
    if (focus.site >= 0 || this.root.classList.contains('o-scout')) return '';
    if (this.frozen) return this.pauseHint();
    if (!b.wave && !b.bases.some(Boolean)) return t('Dodirni + za gradnju', 'Tap + to build');
    return '';
  }
  private updateHud() {
    const b = this.b;
    const state = [b.cash, b.hp, b.wave, b.score, Math.floor(b.time * 4), b.mode, b.available, !!b.boss].join(
      '.',
    );
    if (this.lastUI !== state) {
      this.info();
      this.lastUI = state;
    }
  }
  draw() {
    const b = this.b;
    this.updateHud();
    if (b.boss) el<HTMLProgressElement>('.o-boss progress').value = b.boss.hp / b.boss.max;
    let f = this.focus;
    if (this.overSite >= 0 && f.site < 0 && !f.order) {
      const base = b.bases[this.overSite];
      f = {
        ...f,
        site: this.overSite,
        radius: b.radius(
          base?.variant ?? 0,
          base?.level ?? 1,
          b.field.sites[this.overSite],
          base?.fork ?? -1,
        ),
      };
    }
    this.art.reduced = reduced();
    if (this.opening && b.wave <= 1) {
      if (!b.wave) f.guideSite = 0;
      this.root.classList.toggle('o-still', this.art.reduced);
    }
    this.art.paint(b, f);
    this.view?.water?.(this.art.ctx, this.art.reduced ? 0 : b.time);
  }
  advance(dt: number) {
    const playing =
      !this.frozen && !this.root.classList.contains('o-scout') && (this.focus.site < 0 || !!this.focus.order);
    if (playing) {
      const previous = this.b.cleared;
      const fraction = this.b.frame(dt * this.speed * (this.focus.order ? 0.35 : 1), this.art.beforeStep);
      if (this.art.beforeStep) this.art.fraction = fraction;
      if (!__DEMO__ && this.b instanceof ValleyFront && this.b.cleared > previous && this.b.config.mode === 'story') {
        const { gain, patrol } = credit(this.b, previous);
        this.renown += gain;
        if (gain && !this.b.over) {
          const r = this.paintRank();
          const title = patrol ? t('Patrola završena', 'Patrol complete') : r.title;
          notify(title + ' · +' + gain + t(' ugleda', ' renown'));
        }
        this.save();
      }
      if (this.b.clock - this.lastSave > 360) this.save();
    }
    this.draw();
    this.insights?.(playing, this.art.rendered !== false);
  }
}
