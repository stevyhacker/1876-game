import type { FieldArt } from '../../../mobile/odbrana/art.ts';
import type { Fort, Front } from '../../../mobile/odbrana/front.ts';
import type { Shot } from '../../../v2/src/battle.ts';
import { type Ink, ink, gold, aqua, danger, path } from '../world/ink.ts';
import { clamp, pose, mix, metal, gilt, stone, lit, beamPose, type V } from '../world/carve.ts';
import type { Valley } from './atlas.ts';
import { unit } from './units.ts';
import { muzzle } from './forts.ts';
import { falcon } from './wings.ts';
function fly(a: Valley, shot: Shot, low: boolean, lag: number) {
  const { v } = a,
    k = shot.kind,
    t = clamp((shot.time - lag) / shot.duration),
    target = shot.enemy ?? shot.to;
  const start = shot.source ? muzzle(a, shot.source as Fort, target) : a.at(shot.from, 235);
  const end = a.at(target, k === 'tower' ? 21 : 3);
  // Constant vertical acceleration. A shell spends longer aloft on distant shots.
  const arc = k === 'slide' ? 57 : clamp(shot.duration ** 2 * 258, 2, 142);
  const at = (n: number): V => [
    mix(start[0], end[0], n),
    mix(start[1], end[1], n) + 4 * n * (1 - n) * arc,
    mix(start[2], end[2], n),
  ];
  const p = at(t);
  if (k === 'tower') {
    v.put('tracer', beamPose(at(t - 0.022 / shot.duration), p), (g) =>
      g.cone(0, -0.5, 0, 0.1, 1, 1.32, 0xffeca4, lit),
    );
    v.sparks.add(...p, 6, 6, 0xffd68c, 1.3);
  } else {
    const slide = k === 'slide';
    v.put(k + 'projectile', pose(...p, t * 5, t * 3), (g) => {
      if (slide) g.oval(0, 0, 0, 12, 11, 9, 0x9c8160, stone, 7);
      else g.round(0, 0, 0, 5.5, 5.5, 5.5, 0x382f24, metal);
    });
    if (!low)
      for (let j = 0; j < 7; j++) {
        const u = t - j * 0.018;
        if (u < 0) break;
        v.dust.add(...at(u), 5 + j * 0.73, 5 + j * 0.75, slide ? 0xb49471 : 0xe4dbc8, (7 - j) * 0.081);
      }
    v.sparks.add(...at(t - 0.018), 10, 10, 0xff9a32, slide ? 0.32 : 0.87);
  }
}
function float(i: Ink, amount: number, x: number, y: number, scale: number, dangerous: boolean) {
  const c = i.c,
    label = (amount > 0 ? '+' : '−') + Math.abs(amount);
  c.lineJoin = 'round';
  c.lineWidth = 3.42;
  c.strokeStyle = ink;
  c.fillStyle = dangerous ? danger : amount > 0 ? gold : '#fff4ce';

  c.font = '800 ' + clamp(16 * scale, 12, 26) + 'px Source, sans-serif';
  c.textAlign = 'center';
  c.strokeText(label, x, y);
  c.fillText(label, x, y);
}
export function effects(a: Valley, i: Ink, b: Front, events: FieldArt['effects'], low: boolean, lag = 0) {
  const v = a.v,
    c = i.c;
  for (const shot of b.shots) fly(a, shot, low, lag);
  for (const e of events) {
    const k = e.kind,
      t = clamp((b.time - e.start) / e.life),
      f = 1 - t,
      ease = 1 - f * f;
    const [x, y, z] = a.at(e);
    if (!v.visible(x, y, z, 178)) continue;
    c.save();
    c.globalAlpha = 1 - t * t;
    if (e.unit && e.unit.hp <= 0 && !low && t < 0.65) unit(a, i, b, e.unit, low, 0.03 + t / 0.65);
    if (k === 'ring' || k === 'order' || k === 'revive' || k === 'boom') {
      const r = e.value > 4 ? e.value : 39;
      const color = k === 'ring' ? aqua : k === 'revive' ? '#88ffaf' : gold;
      a.circle(i, e, r * (low ? 1 : ease), color, 1.81, color + '21');
      if (k === 'ring' && r * ease > 20 && !low) a.circle(i, e, r * ease - 20, aqua, 1.2);
    }
    if (k === 'boom' || k === 'hit' || k === 'swing' || k === 'hurt') {
      const major = k === 'boom',
        h = y + (major ? 6 : 19);
      const r = major ? clamp(e.value * 0.72, 34, 83) : 19;
      if (major) v.lamp(x, h, z, 1.99 * r * f);
      v.sparks.add(x, h, z, r, r, 0xffb544, 0.94 * f);
      if (!low) {
        for (let j = 0; j < (major ? 19 : 6); j++) {
          const angle = 2.4 * j + e.start,
            d = (0.51 + 0.16 * (j % 4)) * r * ease;
          const px = x + Math.sin(angle) * d,
            pz = z + Math.cos(angle) * d;
          const air = t * (1.24 + (j % 3) * 0.08);
          const bounce = air <= 1 ? air * (1 - air) : (air - 1) * Math.max(0, 1.4 - air) * 0.8;
          const py = major
            ? v.groundY(px, pz) + 3 + bounce * r * (2 + 0.59 * (j % 5))
            : h + 5 * t * f * r * (0.41 + 0.16 * (j % 5)) - t * 17;
          if (major && j % 2 === 1) {
            v.dust.add(px, py, pz, 12 + 22 * t, 9 + 21 * t, 0x88694e, f * 0.79);
            v.put('cut', pose(px, py, pz, t * 7, angle, 0, f), (g) =>
              g.oval(0, 0, 0, 3, 4, 2, 0x5d4431, stone, 6),
            );
          } else v.sparks.add(px, py, pz, major ? 4 : 2, major ? 6 : 3, 0xffc070, f * 2.1);
        }
      }
    }
    if (k === 'build' || k === 'upgrade' || k === 'sell' || k === 'fall' || k === 'alert') {
      if (!low && (k === 'build' || k === 'upgrade')) {
        for (let j = 0; j < 11; j++) {
          const angle = 2.4 * j + e.start;
          const px = x + Math.sin(angle) * 34,
            pz = z + Math.cos(angle) * 34;
          v.dust.add(px, y + 16 * t, pz, 21 + 9 * t, 16 + 20 * t, 0xd3bd94, f * 0.73);
          v.sparks.add(px, y + 4 * t * f * (38 + j * 6), pz, 3, 5, 0xffbf4a, f * 1.28);
        }
      }
      const p = a.screen(e, (k === 'alert' || k === 'fall' ? 44 : 88) + (low ? 0 : ease * 42));
      float(i, e.value, p.x, p.y, a.u, k === 'alert');
    }
    c.restore();
  }
  for (const burst of b.bursts) {
    const { kind, from, to } = burst;
    const n = clamp((b.time - burst.t) / burst.life);
    const [x, y, z] = a.at({ x: mix(from.x, to.x, n), y: mix(from.y, to.y, n) });
    if (kind === 'falcon') {
      falcon(
        v,
        x,
        y + 24 + 67 * (1 - n) + 47 * Math.sin(n * Math.PI),
        z,
        a.direction(to.x - from.x, to.y - from.y),
        1.03,
        false,
      );
    } else if (kind === 'coin') {
      v.put('gold', pose(x, y + 72 + 23 * n, z, n * 7, Math.PI / 2), (g) =>
        g.cone(0, -1, 0, 7, 2, 7, 0xffc356, gilt, 12),
      );
      v.sparks.add(x, y + 74 + 23 * n, z, 18, 18, 0xffae33, 0.7);
    } else if (kind === 'heal') {
      const p = a.screen(to, 56 + (low ? 0 : 25 * n));
      c.save();
      c.globalAlpha = 1 - n * n;
      c.translate(p.x, p.y);
      const mult = clamp(a.u, 0.66, 1.54);
      c.scale(mult, mult);
      path(c, 'M-7 -2H-2V-7H2V-2H7V2H2V7H-2V2H-7Z', '#75ffbc', ink, 1.6);
      c.restore();
    } else {
      const tone = kind === 'aura' ? 0xf99d22 : 0x78e8ff;
      v.sparks.add(x, y + 19, z, 38 + 38 * n, 38 + 38 * n, tone, 0.6 * (1 - n));
    }
  }
  if (b.flash > 0 && !low) v.hurt = clamp(b.flash);
}
