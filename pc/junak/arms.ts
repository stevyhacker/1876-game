import type { Duel, Intent } from './duel.ts';
import { type Journey } from '../../mobile/junak/adventure.ts';
import { effect, dist2, terrain, type Point, type Enemy, type Input } from '../../v5/src/field.ts';
import { damage, harm } from '../../v5/src/run.ts';
import type { Words } from '../../mobile/junak/chronicle.ts';
import { clamp } from '../../src/math.ts';
export type Arm = 0 | 1 | 2;
export type Branch = 0 | 1 | 2;
export type Aim = Input & { look?: number; action?: Intent; evade?: number };
type Choice = { name: Words; desc: Words };
export const weapons: (Choice & {
  color: string;
  title: Words;
  rate: number;
  reach: number;
  paths: [Choice, Choice];
})[] = [
  {
    name: ['Jatagan', 'Yatagan'],
    title: ['Oštrica', 'Blade'],
    color: '#f9bc56',
    rate: 1.8,
    reach: 153,
    desc: [
      'Brži zamasi. Širok udar odbija metke i zaustavlja juriš.',
      'Swift cuts. A heavy sweep deflects shots and interrupts a charge.',
    ],
    paths: [
      {
        name: ['Vihor', 'Whirlwind'],
        desc: [
          'Dvostruki udar u punom krugu. Obara i najbliži plotun.',
          'Two full circles. Both sweeps knock incoming shots away.',
        ],
      },
      {
        name: ['Crveni trag', 'Red trail'],
        desc: [
          'Udari dvaput jače, a juriš odmah vraća snažni zamah.',
          'Strike twice as hard. A dash immediately readies the next sweep.',
        ],
      },
    ],
  },
  {
    name: ['Ledenica', 'Ledenica'],
    title: ['Kubura', 'Pistol'],
    color: '#f69a67',
    rate: 1.16,
    reach: 303,
    desc: ['Tri zrna u lepezi. Posebno snažna izbliza.', 'Three shots in a fan. Most powerful up close.'],
    paths: [
      {
        name: ['Lastavice', 'Swallows'],
        desc: [
          'Pet zrna. Svako može da odskoči do još jedne mete.',
          'Five shots. Each can ricochet to a second target.',
        ],
      },
      {
        name: ['Dvije kubure', 'A matched pair'],
        desc: [
          'Pucaj i iza leđa. Svako zrno na trenutak zaustavlja metu.',
          'Fire a second fan behind you. Each shot briefly stuns.',
        ],
      },
    ],
  },
  {
    name: ['Džeferdar', 'Džeferdar'],
    title: ['Puška', 'Long gun'],
    color: '#81d7dd',
    rate: 1.67,
    reach: 502,
    desc: [
      'Precizan hitac kroz tri mete. Drži odstojanje.',
      'A straight shot through three targets. Keep your distance.',
    ],
    paths: [
      {
        name: ['Varnica', 'Wildfire'],
        desc: [
          'Prvi pogodak izaziva prasak i plamen na zemlji.',
          'First contact bursts into sparks and ignites the ground.',
        ],
      },
      {
        name: ['Orlov let', 'Eagle flight'],
        desc: [
          'Brže puni pušku. Zrno prolazi kroz sedam meta.',
          'Reload faster. A single shot can pass through seven targets.',
        ],
      },
    ],
  },
];
export type Raider = Enemy & {
  role?: Role;
  skill?: number;
  prepare?: number;
  channel?: number;
  direction?: number;
};
export const supportRadius = 177;
export const supportTime = 0.72;
export type Role = 'marksman' | 'drummer' | 'sapper' | 'shield' | 'doctor' | 'flanker';
export const classes: Record<Role, { name: Words; desc: Words; duel?: Words; color: string }> = {
  marksman: {
    name: ['Strijelac', 'Sharpshooter'],
    desc: [
      'Crvena linija otkriva hitac. Skloni se iza stijene.',
      'A red line signals a shot. Take cover behind a rock.',
    ],
    color: '#f59a60',
  },
  drummer: {
    name: ['Dobošar', 'Drummer'],
    desc: [
      'Bubanj pokreće četu u juriš. Prvo ućutkaj njega.',
      'His drum rushes nearby troops forward. Silence him first.',
    ],
    duel: [
      'Bubanj pokreće četu u juriš. Udari dobošara prije nego što se krug zatvori.',
      'The drum sends troops rushing forward. Hit the drummer before the ring closes.',
    ],
    color: '#ebb63a',
  },
  sapper: {
    name: ['Miner', 'Sapper'],
    desc: [
      'Pazi na narandžasti krug. Eksplozija pogađa i njegovu četu.',
      'Leave the orange ring. The explosion also hits nearby foes.',
    ],
    color: '#ff663d',
  },
  shield: {
    name: ['Štitonoša', 'Shield bearer'],
    desc: [
      'Štit ublažava udar spreda. Zaobiđi ga ili kreni u juriš.',
      'His shield stops frontal hits. Circle him or dash through.',
    ],
    color: '#91c2ff',
  },
  doctor: {
    name: ['Vidar', 'Field medic'],
    desc: [
      'Liječi ranjene u blizini, čak i zapovjednike.',
      'Heals the wounded within reach, including commanders.',
    ],
    duel: [
      'Liječi ranjene u zelenom krugu. Udarcem prekini liječenje.',
      'Heals the wounded in the green ring. Strike him to interrupt.',
    ],
    color: '#94edae',
  },
  flanker: {
    name: ['Izvidnik', 'Outrider'],
    desc: [
      'Kruži oko tebe. Izmiči u stranu kad krene naprijed.',
      'Circles before charging. Step sideways as he closes in.',
    ],
    color: '#cd99ff',
  },
};
export type Bolt = Point & {
  vx: number;
  vy: number;
  span: number;
  left: number;
  caster: 0 | 1 | 2;
  power: number;
  pierce: number;
  skip: number[];
  tag: 'lead' | 'bounce' | 'spark' | 'stun' | 'enemy';
};
export type Powder = Point & { left: number; from: Point };
export type Arsenal = {
  duel?: Duel;
  weapon: Arm;
  path: Branch;
  reload: number;
  echoCut: number;
  lastAim: number;
  recoil: number;
  aid: number;
  revives: number;
  number: 1 | 2;
};
export type Gunner = Journey & Arsenal;
export type Party = Gunner & {
  pc: 1;
  tutorial?: boolean;
  ally: Gunner | null;
  rounds: Bolt[];
  powder: Powder[];
  assigned: number;
  shots: number;
};
export const armState = (weapon: Arm, number: 1 | 2): Arsenal => ({
  weapon,
  path: 0,
  reload: 0.28,
  echoCut: 0,
  lastAim: 0,
  recoil: 0,
  aid: 0,
  revives: 0,
  number,
});
export const evolveAt = 12;
// Both players contribute kills. Each must demonstrate the technique for
// their own weapon, in either order, before the choice is offered.
export const mastered = (p: Gunner) => !p.duel || p.duel.finishers > 0 || p.duel.counters > 0;
const canEvolve = (p: Gunner) => !p.path && mastered(p);
export const choosePath = (s: Party) =>
  s.end || s.kills < evolveAt ? null : canEvolve(s) ? s : s.ally && canEvolve(s.ally) ? s.ally : null;
export function evolve(s: Party, branch: Branch) {
  const pl = choosePath(s);
  if (!pl || (branch !== 1 && branch !== 2)) return false;
  pl.path = branch;
  pl.reload = 0;
  s.events.push('seal');
  effect(s, 'flare', pl.hero, 0.65, 0, 145);
  return true;
}
export const rate = (p: Gunner) =>
  weapons[p.weapon].rate *
  (p.weapon === 2 && p.path === 2 ? 0.6 : 1) *
  Math.max(0.63, 1 - (p.rank.tempo ?? 0) * 0.06);
export const inLane = (from: Point, to: Point, angle: number, depth: number, half: number) => {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    z = dx * Math.cos(angle) + dy * Math.sin(angle);
  return z >= 0 && z <= depth && Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) < half;
};
const rigid = (s: Party, p: Point) =>
  terrain(s).some((q) => q.kind !== 'post' && q.kind !== 'fire' && dist2(q, p) < q.r * q.r * 0.68);
function shoot(
  s: Party,
  p: Point,
  a: number,
  v: number,
  reach: number,
  caster: Bolt['caster'],
  power: number,
  pierce: number,
  tag: Bolt['tag'],
) {
  if (s.rounds.length >= 96) return;
  s.rounds.push({
    x: p.x,
    y: p.y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v,
    left: reach / v,
    span: reach / v,
    power,
    caster,
    pierce,
    skip: [],
    tag,
  });
  if (caster) s.shots++;
}
function sweep(s: Party, p: Gunner, dir: number) {
  const r = (p.path === 1 ? 168 : 155) + (p.rank.reach ?? 0) * 8;
  const catches = (m: Point) =>
    dist2(m, p.hero) < r * r &&
    (p.path === 1 || Math.cos(Math.atan2(m.y - p.hero.y, m.x - p.hero.x) - dir) > -0.22);
  for (const m of s.enemies) {
    if (m.hp <= 0 || !catches(m)) continue;
    const a = Math.atan2(m.y - p.hero.y, m.x - p.hero.x);
    if (p.duel) p.duel.proc = true;
    damage(p, m, p.path === 2 ? 68 : 34, a, 180);
    if (p.duel && m.type === 'chief') continue;
    m.wind = m.charge = 0;
    m.stun = Math.max(m.stun, 0.24);
  }
  for (const b of s.rounds)
    if (!b.caster && catches(b)) {
      b.left = 0;
      effect(s, 'spark', b, 0.24);
    }
  effect(s, 'cut', p.hero, 0.29, dir, r);
  if (p.path === 1) effect(s, 'cut', p.hero, 0.29, dir + Math.PI, r);
  s.events.push('cut');
}
export function armAttack(s: Party, p: Gunner, input: Aim, dt: number, manual = false) {
  p.reload = Math.max(0, p.reload - dt);
  p.recoil = Math.max(0, p.recoil - dt);
  if (p.echoCut > 0 && (p.echoCut -= dt) <= 0) sweep(s, p, p.lastAim + Math.PI);
  if (p.reload > 0 || p.dash > 0 || (p.duel && !manual)) return;
  const w = weapons[p.weapon];
  let dir = input.look;
  if (dir === undefined) {
    let d = w.reach * w.reach;
    for (const m of s.enemies) {
      const dd = dist2(m, p.hero);
      if (m.hp <= 0 || dd > d) continue;
      const lead = p.weapon ? Math.sqrt(dd) / 740 : 0;
      dir = Math.atan2(m.y + m.vy * lead - p.hero.y, m.x + m.vx * lead - p.hero.x);
      d = dd;
    }
    if (dir === undefined) return;
  }
  p.reload = rate(p);
  p.lastAim = dir;
  p.recoil = 0.22;
  p.hero.face = Math.cos(dir) >= 0 ? 1 : -1;
  if (!p.weapon) {
    sweep(s, p, dir);
    p.swing = 0.26;
    p.direction = dir;
    if (p.path === 1) p.echoCut = 0.24;
  } else {
    if (p.weapon === 1) {
      const n = p.path === 1 ? 2 : 1;
      for (let back = 0; back <= (p.path === 2 ? 1 : 0); back++)
        for (let i = -n; i <= n; i++)
          shoot(
            s,
            p.hero,
            dir + i * 0.165 + back * Math.PI,
            698,
            w.reach + 24,
            p.number,
            19,
            1,
            p.path === 1 ? 'bounce' : p.path === 2 ? 'stun' : 'lead',
          );
    } else
      shoot(
        s,
        p.hero,
        dir,
        904,
        w.reach + 24,
        p.number,
        46,
        p.path === 2 ? 7 : 3,
        p.path === 1 ? 'spark' : 'lead',
      );
    const kick = p.weapon === 1 ? 31 : 53;
    p.hero.vx -= Math.cos(dir) * kick;
    p.hero.vy -= Math.sin(dir) * kick;
  }
}
function closest(s: Party, m: Point) {
  const q = s.ally;
  return q && q.hp > 0 && (!s.hp || dist2(q.hero, m) < dist2(s.hero, m)) ? q : s;
}
type Deflect = (p: Gunner, b: Bolt) => boolean;
function collide(s: Party, b: Bolt, deflect?: Deflect) {
  if (rigid(s, b)) {
    effect(s, 'spark', b, 0.16);
    b.left = 0;
    return;
  }
  const angle = Math.atan2(b.vy, b.vx);
  if (!b.caster) {
    const p = closest(s, b);
    if (!p.dash && dist2(p.hero, b) < 20 ** 2) {
      if (!deflect?.(p, b)) harm(p, b.power, angle);
      b.left = 0;
    }
    return;
  }
  const p = b.caster === 2 ? s.ally! : s;
  for (const m of s.enemies) {
    if (m.hp <= 0 || dist2(b, m) > (m.r + 6) ** 2 || b.skip.includes(m.id)) continue;
    b.skip.push(m.id);
    if (p.duel) p.duel.proc = true;
    damage(p, m, b.power, angle, 94);
    if (b.tag === 'stun' && (!p.duel || m.type !== 'chief')) {
      m.stun = 0.39;
      m.charge = m.wind = 0;
    } else if (b.tag === 'spark') {
      b.tag = 'lead';
      effect(s, 'flare', m, 0.38, 0, 93);
      p.flames.push({ x: m.x, y: m.y, life: 2 });
      for (const e of s.enemies)
        if (e.hp > 0 && dist2(m, e) < 99 ** 2) damage(p, e, 30, Math.atan2(e.y - m.y, e.x - m.x), 108);
    } else if (b.tag === 'bounce') {
      b.tag = 'lead';
      const enemy = s.enemies.find((e) => e.hp > 0 && e.id !== m.id && dist2(e, m) < 176 ** 2);
      if (enemy) {
        const a = Math.atan2(enemy.y - b.y, enemy.x - b.x);
        b.vx = 719 * Math.cos(a);
        b.vy = 719 * Math.sin(a);
        b.left = 0.28;
        b.pierce++;
        effect(s, 'spark', b, 0.23);
      }
    }
    if (--b.pierce <= 0) {
      b.left = 0;
      break;
    }
  }
}
export function projectiles(s: Party, dt: number, deflect?: Deflect) {
  for (const b of s.rounds) {
    // Keep a substep narrower than a shield or an actor, including after
    // a dropped render frame. The projectile may turn on a ricochet.
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 8));
    for (let i = 0; i < n && b.left > 0; i++) {
      b.left -= dt / n;
      b.x += (b.vx * dt) / n;
      b.y += (b.vy * dt) / n;
      collide(s, b, deflect);
    }
  }
  if (s.rounds.length) s.rounds = s.rounds.filter((b) => b.left > 0);
  for (const g of s.powder) {
    if ((g.left -= dt) > 0) continue;
    for (const p of [s, s.ally])
      if (p && p.hp && dist2(g, p.hero) < 79 ** 2) harm(p, 17, Math.atan2(p.hero.y - g.y, p.hero.x - g.x));
    for (const m of s.enemies)
      if (m.hp > 0 && dist2(g, m) < 93 ** 2) damage(s, m, 34, Math.atan2(m.y - g.y, m.x - g.x), 245);
    effect(s, 'dust', g, 0.58, 0, 86);
    s.events.push('thunder');
  }
  if (s.powder.length) s.powder = s.powder.filter((b) => b.left > 0);
}
const specials = Object.keys(classes) as Role[];
export function enlist(s: Party) {
  if (s.assigned === s.serial) return;
  const index = s.quest?.id ?? Math.floor(s.now / 34) + 3;
  const power = index === 0 ? 2 : index < 3 ? 4 : 6;
  for (const m of s.enemies as Raider[]) {
    if (m.id <= s.assigned) continue;
    if (s.duel) {
      // Quicker formation changes, stronger hits, readable melee wind-ups.
      // Keep the chief's health tied to chapter, difficulty and party size.
      const chief = m.type === 'chief';
      m.power += chief ? 6 : 7;
      m.speed *= chief ? 1.1 : m.type === 'runner' ? 1.11 : 1.31;
      if (!chief && index < 4) m.max = m.hp = Math.round(m.max * 1.19);
    }
    if (s.ally) {
      m.max = m.hp = Math.round(m.max * (m.type === 'chief' ? 1.64 : 1.37));
      m.speed *= 1.04;
    }
    const stride = index < 2 ? 5 : index < 6 ? 4 : 3;
    if (m.type === 'chief' || m.goal || m.id % stride) continue;
    m.role = specials[(Math.floor(m.id / stride) + index) % power];
    if (m.role === 'shield') {
      m.max = m.hp = Math.ceil(m.hp * 1.18);
      m.speed *= 0.84;
    }
    if (m.role === 'flanker') {
      m.speed *= 1.28;
      m.type = 'runner';
    }
    m.skill = s.now + 1 + (m.id % 5) * 0.4;
  }
  s.assigned = s.serial;
}
function canSupport(m: Raider, e: Enemy) {
  return (
    e.id !== m.id &&
    e.hp > 0 &&
    !e.sentry &&
    e.stun <= 0 &&
    dist2(e, m) <= supportRadius ** 2 &&
    (m.role === 'doctor' ? e.hp < e.max : !e.charge && !e.wind)
  );
}
export function special(s: Party, dt: number) {
  for (const m of s.enemies as Raider[]) {
    if (!m.role || m.hp <= 0) continue;
    const p = closest(s, m),
      h = p.hero,
      d = dist2(h, m);
    if (m.role === 'shield') {
      const aim = Math.atan2(h.y - m.y, h.x - m.x),
        a = m.brace ?? aim;
      m.brace = a + clamp(Math.atan2(Math.sin(aim - a), Math.cos(aim - a)), -dt * 3, dt * 3);
      continue;
    }
    // An active support action is committed, even if the hero leaves its
    // trigger radius. A hit from either player breaks it before the pulse.
    if (m.channel && (m.hit > 0 || m.sentry || m.stun > 0 || m.charge > 0 || m.wind > 0)) {
      m.channel = 0;
      m.skill = s.now + 2.4;
      effect(s, 'spark', m, 0.23);
      continue;
    }
    if (m.sentry || m.stun > 0 || m.charge > 0 || m.wind > 0) {
      m.prepare = 0;
      continue;
    }
    if (m.role === 'flanker') {
      if (d < 360 ** 2 && d > 140 ** 2) {
        const a = Math.atan2(h.y - m.y, h.x - m.x) + (m.id % 2 ? 1 : -1) * 1.38;
        m.vx += Math.cos(a) * dt * 850;
        m.vy += Math.sin(a) * dt * 850;
      }
      continue;
    }
    if (m.prepare) {
      m.vx *= 0.75;
      m.vy *= 0.75;
      m.cooldown = 0.5;
      if ((m.prepare -= dt) > 0) continue;
      m.prepare = 0;
      shoot(s, m, m.direction!, 340, 502, 0, 12 + (s.elite ? 4 : 0), 1, 'enemy');
      effect(s, 'spark', m, 0.24);
      m.skill = s.now + 4;
      m.stun = 0.32;
      continue;
    }
    if (!m.channel && (s.now < (m.skill ?? 0) || d > 441 ** 2)) continue;
    if (m.role === 'marksman' && d > 105 ** 2 && s.rounds.length < 42) {
      m.prepare = 1.04;
      m.direction = Math.atan2(h.y - m.y, h.x - m.x);
    } else if (m.role === 'sapper' && d > 60 ** 2 && s.powder.length < 6) {
      const mark = { x: h.x + h.vx * 0.14, y: h.y + h.vy * 0.14 };
      s.powder.push({ ...mark, from: { x: m.x, y: m.y }, left: 1.96 });
      m.skill = s.now + 6.9;
    } else if (m.role === 'doctor' || m.role === 'drummer') {
      const doc = m.role === 'doctor';
      if (s.duel && !m.channel) {
        if (m.hit > 0) continue;
        if (!s.enemies.some((e) => canSupport(m, e))) {
          m.skill = s.now + 0.65;
          continue;
        }
        m.channel = supportTime;
        m.cooldown = Math.max(m.cooldown, supportTime + 0.18);
      }
      if (m.channel) {
        m.vx *= 0.55;
        m.vy *= 0.55;
        m.channel = Math.max(0, m.channel - dt);
        if (m.channel) continue;
      }
      let any = false;
      for (const e of s.enemies) {
        if (!canSupport(m, e)) continue;
        any = true;
        if (doc) {
          e.hp = Math.min(e.max, e.hp + Math.min(22, Math.ceil(0.18 * e.max)));
          effect(s, 'heal', e, 0.6);
        } else {
          const a = Math.atan2(h.y - e.y, h.x - e.x);
          e.vx += Math.cos(a) * 223;
          e.vy += Math.sin(a) * 223;
          e.cooldown = Math.max(0, e.cooldown - 0.85);
        }
      }
      if (any) {
        effect(s, 'call', m, 0.45, 0, 174);
        m.skill = s.now + (doc ? 5 : 4.6);
      } else m.skill = s.now + 0.65;
    }
  }
}
