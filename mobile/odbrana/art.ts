import { Board, type Focus } from '../../v2/src/board.ts';
import { clearFortArt, foundation, logo } from '../../v2/src/fort.ts';
import type { Base, Enemy, Friend } from '../../v2/src/battle.ts';
import type { Atlas } from '../../v2/src/map.ts';
import { halo, ink, path, stroke } from '../../v2/src/stone.ts';
import { oval, poly, surface, type Pen } from '../../src/art/land.ts';
import { clamp, lerp, smooth } from '../../src/math.ts';
import { designs, heroes } from './arsenal.ts';
import type { Fort, Front } from './front.ts';
import type { Stage } from './campaign.ts';
import { cameo } from '../core/portraits.ts';
const gold = '#ffce71',
  bright = '#fff0c1';
export const portrait = (i: number) => cameo(i, heroes[i].color);
function hawk(c: Pen, flap: number) {
  const h = 15 + 10 * Math.cos(flap * 13);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    poly(c, ink, [0, -1, 9, -9, 33, -h, 25, -h + 9, 29, -h + 8, 15, 2, 3, 5]);
    stroke(c, gold, 2, [5, -1, 13, -7, 27, -h + 3]);
    c.restore();
  }
  oval(c, ink, 0, 1, 5, 10);
  oval(c, bright, 0, -6, 4, 4);
  poly(c, '#e78928', [-1, -7, 6, -5, 1, -3]);
}
function cottage(c: Pen, color: string, n: number) {
  const y = -29 - (n - 1) * 8;
  path(c, 'M-27 0V' + y + 'L14 ' + (y - 2) + 'L26 ' + (y + 1) + 'V3L-11 8Z', '#d5ae72', ink, 2.6);
  poly(c, '#754834', [15, y, 25, y + 1, 25, 3, 14, 5]);
  for (let i = 0; i < 4; i++) {
    const x = i * 10 - 24;
    path(c, 'M' + x + ' -5v-12h6v12Z', ink);
    stroke(c, gold, 1.7, [x + 2, -8, x + 2, -15]);
  }
  poly(c, ink, [-36, y, -13, y - 26, 14, y - 23, 36, y, -4, y + 7]);
  poly(c, color, [-29, y - 2, -12, y - 22, 11, y - 20, 28, y - 1, -4, y + 3]);
  for (let j = 0; j < 3; j++) stroke(c, '#ffe7a9', 2, [-11 + j * 9, y - 20 + j * 2, -26 + j * 18, y - 2]);
}
const cache = new Map<number, HTMLCanvasElement>();
function emblem(type: number, n: number) {
  if (type < 4) return logo(designs[type].shape, n);
  const key = 10 * type + n;
  if (cache.has(key)) return cache.get(key)!;
  const c = surface(100, 132, 2);
  c.translate(50, 112);
  foundation(c, true);
  if (type === 4) {
    cottage(c, '#406d72', n);
    c.translate(2, -61 - (n - 1) * 8);
    hawk(c, 0.1);
  } else if (type === 5) {
    for (const k of [-1, 1]) {
      stroke(c, ink, 6, [k * 22, 0, k * 22, -34 - n * 5]);
      stroke(c, '#df9442', 2, [k * 22, 0, k * 22, -34 - n * 5]);
    }
    path(c, 'M-29 -16L-29 2Q-1 17 29 2V-16Z', '#b98d5f', ink, 2.5);
    for (let j = -2; j <= 2; j++) stroke(c, ink, 1.25, [j * 11, -14, j * 11, 3]);
    oval(c, ink, 0, -16, 31, 12);
    oval(c, '#ffdd90', 0, -16, 27, 9);
    oval(c, '#278a8a', 0, -15, 23, 7);
    oval(c, '#a2f5e9', -7, -14, 10, 2);
    c.translate(0, -n * 5);
    path(c, 'M-34 -37L-5 -60L33 -38L8 -32Z', '#397a70', ink, 3);
    stroke(c, bright, 2, [-29, -38, -5, -56, 21, -40]);
    stroke(c, ink, 2, [0, -36, 0, -12]);
  } else if (type === 6) {
    path(c, 'M9 -18V-71H24V-15Z', '#ac6543', ink, 3);
    path(c, 'M6 -69V-76H28V-69Z', '#ffd085', ink, 2);
    cottage(c, '#ab3420', n);
    path(c, 'M-14 5V-14Q0 -34 13 -14V3Z', ink);
    path(c, 'M-10 1L-7 -11L-3 -5L2 -19L10 1Z', '#ff7a20');
    oval(c, gold, 0, -1, 7, 3);
  } else {
    cottage(c, '#bb3220', n);
    for (let i = 0; i < 6; i++) {
      const x = -30 + i * 10;
      path(c, 'M' + x + ' -35h10l3 14q-6 9-11 2Z', i % 2 ? '#d54923' : bright, ink, 1.5);
    }
    path(c, 'M-29 -8L17 -11L27 0L-22 7Z', '#a76a32', ink, 2);
    for (let j = 0; j < 6; j++) oval(c, j % 2 ? gold : '#a03d17', j * 7 - 20, -10, 4, 4);
  }
  cache.set(key, c.canvas);
  return c.canvas;
}
export function iconsWithin(root: HTMLElement) {
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas[data-post]')) {
    const type = Number(canvas.dataset.post),
      level = Number(canvas.dataset.lv ?? 1);
    const c = canvas.getContext('2d')!;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(emblem(type, level), 6, level === 1 ? -32 : -16, 104, 139);
  }
}
export function postcard(canvas: HTMLCanvasElement, m: Stage) {
  const c = canvas.getContext('2d')!;
  c.save();
  const w = canvas.width,
    h = canvas.height;
  c.scale(w / 1000, h / 600);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const dark = ['#26433d', '#384a50', '#202d42', '#513430'][m.terrain];
  const g = c.createLinearGradient(0, 0, 300, 600);
  g.addColorStop(0, ['#a0ad6c', '#8cada3', '#728694', '#c68e58'][m.terrain]);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.fillRect(0, 0, 1000, 600);
  for (let i = 0; i < 74; i++) {
    const x = (i * 277) % 1050,
      y = (i * 141 + m.id * 7) % 643;
    c.globalAlpha = i % 3 ? 0.18 : 0.34;
    poly(c, dark, [x - 80, y, x, y - 80 - (i % 4) * 23, x + 101, y]);
    poly(c, bright, [x - 80, y, x, y - 80 - (i % 4) * 23, x - 12, y - 22]);
  }
  c.globalAlpha = 1;
  if (m.terrain === 1) stroke(c, '#4480a0', 65, [500, 0, 525, 330, 473, 600]);
  if (m.size) c.scale(1000 / m.size.width, 600 / m.size.height);
  for (const w of [41, 28, 6])
    for (const road of m.roads) {
      c.setLineDash(w === 6 ? [14, 18] : []);
      stroke(
        c,
        w === 41 ? ink : w === 6 ? '#ac6a3c' : '#fce5ad',
        w,
        road.dots.flatMap((p) => [p.x, p.y]),
      );
    }
  c.setLineDash([]);
  for (const p of m.sites) {
    oval(c, ink, p.x, p.y, 21, 21);
    oval(c, gold, p.x, p.y, 14, 14);
  }
  const end = m.roads[0].dots.at(-1)!;
  stroke(c, ink, 11, [end.x, end.y, end.x, end.y - 130]);
  path(c, 'M' + end.x + ' ' + (end.y - 124) + 'l-123 -21v84l123 17Z', '#bb3920', bright, 5);
  stroke(c, bright, 12, [end.x - 91, end.y - 103, end.x - 34, end.y - 93]);
  stroke(c, bright, 12, [end.x - 61, end.y - 126, end.x - 61, end.y - 70]);
  c.restore();
}
export class FieldArt extends Board {
  private ground = this.backdrop.getContext('2d', { willReadFrequently: true })!;
  private restored = false;
  private nextCheck = 0;
  constructor(container: HTMLElement, reduced: boolean) {
    super(container, reduced);
    for (const layer of [this.live, this.backdrop]) {
      layer.addEventListener('contextrestored', () => {
        this.restored = true;
        this.nextCheck = 0;
      });
    }
  }

  get unavailable() {
    return this.ctx.isContextLost?.() || this.ground.isContextLost?.();
  }

  // On a Retina screen a reset drops the drawing scale to 1 while leaving
  // the canvas size and all the touch targets intact. Some WebViews do this
  // without a restore event. Check the transform, without reading pixels.
  needsRepaint() {
    const now = performance.now();
    if (now < this.nextCheck) return false;
    this.nextCheck = now + 500;
    const reset = (c: Pen) => Math.abs(c.getTransform().a * this.a.width - c.canvas.width) > 1.01;
    if (!this.restored && !reset(this.ctx) && !reset(this.ground)) return false;
    this.restored = false;
    clearFortArt();
    cache.clear();
    return true;
  }

  protected drawUnit(c: Pen, a: Atlas, unit: Enemy | Friend, t: number, b: Front) {
    const h = b.config.hero;
    if (unit === b.hero && h !== 0) {
      const p = a.screen(unit),
        dir = a.facing(unit),
        hue = heroes[h].color;
      const run = unit.run,
        pace = unit.stride * 0.19,
        wave = Math.sin(t * 5) * 1.4;
      const lift = Math.abs(Math.sin(pace)) * 3 * run + 0.9 * Math.sin(t * 3);
      c.save();
      c.translate(p.x, p.y);
      c.scale(a.u, a.u);
      halo(c, 0, -18, 43, '#ffc03f99');
      oval(c, ink, 0, 0, 22, 7);
      oval(c, gold, 0, 0, 20, 5);
      oval(c, '#5a4323', 0, 0, 17, 4);
      c.save();
      c.scale(dir, 1);
      for (const side of [1, -1]) {
        const heel = side * (5 + Math.cos(pace) * 10 * run),
          y = Math.min(0, side * Math.sin(pace) * 10 * run);
        stroke(c, ink, 8, [0, -22, heel * 0.6 + 3, -12, heel, y, heel + 4, y]);
        stroke(c, bright, 4, [0, -20, heel * 0.6 + 3, -12, heel, y - 3]);
      }
      c.translate(0, -lift);
      c.rotate(0.08 * run + 0.16 * unit.swing);
      path(c, 'M-5 -47L-17 -32L-20 -11L-8 -14L5 -35Z', hue, ink, 2);
      poly(c, hue, [-9, -39, -27 - 8 * run, -31 + wave, -16, -34, -23, -16 - wave, -7, -24]);
      path(c, 'M-7 -43Q0 -48 8 -41L6 -29L11 -14L-12 -14L-6 -29Z', bright, ink, 2);
      path(c, 'M-8 -43L-3 -46L1 -32L6 -44L8 -39L4 -28L-5 -28Z', hue, ink, 1);
      stroke(c, '#bc3317', 4, [-6, -29, 7, -28]);
      stroke(c, ink, 1.5, [-10, -18, 8, -18]);
      oval(c, ink, 0, -50, 9, 10);
      oval(c, '#ffbd6e', 2, -50, 6.5, 8);
      oval(c, ink, 6, -51, 1, 1);
      if (h === 2) {
        path(c, 'M-9 -54L-9 -61L7 -61L9 -55Z', '#c63b25', ink, 2);
        path(c, 'M-4 -49L2 -46L10 -48L7 -37L-1 -40Z', '#dfc698', ink, 1.2);
      } else {
        path(c, 'M9 -55Q-5 -68 -10 -53L-12 -44L-19 -37L-6 -41L-2 -53Z', hue, ink, 2);
        if (h === 3) path(c, 'M-6 -56Q-16 -68 -21 -62L-9 -53Z', bright, ink, 1);
        else stroke(c, '#ffdb77', 2, [-2, -56, -9, -47, -17, -43]);
      }
      const hand = 13 + unit.swing * 7 + Math.sin(pace) * 3 * run;
      stroke(c, ink, 8, [3, -40, 7, -34, hand, -36]);
      stroke(c, gold, 4, [3, -40, 7, -34, hand, -36]);
      if (h === 1) path(c, 'M12 -33L19 -33L21 -21L12 -21Z', '#be6927', gold, 2);
      if (h === 3) {
        c.translate(-21 + Math.sin(t * 2) * 10, -51 - wave * 3);
        c.scale(0.7, 0.7);
        hawk(c, t);
      }
      c.restore();
      if (unit.hp < unit.max) {
        stroke(c, ink, 6, [-16, -77, 16, -77]);
        stroke(c, '#8aff9d', 3, [-16, -77, -16 + (32 * unit.hp) / unit.max, -77]);
      }
      if (unit.hurt > 0.05) halo(c, 0, -23, 28, '#fff6c0d8');
      c.restore();
      return;
    }
    const chief = 'kind' in unit && unit.kind === 'chief';
    if (chief && b.bossVeil) {
      c.save();
      c.globalAlpha = 0.45;
    }
    super.drawUnit(c, a, unit, t, b);
    if (chief && b.bossVeil) c.restore();
    if (chief) {
      const p = a.screen(unit);
      c.save();
      c.translate(p.x, p.y);
      c.scale(a.u, a.u);
      const mark = { drummer: '✥', banner: '✦', ram: '⬟', marshal: '✹', rider: '»', shade: '☽' }[
        b.field.boss ?? 'ram'
      ];
      oval(c, ink, -24, -49, 11, 11);
      c.fillStyle = gold;
      c.textAlign = 'center';
      c.font = 'bold 15px Source, sans-serif';
      c.fillText(mark, -24, -44);
      c.restore();
    }
  }
  protected drawPost(c: Pen, a: Atlas, post: Base, time: number, selected: boolean) {
    const b = post as Fort;
    const p = a.screen(b);
    if (b.variant < 4) super.drawPost(c, a, b, time, selected);
    else {
      c.save();
      c.translate(p.x, p.y + 6 * a.u);
      c.scale(a.u, a.u * (this.reduced ? 1 : smooth((time - b.born) / 0.26)));
      if (selected) halo(c, 0, -28, 53, '#ffdf8fbb');
      c.drawImage(emblem(b.variant, b.level), -50, -112, 100, 132);
      if (b.variant === 6) halo(c, 0, -5, this.reduced ? 12 : 14 + Math.sin(time * 7) * 4, '#ff8e3bb0');
      for (let i = 0; i < b.level; i++) oval(c, gold, (i - (b.level - 1) / 2) * 12, 11, 4, 4);
      c.restore();
    }
    if (b.fork !== -1) {
      c.save();
      c.translate(p.x + 23 * a.u, p.y + 4 * a.u);
      c.scale(a.u, a.u);
      path(c, 'M-11 -14L0 -19L11 -14L9 0L0 9L-9 0Z', b.fork ? '#146063' : '#9b231c', bright, 1.8);
      stroke(c, bright, 3, [-5, 0, 0, -11, 5, 0]);
      if (b.fork) stroke(c, gold, 2, [-6, -3, 6, -3]);
      c.restore();
    }
  }
  paint(b: Front, f: Focus) {
    super.paint(b, f);
    const { a, ctx: c } = this;
    const t = this.reduced ? 0 : b.time;
    c.save();
    const weather = b.field.weather;
    if (weather === 'mist' || weather === 'night') {
      for (const s of b.bases)
        if (s?.variant === 3) {
          const p = a.screen(s);
          halo(c, p.x, p.y, 175 * a.u, '#ffcc7536');
        }
    }
    if (!this.reduced && ['frost', 'wind', 'rain', 'mist'].includes(weather)) {
      const fog = weather === 'mist';
      for (let i = 0; i < (fog ? 12 : 62); i++) {
        const x = ((i * 117 + t * (fog ? 8 : weather === 'wind' ? 175 : 48)) % (a.width + 200)) - 100;
        const y =
          ((i * 91 + t * (weather === 'wind' ? 15 : weather === 'rain' ? 411 : 43)) % (a.height + 22)) - 11;
        if (weather === 'rain') stroke(c, '#cfefff77', 1.2, [x, y, x - 3, y - 14]);
        else if (fog) halo(c, x, y, 152, '#eee9d524');
        else if (weather === 'wind') stroke(c, '#fff9cc80', 1.2, [x, y, x + 25, y + 3]);
        else oval(c, '#fffbecbf', x, y, 1.6, 1.6);
      }
    }
    if (b.hero.hp > 0) {
      const h = a.screen(b.hero);
      c.save();
      c.translate(h.x, h.y);
      c.scale(a.u, a.u);
      path(c, 'M-8 -65L0 -58L8 -65Z', heroes[b.config.hero].color, gold, 2);
      if (b.rush > 0) halo(c, 0, -18, 44, '#ffdc7d88');
      c.restore();
    }
    if (b.boss) {
      const p = a.screen(b.boss);
      halo(c, p.x, p.y - 16, a.u * 57, b.bossVeil ? '#90f1ff94' : '#ff67284a');
      const signal = b.signal;
      if (signal) {
        const aim = a.screen(signal.target);
        const radius = (signal.kind === 'barrage' ? 96 : 146) * a.u;
        c.save();
        c.beginPath();
        c.ellipse(aim.x, aim.y, radius, radius * 0.7, 0, 0, Math.PI * 2);
        c.fillStyle = '#de381f36';
        c.fill();
        c.strokeStyle = '#ff8960';
        c.lineWidth = 2;
        c.stroke();
        c.beginPath();
        c.arc(p.x, p.y - 24 * a.u, 42 * a.u, -Math.PI / 2, Math.PI * (2 * clamp((signal.until - b.time) / 2.5) - 0.5));
        c.strokeStyle = bright;
        c.lineWidth = 4;
        c.stroke();
        c.restore();
      }
    }
    for (const v of b.bursts) {
      const progress = clamp((b.time - v.t) / v.life);
      const p = a.screen(v.from),
        q = a.screen(v.to);
      c.save();
      c.globalAlpha = 1 - progress ** 2;
      c.translate(lerp(p.x, q.x, progress), lerp(p.y, q.y, progress) - 19 * a.u);
      c.scale(a.u, a.u);
      if (v.kind === 'falcon') {
        c.translate(0, -(1 - progress) * 50 - Math.sin(progress * Math.PI) * 52);
        hawk(c, t);
      } else if (v.kind === 'coin') {
        oval(c, gold, 0, -30 - 28 * progress, 7, 9);
      } else if (v.kind === 'heal') {
        c.translate(0, -32 - progress * 23);
        stroke(c, '#78ffd1', 5, [-8, 0, 8, 0]);
        stroke(c, '#78ffd1', 5, [0, -8, 0, 8]);
      } else halo(c, 0, -10, 27 + progress * 30, v.kind === 'aura' ? '#ffbf5566' : '#b6fbff99');
      c.restore();
    }
    c.restore();
  }
}
