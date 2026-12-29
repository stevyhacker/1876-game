import { icon, type SymbolName } from '../../src/art/icons.ts';
import type { Focus } from '../../v2/src/board.ts';
import type { Order } from '../../v2/src/battle.ts';
import { t, word, english, pulse, write, record } from '../core/platform.ts';
import { titleOf, waveName, leaders } from './campaign.ts';
import { heroes, designs } from './arsenal.ts';
import { button, small, money, pic } from './pages.ts';
import { FieldArt, portrait, iconsWithin } from './art.ts';
import { seal, vows } from './vows.ts';
import { card, victories, equipped } from './book.ts';
import type { Front } from './front.ts';
const one = (s: string) => document.querySelector<HTMLElement>('#arena ' + s)!;
const setting = (k: Order) =>
  ({
    hero: t('Pomjeri', 'Move'),
    aid: t('Pojačanje', 'Recruits'),
    slide: t('Odron', 'Rockfall'),
    rally: t('Zbor', 'Rally'),
  })[k];
const metric = (id: string, s: SymbolName | null) =>
  `<span>${id === 'talas' && equipped() >= 0 ? seal(equipped()) : s ? icon(s) : '<i></i>'}<b id="${id}"></b></span>`;
const tool = (key: string, image: string, label: string) =>
  button(key, image + `<b>${label}</b><i></i>`, 'power', false, label);
export class Controls {
  b: Front;
  area: HTMLElement;
  art: FieldArt;
  focus: Focus = { site: -1, order: null, aim: null, preview: null };
  speed = 1;
  notify: (s: string) => void;
  private tray: HTMLElement;
  private coins: HTMLElement;
  private hp: HTMLElement;
  private wave: HTMLElement;
  private send: HTMLButtonElement;
  private lastStamp: string | number = -1;
  private lastSave = 0;
  private powers: HTMLButtonElement[];
  private tutorial: HTMLElement;
  private chief: HTMLElement;
  private coach = true;
  private pointer = -1;
  constructor(area: HTMLElement, battle: Front, notify: (s: string) => void) {
    this.b = battle;
    this.area = area;
    this.notify = notify;
    this.coach = battle.field.id === 0 && victories() === 0 && battle.config.mode === 'story';
    const h = battle.config.hero;
    area.innerHTML = `<canvas class="terrain"></canvas><canvas class="action"></canvas><div class="ground"></div>
   <div class="defencebar">${small('pause', 'pause', t('Pauza', 'Pause'))}
   <div>${metric('life', 'heart')}${metric('zlato', null)}${button('scout', metric('talas', 'flag'), 'wave-info')}</div>
   ${button('speed', '1×', 'orb', false, t('Brzina', 'Speed'))}</div>
   <div class="coach"></div><div class="captain" hidden><b></b><progress max="100"></progress></div>
   <div class="arsenal">
   ${tool('move', portrait(h), heroes[h].name)}
   ${tool('skill', icon('seal'), word(heroes[h].ability))}
   ${tool('aid', icon(battle.restricted('aid') ? 'lock' : 'flag'), setting('aid'))}
   ${tool('slide', icon(battle.restricted('slide') ? 'lock' : 'dash'), setting('slide'))}
   ${button('send', icon('play') + '<b></b>', 'power march')}
   </div><div class="builder" hidden></div>`;
    this.art = new FieldArt(area, matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.tray = one('.builder');
    this.coins = one('#zlato');
    this.hp = one('#life');
    this.wave = one('#talas');
    this.tutorial = one('.coach');
    this.chief = one('.captain');
    this.send = one('.march') as HTMLButtonElement;
    this.powers = Array.from(area.querySelectorAll<HTMLButtonElement>('.arsenal .power'));
    const terrain = one('.ground');
    terrain.innerHTML =
      battle.field.roads
        .map((_, i) =>
          button('scout:' + i, '', 'road-scout', false, t('Pregled neprijatelja', 'Enemy preview')),
        )
        .join('') +
      battle.bases
        .map((_, i) => button('site:' + i, '', 'buildpad', false, t('Gradilište', 'Build site') + ' ' + (i + 1)))
        .join('');
    const point = (e: PointerEvent) => {
      const p = this.art.a.world({ x: e.clientX, y: e.clientY });
      if (!this.art.a.aimPoint(this.b, this.focus.order, p)) return null;
      return { x: Math.max(0, Math.min(1000, p.x)), y: Math.max(0, Math.min(600, p.y)) };
    };
    // Mobile engines can retarget the synthetic click to a building under the finger
    // after the aim overlay disappears. Consume it until the next actual pointer.
    let aimed = false;
    terrain.addEventListener(
      'click',
      (e) => {
        if (aimed) {
          e.preventDefault();
          e.stopImmediatePropagation();
          aimed = false;
        }
      },
      true,
    );
    terrain.onpointerdown = (e) => {
      aimed = false;
      if (!this.focus.order || this.pointer !== -1) return;
      this.pointer = e.pointerId;
      terrain.setPointerCapture(this.pointer);
      this.focus.aim = point(e);
    };
    terrain.onpointermove = (e) => {
      if (this.pointer === e.pointerId) this.focus.aim = point(e);
    };
    terrain.onpointercancel = () => {
      this.pointer = -1;
      this.focus.aim = null;
    };
    terrain.onpointerup = (e) => {
      if (this.pointer !== e.pointerId || !this.focus.order) return;
      this.pointer = -1;
      aimed = true;
      const p = point(e);
      this.focus.aim = null;
      if (!p) {
        // Keep feedback on the targeting control so a successful retry clears it.
        this.focus.missed = true;
        return this.info();
      }
      if (this.b.act(this.focus.order, p.x, p.y, this.focus.site)) {
        this.cancel();
        this.checkpoint();
        pulse('firm');
      } else this.notify(t('Odaberi put u dometu.', 'Choose a road in range.'));
    };
    terrain.onclick = (e) => {
      if (e.target === terrain && !this.focus.order) this.cancel();
    };
    this.resize();
    this.draw();
  }
  resize() {
    const a = this.area,
      t = one('.defencebar').getBoundingClientRect(),
      height = a.clientHeight,
      w = a.clientWidth;
    const insets = {
      top: t.bottom + 3,
      // Keep the 44px scout target below the coaching pill. Reserve the
      // space through the whole battle so the road never jumps under a tap.
      portraitGap: 66,
      bottom: height - one('.arsenal').getBoundingClientRect().top + 2,
      left: t.left - 7,
      right: w - t.right - 7,
    };
    this.art.resize(w, height, insets, this.b, this.b.field.terrain, 1876 + this.b.field.id);
    // Match the painted entry badges in Board.march. Keep tower pads on top.
    for (const [i, p] of this.area.querySelectorAll<HTMLElement>('.road-scout').entries()) {
      const pos = this.art.a.screen(this.b.field.roads[i].at(1));
      p.style.left = pos.x + 'px';
      p.style.top = pos.y + 'px';
    }
    for (const [i, p] of this.area.querySelectorAll<HTMLElement>('.buildpad').entries()) {
      const pos = this.art.a.screen(this.b.field.sites[i]);
      const size = Math.max(44, Math.min(82, 80 * this.art.a.u));
      Object.assign(p.style, {
        left: pos.x + 'px',
        top: pos.y + 'px',
        width: size + 'px',
        height: size + 'px',
      });
    }
    if (!this.tray.hidden) this.align();
  }
  checkpoint() {
    const b = this.b;
    if (!b.over && (b.endless || b.moves.length)) write(card(b.config.mode), b.checkpoint());
    this.lastSave = b.clock;
  }
  cancel() {
    const active = this.focus.site >= 0 || !!this.focus.order;
    this.pointer = -1;
    this.focus = { site: -1, order: null, aim: null, preview: null };
    this.tray.hidden = true;
    this.area.classList.remove('shopping', 'aiming');
    this.lastStamp = -1;
    return active;
  }
  private align() {
    const where = this.art.a.screen(this.b.field.sites[this.focus.site]);
    this.tray.classList.toggle('upper', where.y > this.art.a.height * 0.5);
  }
  private choose(index: number) {
    const b = this.b,
      s = b.bases[index],
      p = b.field.sites[index];
    if (!p) return;
    this.cancel();
    this.focus.site = index;
    this.area.classList.add('shopping');
    let title, content;
    if (!s) {
      if (b.vow === 0 && b.limited(0)) {
        this.cancel();
        this.notify(word(vows[b.vow].detail));
        return;
      }
      title = t('Podigni na ovom mjestu', 'Build here');
      content = `<div class="market">${designs
        .map((d, i) => {
          const cost = b.cost(i);
          return button(
            'place:' + i,
            pic(i) +
              `<b>${word(d.title)}</b><small>${word(d.role)}</small>` +
              (b.limited(i) ? icon('lock') : money(cost)),
            '',
            b.limited(i) || cost > b.cash,
          );
        })
        .join('')}</div>`;
      this.focus.radius = b.radius(0, 1, p);
    } else {
      const v = s.variant,
        d = designs[v],
        cost = b.cost(v, s.level);
      title = word(s.level === 3 ? d.forks[s.fork].name : d.title) + ' · ' + ['I', 'II', 'III'][s.level - 1];
      content = `<div class="levels">${
        s.level === 1
          ? button(
              'raise:0',
              pic(v, 2) +
                `<span><b>${t('Poboljšaj', 'Improve')} · II</b><small>${word(d.role)}</small></span>` +
                money(cost),
              'upgrade',
              cost > b.cash,
            )
          : s.level === 2 && b.levelCap === 2
            ? `<div class="upgrade">${icon('lock')}${word(vows[b.vow].detail)}</div>`
            : s.level === 2
              ? d.forks
                  .map((f, i) =>
                    button(
                      'raise:' + i,
                      `<span><b>${word(f.name)}</b><small>${word(f.tip)}</small></span>` + money(cost),
                      'upgrade',
                      cost > b.cash,
                    ),
                  )
                  .join('')
              : `<div class="upgrade">${pic(v, 3)}${word(d.forks[s.fork].tip)}</div>`
      }</div>
    <div class="orders">
    ${[0, 2, 4].includes(v) ? button('target', icon('target') + (s.priority === 'first' ? t('Prvi', 'First') : t('Najjači', 'Strongest'))) : v === 1 ? button('rally', icon('flag') + setting('rally')) : ''}
    ${button('remove', t('Prodaj', 'Sell') + ' +' + money(b.refund(s)))}</div>`;
      this.focus.radius = b.radius(v, s.level, p, s.fork);
    }
    this.tray.innerHTML = `<div class="traytitle"><b>${title}</b>${money(b.cash)}${small('cancel', 'close', t('Zatvori', 'Close'))}</div>${content}`;
    this.align();
    this.tray.hidden = false;
    this.tray.scrollTop = 0;
    iconsWithin(this.tray);
    for (const node of this.tray.querySelectorAll<HTMLButtonElement>('.market button')) {
      node.onpointerdown = () => {
        const v = Number(node.dataset.action!.split(':')[1]);
        this.focus.radius = this.b.radius(v, 1, p);
      };
    }
    this.lastStamp = -1;
  }
  command(id: string, n: number) {
    const b = this.b,
      index = this.focus.site;
    switch (id) {
      case 'cancel':
        this.cancel();
        return;
      case 'speed':
        this.speed = 3 - this.speed;
        one('[data-action=speed]').textContent = this.speed + '×';
        return;
      case 'site':
        if (!this.focus.order) {
          if (index === n) this.cancel();
          else this.choose(n);
        }
        return;
      case 'move':
      case 'rally':
      case 'aid':
      case 'slide': {
        const order = id === 'move' ? 'hero' : id,
          already = this.focus.order === order;
        this.cancel();
        if (!already) {
          this.focus.order = order;
          if (order === 'rally') this.focus.site = index;
          this.area.classList.add('aiming');
        }
        return;
      }
      case 'skill':
        if (!b.act('skill')) return;
        break;
      case 'place':
      case 'raise':
      case 'remove':
      case 'target':
        if (index < 0 || !b.act(id, index, n)) return;
        if (id === 'target') {
          this.choose(index);
          this.checkpoint();
          return;
        }
        break;
      case 'send':
        if (!b.wave && !b.bases.some(Boolean)) {
          this.notify(t('Prvo podigni kulu.', 'Build a tower first.'));
          return;
        }
        if (!b.act('send')) return;
        break;
      default:
        return;
    }
    this.cancel();
    pulse('firm');
    this.checkpoint();
  }
  private info() {
    const b = this.b,
      order = this.focus.order;
    this.hp.textContent = String(b.hp);
    this.coins.textContent = String(b.cash);
    const count = b.wave + (b.endless ? '' : '/' + b.field.waves.length);
    if (this.wave.textContent !== count) {
      this.wave.textContent = count;
      this.wave.closest('button')!.setAttribute(
        'aria-label',
        t('Talas', 'Wave') + ' ' + count + ' · ' + t('Pregled neprijatelja', 'Enemy preview'),
      );
    }
    const h = this.b.hero.hp <= 0;
    for (const [i, cool] of [h ? b.hero.ready - b.time : 0, b.skill, b.powers.aid, b.powers.slide].entries()) {
      const button = this.powers[i];
      button.disabled =
        (i === 2 && b.restricted('aid')) ||
        (i === 3 && b.restricted('slide')) ||
        cool > 0.01 ||
        ((i === 0 || i === 1) && h) ||
        (i > 0 && !b.wave);
      button.classList.toggle('active', !!order && order === ['hero', null, 'aid', 'slide'][i]);
      button.querySelector('i')!.textContent = cool > 0.01 ? Math.ceil(cool).toString() : '';
    }
    const call = this.send.querySelector('b')!;
    this.send.disabled = !b.available;
    const caption = b.available
      ? b.wave
        ? t('Pozovi', 'Call') + ' +' + b.reward
        : t('Pozovi', 'Start')
      : b.last
        ? t('Kraj', 'Final')
        : Math.ceil(b.countdown) + 's';
    if (call.textContent !== caption) call.textContent = caption;
    if (b.available && b.wave) {
      const label = t('Pozovi talas', 'Call wave') + ' ' + (b.wave + 1) + t(' · Zlato +', ' · Gold +') + b.reward;
      if (this.send.getAttribute('aria-label') !== label) this.send.setAttribute('aria-label', label);
    } else if (this.send.hasAttribute('aria-label')) this.send.removeAttribute('aria-label');
    const showOrder = order && !(order === 'rally' && !this.tray.hidden);
    const prompt = this.focus.missed ? t('Ciljaj bliže putu', 'Aim closer to the road') : t('Dodirni put', 'Tap a road');
    const hint = showOrder
      ? setting(order) + ' · ' + prompt
      : !b.wave && b.vow !== -1
        ? word(vows[b.vow].detail)
        : !b.wave
          ? this.coach
            ? !b.bases.some(Boolean)
              ? t('Dodirni + kraj puta', 'Tap + by the road')
              : t('Pozovi prvi talas', 'Call the first wave')
            : titleOf(b.field.id, english) + ' · ' + b.field.waves.length + ' ' + t('talasa', 'waves')
          : b.wave === 1 && this.coach && b.time > 8 && b.time < 15 && !b.bases.some((base) => base && base.level > 1)
            ? t('Dodirni kulu za poboljšanje', 'Tap a tower to upgrade')
            : '';
    const coach = hint && this.tray.hidden ? hint : '';
    if (this.tutorial.dataset.coach !== coach) {
      this.tutorial.dataset.coach = coach;
      this.tutorial.innerHTML = order && coach ? button('cancel', coach + icon('close')) : coach;
    }
    this.chief.hidden = !b.boss || !!hint || !this.tray.hidden;
    if (b.boss) {
      const order = b.signal;
      const name = word(leaders[b.field.boss ?? 'ram'][0]);
      const tactic = order?.kind === 'barrage' ? t('Paljba', 'Barrage') : t('Zbor', 'Rally');
      const counter = this.powers[3].disabled ? t('Junak', 'Hero') : t('Junak ili odron', 'Hero or rockfall');
      this.chief.querySelector('b')!.textContent = order
        ? tactic + ' ' + Math.ceil(order.until - b.time) + 's · ' + counter
        : b.interrupted ? t('Naredba prekinuta!', 'Order stopped!') : name;
    }
  }
  announce() {
    this.notify(t('Talas', 'Wave') + ' ' + this.b.wave + ' · ' + waveName(this.b.wave - 1, english));
  }
  draw() {
    const b = this.b,
      stamp = [b.cash, b.hp, b.wave, Math.floor(b.time * 4), b.mode, b.available, +!!b.boss].join('.');
    if (this.lastStamp !== stamp) {
      this.lastStamp = stamp;
      this.info();
    }
    if (b.boss) this.chief.querySelector('progress')!.value = (100 * b.boss.hp) / b.boss.max;
    this.art.paint(b, this.focus);
  }
  advance(dt: number) {
    // Keep the same battle and orders while the WebView recovers the scene.
    if (this.art.unavailable) return;
    if (this.art.needsRepaint()) this.resize();
    if (this.tray.hidden) {
      const minute = Math.floor(this.b.clock / 3600);
      this.b.frame(dt * this.speed * (this.focus.order ? 0.35 : 1));
      if (this.b.clock - this.lastSave >= 360) this.checkpoint();
      if (Math.floor(this.b.clock / 3600) > minute) record('minutes');
    }
    this.draw();
  }
}
