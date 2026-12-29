import { clamp, mod, smooth, TAU } from '../../src/math.ts';
import { oval, poly, surface } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { figure } from '../../src/art/figure.ts';
import { joint } from '../../src/game/pose.ts';
import { STRIDE } from '../../src/game/simulation.ts';
import type { Costume } from '../../src/art/figure.ts';
import { ink, box, path, stroke, halo } from './stone.ts';
import type { Troop } from './field.ts';
import type { Friend, Enemy } from './battle.ts';
import { shadow } from './terrain.ts';
import type { Atlas } from './map.ts';

type Role = Troop | Friend['role'];
const stature: Record<Role, number> = {
  hero: 57,
  ally: 37,
  reserve: 38,
  line: 37,
  guard: 44,
  scout: 31,
  horse: 48,
  standard: 39,
  chief: 60,
};
const outfits: Record<Role, Costume> = {
  hero: 'hero',
  ally: 'hero',
  reserve: 'hero',
  line: 'guard',
  scout: 'sentinel',
  horse: 'sentinel',
  guard: 'officer',
  chief: 'officer',
  standard: 'sentinel',
};

// Each gallop uses four offset hoof contacts. The far legs pass behind the body,
// with independent knee flexion on recovery and compression on landing.
function mounted(c: Pen, cycle: number, run: number, swing: number) {
  const t = cycle * TAU,
    bob = run * (1.55 * Math.sin(t - 0.3) - 0.8 * Math.cos(2 * t));
  const leg = (front: boolean, near: boolean) => {
    const root = front ? 15 : -16;
    // During ground contact a hoof travels backwards by the distance the horse
    // advances. Each airborne leg folds, swings through and reaches before landing.
    const phase = mod(cycle - (front ? 0.42 : 0) - (near ? 0.15 : 0), 1);
    const flight = clamp((phase - 0.27) / 0.73);
    const lift = Math.sin(flight * Math.PI) ** 2;
    const drift =
      phase < 0.27
        ? (0.135 - phase) * 120
        : 16.2 * (2 * smooth(flight) - 1) + 87.6 * flight * (1 - flight) * (2 * flight - 1);
    const hip = { x: root, y: -22 + bob };
    const foot = {
      x: root + run * drift + (near ? -2 : 2),
      y: -1 - run * lift * (front ? 10 : 8),
    };
    const { bend, end } = joint(hip, foot, 14.5, 14.5, front ? 1 : -1);
    const limb = [hip.x, hip.y, bend.x, bend.y, end.x, end.y];
    stroke(c, ink, 5.5, limb);
    stroke(c, near ? '#984729' : '#5f3126', 3.1, limb);
    oval(c, ink, end.x + 1, end.y, 3, 1.7);
  };
  leg(false, false);
  leg(true, false);
  c.save();
  c.translate(0, bob);
  path(c, `M-21-30Q-32 -38 -40 ${-26 + 6 * Math.cos(t)}L-34-26L-39-18Q-29-18 -21-27Z`, ink);
  path(
    c,
    'M-23-22Q-29-36-15-37L8-35L18-44L21-52L25-47L32-48L31-43L40-36L37-31L27-34L23-25Q20-18 10-18L-8-19Q-19-14-23-22Z',
    '#a14e2b',
    ink,
    2.3,
  );
  path(c, 'M-23-27Q-22-37-16-33L3-30L18-40L26-44L20-39L13-27L-7-30L-15-31Z', '#e28c45');
  path(c, 'M6-35L14-47L18-45L21-50L22-44L15-37L10-31Z', ink);
  oval(c, ink, 30, -41, 1.5, 1.5);
  stroke(c, '#ffe492', 1, [26, -45, 29, -36, 37, -33]);
  path(c, 'M-13-36L9-38L5-26L-10-25Z', '#b91e16', ink, 1.6);
  stroke(c, '#f7c960', 1.7, [-9, -28, 3, -29]);
  c.save();
  c.translate(-3, -36 - run * Math.max(0, Math.sin(t - 1.6)) * 2);
  c.rotate(0.16 + 0.12 * run * Math.sin(t + 0.22) + Math.sin(swing * TAU) * 0.26);
  path(c, 'M-9 0L-8-14Q-6-21 5-19L10-10L7 2Z', '#265575', ink, 2);
  path(c, 'M-6-15L-4-18L8-5L6-1Z', '#ffe39c');
  path(c, 'M-4-21L-4-28L6-26L8-21L4-18Z', '#edaa59', ink, 1.8);
  path(c, 'M-6-26L-4-32L5-32L7-25Z', '#d7241b', ink, 1.9);
  stroke(c, ink, 6, [-3, -11, 2, -7, 17, -9]);
  stroke(c, '#3c6482', 3, [-3, -12, 3, -8, 16, -10]);
  c.translate(16, -10);
  c.rotate(
    -1.1 -
      0.45 * smooth(swing / 0.16) +
      1.95 * smooth((swing - 0.16) / 0.36) -
      1.5 * smooth((swing - 0.53) / 0.47),
  );
  path(c, 'M0 -1 Q15 0 25 -4 Q18 2 0 2Z', '#fff6d8', ink, 1.3);
  stroke(c, '#ffc864', 2.1, [0, -3, 0, 4]);
  c.restore();
  stroke(c, ink, 1.2, [10, -45, 28, -34]);
  stroke(c, ink, 7, [-5, -36, 5, -31, 3, -21]);
  stroke(c, '#38516b', 4, [-5, -37, 5, -32, 3, -27]);
  c.restore();
  leg(false, true);
  leg(true, true);
}

const sprites = new Map<string, HTMLCanvasElement>();
function stamp(role: Role, time: number, travel: number, run: number, swing: number, hurt: number) {
  const suit = outfits[role];
  const frame = swing > 0 ? 'strike' : hurt > 0.09 ? 'hit' : run > 0.25 ? 'walk' : 'wait';
  const phase =
    frame === 'strike'
      ? 1 - swing / 0.405
      : frame === 'walk'
        ? travel / (role === 'horse' ? 72 : (stature[role] * STRIDE) / 126)
        : time * 0.69;
  const steps = frame === 'strike' ? 22 : frame === 'walk' ? 24 : frame === 'hit' ? 1 : 9;
  const i = Math.floor(mod(phase, 1) * steps);
  const key = (role === 'horse' ? role : suit) + frame + i;
  let sprite = sprites.get(key);
  if (!sprite) {
    const c = surface(192, 161, 0.9);
    c.translate(78, 149);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const t = i / steps;
    if (role === 'horse') {
      c.scale(1.58, 1.58);
      mounted(c, t, frame === 'walk' ? 1 : 0, frame === 'strike' ? t : 0);
    } else {
      figure(
        c,
        {
          time: t * 1.56,
          distance: frame === 'walk' ? t * STRIDE : 0,
          speed: frame === 'walk' ? 226 : 0,
          lift: 0,
          vy: 0,
          slope: 0,
          landing: 0,
          dodge: 0,
          attack: frame === 'strike' ? 0.405 * (1 - t) : 0,
          side: 1,
          hurt: frame === 'hit' ? 0.81 : 0,
          guard: frame === 'wait' ? 0.22 : 0,
        },
        suit,
      );
    }
    sprite = c.canvas;
    sprites.set(key, sprite);
  }
  return sprite;
}
export function badge(c: Pen, x: number, y: number, r: number, angle: number, col: string) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  oval(c, col, 0, 0, r, r);
  oval(c, '#ae211b', r * 0.36, -r * 0.18, r * 0.8, r * 0.8);
  const star: number[] = [];
  for (let i = 0; i < 10; i++) {
    const s = r * (i % 2 ? 0.17 : 0.42);
    star.push(r * 0.99 + Math.cos(i * Math.PI * 0.2) * s, Math.sin(i * Math.PI * 0.2) * s);
  }
  poly(c, col, star);
  c.restore();
}
function motif(c: Pen, role: Role, t: number) {
  if (role === 'standard' || role === 'chief') {
    const flutter = Math.sin(t * 7) * 2.6;
    stroke(c, ink, 2, [-6, -14, -10, -67]);
    poly(c, '#ae211b', [-10, -66, -23, -64, -34, -66 + flutter, -32, -49 + flutter, -24, -48, -9, -50]);
    stroke(c, '#ecad41', 1.3, [-10, -65, -23, -63, -33, -65 + flutter]);
    badge(c, -24, -57, 4.4, 0, '#fff4c6');
  }
  if (role === 'hero') {
    path(c, 'M-7-63L0-70L7-63L0-56Z', '#ffdb6a', ink, 1.5);
    path(c, 'M-3-63L0-66L3-63L0-60Z', '#bf2a18');
  }
}
export function portrait(canvas: HTMLCanvasElement, role: Role) {
  const c = canvas.getContext('2d')!;
  c.save();
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.scale(canvas.width / 80, canvas.height / 80);
  c.translate(41, 72);
  const scale = role === 'horse' ? 0.61 : 0.52;
  c.drawImage(stamp(role, 1, 0, 0, 0, 0), -78 * scale, -149 * scale, 192 * scale, 161 * scale);
  if (role === 'standard' || role === 'chief') motif(c, role, 0);
  c.restore();
}
export function withdraw(c: Pen, a: Atlas, unit: Friend | Enemy, n: number) {
  const role = 'role' in unit ? unit.role : unit.kind;
  const scale = stature[role] / 126;
  const p = a.screen(unit);
  const settle = smooth(n / 0.78);
  c.save();
  c.translate(p.x, p.y);
  c.scale(a.u * a.facing(unit), a.u);
  c.globalAlpha = 1 - smooth((n - 0.24) / 0.76);
  c.translate(-n * 6, -Math.sin(n * Math.PI) * 3);
  c.rotate(-1.5 * settle);
  c.drawImage(stamp(role, 0, 0, 0, 0, 0.15), -78 * scale, -149 * scale, 192 * scale, 161 * scale);
  c.restore();
}
export function soldier(c: Pen, a: Atlas, b: Friend | Enemy, time: number, dynamic = false) {
  const ally = 'role' in b,
    role = ally ? b.role : b.kind;
  const p = a.screen(b),
    s = a.u,
    dir = a.facing(b),
    height = stature[role];
  const hero = role === 'hero',
    boss = role === 'chief';
  c.save();
  c.translate(p.x, p.y);
  c.scale(s, s);
  const breadth = role === 'horse' ? 24 : height * 0.33;
  shadow(c, 1, 0, breadth, 4.5);
  if (hero || boss || ally) {
    const color = hero ? '#ffe36c' : boss ? '#ff4430' : '#5cf2b0';
    if (hero || boss) halo(c, 0, -19, 42, hero ? '#ffce3977' : '#e13919aa');
    c.beginPath();
    c.ellipse(0, -1, breadth + 1.6, 6.4, 0, 0, TAU);
    c.lineWidth = 3.6;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 1.9;
    c.strokeStyle = color;
    c.stroke();
  } else if (b.slow > 0 || b.inspired) {
    oval(c, b.slow > 0 ? '#68ecefb0' : '#ff792cbb', 0, -2, 13, 4.6);
  }
  if (b.run > 0.7) {
    c.globalAlpha = 0.51;
    const off = mod(b.stride / 15, 1);
    oval(c, '#fff0bb', dir * (-8 - off * 8), -off * 5, 2 + off * 2, 2);
    c.globalAlpha = 1;
  }
  c.save();
  c.scale(dir, 1);
  if (dynamic) {
    const recoil = Math.sin(Math.PI * clamp(b.hurt / (ally ? 0.18 : 0.15)));
    const strike = clamp((0.405 - b.swing) / 0.15);
    const lunge = smooth(strike) * smooth((b.swing - 0.06) / 0.195);
    c.translate(3.5 * lunge - 2 * recoil, 0);
    c.rotate(-0.066 * recoil);
    if (b.swing > 0.18 && b.swing < 0.32) {
      c.save();
      c.globalAlpha = 0.78 * Math.sin((Math.PI * (b.swing - 0.18)) / 0.14);
      c.translate(0, -height * 0.52);
      c.rotate((0.255 - b.swing) * 9);
      c.scale(height / 46, height / 46);
      path(c, 'M15 -22 Q43 -3 14 16 Q36 -3 15 -22Z', ally ? '#fff6be' : '#ffbb75');
      c.restore();
    }
  }
  motif(c, role, time);
  const sprite = stamp(role, time + b.id, b.stride, b.run, b.swing, b.hurt);
  const k = height / 126;
  c.drawImage(sprite, -78 * k, -149 * k, 192 * k, 161 * k);
  c.restore();
  if (b.hurt > 0.1) halo(c, 1, -0.52 * height, 16, '#fff6cea5');
  if ((ally && b.role !== 'hero') || b.hp < b.max) {
    const width = boss ? 48 : hero ? 32 : 21;
    const y = hero ? -77 : -height - 6;
    box(c, ink, -width / 2 - 1, y - 1, width + 2, 5.4);
    box(c, ally ? '#74fc93' : '#ff5130', -width / 2, y, width * clamp(b.hp / b.max), 3.3);
  }
  c.restore();
}
