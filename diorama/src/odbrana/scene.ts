import { ready, submitted } from './pacing.ts';
import { FieldArt } from '../../../mobile/odbrana/art.ts';
import type { Front } from '../../../mobile/odbrana/front.ts';
import type { Insets } from '../../../v2/src/map.ts';
import type { Focus } from '../../../v2/src/board.ts';
import { distance, type Point } from '../../../v2/src/field.ts';
import { Samples } from '../world/motion.ts';
import { stats, tick } from '../../../v2/src/battle.ts';
import { world } from '../world/stage.ts';
import { Ink, gold, ink, path, danger, aqua } from '../world/ink.ts';
import { pose, clamp } from '../world/carve.ts';
import { Valley } from './atlas.ts';
import { Landscape, air } from './valley.ts';
import { Garrisons, base } from './forts.ts';
import { unit } from './units.ts';
import { ValleyFront } from '../../../pc/odbrana/highlands.ts';
import { battlefieldOrders } from './orders.ts';
import { effects } from './effects.ts';

export class Diorama extends FieldArt {
  declare a: Valley;
  private ink!: Ink;
  private land!: Landscape;
  private battle!: Front;
  private forts = new Garrisons();
  private last = 0;
  private time = 0;
  private arrangement = '';
  private samples = new Samples();
  rendered = false;
  fraction = 1;
  beforeStep = () => {
    for (const unit of this.battle.friends) this.samples.capture(unit);
    for (const unit of this.battle.enemies) this.samples.capture(unit);
  };

  override resize(w: number, h: number, inset: Insets, b: Front) {
    const v = world(),
      atlas = new Valley(v, w, h, inset, !!this.live.closest('.o-theatre.touch'));
    if (!this.land || this.battle?.field !== b.field || this.a.portrait !== atlas.portrait) {
      this.land = new Landscape(atlas, b.field);
      this.samples = new Samples();
      this.fraction = 1;
    }
    this.battle = b;
    this.a = atlas;
    v.mount(this.live.parentElement!, w, h, this.land, air(b.field), this.land.walk, (v) =>
      this.land.build(v),
    );
    this.ink = new Ink(this.live, v);
    this.ctx = this.ink.c;
    this.viewport(1, 0, 0);
  }
  viewport(zoom: number, x: number, y: number) {
    this.a.frame(zoom, x, y);
    this.a.start(this.time, this.reduced);
    this.position();
  }
  private position() {
    const { a, battle: b } = this;
    for (const el of this.live.parentElement!.querySelectorAll<HTMLElement>('[data-pad]')) {
      const j = Number(el.dataset.pad),
        fort = b.bases[j];
      const p = a.screen(b.field.sites[j], fort ? 24 : 4);
      const w = clamp((fort ? 74 : 68) * a.u, 30, 178);
      Object.assign(el.style, {
        left: p.x + 'px',
        top: p.y + 'px',
        width: w + 'px',
        height: w * (fort ? 1.27 : 1) + 'px',
      });
    }
  }
  private routes(b: Front) {
    const a = this.a,
      i = this.ink,
      c = i.c,
      t = this.time;
    for (const road of b.field.roads) {
      if (b.mode === 'plan')
        for (let d = 66 + ((t * 38) % 127); d < road.length - 42; d += 127) {
          const p = a.screen(road.at(d), 2),
            q = a.screen(road.at(d + 7), 2);
          c.save();
          c.translate(p.x, p.y);
          c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
          const k = clamp(a.u, 0.53, 1.66);
          c.scale(k, k);
          c.globalAlpha = 0.46 + 0.19 * Math.cos(d * 0.028 + t);
          path(c, 'M-5 -6L5 0L-5 6L-2 0Z', '#ffebbb', '#642e1677', 1.6);
          c.restore();
        }
      const p = a.screen(road.at(1)),
        q = a.screen(road.at(27));
      c.save();
      c.translate(p.x, p.y);
      c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      const k = clamp(a.u, 0.51, 1.72);
      c.scale(k, k);
      path(c, 'M-12 -13L12 0L-12 13L-6 0Z', '#942a1c', ink, 5);
      path(c, 'M-12 -13L12 0L-12 13L-6 0Z', '#942a1c', '#ffc677', 1.56);
      path(c, 'M10 -8L18 0L10 8L14 0Z', gold, ink, 1);
      c.restore();
    }
  }
  private selection(b: Front, f: Focus) {
    const { a, ink: i } = this,
      c = i.c;
    const s = b.bases[f.site],
      site = b.field.sites[f.site];
    const join = (p: Point, q: Point, r: number) => {
      c.save();
      c.setLineDash([5, 5]);
      i.line(a.screen(p, 6), a.screen(q, 3), '#ffedb6', 2);
      c.restore();
      a.circle(i, q, r, gold, 2, '#ffde8d29');
    };
    if (site) {
      const r = f.radius ?? b.radius(s?.variant ?? 0, s?.level ?? 1, site, s?.fork ?? -1);
      a.circle(i, site, r, '#3526199f', 3);
      a.circle(i, site, r, gold, 1.8, '#ffd8541c', true);
      a.circle(i, site, 44, gold, 2.2, '#ffdb6920');
      if (s?.kind === 'company') join(s, s.flag, 26);
    }
    if ((b.hero.moving || f.order === 'hero') && b.hero.hp > 0) join(b.hero, b.hero.home, 22);
    if (f.order && f.aim) {
      const p = b.tap(f.aim);
      const ok = f.order !== 'rally' || (s && distance(p, s) <= stats('company', s.level, b.perks).range);
      a.circle(
        i,
        p,
        f.order === 'slide' ? 108 : f.order === 'aid' ? 53 : 29,
        ok ? aqua : danger,
        2.61,
        ok ? '#52f8ee30' : '#ff372736',
      );
    }
  }
  private foundations(b: Front, f: Focus) {
    const { a, ink: i } = this,
      c = i.c,
      v = a.v,
      t = this.time;
    const guide = b.mode === 'plan' && f.site < 0 && !b.bases.some(Boolean) && !f.order;
    for (const [idx, p] of b.field.sites.entries()) {
      const s = b.bases[idx],
        xyz = a.at(p);
      if (!v.visible(...xyz, 151)) continue;
      v.contact(...xyz, 37, 0.91, 0.62);
      if (!s) {
        v.put('pad', pose(...xyz), base);
        const q = a.screen(p, 10);
        const k = clamp(a.u, 0.63, 1.74);
        c.save();
        c.translate(q.x, q.y);
        c.scale(k, k * 0.87);
        if (f.order) c.globalAlpha = 0.44;
        if (a.u < 1.56) path(c, 'M-12 -3H-3V-12H3V-3H12V3H3V12H-3V3H-12Z', '#ffe0a0', '#351f15', 1.5);
        if (guide && idx === (f.guideSite ?? 1)) {
          c.translate(0, -58 + Math.cos(t * 4) * 6);
          path(c, 'M-6 -4V-12H6V-4H12L0 9L-12 -4Z', '#d54824', '#fff4c3', 2);
        }
        c.restore();
      } else {
        this.forts.post(a, b, s, this.reduced);
        const q = a.screen(p),
          k = clamp(a.u, 0.61, 1.29);
        c.save();
        c.translate(q.x, q.y + 29 * a.u);
        c.scale(k, k);
        for (let j = 0; j < s.level; j++) {
          c.save();
          c.translate((j - (s.level - 1) * 0.5) * 10, 0);
          path(c, 'M0 -5L5 0L0 5L-5 0Z', s.fork === 0 ? aqua : s.fork === 1 ? '#f79035' : gold, ink, 1.66);
          c.restore();
        }
        c.restore();
      }
    }
  }
  override paint(b: Front, f: Focus) {
    const { a, ink: i, reduced: low } = this,
      v = a.v;
    this.rendered = ready(a, b.over);
    if (!this.rendered) return;
    const now = performance.now(),
      dt = clamp((now - this.last) * 0.001, 0, 0.1);
    this.last = now;
    const arrangement = b.bases.map((x) => (x ? '1' : '0')).join('');
    if (arrangement !== this.arrangement) {
      this.position();
      this.arrangement = arrangement;
    }
    this.samples.fraction = this.fraction;
    const clock = Math.max(0, b.time - (1 - this.fraction) * tick);
    this.time = low ? 0 : clock;
    a.start(this.time, low);
    i.reset();
    this.land.animate(v);
    this.routes(b);
    this.selection(b, f);
    this.foundations(b, f);
    if (b instanceof ValleyFront) battlefieldOrders(a, i, b, f, this.land.river, low);
    for (const u of b.enemies) unit(a, i, b, u, low, 0, this.samples.at(u), clock);
    for (const u of b.friends) unit(a, i, b, u, low, 0, this.samples.at(u), clock);
    this.effects = this.effects.filter((e) => b.time >= e.start && b.time - e.start < e.life);
    effects(a, i, b, this.effects, low, b.time - clock);
    i.weather(b.field.weather === 'frost' ? 'snow' : b.field.weather, this.time, low);
    v.end(dt);
    submitted();
  }
}
