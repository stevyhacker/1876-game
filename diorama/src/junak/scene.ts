import { clamp, pose, metal, lit, wood, turn } from '../world/carve.ts';
import { world } from '../world/stage.ts';
import { Ink, ink, gold, aqua, danger, path } from '../world/ink.ts';
import { heading, Samples } from '../world/motion.ts';
import { figure } from '../world/figures.ts';
import {
  onBeat,
  imminent,
  guarding,
  parriedAt,
  chargeRange,
  finisherSpark,
  counterSpark,
} from '../../../pc/junak/duel.ts';
import { type Hearths } from '../world/forge.ts';
import { dist2, type Point } from '../../../v5/src/field.ts';
import { bossKind } from '../../../mobile/junak/adventure.ts';
import {
  classes,
  weapons,
  supportTime,
  supportRadius,
  type Party,
  type Raider,
  type Gunner,
  type Aim,
} from '../../../pc/junak/arms.ts';
import { aidRadius, aidSeconds, quantum } from '../../../pc/junak/party.ts';
import { isRedoubt } from './redoubt.ts';
import { rivers, daylight, elevation, highlands } from './basin.ts';
import { items, objectives } from './goals.ts';
import { effects, ballistics } from './sparks.ts';

const basis = Math.PI * 0.5;
const bearing = (a: number) => basis - a;
const suits = ['vuk', 'jela', 'novak', 'soko'] as const;
const lights = new WeakMap<Party, Hearths>();
export class Stage {
  zoom = 1;
  readonly v = world();
  readonly b: Ink;
  private x = 0;
  private z = 0;
  private scale = 0;
  private offsetY = 0;
  private samples = new Samples();
  private windup = new WeakMap<Raider, { contact: number; angle: number }>();
  private guards = new Map<Gunner, { angle: number; range: number; time: number }>();
  fraction = 1;
  // Sample available space before contact. Defeated opponents may
  // disappear on the damage tick, so Footwork holds the last measurement.
  reach(origin: Point, angle: number) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    let range = 46;
    for (const m of this.game.enemies) {
      if (m.hp <= 0 || dist2(m, origin) >= range * range) continue;
      const q = this.at(m),
        d = Math.sqrt(dist2(q, origin));
      if ((q.x - origin.x) * dx + (q.y - origin.y) * dz > d * 0.7) range = Math.min(range, d);
    }
    return range;
  }
  guard(p: Gunner) {
    return this.guards.get(p);
  }

  // Foot soldiers strike by distance. Keep their shoulders on the same
  // defender as crowd() during wind-up, then commit to that line. A charge
  // instead follows its original, dodgeable path.
  melee(m: Raider, blocked: boolean) {
    const s = this.game;
    let swing = this.windup.get(m);
    let range: number | undefined;
    let checked = blocked;
    if (m.wind > 0 || blocked) {
      const p = s.ally?.hp && (!s.hp || dist2(m, s.ally.hero) < dist2(m, s.hero)) ? s.ally : s;
      const contact = s.now + m.wind;
      if (!swing || (!blocked && Math.abs(swing.contact - contact) > quantum)) {
        swing = { contact, angle: m.angle };
        this.windup.set(m, swing);
      }
      if (p.hp && dist2(m, p.hero) < 74 ** 2) {
        const target = this.at(p.hero),
          source = this.at(m);
        if (!blocked) swing.angle = Math.atan2(target.y - source.y, target.x - source.x);
        const angle = swing.angle + Math.PI;
        const distance = Math.sqrt(dist2(source, target));
        range = distance / sizeOf(m);
        if (blocked || (imminent(m, p) && guarding(p, angle) && (p.duel?.guard ?? 0) > m.wind)) {
          checked = true;
          const first = this.guards.get(p);
          if ((!blocked || s.now - parriedAt(m) < 0.044) && (!first || first.time > swing.contact))
            this.guards.set(p, { angle, range: distance, time: swing.contact });
        }
      }
    }
    const since = this.clock - (swing?.contact ?? -Infinity);
    const follow =
      m.wind <= 0 && m.charge <= 0 && m.cooldown >= 0.74 && since >= -quantum && since < 0.25
        ? clamp(1 - since / 0.25)
        : 0;
    return { follow, checked, range, angle: swing?.angle ?? m.angle };
  }
  clock = 0;
  beforeStep(s: Party) {
    this.samples.capture(s.hero);
    if (s.ally) this.samples.capture(s.ally.hero);
    for (const m of s.enemies) this.samples.capture(m);
  }
  at(p: Point) {
    return this.samples.at(p);
  }
  velocity(p: Gunner['hero']) {
    return this.samples.velocity(p);
  }
  private game: Party;
  constructor(canvas: HTMLCanvasElement, w: number, h: number, s: Party) {
    this.game = s;
    this.v.mount(canvas.parentElement!, w, h, s, daylight(s), elevation(s), (v) =>
      lights.set(s, highlands(v, s)),
    );
    this.b = new Ink(canvas, this.v);
  }
  foeAt(x: number, y: number) {
    const s = this.game;
    // Snap to a directly visible torso as well as to the terrain under it.
    let best = Infinity,
      who: Point | undefined;
    for (const m of s.enemies) {
      if (m.hp <= 0) continue;
      const a = this.b.at(m, 36 * sizeOf(m)),
        d = (x - a.x) ** 2 + (0.72 * (y - a.y)) ** 2;
      if (d < (m.r * 1.37 * this.scale) ** 2 && d < best) {
        best = d;
        who = m;
      }
    }
    return who;
  }
  pick(x: number, y: number) {
    const who = this.foeAt(x, y);
    return who ? { x: who.x, y: who.y } : this.v.pick(x, y);
  }
  begin(s: Party, dt: number, low: boolean) {
    this.guards.clear();
    this.samples.fraction = clamp(this.fraction);
    this.clock = Math.max(0, s.now - (1 - this.samples.fraction) * quantum);
    const v = this.v,
      { w, h } = v,
      p = this.at(s.hero),
      q = s.ally && this.at(s.ally.hero),
      lead = this.velocity(s.hero),
      other = s.ally && this.velocity(s.ally.hero);
    const tilt = 0.616;
    const smooth = dt > 0 && !low ? 1 - Math.exp(-dt * 9.1) : 1;
    // Frame the point where the finishing strike actually landed. Leave the
    // simulation clock and input timing untouched, and never crop a partner.
    const impact =
      !low && !q && s.fx.find((e) => e.kind === 'spark' && (e.size === finisherSpark || e.size === counterSpark));
    const pulse = impact ? Math.sin(Math.PI * (impact.ttl / impact.span) ** 2) : 0;
    const single =
      (w < h ? Math.max(Math.min(w / 438, h / 631), h / 1180) : Math.min(w / 740, h / 449)) *
      this.zoom *
      (1 + pulse * 0.079);
    const wide = q
      ? Math.min(single, w / (Math.abs(p.x - q.x) + 386), h / (Math.abs(p.y - q.y) * 0.736 + 375))
      : single;
    this.scale += (wide - this.scale) * smooth;
    const sw = w / this.scale,
      sh = h / this.scale;
    // Cap anticipation during a dodge so the camera does not slingshot back.
    const vx = other ? (lead.vx + other.vx) / 2 : lead.vx;
    const vz = other ? (lead.vy + other.vy) / 2 : lead.vy;
    const look = low ? 0 : 0.102 * Math.min(1, 204 / (Math.hypot(vx, vz) || 1));
    const fx = (q ? (p.x + q.x) * 0.5 : p.x) + vx * look + (impact ? pulse * 11 * Math.cos(impact.angle) : 0);
    const fz = (q ? (p.y + q.y) * 0.5 : p.y) + vz * look + (impact ? pulse * 11 * Math.sin(impact.angle) : 0);
    const xlim = Math.min(921, Math.max(0, 1542 - sw * 0.5)),
      zlim = Math.min(605, Math.max(0, 1080 - sh * 0.68));
    this.x += (clamp(fx, -xlim, xlim) - this.x) * smooth;
    this.z += (clamp(fz, -zlim, zlim) - this.z) * smooth;
    this.offsetY += (v.groundY(this.x, this.z) + 30 - this.offsetY) * smooth;
    const j = low ? 0 : Math.max(0, s.hit - 0.17, (s.ally?.hit ?? 0) - 0.17) * 10.2;
    v.start(
      low ? 0 : this.clock,
      this.x + j * Math.cos(42 * this.clock),
      this.offsetY,
      this.z + j * Math.sin(56 * this.clock),
      this.scale,
      tilt,
      low,
    );
    this.b.reset();
    lights.get(s)?.light(v);
    rivers.get(s)?.animate(v);
    if (isRedoubt(s.quest?.id)) {
      v.lamp(-150, 59, 242, 189, false, 1.89);
      for (let k = 0; k < 89; k++) {
        const f = (v.time * (0.041 + 0.023 * (k % 5)) + k * 0.329) % 1;
        const z = 126 + ((k * 347) % 391);
        const x = ((k * 94.31) % 731) - 328 + 41 * Math.sin(f * 3.92 + k);
        v.sparks.add(
          x,
          4 + f * 269,
          z,
          0.42 + (k % 2) * 0.29,
          1.17,
          k % 4 ? 0xefd0a6 : 0xff8b31,
          0.62 * Math.sin(f * Math.PI),
          -0.89,
          0.33,
        );
      }
    }
  }
}
const sizeOf = (m: Raider) =>
  m.type === 'chief' ? 1.39 : m.type === 'runner' ? 0.73 : m.type === 'guard' ? 1 : 0.84;
function champion(stage: Stage, p: Gunner, low: boolean, aim: Aim) {
  const { b, v } = stage,
    c = b.c,
    h = stage.at(p.hero),
    { vx, vy } = stage.velocity(p.hero),
    first = p.number === 1;
  const x = h.x,
    z = h.y,
    y = v.groundY(x, z);
  const speed = Math.hypot(vx, vy),
    moving = speed > 9,
    stride = Math.atan2(vx, vy);
  const du = p.duel;
  const cutting = du?.swing === 'cut' && (du.animation > 0 || du.link > 0);
  const blocking = !!du?.guard;
  const guard = blocking ? stage.guard(p) : undefined;
  const gun = blocking || cutting ? 0 : p.weapon;
  const delay = (1 - stage.fraction) * quantum;
  // Contact counts down on the input tick. The animation timer doesn't
  // decrement until the following tick, so compensate before interpolating.
  const fire = gun
    ? clamp(p.recoil / 0.22)
    : du
      ? du.animation && du.span
        ? clamp((du.animation - quantum + delay) / du.span)
        : 0
      : clamp(p.swing / 0.26);
  // Keep the shoulders on the last cut between linked blows. A new
  // aimed input always takes priority over this short recovery.
  let desired = moving ? stride : heading(p.hero, first ? -0.52 : 0.48);
  if (p.dash > 0) desired = bearing(p.dashAngle);
  else if (du && (du.guard || du.animation)) desired = bearing(guard?.angle ?? du.angle);
  else if (fire > 0) desired = bearing(gun ? p.lastAim : p.direction);
  else if (aim.look !== undefined) desired = bearing(aim.look);
  else if (cutting && du.beat === 1 && du.link > 0.28) desired = bearing(du.angle);
  const range = !gun && du?.contact ? stage.reach(h, du.angle) : guard?.range;
  // Load the rear foot on the third cut, then drive over the lead foot.
  // A parry counter goes straight forward without the extra backswing.
  const heavy = cutting && du.beat >= 3 && fire > 0 && !low;
  const lean = heavy
    ? du.beat === 4
      ? 0.13 * Math.sin(Math.PI * fire) ** 2
      : 0.14 * Math.sin(Math.PI * clamp((0.77 - fire) / 0.77)) - 0.085 * Math.sin(Math.PI * clamp((1 - fire) / 0.34))
    : 0;
  const tone = first ? gold : aqua;
  const s = 1.09;
  v.guard(x, y + 34, z, first ? 0 : 1);
  v.lamp(x - 16, y + 84, z + 56, first ? 124 : -120, false, 2.64);
  v.sparks.add(x, y + 3, z, 35, 31, first ? 0xffb545 : 0x54dbff, 0.27, -1.75, 0, true);
  figure(v, {
    x,
    y,
    z,
    key: p.hero,
    clock: stage.clock,
    yaw: desired,
    stride,
    size: s,
    travel: p.hero.travel,
    pace: clamp(speed / 152),
    player: true,
    coat: suits[p.kit.hero],
    gun,
    attack: fire,
    lean,
    guard: blocking,
    range,
    across: !!du && du.beats === 1 && du.link > 0.112,
    beat: du?.swing === 'weapon' ? 3 : du?.beat,
    contact: du?.beat === 3 || du?.swing === 'weapon' ? 0.184 / 0.46 : 0.117 / 0.34,
    stagger: clamp(p.hit * 4),
    dash: p.dash > 0 ? clamp((p.dash + delay) / 0.275) : 0,
    pose: !p.hp ? 'kneel' : undefined,
    low,
  });
  v.shadow.add(x, y + 3.43, z, 25, 25, 0x120d1a, 0.82, 0.76, 0, true);
  v.sparks.add(x, y + 4.1, z, 24, 24, first ? 0xffb332 : 0x51bbff, 1, 0.827, 0, true);
  if (!p.hp) {
    b.circle(h, aidRadius, '#ffa590ae', 2, 1, '#b1251b2f');
    b.circle(h, 38, tone, 4, p.aid / aidSeconds);
    b.prompt(h, 57, '#ff946a', (c) => path(c, 'M-3 -9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z', '#fff'));
    return;
  }
  if (du) {
    if (blocking) {
      b.circle(h, 42, '#072535', 5, 0.462, '', du.angle - 1.45, 9);
      b.circle(h, 42, du.success ? gold : '#a7efff', 3, 0.462, '', du.angle - 1.45, 9);
      v.sparks.add(
        x + Math.cos(du.angle) * 21,
        y + 40,
        z + Math.sin(du.angle) * 21,
        27,
        27,
        du.success ? 0xffc461 : 0x78d7ff,
        0.39,
      );
    }
    if (du.beats || du.counter) {
      const q = b.at(h, 99),
        c = b.c;
      c.save();
      c.translate(q.x, q.y);
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate((j - 1) * 10, 0);
        const ready = du.counter > 0 || (j === du.beats && onBeat(du));
        if (ready) c.scale(1.32, 1.32);
        path(
          c,
          'M0 -4L4 0L0 4L-4 0Z',
          ready ? '#ffffdd' : j < du.beats ? gold : '#402e1a',
          ready ? '#ff9e23' : ink,
          1.58,
        );
        c.restore();
      }
      c.restore();
    }
  }
  if (p.haste) b.circle(h, 33, gold, 2.4, p.haste / 7);
  if (p.slowed) b.circle(h, 38, '#c183fe', 3);
  const tip = b.at(h, 90 + Math.sin(v.time * 3.81) * 1.89);
  c.save();
  c.translate(tip.x, tip.y);
  path(c, 'M-7 -3L0 0L7 -3L0 5Z', tone, ink, 1.67);
  c.restore();
  if (aim.look !== undefined) {
    const dir = aim.look,
      r = weapons[p.weapon].reach;
    const target = { x: x + Math.cos(dir) * r, y: z + Math.sin(dir) * r };
    const a = b.at(h, 6),
      d = b.at(target, 6);
    c.setLineDash([7, 5]);
    b.line(a, d, tone + 'ba', 1.5);
    c.setLineDash([]);
    if (!p.weapon) b.circle(h, r, tone + 'a5', 1.8, 0.551, '', dir - turn * 0.275);
    b.ring(d.x, d.y, 6.65, tone, 2);
  }
  if (p.recoil > 0.124 && p.weapon) {
    const len = p.weapon === 2 ? 52 : 32;
    const a = x + len * Math.cos(p.lastAim),
      d = z + len * Math.sin(p.lastAim);
    v.sparks.add(a, y + 50, d, 25, 25, 0xffcd60, 0.94);
    v.lamp(a, y + 46, d, 117, false, 3);
  }
}
function lane(b: Ink, m: Raider, tone: string) {
  const reach = chargeRange(m),
    r = m.r + 20,
    dx = Math.cos(m.angle),
    dy = Math.sin(m.angle);
  const at = (along: number, side: number) => ({
    x: m.x + dx * along - dy * side,
    y: m.y + dy * along + dx * side,
  });
  // The threat is a swept disc, including both rounded ends. Sample the
  // terrain along each side so the cue doesn't float above a hillside.
  const c = b.c;
  c.beginPath();
  for (const sign of [1, -1]) {
    const edge = sign === 1 ? reach : 0;
    for (let i = 0; i <= 6; i++) {
      const p = b.at(at(edge + sign * (i / 6 - 1) * reach, -sign * r), 3);
      c.lineTo(p.x, p.y);
    }
    for (let i = 1; i <= 10; i++) {
      const a = (Math.PI * i) / 10;
      const p = b.at(at(edge + sign * r * Math.sin(a), -sign * r * Math.cos(a)), 3);
      c.lineTo(p.x, p.y);
    }
  }
  c.closePath();
  c.fillStyle = tone + '22';
  c.fill();
  b.stroke(tone + 'da', 1.7);
  if (reach > 25) {
    const tip = reach - 3;
    b.trail([at(tip - 13, -11), at(tip, 0), at(tip - 13, 11)], 4, tone, 2.8);
  }
}
function foe(stage: Stage, s: Party, m: Raider, low: boolean) {
  const { v, b } = stage,
    point = stage.at(m),
    x = point.x,
    z = point.y,
    y = v.groundY(x, z),
    size = sizeOf(m);
  if (!v.visible(x, y, z, 110) && !m.prepare && !m.channel && m.wind <= 0 && m.charge <= 0) return;
  const chief = m.type === 'chief',
    fast = m.type === 'runner',
    role = m.role;
  const speed = Math.hypot(m.vx, m.vy),
    stride = Math.atan2(m.vx, m.vy);
  const facing = m.prepare
    ? bearing(m.direction!)
    : m.wind > 0 || m.charge > 0
      ? bearing(m.angle)
      : m.brace !== undefined
        ? bearing(m.brace)
        : speed > 2
          ? stride
          : Math.atan2(s.hero.x - x, s.hero.y - z);
  const delay = (1 - stage.fraction) * quantum;
  const charging = chief || fast;
  const wind = charging ? (chief ? 0.81 : 0.53) : 0.39;
  // A recovery exists only if this fighter actually wound up. New
  // arrivals also start with a cooldown, but must not slash at thin air.
  const recovery = (chief ? 1.83 : 2.8) - m.cooldown - delay;
  const elapsed = stage.clock - parriedAt(m);
  const blocked = elapsed >= -quantum && elapsed < 0.26;
  const melee = charging ? undefined : stage.melee(m, blocked);
  const attackAngle = melee?.angle ?? m.angle;
  const follow = melee ? melee.follow : recovery >= -quantum ? clamp(1 - recovery / 0.27) : 0;
  // A parry stops the edge at contact. Retract along the incoming arc
  // while the attacker recoils, including when a charge was interrupted.
  const bounce = clamp(elapsed / 0.26);
  const blade = blocked
    ? 0.39 + 0.61 * bounce * (1.45 - 0.45 * bounce)
    : m.wind > 0
      ? 1 - 0.61 * clamp(1 - (m.wind + delay) / wind)
      : m.charge > 0
        ? 0.39
        : follow
          ? 0.39 * follow
          : 0;
  const timed = imminent(m, s) || (s.ally && imminent(m, s.ally));
  const tone = timed ? gold : danger;
  if (charging && (m.wind > 0 || m.charge > 0)) lane(b, m, tone);
  else if (m.wind > 0) {
    b.circle(m, m.r + 41, tone + 'aa', 1.4, 1, tone + '15');
    b.circle(m, m.r + 41, tone, 2.8, 1 - m.wind / wind);
  }
  const channel = m.channel ? clamp(1 - m.channel / supportTime) : 0;
  if (role && channel) {
    const color = classes[role].color;
    b.circle(m, supportRadius, color + 'bf', 1.6, 1, color + '10');
    b.circle(m, supportRadius, color, 3, channel);
    if (!low) b.circle(m, supportRadius * (1 - channel), color + 'a6', 1.6);
  }
  if (m.prepare) {
    const a = m.direction!,
      to = { x: x + 489 * Math.cos(a), y: z + 489 * Math.sin(a) };
    b.trail([m, to], 4, '#ad241899', 7);
    b.trail([m, to], 4, '#ff6338d9', 3.32);
    b.c.setLineDash([6, 5]);
    b.trail([m, to], 4, '#fff0ba', 1.47);
    b.c.setLineDash([]);
  }
  figure(v, {
    x,
    y,
    z,
    key: m,
    clock: stage.clock,
    yaw: blocked || follow || m.wind > 0 || m.charge > 0 ? bearing(attackAngle) : facing,
    size,
    pace: clamp(speed / 123),
    travel: m.travel,
    stride,
    offset: m.id * 0.47,
    gun: role === 'marksman' ? 2 : 0,
    pose: m.charge > 0 ? 'charge' : undefined,
    coat: role === 'doctor' ? 'doctor' : m.type,
    shield: role === 'shield',
    drum: role === 'drummer',
    attack: role === 'marksman' ? clamp(((m.skill ?? 0) - s.now - 3.78) / 0.22) : blade,
    contact: 0.61,
    beat: charging ? 4 : m.id % 2 ? 1 : 2,
    charging: m.charge > 0,
    deflected: blocked,
    checked: blocked || melee?.checked,
    range: melee?.range,
    lean: blocked ? -0.29 * Math.sin(Math.PI * bounce) : low ? 0 : 0.2 * Math.sin(Math.PI * channel),
    stagger: clamp(m.hit / 0.16),
    low,
  });
  if (m.burn > 0) v.sparks.add(x, y + 24, z, 15, 40, 0xff6622, 0.72);
  if (s.blitz) v.sparks.add(x, y + 34, z, 20, 45, 0x6ee2ff, 0.58);
  if (m.hit > 0.04) v.sparks.add(x, y + 28, z, 29, 31, 0xffb364, clamp(m.hit * 5));
  const at = b.at(point, 86 * size);
  if (m.wind > 0 || m.charge > 0) {
    const c = b.c;
    c.save();
    c.translate(at.x, at.y - 13);
    const k = timed ? 1.28 : 0.94;
    c.scale(k, k);
    if (m.wind > 0) {
      b.ring(0, 0, 12, ink + 'c0', 3.5);
      b.ring(0, 0, 12, tone, 2, 1 - m.wind / wind);
    }
    path(c, 'M0 -10L8 -1L0 9L-8 -1Z', timed ? '#ffe38a' : '#9d2818', ink, 2.52);
    path(c, 'M-1 -6L1 -6L.7 0H-.7ZM-1 2H1V4H-1Z', timed ? '#42250e' : '#ffdfa1');
    c.restore();
  } else if (role || chief) {
    const accent = chief ? ['#ff8934', '#69dbff', '#d78aff'][bossKind(s, m)] : classes[role!].color;
    const c = b.c;
    c.save();
    c.translate(at.x, at.y - (channel ? 14 : 6));
    if (channel) {
      b.spot(0, 0, 11, ink + 'd8');
      b.ring(0, 0, 11, accent, 2.4, channel);
    }
    path(
      c,
      chief
        ? 'M-9 1L-12 -7L-5 -4L0 -11L5 -4L12 -7L9 1Z'
        : role === 'doctor'
          ? 'M-2 -7H2V-3H6V1H2V5H-2V1H-6V-3H-2Z'
          : role === 'drummer'
            ? 'M-6 -5Q0 -8 6 -5V3Q0 7 -6 3ZM-5 -3L-2 2L1 -3L4 2V-3Z'
            : 'M-5 -2L0 -8L5 -2L0 3Z',
      accent,
      ink,
      1.81,
    );
    c.restore();
    if (role === 'sapper')
      v.put('fuse', pose(x + 10, y + 32, z + 6), (g) => {
        g.oval(0, 0, 0, 8, 8, 8, 0x393743, metal, 7);
        g.rod([0, 5, 0], [4, 13, 0], 1.83, 0x74442a, wood);
        g.cone(4, 12, 0, 2, 4, 0, 0xffac36, lit);
      });
  }
  if (m.hp < m.max || chief)
    b.meter(at.x, at.y, chief ? 59 : 26, m.hp / m.max, m.hit > 0.04 ? '#ffcf82' : danger, chief ? 5 : 3.2);
}
export function render(stage: Stage, s: Party, dt: number, low: boolean, aims: Aim[]) {
  const { b, v } = stage;
  stage.begin(s, dt, low);
  items(b, s, low);
  objectives(b, s, low);
  ballistics(b, s);
  for (const m of s.enemies) if (m.hp > 0) foe(stage, s, m, low);
  champion(stage, s, low, aims[0]);
  if (s.ally) {
    const a = s.ally;
    if (dist2(s.hero, a.hero) > 422 ** 2) {
      b.c.setLineDash([5, 6]);
      b.line(b.at(s.hero), b.at(a.hero), '#ffdd9761', 1.64);
      b.c.setLineDash([]);
    }
    champion(stage, a, low, aims[1]);
    effects(b, a, low);
  }
  effects(b, s, low);
  b.weather(s.climate, s.now, low);
  v.end(dt);
}
