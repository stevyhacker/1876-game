import {
  type Carve,
  pose,
  place,
  metal,
  gilt,
  wood,
  cloth,
  lit,
  flame,
  turn,
  clamp,
} from '../world/carve.ts';
import { Ink, path, gold, aqua, danger } from '../world/ink.ts';
import { burn, brazier, colors, supplyCart, wheel, brass } from '../world/forge.ts';
import { figure } from '../world/figures.ts';
import { markers, current, type Marker } from '../../../v5/src/mission.ts';
import { dist2, type Point } from '../../../v5/src/field.ts';
import { chapters } from '../../../pc/junak/catalog.ts';
import type { Party } from '../../../pc/junak/arms.ts';

const symbols: Record<Marker['kind'], string> = {
  fire: 'M-1 -10Q7 -4 3 1Q6 0 6 -3Q11 6 2 9Q3 4 -1 2Q0 6 -2 9Q-11 6 -5 -4L-4 0Q1 -4 -1 -10Z',
  cart: 'M-9 -6H9L7 3H-7Z M-8 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  flag: 'M-7 -9H-5V9H-7Z M-4 -8Q1 -11 8 -7L7 2Q1 -1 -4 2Z',
  home: 'M0 -9L10 0H7V8H2V2H-2V8H-7V0H-10Z',
  seal: 'M0 -10L3 -3L9 0L3 3L0 9L-3 3L-9 0L-3 -3Z',
  letter: 'M-9 -6H9L0 0Z M-9 -3L0 3L9 -3V6H-9Z',
  scout: 'M-4 -5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M-8 8Q-7 -5 3 1Q8 2 8 8Z',
  chief: 'M-8 6L-10 -5L-4 -1L0 -8L4 -1L10 -5L8 6Z',
};
function packageModel(g: Carve) {
  g.block(0, 0, 0, 26, 17, 3, 0xffe2a5, cloth, 0.8);
  g.timber([-12, 7, 1.5], [0, -1, 1.5], 1.4, 0.8, 0x9b6b37, wood);
  g.timber([12, 7, 1.5], [0, -1, 1.5], 1.4, 0.8, 0x9b6b37, wood);
  g.oval(0, -1, 2.2, 3.1, 3.11, 1.42, 0xbc161b, cloth, 7);
}
function seal(g: Carve) {
  g.cone(0, -2, 0, 11, 5, 11.9, brass, gilt, 12);
  g.cone(0, 3, 0, 9.7, 1.63, 9.3, 0xb21718, metal, 12);
  g.block(0, 5.1, 0, 4, 1.7, 14, 0xfed688, gilt);
  g.block(0, 5.1, 0, 12, 1.7, 3.76, 0xfad676, gilt);
}

function bearing(b: Ink, p: Marker) {
  const { v, c } = b,
    w = v.w,
    h = v.h;
  const to = b.at(p, 38);
  if (to.x > 18 && to.x < w - 18 && to.y > 18 && to.y < h - 18) return;
  const dx = to.x - w * 0.5,
    dy = to.y - h * 0.5;
  const ratio = Math.min((w * 0.5 - 55) / (Math.abs(dx) || 1), (h * 0.335) / (Math.abs(dy) || 1));
  if (ratio > 1) return;
  const a = Math.atan2(dy, dx),
    x = w * 0.5 + dx * ratio,
    y = h * 0.5 + dy * ratio;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  path(c, 'M16 -8L27 0L16 8L19 0Z', gold, '#25160f', 1.65);
  c.rotate(-a);
  b.spot(0, 0, 15, '#0c1624e8');
  b.ring(0, 0, 14, gold, 1.66);
  path(c, symbols[p.kind], gold);
  c.restore();
}
const radii: Record<Marker['kind'], number> = {
  fire: 99,
  chief: 43,
  flag: 52,
  scout: 93,
  cart: 67,
  home: 85,
  letter: 59,
  seal: 63,
};
// The pin moves below the objective when it would collide with the HUD.
// Share that decision between drawing and picking, including after a zoom.
function pinHeight(b: Ink, p: Marker, h: number) {
  const projected = b.at(p, h);
  if (projected.y > 38 && !(projected.y < 86 && Math.abs(projected.x - b.v.w / 2) < b.v.w * 0.15)) return h;
  const floor = b.at(p);
  if (floor.y > 0 && floor.x > 0 && floor.x < b.v.w) return -36;
}
const letterHeight = 74;
export function onLetter(b: Ink, p: Marker, cursor: Point, floor: Point) {
  if (dist2(p, floor) <= radii.letter ** 2 || dist2(cursor, b.at(p, 24)) <= 19 ** 2) return true;
  const h = pinHeight(b, p, letterHeight);
  return h !== undefined && dist2(cursor, b.at(p, h)) <= 21 ** 2;
}
export function objectives(b: Ink, s: Party, low: boolean) {
  const q = s.quest;
  if (!q) return;
  const { v, c } = b,
    t = low ? 0 : v.time,
    goal = current(s),
    a = chapters[q.id];
  if (q.path.length) {
    const end = q.path[q.path.length - 1];
    c.setLineDash([2, 8]);
    c.lineDashOffset = -t * 18;
    b.trail([s.hero, ...q.path], 2, '#20140caa', 4);
    b.trail([s.hero, ...q.path], 2, '#ffdb8dce', 2.35);
    c.setLineDash([]);
    c.lineDashOffset = 0;
    b.circle(end, 11, gold, 2.2);
  }
  for (const p of markers(s)) {
    const { x, y: z, kind, lit: done } = p,
      y = v.groundY(x, z);
    if (!v.visible(x, y, z, 158)) continue;
    const focus = goal?.index === p.index,
      alt = kind === 'seal';
    const pulse = Math.sin(t * 3.74) * 2.9;
    const stroke = alt ? aqua : done ? '#8cda9e' : kind === 'chief' ? danger : gold;
    const r = radii[kind];
    let h = letterHeight;
    switch (kind) {
      case 'fire': {
        v.put('signal' + done, pose(x, y, z, 0, 0, 0, 1.48), (g) => brazier(g, done));
        v.contact(x, y, z, 30);
        if (done || p.progress > 0.03) burn(v, x, y + 39, z, 0.48 + 1.74 * p.progress, 69 + p.progress * 167);
        else v.lamp(x, y + 46, z, -105);
        h = 87;
        break;
      }
      case 'letter':
        v.contact(x, y, z, 21);
        v.put('note', pose(x, y + 24 + pulse, z, -0.23, -0.69), packageModel);
        break;
      case 'seal':
        v.contact(x, y, z, 22);
        v.put('mark', pose(x, y + 21, z, t * 1.8, 1.08), seal);
        v.lamp(x, y + 32, z, -89);
        h = 62;
        break;
      case 'scout':
        figure(v, { x, y, z, yaw: 0.37, coat: 'scout', pose: 'kneel', size: 0.91, low });
        break;
      case 'chief':
        h = 132;
        break;
      case 'home':
      case 'flag':
        v.put('standard', pose(x, y, z), (g) => colors(g, 89));
        h = 110;
        break;
      case 'cart': {
        // The escort marker is the walking position between the handles.
        // Sample ahead and behind along the road to ease the cart into bends.
        const sample = (sign: number) => {
          let remaining = 48,
            at = { x, y: z };
          for (let k = q.leg + (sign === 1 ? 1 : 0); a.stops[k]; k += sign) {
            const to = a.stops[k],
              dx = to.x - at.x,
              dz = to.y - at.y,
              d = Math.hypot(dx, dz);
            if (d >= remaining) return { x: at.x + (dx * remaining) / d, y: at.y + (dz * remaining) / d };
            remaining -= d;
            at = to;
          }
          return at;
        };
        const fore = sample(1),
          aft = sample(-1);
        const bearing = Math.atan2(fore.y - aft.y, fore.x - aft.x);
        const dx = Math.cos(bearing),
          dz = Math.sin(bearing),
          cx = x + 39 * dx,
          cz = z + 39 * dz;
        const slope = Math.atan2(
          v.groundY(cx + 16 * dx, cz + 16 * dz) - v.groundY(cx - 16 * dx, cz - 16 * dz),
          32,
        );
        const cy = v.groundY(cx, cz),
          frame = pose(cx, cy, cz, -bearing, 0, slope);
        v.put('provisions', frame, supplyCart);
        for (const side of [-1, 1])
          for (const axle of [-1, 1])
            v.put('rim', place(frame, axle * 15, 11, side * 19, 0, 0, -q.distance / 11), wheel);
        v.contact(cx, cy, cz, 33);
        h = 76;
        break;
      }
    }
    if (kind === 'flag' || kind === 'cart') {
      const at = b.at(p, h - 14);
      b.meter(at.x, at.y, 64, p.progress, p.progress > 0.32 ? gold : danger, 6);
      h += 16;
    }
    if (!done) {
      v.sparks.add(x, y + 22, z, r * 0.52, 61, alt ? 0x31c7ff : 0xffad3a, 0.21, -2);
      b.circle(p, r, '#27192176', 3.6, 1, stroke + (focus ? '12' : '0b'));
      b.circle(p, r, stroke + (focus ? 'd8' : '9c'), 1.62);
      if (focus) {
        b.circle(p, r - 5, stroke + 'a4', 1.4, 0.21, '', t * 0.48);
        b.circle(p, r - 5, stroke + 'a4', 1.4, 0.21, '', Math.PI + t * 0.48);
        for (let i = 0; i < 6; i++) {
          const u = (i / 6 + t * 0.39) % 1;
          v.sparks.add(
            x + Math.sin(i * 3 + t) * 13,
            y + u * h,
            z + Math.cos(i * 3) * 8,
            1.4,
            2.6,
            0xffdb79,
            0.81 * (1 - u),
            -0.65,
          );
        }
      }
      if (p.progress > 0 && (kind === 'fire' || kind === 'home'))
        b.circle(p, r - 2.8, gold, 5, clamp(p.progress));
      if (kind !== 'chief') {
        const height = pinHeight(b, p, h);
        if (height !== undefined) b.prompt(p, height, stroke, (c) => path(c, symbols[kind], stroke), pulse);
      }
    }
  }
  if (goal) bearing(b, goal);
  for (const [j, m] of q.team.entries()) {
    const yaw = Math.atan2(s.hero.x - m.x, s.hero.y - m.y);
    figure(v, {
      x: m.x,
      y: v.groundY(m.x, m.y),
      z: m.y,
      yaw,
      coat: 'scout',
      size: 0.82,
      key: m,
      clock: s.now,
      travel: m.travel,
      pace: 0.7,
      gun: 2,
      attack: m.swing,
      offset: j,
      low,
    });
    b.circle(m, 17, '#aaffc181', 1.7);
  }
}

export function items(b: Ink, s: Party, low: boolean) {
  const { v } = b,
    t = low ? 0 : v.time;
  for (const d of s.drops) {
    const { x, y: z, kind } = d,
      y = v.groundY(x, z);
    if (!v.visible(x, y, z, 31)) continue;
    const amber = kind === 'star',
      herb = kind === 'fruit',
      color = amber ? 0xffbb43 : herb ? 0xff4531 : 0x50eeff;
    const size = amber ? Math.min(1.24, 0.66 + d.value * 0.04) : 1.24;
    const yp = y + 8 + Math.sin(x + t * 4) * 2.7;
    v.sparks.add(x, yp, z, 14 * size, 16 * size, color, 0.49, -2.43);
    v.put('drop' + kind, pose(x, yp, z, t * 2 + x, 0.12, 0, size), (g) => {
      if (amber) {
        g.cone(0, -6, 0, 0.1, 7, 5.1, 0xffaa18, gilt, 5);
        g.cone(0, 1, 0, 5.1, 6, 0, 0xffc93e, lit, 5);
      } else if (herb) {
        g.oval(0, 0, 0, 6, 6, 6, 0xbf1a15, cloth, 8);
        g.rod([0, 4, 0], [3, 8, 2], 1.86, 0x6dda45, cloth);
      } else g.cone(0, -3, 0, 6, 9, 5.9, 0x2baee7, lit);
    });
  }
  for (const p of s.zones) {
    const { x, y: z, r, kind } = p,
      y = v.groundY(x, z);
    if (!v.visible(x, y, z, r + 18)) continue;
    const col = kind === 'spring' ? aqua : kind === 'coal' ? '#ff8139' : '#dc9cff';
    b.circle(p, r, col + '75', 1, 1, col + '15');
    b.circle(p, r, col, 2.2, 1 - p.cool / 22);
    for (let i = 0; i < 7; i++) {
      const k = (i * turn) / 7,
        dx = r * 0.61 * Math.cos(k),
        dz = r * 0.56 * Math.sin(k);
      const elevation = v.groundY(x + dx, z + dz);
      if (kind === 'coal')
        v.put('ember', pose(x + dx, elevation + 2, z + dz, t + k), (g) =>
          g.cone(0, 0, 0, 3, 8, 0, 0xff8617, flame),
        );
      else
        v.sparks.add(
          x + dx,
          elevation + 6 + 4 * Math.cos(i + t * 2),
          z + dz,
          6,
          4,
          kind === 'spring' ? 0x50eaff : 0xbe55dd,
          0.55,
        );
    }
    if (kind !== 'bog') v.lamp(x, y + 38, z, kind === 'spring' ? -126 : 119, false, 0.8);
    b.prompt(p, 41, col, (c) =>
      path(
        c,
        kind === 'spring'
          ? 'M0 -9Q11 4 4 7Q0 10 -4 7Q-11 4 0 -9Z'
          : kind === 'coal'
            ? symbols.fire
            : 'M-8 -7L0 -1L8 -7V-2L0 4L-8 -2Z M-8 1L0 7L8 1V5L0 11L-8 5Z',
        col,
      ),
    );
  }
}
