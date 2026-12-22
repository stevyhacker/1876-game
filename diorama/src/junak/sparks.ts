import type { Party, Gunner } from '../../../pc/junak/arms.ts';
import { type Fx } from '../../../v5/src/field.ts';
import { Ink, gold, danger, aqua } from '../world/ink.ts';
import {
  Carve,
  clamp,
  pose,
  turn,
  mix,
  wood,
  metal,
  lit,
  cloth,
  bird,
  gilt,
  random,
} from '../world/carve.ts';
import { outcrop } from '../world/highlands.ts';
import { burn } from '../world/forge.ts';
import { figure } from '../world/figures.ts';
import type { World } from '../world/stage.ts';

function hawk(g: Carve) {
  g.oval(0, 0, 0, 4, 3, 10, 0x75422c, bird);
  g.oval(0, 1, 7, 3.6, 3.4, 4.32, 0xe4d4b1, bird);
  g.rod([0, 1, 8], [0, 0.28, 14], 1.83, 0xffb231, gilt, 0.17);
  for (let i = -1; i <= 1; i++) g.rod([0, 0, -4], [5 * i, -0.62, -17], 1.26, 0x4c3426, cloth, 2.2);
}
function wing(g: Carve) {
  g.face([0, 0, -4], [14, 2, -7], [11, 3, 6], [1, 0, 6], 0x875130, bird, [0, 1, 0]);
  for (let i = 0; i < 6; i++) {
    g.tri(
      [9 + i * 0.46, 2.21, 4 - i * 2],
      [24 - i * 0.86, 1, 3 - i * 3],
      [10 + i * 0.48, 2.21, -i * 2],
      i % 2 ? 0x573426 : 0x6c442e,
      bird,
      [0, 1, 0],
    );
  }
}
function feather(b: Ink, e: Fx, u: number) {
  const { v } = b,
    to = e.to!;
  const x = mix(e.x, to.x, u),
    z = mix(e.y, to.y, u);
  const y = v.groundY(x, z) + 30 + Math.sin(Math.PI * u) * 64;
  const a = Math.atan2(to.x - e.x, to.y - e.y);
  v.put('hawk', pose(x, y, z, a, -0.52 * Math.cos(u * Math.PI)), hawk);
  for (const sign of [-1, 1])
    v.put('wing', pose(x, y, z, a, 0, sign * Math.sin(v.time * 31) * 0.65, sign, 1, 1), wing);
  v.contact(x, v.groundY(x, z), z, 18, 0.53, 0.36);
}
function sparkShower(
  v: World,
  x: number,
  y: number,
  z: number,
  u: number,
  angle: number,
  col: number,
  amount: number,
) {
  for (let i = 0; i < amount; i++) {
    const a = angle + Math.sin(i * 4.02) * 1.94,
      d = (17 + ((i * 37) % 39)) * u;
    const x1 = x + d * Math.cos(a),
      z1 = z + d * Math.sin(a),
      yy = y + u * (28 + ((i * 167) % 59)) - 68 * u * u;
    v.sparks.add(x1, yy, z1, 1.36, 4.21 * (1 - u) + 1, col, 1 - u, -0.41, a + u);
  }
}
function slice(b: Ink, e: Fx, f: number) {
  const { v, c } = b,
    x = e.x,
    z = e.y,
    u = 1 - f;
  const r = e.size,
    a = e.angle + 1.69 - Math.pow(u, 0.83) * 3.21;
  const count = 32,
    span = Math.min(1.84, u * 6.5);
  c.save();
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    const radius = r * (1 - j * 0.115);
    for (let k = 0; k <= count; k++) {
      const q = k / count,
        o = a + (1 - q) * span;
      const m = x + Math.cos(o) * radius,
        n = z + Math.sin(o) * radius;
      const p = v.xy(m, v.groundY(m, n) + 12 + q * 14, n);
      c.lineTo(p.x, p.y);
      if (!j && k % 4 === 2) v.sparks.add(m, v.groundY(m, n) + 18, n, 9, 7, 0xff9823, 0.54 * q * f);
    }
    for (let k = count; k >= 0; k--) {
      const q = k / count,
        o = a + (1 - q) * span,
        d = radius - ((j ? 11 : 5.2) * q * r) / 128;
      const m = x + Math.cos(o) * d,
        n = z + Math.sin(o) * d;
      const p = v.xy(m, v.groundY(m, n) + 12 + q * 14, n);
      c.lineTo(p.x, p.y);
    }
    c.globalAlpha = clamp(f * (j === 0 ? 1.1 : 0.29));
    c.fillStyle = j === 0 ? '#ffda76' : '#ff8415';
    c.fill();
  }
  c.restore();
}

export function effects(b: Ink, p: Gunner, low: boolean) {
  const { v, c } = b;
  for (const q of p.flames) {
    const y = v.groundY(q.x, q.y);
    if (v.visible(q.x, y, q.y, 55)) burn(v, q.x, y + 2, q.y, clamp(q.life * 2) * 0.82, 68);
  }
  v.hurt = Math.max(v.hurt, clamp((p.hit - 0.06) * (low ? 1.05 : 2.4)));
  for (const e of p.fx) {
    const x = e.x,
      z = e.y,
      y = v.groundY(x, z),
      f = clamp(e.ttl / e.span),
      u = 1 - f;
    if (!e.to && !v.visible(x, y, z, Math.max(93, e.size * 1.24))) continue;
    switch (e.kind) {
      case 'cut':
        slice(b, e, f);
        break;
      case 'dust':
        b.circle(e, e.size * u, '#ffc173ac', 3);
        for (let j = 0; j < (low ? 3 : 14); j++) {
          const a = turn * j * 0.381,
            d = e.size * u * (0.52 + 0.48 * Math.abs(Math.sin(j * 11)));
          const q = x + d * Math.cos(a),
            w = z + d * Math.sin(a),
            h = 12 + Math.sin(u * Math.PI) * 22;
          v.dust.add(q, y + h, w, 12 + 18 * u, 14 + 24 * u, 0xa88c6e, 0.62 * f, -1.95);
          if (!low)
            v.put('debris', pose(q, y + h, w, j, tumble(u), 0, 1.4 * f), (g) =>
              outcrop(g, random(428), 3, 3, 3, 0x886849),
            );
        }
        break;
      case 'dash': {
        const direction = e.angle;
        const dx = Math.cos(direction),
          dz = Math.sin(direction);
        if (!low)
          for (let i = -1; i <= 1; i++) {
            const vx = x - dz * i * 12,
              vz = z + dx * i * 12;
            v.dust.add(vx, y + 13, vz, 14, 12, 0xa8956b, 0.43 * f);
            b.line(v.xy(vx, y + 16, vz), v.xy(vx - dx * 27 * f, y + 33, vz - dz * 27 * f), '#ffedbd84', 1.26);
          }
        break;
      }
      case 'thunder': {
        const q = e.to!;
        const src = b.at(e, 56),
          target = b.at(q, 31);
        c.beginPath();
        c.moveTo(src.x, src.y);
        for (let k = 1; k <= 7; k++)
          c.lineTo(
            mix(src.x, target.x, k / 7) + (k === 7 ? 0 : Math.sin(e.x + k * 11) * 13),
            mix(src.y, target.y, k / 7),
          );
        b.stroke('#53b6ff77', 9 * f);
        b.stroke('#e2ffff', 3.41 * f);
        v.lamp(q.x, v.groundY(q.x, q.y) + 33, q.y, -125 * f, false, 2);
        break;
      }
      case 'spark':
      case 'hit':
        if (!low)
          sparkShower(
            v,
            x,
            y + 20,
            z,
            u,
            e.angle,
            e.kind === 'hit' ? 0xff5028 : 0xffc246,
            e.kind === 'hit' ? 13 : 6,
          );
        v.sparks.add(x, y + 20, z, 20, 26, 0xff7132, f);
        break;
      case 'falcon':
        if (e.to) feather(b, e, u);
        break;
      case 'fall':
        if (!low && u < 0.84) {
          const a = e.angle,
            d = 18 * u;
          figure(v, {
            x: x + Math.cos(a) * d,
            y: y - 29 * u * u,
            z: z + Math.sin(a) * d,
            yaw: -a + 0.29,
            coat: e.type ?? 'line',
            size: (e.type === 'chief' ? 1.23 : 0.8) * (1 - 0.31 * u),
            pose: 'fallen',
            lean: u * 0.74,
          });
        }
        if (!low) sparkShower(v, x, y + 21, z, u, e.angle, 0xff9218, 7);
        v.dust.add(x, y + 10 + 12 * u, z, 24 + 13 * u, 16 + 12 * u, 0x887268, 0.39 * f);
        break;
      case 'flare':
      case 'call': {
        c.globalAlpha = Math.sqrt(f);
        b.circle(e, e.size * (1 - f * f), e.kind === 'call' ? aqua : gold, f * 4.54 + 1);
        c.globalAlpha = 1;
        v.sparks.add(x, y + 31, z, e.size * 0.74, e.size * 0.44, 0xffba46, f * 0.41);
        if (!low) sparkShower(v, x, y + 14, z, u, 0, 0xffd978, 18);
        break;
      }
      case 'heal': {
        const at = b.at(e, 45 + u * 48);
        c.globalAlpha = f;
        c.fillStyle = '#9affbd';
        c.fillRect(at.x - 7, at.y - 2, 14, 4);
        c.fillRect(at.x - 2, at.y - 7, 4, 14);
        c.globalAlpha = 1;
        v.sparks.add(x, y + 38, z, 36, 46, 0x40ed96, f * 0.53);
        break;
      }
    }
  }
}
const tumble = (f: number) => f * 9.73;
export function ballistics(b: Ink, s: Party) {
  const { v } = b;
  for (const m of s.danger) {
    b.circle(m, m.r, danger, 2.58, 1, '#e52a183f');
    b.circle(m, m.r - 5, '#ffefbc', 3.1, clamp(1 - m.life / 1.66));
    const y = v.groundY(m.x, m.y);
    if (m.life < 0.67) {
      const elevation = y + 438 * (1 - (1 - m.life / 0.67) ** 2);
      v.put('scree', pose(m.x, elevation, m.y, m.x, tumble(m.life), 0), (g) =>
        outcrop(g, random(513), 22, 37, 25),
      );
      v.contact(m.x, y, m.y, m.r * 0.63, 0.76, 0.54);
    }
  }
  for (const p of s.powder) {
    const u = clamp((1.96 - p.left) * 1.43);
    b.circle(p, 79, '#ff8f42', 2.77, 1, '#c7231166');
    b.circle(p, 73, '#ffdf93', 3.45, clamp(1 - p.left / 1.96));
    const x = mix(p.from.x, p.x, u),
      z = mix(p.from.y, p.y, u);
    const y = v.groundY(x, z) + Math.sin(Math.PI * u) * 104 + (1 - u) * 34 + 8;
    v.put('bomb', pose(x, y, z, tumble(u)), (g) => {
      g.oval(0, 0, 0, 8, 8, 8, 0x302d41, metal);
      g.rod([0, 4, 0], [3, 13, 1], 1.44, 0x945932, wood);
      g.cone(3, 12, 1, 2, 5, 0, 0xff8e31, lit);
    });
    v.contact(x, v.groundY(x, z), z, 12);
    v.sparks.add(x, y + 13, z, 17, 19, 0xff5d1d, 0.91);
  }
  for (const m of s.rounds) {
    const dx = m.vx * 0.042,
      dz = m.vy * 0.042;
    const y = v.groundY(m.x, m.y) + 25;
    const a = v.xy(m.x, y, m.y),
      q = v.xy(m.x - dx, y, m.y - dz);
    b.line(a, q, m.caster ? '#613d1e86' : '#8a170bc3', 6);
    b.line(a, q, m.caster === 2 ? aqua : m.caster ? gold : danger, 3.33);
    v.sparks.add(m.x, y, m.y, 12, 12, m.caster ? 0xffb960 : 0xff5021, 0.85);
    b.spot(a.x, a.y, 2.86, '#fff8d3');
  }
}
