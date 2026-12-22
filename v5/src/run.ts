import { missionStep, protectedSite, protectHit, scouts } from './mission.ts';
import { steerPath } from './navigation.ts';
import { clamp } from '../../src/math.ts';
import {
  type Run,
  type Point,
  type Enemy,
  type Input,
  type Foe,
  spawn,
  rollSeed,
  orbit,
  dist2,
  effect,
  contain,
  terrain,
} from './field.ts';
import { type Gift, attributes, need, roll, rank, duration } from './abilities.ts';

export function harm(s: Run, n: number, angle: number) {
  if (s.grace > 0 || s.dash > 0 || s.hp <= 0) return;
  s.chain = 0;
  s.hp = Math.max(0, s.hp - n);
  s.grace = 0.72;
  s.hit = 0.37;
  s.events.push('hit');
  s.hero.vx += Math.cos(angle) * 145;
  s.hero.vy += Math.sin(angle) * 145;
  effect(s, 'hit', s.hero, 0.35, angle, 1.8);
}
export function restore(s: Run, n: number) {
  s.hp = Math.min(s.hp + n, s.spec.health);
  effect(s, 'heal', s.hero, 0.71);
}
function credit(s: Run, m: Enemy, angle: number) {
  s.kills++;
  s.combo = s.chain > 0 ? s.combo + 1 : 1;
  s.chain = 1.95;
  s.longest = Math.max(s.longest, s.combo);
  const big = m.type === 'chief';
  if (big) s.chiefs++;
  s.power = Math.min(100, s.power + (big ? 36 : 4.8) * (1 + 0.26 * rank(s.rank, 'cheer')));
  effect(s, 'fall', m, 0.53, angle, 1, undefined, m.type);
  const loot = (kind: 'fruit' | 'star' | 'magnet', value: number, dx = 0) => {
    s.drops.push({ x: m.x + dx, y: m.y, kind, value, drawn: false, life: 42 });
  };
  loot('star', big ? 18 : m.type === 'guard' ? 3 : 1);
  if (big || s.kills % 44 === 0) loot('magnet', 0, -18);
  if (big || s.kills % (s.limitedSupplies ? 32 : 21) === 0) loot('fruit', s.limitedSupplies ? 14 : 23, 20);
}
export function damage(s: Run, m: Enemy, n: number, angle: number, kick: number) {
  if (m.hp <= 0) return;
  const blocked = m.brace !== undefined && s.dash <= 0 && m.stun <= 0 && Math.cos(angle - m.brace) < -0.45;
  m.hp -= Math.ceil(n * s.spec.power * (blocked ? 0.35 : 1));
  m.hit = 0.16;
  const weight = m.type === 'chief' ? 0.17 : m.type === 'guard' ? 0.54 : 1;
  m.vx += Math.cos(angle) * kick * weight;
  m.vy += Math.sin(angle) * kick * weight;
  if (m.hp <= 0) credit(s, m, angle);
}
export function move(s: Run, i: Input, dt: number) {
  const h = s.hero,
    v = s.spec.speed,
    d = Math.hypot(i.x, i.y),
    dir = Math.max(1, d);
  if (d > 0.1) {
    s.aim = Math.atan2(i.y, i.x);
    if (Math.abs(i.x) > 0.12) h.face = Math.sign(i.x);
  }
  s.nextDash = Math.max(0, s.nextDash - dt);
  if (i.dash && s.nextDash <= 0) {
    s.dash = 0.275;
    s.dashId++;
    s.dashAngle = s.aim;
    s.grace = 0.42;
    s.nextDash = s.spec.cooldown;
    s.trail = 0;
    s.events.push('dash');
  }
  s.shoutDelay = Math.max(0, s.shoutDelay - dt);
  if (i.call && s.power >= 100 && !s.shoutDelay) {
    s.shoutDelay = 10 - rank(s.rank, 'cheer');
    s.power = 0;
    s.grace = 1.1;
    s.events.push('call');
    effect(s, 'call', h, 0.53, 0, 263);
    restore(s, 5 + 8 * rank(s.rank, 'cheer'));
    if (s.quest && protectedSite(s.quest)) s.quest.protect = Math.min(100, s.quest.protect + 10);
    for (const m of s.enemies) {
      if (dist2(m, h) > 263 ** 2) continue;
      m.stun = 1.05;
      m.wind = m.charge = 0;
      damage(s, m, 42 + 8 * rank(s.rank, 'cheer'), Math.atan2(m.y - h.y, m.x - h.x), 420);
    }
  }
  if (s.dash > 0) {
    const f = 440 + 395 * Math.sin(Math.PI * clamp(s.dash / 0.275));
    h.vx = Math.cos(s.dashAngle) * f;
    h.vy = Math.sin(s.dashAngle) * f;
    if ((s.trail -= dt) <= 0) {
      s.trail = 0.041;
      effect(s, 'dash', h, 0.24, s.dashAngle);
      if (s.rank.trail) s.flames.push({ x: h.x, y: h.y, life: 1.8 + 0.4 * s.rank.trail });
    }
    s.dash = Math.max(0, s.dash - dt);
  } else {
    const accel = 1 - Math.exp(-dt * (d > 0.1 ? 16 : 20));
    h.vx += ((i.x / dir) * v - h.vx) * accel;
    h.vy += ((i.y / dir) * v - h.vy) * accel;
  }
  const x = h.x,
    y = h.y;
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  contain(h, terrain(s));
  h.travel += Math.hypot(h.x - x, h.y - y);
}
export function nearest(s: Run, p: Point, r: number, skip?: Set<Enemy>) {
  let best: Enemy | undefined,
    d = r * r;
  for (const m of s.enemies) {
    if (m.hp <= 0 || skip?.has(m)) continue;
    const d2 = dist2(m, p);
    if (d2 < d) {
      d = d2;
      best = m;
    }
  }
  return best;
}
export function strike(s: Run, dt: number, look?: number) {
  const h = s.hero;
  const { period, radius, angle } = s.spec;
  s.swing = Math.max(0, s.swing - dt);
  if ((s.strike -= dt) <= 0 && s.dash <= 0) {
    const target = nearest(s, h, radius);
    if (target || look !== undefined) {
      s.strike = period;
      s.swing = Math.min(0.37, period);
      const dir = look ?? Math.atan2(target!.y - h.y, target!.x - h.x);
      s.direction = dir;
      h.face = Math.cos(dir) < 0 ? -1 : 1;
      effect(s, 'cut', h, 0.24, dir, radius);
      s.events.push('cut');
      for (const m of s.enemies) {
        const d2 = dist2(m, h);
        if (d2 > (radius + m.r * 0.25) ** 2) continue;
        const a = Math.atan2(m.y - h.y, m.x - h.x);
        if (d2 < 37 ** 2 || Math.cos(a - dir) > Math.cos(angle)) damage(s, m, 26, a, 139);
      }
    } else s.strike = 0.04;
  }
  companions(s, dt);
}

// The PC combat rules can gate gifts on a successful strike. The original
// survival game continues to use the clock alone.
export function companions(s: Run, dt: number, trigger = true) {
  const h = s.hero,
    bird = s.rank.hawk,
    bolt = s.rank.thunder;
  if (bird && (s.bird -= dt) <= 0 && trigger) {
    s.bird = 1.57 - bird * 0.176;
    const q = s.now * 2.6,
      p = { x: h.x + Math.cos(q) * 81, y: h.y + Math.sin(q) * 73 };
    const foe = nearest(s, p, 370);
    if (foe) {
      const dir = Math.atan2(foe.y - p.y, foe.x - p.x);
      effect(s, 'falcon', p, 0.32, dir, bird, foe);
      s.events.push('hawk');
      for (const m of s.enemies)
        if (dist2(foe, m) < (44 + bird * 7) ** 2) damage(s, m, 32 + bird * 13, dir, 160);
    }
  }
  if (bolt && (s.bolt -= dt) <= 0 && trigger) {
    const chain = new Set<Enemy>();
    let o: Point = h;
    for (let j = 0; j < 1 + bolt * 2; j++) {
      const foe = nearest(s, o, j ? 211 : 333, chain);
      if (!foe) break;
      chain.add(foe);
      effect(s, 'thunder', o, 0.33, 0, bolt, foe);
      damage(s, foe, 24 + bolt * 15, Math.atan2(foe.y - o.y, foe.x - o.x), 77);
      o = foe;
    }
    if (chain.size) s.events.push('thunder');
    s.bolt = 2.86 - 0.21 * bolt;
  }
}
export function contacts(s: Run, dt: number, powered = true, dashDamage = 38) {
  const points = powered ? orbit(s) : [];
  for (const f of s.flames) f.life -= dt;
  if (s.flames.length) s.flames = s.flames.filter((f) => f.life > 0);
  for (const m of s.enemies) {
    if (m.hp <= 0) continue;
    const a = Math.atan2(m.y - s.hero.y, m.x - s.hero.x);
    if (dashDamage && m.dash !== s.dashId && s.dash > 0 && dist2(m, s.hero) < (m.r + 39) ** 2) {
      m.dash = s.dashId;
      m.stun = 0.42;
      m.wind = m.charge = 0;
      damage(s, m, dashDamage, s.dashAngle, 275);
    }
    if (m.orbit < s.now && points.some((p) => dist2(m, p) < (21 + m.r) ** 2)) {
      m.orbit = s.now + 0.4;
      damage(s, m, 15 + rank(s.rank, 'circle') * 4, a, 89);
    }
    if (m.burn < s.now && s.flames.some((p) => dist2(m, p) < (m.r + 24 + rank(s.rank, 'trail') * 5) ** 2)) {
      m.burn = s.now + 0.32;
      damage(s, m, 20 + rank(s.rank, 'trail') * 6, a, 14);
    }
  }
}
type Intercept = (defender: Run, attacker: Enemy) => boolean;
function steer(s: Run, m: Enemy, dt: number, intercept?: Intercept) {
  if (m.sentry && m.hp === m.max && dist2(m.sentry, s.hero) > 315 ** 2) {
    m.vx = m.vy = 0;
    return;
  }
  m.sentry = undefined;
  const site = m.goal && s.quest ? protectedSite(s.quest) : null;
  const objective = site && dist2(m, s.hero) > 74 ** 2;
  const target = objective ? site : s.hero;
  const dx = target.x - m.x,
    dy = target.y - m.y,
    d = Math.hypot(dx, dy) || 0.001,
    big = m.type === 'chief',
    fast = m.type === 'runner';
  const contact = () => {
    if (objective) protectHit(s, m);
    else if (!intercept?.(s, m)) harm(s, m.power, m.angle);
  };
  m.hit = Math.max(0, m.hit - dt);
  m.cooldown -= dt;
  let vx = 0,
    vy = 0;
  if (m.stun > 0) m.stun -= dt;
  else if (m.charge > 0) {
    m.charge -= dt;
    vx = Math.cos(m.angle) * (big ? 421 : 348);
    vy = Math.sin(m.angle) * (big ? 421 : 348);
    if (d < m.r + 20) contact();
    if (m.charge <= 0 && m.stun <= 0) {
      m.cooldown = big ? 1.83 : 2.8;
      m.stun = 0.34;
    }
  } else if (m.wind > 0) {
    m.wind -= dt;
    if (m.wind <= 0) {
      if (fast || big) m.charge = big ? 0.54 : 0.45;
      else {
        if (d < m.r + (intercept ? 41 : 32)) contact();
        m.cooldown = 1.03;
        m.stun = Math.max(m.stun, 0.15);
      }
    }
  } else if ((fast || big) && m.cooldown <= 0 && d < (big ? 223 : 132)) {
    m.wind = big ? 0.81 : 0.53;
    m.angle = Math.atan2(dy, dx);
  } else if (d < m.r + (intercept ? 32 : 19)) {
    if (m.cooldown <= 0) {
      m.angle = Math.atan2(dy, dx);
      if (big || fast) m.wind = 0.55;
      else {
        m.wind = intercept ? 0.39 : 0.225;
        m.cooldown = 1.18;
      }
    }
  } else {
    // Follow the tangent if a stone or a tree obstructs the direct path.
    let a = Math.atan2(dy, dx);
    for (const o of terrain(s)) {
      const safe = o.r + m.r + 3,
        ox = o.x - m.x,
        oy = o.y - m.y;
      if (Math.abs(ox) > safe + 51 || Math.abs(oy) > safe + 51) continue;
      const front = (ox * dx + oy * dy) / d,
        cross = (ox * dy - oy * dx) / d;
      if (front <= 0 || front >= d || Math.abs(cross) > safe) continue;
      const tangent = Math.asin(Math.min(1, safe / (Math.hypot(ox, oy) || 1)));
      a = Math.atan2(oy, ox) + (cross < 0 ? -1 : 1) * tangent;
      break;
    }
    vx = Math.cos(a) * m.speed;
    vy = Math.sin(a) * m.speed;
  }
  if (Math.abs(dx) > 6) m.face = dx > 0 ? 1 : -1;
  const f = 1 - Math.exp(-dt * (m.charge > 0 ? 28 : 10));
  m.vx += (vx - m.vx) * f;
  m.vy += (vy - m.vy) * f;
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  m.travel += Math.hypot(m.vx, m.vy) * dt;
}

// A 48-unit cell is wider than the largest pair of actor radii. Only visit
// already inserted neighbours so each pair resolves exactly once.
const gridWidth = 48;
const heads = new Int32Array(gridWidth * 34),
  links = new Int32Array(384);
export function crowd(s: Run, dt: number, partner?: Run, intercept?: Intercept) {
  const list = s.enemies;
  heads.fill(-1);
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (m.hp <= 0) continue;
    const target =
      partner && partner.hp > 0 && (!s.hp || dist2(m, partner.hero) < dist2(m, s.hero)) ? partner : s;
    steer(target, m, dt, intercept);
    const col = Math.floor(m.x / 48) + 24,
      row = Math.floor(m.y / 48) + 17,
      id = row * gridWidth + col;
    for (let k = -1; k <= 1; k++)
      for (let j = -1; j <= 1; j++) {
        for (let n = heads[id + k * gridWidth + j]; n >= 0; n = links[n]) {
          const q = list[n];
          const dx = m.x - q.x,
            dy = m.y - q.y,
            r = m.r + q.r,
            d2 = dx * dx + dy * dy;
          if (d2 >= r * r) continue;
          const z = d2 < 0.001 ? 0.5 : 0.4 * (r / Math.sqrt(d2) - 1);
          const ax = d2 < 0.001 ? 0.7 : dx * z,
            ay = dy * z;
          m.x += ax;
          m.y += ay;
          q.x -= ax;
          q.y -= ay;
        }
      }
    links[i] = heads[id];
    heads[id] = i;
    const h = target.hero,
      dx = m.x - h.x,
      dy = m.y - h.y,
      r = m.r + h.r,
      d2 = dx * dx + dy * dy;
    if (d2 < r * r && target.dash <= 0 && !m.charge) {
      const z = r / (Math.sqrt(d2) || 1) - 1;
      m.x += dx * z;
      m.y += dy * z;
    }
    contain(m, terrain(s));
  }
  for (const m of list) contain(m, terrain(s));
}
export function gather(s: Run, dt: number, partner?: Run, threshold = need(s.level)) {
  for (const q of s.drops) {
    q.life -= dt;
    const collector =
      partner && partner.hp > 0 && (!s.hp || dist2(q, partner.hero) < dist2(q, s.hero)) ? partner : s;
    const h = collector.hero;
    const d2 = dist2(q, h),
      limit = q.kind === 'star' ? collector.spec.pickup : 64;
    if (d2 < limit * limit) q.drawn = true;
    if (q.drawn) {
      const d = Math.sqrt(d2);
      const stride = dt * (444 + d * 1.7);
      if (d < 18 + stride) {
        q.life = 0;
        if (q.kind === 'fruit') {
          restore(collector, q.value);
          s.events.push('heart');
        } else if (q.kind === 'magnet') {
          for (const l of s.drops) if (l.kind === 'star') l.drawn = true;
          s.events.push('heart');
        } else {
          if (Number.isFinite(threshold)) s.xp += q.value;
          s.events.push('loot');
        }
        effect(s, 'spark', q, 0.35);
      } else {
        q.x += ((h.x - q.x) * stride) / d;
        q.y += ((h.y - q.y) * stride) / d;
      }
    }
  }
  s.drops = s.drops.filter((q) => q.life > 0);
  if (s.xp >= threshold && !s.draft.length && (s.hp > 0 || (partner && partner.hp > 0))) {
    s.xp -= threshold;
    s.level++;
    s.draft = roll(s.rank, () => rollSeed(s));
  }
}
export function choose(s: Run, k: Gift) {
  if (s.end || !s.draft.includes(k)) return false;
  s.rank[k] = rank(s.rank, k) + 1;
  s.spec = attributes(s.rank, s.vow);
  s.draft = [];
  s.grace = Math.max(s.grace, 0.75);
  if (k === 'heart' || k === 'bread') restore(s, k === 'bread' ? s.spec.health : 45);
  else if (!s.limitedSupplies) restore(s, 5);
  if (k === 'hawk') s.bird = 0.14;
  if (k === 'thunder') s.bolt = 0.16;
  effect(s, 'flare', s.hero, 0.58, 0, 110);
  return true;
}
export function redraw(s: Run) {
  if (!s.draft.length || s.offers <= 0) return false;
  const before = s.draft.join(',');
  s.offers--;
  for (let i = 0; i < 6; i++) {
    s.draft = roll(s.rank, () => rollSeed(s));
    if (s.draft.join(',') !== before) break;
  }
  return true;
}
export function rockfall(s: Run, dt: number, partner?: Run) {
  s.slide -= dt;
  if (s.slide <= 0) {
    s.slide = Math.max(3.3, 6.3 - s.step * 0.38);
    const h = partner && partner.hp > 0 && (!s.hp || s.serial % 2) ? partner.hero : s.hero;
    const n = Math.min(5, 1 + Math.floor(s.step / 2));
    const angle = rollSeed(s) * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.PI * 2 * i) / (n - 1 || 1);
      s.danger.push({
        x: h.x + (i ? Math.cos(a) * 158 : 0),
        y: h.y + (i ? Math.sin(a) * 158 : 0),
        life: 1.66 + i * 0.095,
        r: i ? 69 : 85,
      });
    }
  }
  for (const d of s.danger)
    if ((d.life -= dt) <= 0) {
      if (dist2(s.hero, d) < d.r * d.r) harm(s, 22 + Math.min(s.step, 9), s.aim);
      if (partner && dist2(partner.hero, d) < d.r * d.r) harm(partner, 22 + Math.min(s.step, 9), partner.aim);
      effect(s, 'dust', d, 0.59, 0, d.r);
      for (const e of s.enemies)
        if (dist2(e, d) < d.r * d.r) damage(s, e, 26, Math.atan2(e.y - d.y, e.x - d.x), 118);
    }
  if (s.danger.length) s.danger = s.danger.filter((q) => q.life > 0);
}
export function incoming(s: Run, dt: number, manual = false) {
  const last = s.mode !== 'endless' && s.now >= 150;
  if (s.now >= s.shift && (!last || s.step < 6)) {
    s.step++;
    s.shift += 30;
    if (s.vow === 2) restore(s, 12);
    const leader = s.step % 3 === 0;
    s.events.push(leader ? 'boss' : 'wave');
    const wave = manual
      ? ([0, 0, 8, 11, 15, 20, 24][s.step] ?? 28)
      : ([0, 0, 17, 28, 45, 75, 142][s.step] ?? 132);
    if (leader && s.enemies.length >= 280)
      s.enemies.splice(
        Math.max(
          0,
          s.enemies.findIndex((m) => m.type !== 'chief'),
        ),
        1,
      );
    if (leader) spawn(s, 'chief');
    for (let j = 0; j < wave && s.enemies.length < 280; j++) spawn(s, j % 3 === 0 ? 'runner' : 'line');
  }
  if ((s.cool -= dt) > 0 || s.enemies.length >= 280) return;
  const r = rollSeed(s);
  const type: Foe =
    r < Math.min(0.12 + s.step * 0.022, 0.29)
      ? 'runner'
      : s.step > 1 && r < Math.min(0.19 + s.step * 0.047, 0.53)
        ? 'guard'
        : 'line';
  spawn(s, type);
  s.cool = manual ? 1 / Math.min(7, 1.63 + s.now * 0.015) : 1 / Math.min(24, 2.8 + s.now * 0.078);
}
export function update(s: Run, input: Input, dt: number) {
  if (s.end || s.draft.length) return;
  s.now += dt;
  s.grace = Math.max(0, s.grace - dt);
  s.hit = Math.max(0, s.hit - dt);
  s.chain -= dt;
  if (s.rank.heal && (s.heart -= dt) <= 0) {
    s.heart = 5;
    restore(s, s.rank.heal * 2);
  }
  for (const e of s.fx) e.ttl -= dt;
  if (s.fx.length) s.fx = s.fx.filter((e) => e.ttl > 0);
  if (!s.quest) incoming(s, dt);
  if (s.quest) {
    if (input.x || input.y || input.dash) s.quest.path = [];
    else {
      const steer = steerPath(s);
      if (steer) input = { ...input, ...steer };
    }
  }
  move(s, input, dt);
  strike(s, dt);
  contacts(s, dt);
  if (s.quest?.team.length) scouts(s, dt, (m, x, y) => damage(s, m, 31, Math.atan2(y, x), 110));
  rockfall(s, dt);
  crowd(s, dt);
  gather(s, dt);
  s.enemies = s.enemies.filter((m) => m.hp > 0);
  if (!s.hp) s.end = 'lost';
  else if (s.quest && !s.end) missionStep(s, dt);
  else if (!s.quest && s.mode !== 'endless' && s.now >= duration && s.chiefs >= 2) s.end = 'won';
  if (s.end) s.draft = [];
}
