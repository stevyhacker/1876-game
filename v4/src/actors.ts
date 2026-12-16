import { oval, poly, surface, type Pen } from '../../src/art/land.ts';
import { clamp, TAU, mod, lerp, smooth } from '../../src/math.ts';
import { path, stroke, ink, halo } from '../../v2/src/stone.ts';
import { person } from '../../shared/people.ts';
import { position, type Board } from './terrain.ts';
import { transit, type Squad } from './war.ts';

export const red = '#cd2b17',
  blue = '#184a75',
  gold = '#fed568',
  ice = '#8be4fc';
export const tint = (side: number) => (side === 1 ? red : side === -1 ? blue : '#7a512d');
export function meter(c: Pen, x: number, y: number, w: number, h: number, progress: number, col: string) {
  const x0 = x - w * 0.5;
  c.lineCap = 'round';
  stroke(c, '#14212b', h * 1.65, [x0, y, x0 + w, y]);
  if (progress > 0) {
    const edge = x0 + w * clamp(progress);
    stroke(c, col, h, [x0, y, edge, y]);
    stroke(c, '#fff5c180', h * 0.25, [x0, y - h * 0.22, edge, y - h * 0.22]);
  }
}
// Separate fore and hind limb phases give each hoof a planted part of
// the stride. Bake the coloured ink plates on demand, as with the infantry.
const horses = new Map<string, HTMLCanvasElement>();
function mount(redTeam: boolean, p: number, moving: boolean) {
  const frame = Math.floor(mod(p, 1) * 24);
  const key = (redTeam ? 'r' : 'b') + (moving ? frame : 'idle');
  let plate = horses.get(key);
  if (plate) return plate;
  const c = surface(132, 112, 1.65);
  c.translate(66, 104);
  c.lineJoin = c.lineCap = 'round';
  const angle = (frame / 24) * TAU,
    run = Number(moving),
    bob = run * (2 * Math.sin(angle) - 1.7);
  const hide = redTeam ? '#ac4c22' : '#465366',
    mane = redTeam ? '#5f2822' : '#1a293b',
    light = redTeam ? '#f6a44d' : '#a3b2b5';
  function leg(front: boolean, near: boolean) {
    const hip = (front ? 18 : -19) + (near ? 2 : -1);
    const t = angle + (front ? 0 : 3.72) + (near ? 0.86 : 0);
    const lift = Math.max(0, Math.sin(t)) * run,
      hoof = hip + Math.cos(t) * 18 * run + (near ? -3 : 3);
    const knee = lerp(hip, hoof, 0.53) + (front ? 1 : -1) * (3 + lift * 7);
    const limb = [hip, bob - 32, knee, -16 - lift * 6, hoof - 2, -5 - lift * 11, hoof, -2 - lift * 11];
    stroke(c, ink, 7, limb);
    stroke(c, near ? hide : mane, 4, limb);
    stroke(c, light, 1.5, [hip + 2, bob - 32, knee + 1, -16 - lift * 6]);
    oval(c, ink, hoof + 2, -2 - lift * 11, 3.9, 2);
  }
  leg(false, false);
  leg(true, false);
  c.save();
  c.translate(0, bob);
  c.save();
  c.translate(-24, -43);
  c.rotate(run * (0.38 + Math.cos(angle) * 0.18));
  path(c, 'M1 1Q-19-2-23 20L-30 25L-20 24L-22 30Q-9 24-10 11L6 6Z', ink);
  stroke(c, mane, 2, [-3, 3, -11, 7, -16, 19, -21, 22]);
  c.restore();
  path(
    c,
    'M-28-29C-40-47-18-54-8-49L12-48L25-63L28-73L32-67L41-72L39-64L52-48Q51-40 44-41L32-48L25-29Q15-23 5-26L-10-27Q-16-21-28-29Z',
    hide,
    ink,
    2.8,
  );
  path(c, 'M-29-39Q-24-51-15-46L7-44L27-61L36-63L44-52L32-56L22-42L3-35L-17-41Z', light);
  path(c, 'M6-49L16-61L25-64L25-68L31-65L23-57L22-52L17-54L12-46Z', ink);
  path(c, 'M34-64L38-60L47-49L44-48L38-54Z', '#ffdfaa');
  oval(c, ink, 36, -56, 2, 1.9);
  oval(c, ink, 48, -47, 1.2, 1.3);
  stroke(c, gold, 1.6, [28, -62, 26, -52, 43, -45, 48, -51]);
  path(c, 'M-19-49L9-49L6-33L-15-32Z', redTeam ? red : blue, ink, 2);
  stroke(c, gold, 2, [-15, -44, -13, -35, 3, -36]);
  const coat = redTeam ? '#f8d9a4' : '#275885';
  c.save();
  c.translate(-4, -49);
  c.rotate(0.12 + run * (0.2 + 0.14 * Math.sin(angle + 0.4)));
  path(c, 'M-10 0L-12-19L-2-26L9-22L9-2Z', coat, ink, 2);
  path(c, 'M-8-21L-5-24L3-6L-8-7Z', redTeam ? red : ice);
  path(c, 'M-6-26L-9-38L5-37L10-28L6-23L-1-23Z', '#ec9940', ink, 2);
  path(c, redTeam ? 'M-10-34L-10-39Q-4-43 5-40L7-34Z' : 'M-8-34L-8-44L3-42L6-34Z', red, ink, 2);
  stroke(c, ink, 2, [4, -30, 8, -29]);
  stroke(c, ink, 7, [-6, -18, 0, -11, 18, -14]);
  stroke(c, coat, 4, [-6, -18, 0, -11, 18, -14]);
  c.restore();
  stroke(c, ink, 2, [11, -59, 25, -52, 43, -44]);
  stroke(c, ink, 8, [-8, -49, 5, -41, 2, -27, 6, -26]);
  stroke(c, redTeam ? '#313758' : '#4188ad', 4, [-8, -49, 5, -41, 2, -32]);
  c.restore();
  leg(false, true);
  leg(true, true);
  plate = c.canvas;
  horses.set(key, plate);
  return plate;
}
export function locate(b: Board, u: Squad) {
  const p = position(b, u.lane, u.at);
  if (u.cross) {
    const a = position(b, u.lane === 0 ? 1 : 0, u.from),
      d = position(b, u.lane, u.to);
    const t = smooth(1 - u.cross / transit);
    p.x = lerp(a.x, d.x, t);
    p.y = lerp(a.y, d.y, t) - b.z * 24 * Math.sin(t * Math.PI);
  }
  return p;
}
export function battalion(b: Board, u: Squad, time: number, boost: boolean, contact: number) {
  const { c, z, small } = b;
  if (u.at < -0.01 || u.at > 100.01) return;
  const p = locate(b, u),
    own = u.side === 1,
    hero = u.role === 'vuk',
    leader = hero || u.role === 'chief';
  const run = !!u.cross || u.pace > 0.36,
    stunned = u.recoil > 0.035 || u.stun > 0.1;
  const face = (small ? (u.lane === 0 ? 1 : -1) : 1) * u.side;
  const n =
    u.role === 'band'
      ? Math.ceil((3 * u.life) / u.max)
      : u.role === 'guard'
        ? Math.ceil((2 * u.life) / u.max)
        : 1;
  const h = leader ? 53 : u.role === 'horse' ? 45 : u.role === 'guard' ? 38 : 31;
  const color = own ? gold : ice,
    radius = leader ? 23 : 22;
  const pulse = 1 + Math.sin(time * 5) * 0.06;
  const hit = Math.sin(Math.PI * clamp(u.swing / 0.42)),
    recoil = clamp(u.recoil / 0.2);
  const lunge = u.side * (hit * 5 - recoil * 4);
  c.save();
  c.translate(p.x + (small ? -face * contact * 16 : lunge) * z, p.y + (small ? -lunge : 0) * z);
  c.scale(z, z);
  if (u.at < 2 || u.at > 98) c.globalAlpha = clamp(Math.min(u.at + 1, 101 - u.at) * 0.5);
  if (leader || boost) {
    halo(c, 0, -7, 31 * pulse, boost ? '#ffef77b8' : hero ? '#ffc42da0' : '#73ddfc98');
    oval(c, color, 0, 0, (radius + 2) * pulse, 9.4 * pulse);
  }
  oval(c, ink, 0, 0, radius, 8);
  oval(c, tint(u.side), 0, 0, radius - 1.9, 6.1);
  oval(c, own ? '#64121b' : '#102f53', 0, 0, radius - 6, 4.7);
  if (run) {
    for (let i = 1; i < 4; i++) {
      const a = mod(time * 2.1 + 0.32 * i, 1);
      oval(c, '#fff2b67d', -face * (13 + a * 12) + Math.sin(5 * i) * 8, -7 * a, a * 4.2, a * 2.8);
    }
  }
  const stride = u.cross ? time * 3.2 : (u.travel * b.span) / (100 * z * h * 1.13);
  if (u.role === 'horse') {
    c.save();
    c.scale(face, 1);
    c.rotate(-0.1 * recoil + 0.065 * hit);
    c.drawImage(mount(own, stride, run), -33, -52, 66, 56);
    c.restore();
  } else
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : n === 2 ? i * 18 - 9 : i === 2 ? 0 : i * 29 - 14.5;
      const y = n === 3 && i < 2 ? -6.5 : n === 2 && !i ? -3 : 1.8;
      const pose = u.swing > 0 ? 'attack' : stunned ? 'stun' : run ? 'run' : 'rest';
      const phase =
        u.swing > 0 ? 1 - u.swing / 0.42 : run ? stride + i * 0.27 : time * 0.71 + i * 0.3 + u.id * 0.5;
      const suit = own ? 'hero' : leader ? 'officer' : u.role === 'guard' ? 'sentinel' : 'guard';
      person(c, suit, x, y, h, face, pose, phase, false);
      if (u.role === 'guard') {
        c.save();
        c.translate(x + 7 * face, y - 16 + hit * 3);
        c.scale(face, 1);
        path(c, 'M-7-8L1-11L9-8L8 2L0 11L-7 5Z', own ? '#9e2719' : '#204365', ink, 1.9);
        stroke(c, color, 1.6, [-5, -6, 1, -8, 6, -6, 5, 1, 0, 8, -5, 4, -5, -6]);
        oval(c, color, 0, -1, 2.5, 2.5);
        c.restore();
      }
    }
  if (leader) {
    c.save();
    c.translate(0, -h - 9 + Math.sin(time * 4) * 1.5);
    poly(c, ink, [-11, -7, 0, -4, 11, -7, 10, 0, 0, 7, -10, 0]);
    poly(c, color, [-8, -4, 0, -1, 8, -4, 8, -0.5, 0, 4.5, -8, -0.5]);
    c.restore();
  }
  if (stunned && u.stun > 0.18)
    for (let i = 0; i < 3; i++)
      oval(c, gold, 11 * Math.cos(time * 7 + i * 2), -h + Math.sin(time * 7 + i * 2) * 4, 2, 1.8);
  meter(c, 0, 8, leader ? 38 : 30, 3.6, u.life / u.max, own ? '#ff7754' : '#62c9ff');
  c.restore();
}
