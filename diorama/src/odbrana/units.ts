import type { Front } from '../../../mobile/odbrana/front.ts';
import type { Enemy, Friend } from '../../../v2/src/battle.ts';
import { heroes } from '../../../mobile/odbrana/arsenal.ts';
import { figure, type Actor } from '../world/figures.ts';
import type { Coat } from '../world/wardrobe.ts';
import { clamp, turn, pose, type Carve, type V, wood, gilt, flag } from '../world/carve.ts';
import { type Ink, aqua, danger, ink, path, gold } from '../world/ink.ts';
import type { Valley } from './atlas.ts';
import { falcon } from './wings.ts';
import { cavalry } from './cavalry.ts';

const commanders: Coat[] = ['vuk', 'jela', 'novak', 'soko'];
const uniforms: Record<Enemy['kind'], Coat> = {
  horse: 'guard',
  standard: 'guard',
  chief: 'chief',
  guard: 'guard',
  scout: 'runner',
  line: 'line',
};
function ensign(g: Carve) {
  const cloth = (u: number, v: number): V => [
    u * 39,
    90 - v * 24 + Math.cos(u * 4.4) * u * 4,
    Math.sin(u * 7) * 3,
  ];
  g.rod([0, 3, 0], [0, 98, 0], 1.3, 0x492e1d, wood, 0.95);
  g.rod([0, 93, 0], [0, 101, 0], 2.72, 0xd79b42, gilt, 0.24);
  for (let j = 0; j < 10; j++) {
    const a = j / 10,
      b = a + 0.1;
    for (const [top, end] of [
      [0, 0.052],
      [0.052, 0.948],
      [0.948, 1],
    ]) {
      g.face(
        cloth(a, top),
        cloth(a, end),
        cloth(b, end),
        cloth(b, top),
        end === 0.948 ? 0x882520 : 0xdbac52,
        flag,
      );
    }
  }
  for (const s of [-1, 1]) {
    const c = (a: number, near: boolean): V => {
      const p = cloth(
        (15 + Math.cos(a) * (near ? 7.38 : 8.37) + (near ? 4 : 0)) / 39,
        0.5 + (Math.sin(a) * (near ? 7.38 : 8.37)) / 24,
      );
      p[2] += s * 0.66;
      return p;
    };
    const start = 0.91;
    for (let i = 0; i < 20; i++) {
      const a = start + (turn - 2 * start) * (i / 20);
      const b = start + (turn - 2 * start) * ((i + 1) / 20);
      g.face(c(a, false), c(b, false), c(b, true), c(a, true), 0xffffdb, flag);
    }
  }
}
type Fighter = Friend | Enemy;
export function unit(a: Valley, i: Ink, b: Front, e: Fighter, low: boolean, fall = 0) {
  const hostile = 'kind' in e,
    commander = e === b.hero,
    chief = hostile && e.kind === 'chief';
  if (e.hp <= 0 && !fall) return;
  const v = a.v,
    [x, y, z] = a.at(e);
  if (!v.visible(x, y, z, 125)) return;
  const kind = chief ? (b.field.boss ?? 'ram') : null;
  const mounted = hostile && (e.kind === 'horse' || kind === 'rider' || kind === 'marshal') && !fall;
  const standard = hostile && (e.kind === 'standard' || kind === 'banner' || kind === 'marshal');
  const coat: Coat = hostile
    ? uniforms[e.kind]
    : commander
      ? commanders[b.config.hero]
      : e.role === 'reserve'
        ? 'builder'
        : 'rider';
  const size = commander
    ? 0.757
    : chief
      ? 0.789
      : mounted
        ? 0.554
        : hostile
          ? e.kind === 'guard'
            ? 0.619
            : e.kind === 'scout'
              ? 0.457
              : 0.543
          : 0.545;
  const top = (mounted ? 99 : 76) * size,
    yaw = a.direction(e.faceX, e.faceY);
  const attack = clamp(e.swing / 0.405),
    pace = fall ? 0 : clamp(e.run);
  const actor: Actor = {
    x,
    y: y - fall * fall * 15,
    z,
    yaw,
    coat,
    size,
    player: commander || chief,
    travel: e.stride,
    pace,
    attack,
    stagger: clamp(e.hurt / 0.197),
    low,
    offset: e.id * 0.844,
    shield: hostile && (e.kind === 'guard' || kind === 'ram'),
    drum: kind === 'drummer',
    pose: fall ? 'fallen' : undefined,
  };
  if (mounted) cavalry(v, actor, e.id, chief);
  if (!fall) {
    const pulse = Math.sin(v.time * 3.2);
    if (commander) {
      v.guard(x, y, z);
      v.lamp(x, y + 39, z + 9, 75);
      if (b.config.hero === 3) {
        const angle = v.time * 1.99;
        falcon(
          v,
          x + Math.cos(angle) * 29,
          y + 54 + pulse * 4,
          z + Math.sin(angle) * 29,
          -angle,
          0.58,
          false,
        );
      }
      if (b.rush > 0) v.sparks.add(x, y + 21, z, 45, 43, 0xffb93d, 0.53 + 0.19 * pulse);
      a.circle(i, e, 20, ink, 3);
      a.circle(i, e, 20, gold, 1.77);
    } else if (chief) {
      v.guard(x, y, z, 1);
      const mist = b.bossVeil;
      if (mist) {
        v.dust.add(x, y + 30, z + 13, 47, 54, 0xbce2f3, 0.76);
        v.dust.add(x, y + 39, z + 19, 31, 45, 0x40566d, 0.77);
      }
      a.circle(i, e, 24, mist ? aqua : danger, 2.4);
      v.sparks.add(x, y + 29, z, 40, 49, mist ? 0x5dcaef : 0xff611b, 0.23);
    }
    if (e.hurt > 0) v.sparks.add(x, y + top * 0.51, z + 6, 19, 21, 0xffb054, clamp(e.hurt * 4.41));
    if (hostile) {
      if (e.inspired) v.sparks.add(x, y + 9, z, 20, 14, 0xffaa39, 0.47);
      if (e.slow > 0 || e.stun > 0) a.circle(i, e, size * 21, aqua, 1.49, '#91dfea30');
      if (e.stun > 0)
        for (let j = 0; j < 3; j++) {
          const ang = v.time * 4 + (j * turn) / 3;
          v.sparks.add(x + Math.cos(ang) * 9, y + top + 3, z + Math.sin(ang) * 9, 4, 4, 0x59e4ff, 1.4);
        }
      if (standard)
        v.put(
          'ensign',
          pose(x - 4, actor.y, z, -0.12, 0, 0.071 + 0.04 * Math.cos(e.stride * 0.19), size),
          ensign,
        );
    }
    const at = a.screen(e, top + 7),
      c = i.c;
    const health = e.hp < e.max - 0.02;
    if (health)
      i.meter(
        at.x,
        at.y - 3,
        clamp((commander || chief ? 49 : 26) * a.u, 13, 83),
        e.hp / e.max,
        hostile ? '#e96140' : '#7af6b7',
        a.u < 1 ? 2.28 : 3.2,
      );
    if (commander || chief) {
      c.save();
      c.translate(at.x, at.y - (health ? 14 : 8));
      const k = clamp(a.u, 0.62, 1.43);
      c.scale(k, k);
      path(c, 'M-8 -5L0 -2L8 -5L0 4Z', chief ? danger : heroes[b.config.hero].color, ink, 4);
      path(
        c,
        'M-8 -5L0 -2L8 -5L0 4Z',
        chief ? danger : heroes[b.config.hero].color,
        chief ? '#ffb989' : gold,
        1.37,
      );
      c.restore();
    }
  }
  figure(v, actor);
}
