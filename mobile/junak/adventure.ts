import {
  begin,
  dist2,
  effect,
  rollSeed,
  spawn,
  type Run,
  type Input,
  type Point,
  type Enemy,
} from '../../v5/src/field.ts';
import { choose, damage, redraw, update } from '../../v5/src/run.ts';
import { startMission } from '../../v5/src/mission.ts';
import { attributes, gifts, rank, today, type Gift, type Mode } from '../../v5/src/abilities.ts';
import { chapters, captions, type Weather } from './chronicle.ts';
import { people, evolutions, settle, talents, type Legend, type Kit } from './legacy.ts';

export type Zone = Point & { kind: 'spring' | 'coal' | 'bog'; r: number; cool: number };
export type Journey = Run & {
  edition: 1;
  counterUntil?: number;
  kit: Kit;
  elite: boolean;
  claimed: boolean;
  crown: boolean;
  learned: boolean[];
  next: number;
  echo: number;
  sun: number;
  below: boolean;
  climate: Weather;
  zones: Zone[];
  blitz: number;
  slowed: boolean;
  haste: number;
  processed: number;
  boss: Record<number, { until: number; phase: number }>;
  first: number;
  herald: number;
};
export const dayHero = (number: number) => ((Math.imul(number, 517) + 2) >>> 0) & 3;
const dailyKit = (number: number): Kit => ({
  hero: dayHero(number),
  vow: 0,
  talents: talents.map(() => 0),
  gear: [-1, -1, -1],
});
const snapshot = ({ hero, vow, talents, gear }: Legend): Kit => ({
  hero,
  vow,
  talents: [...talents],
  gear: [...gear],
});
type Location = [number, number];
const features: [Location, Location, Location][] = [
  [
    [-322, 146],
    [445, -70],
    [106, -186],
  ],
  [
    [288, 117],
    [-474, -92],
    [-147, 278],
  ],
  [
    [-205, -105],
    [374, -199],
    [264, 16],
  ],
  [
    [-308, -176],
    [405, 20],
    [164, -319],
  ],
  [
    [-171, 189],
    [93, -68],
    [-332, -113],
  ],
  [
    [-102, 338],
    [62, -355],
    [281, 180],
  ],
  [
    [-304, -160],
    [369, 237],
    [-446, 361],
  ],
  [
    [-404, 238],
    [185, 85],
    [274, -267],
  ],
  [
    [-351, 223],
    [410, -217],
    [207, 332],
  ],
  [
    [28, 6],
    [284, -20],
    [-175, 65],
  ],
  [
    [45, 421],
    [-516, 145],
    [278, -232],
  ],
  [
    [171, 265],
    [-452, -132],
    [381, -228],
  ],
];
export function fields(id: number): Zone[] {
  if (id < 6) return [];
  return features[(id - 6) % features.length].map(([x, y], i) => ({
    x,
    y,
    r: i === 2 ? 103 : 76,
    kind: (['spring', 'coal', 'bog'] as const)[i],
    cool: 0,
  }));
}
export const bossKind = (s: Journey, m: Enemy) =>
  s.quest ? (Math.floor(s.quest.id / 6) + m.band + 3) % 3 : Math.floor(m.id / 7) % 3;
export function combinations(s: Run) {
  return evolutions.map((e) => rank(s.rank, e.mark) >= 2 && rank(s.rank, e.pair) >= 1);
}
const gear = (s: Journey, i: number) => s.kit.gear.includes(i);
export function refresh(s: Journey) {
  const a = attributes(s.rank, s.vow),
    [pace, vitality, might, view, , breath, beat, sweep] = s.kit.talents;
  a.speed *= 1 + 0.03 * pace + Number(gear(s, 4)) * 0.07;
  a.health += 7 * vitality + Number(gear(s, 5)) * 18;
  a.pickup += 14 * view + Number(gear(s, 8)) * 60;
  a.power *= 1 + 0.04 * might;
  a.cooldown *= 1 - breath * 0.05 - Number(gear(s, 7)) * 0.18;
  a.period *= 1 - beat * 0.03;
  a.radius += 5 * sweep;
  s.spec = a;
}
function grant(s: Journey, k: Gift) {
  s.rank[k] = Math.min(gifts[k][3], rank(s.rank, k) + 1);
}
export function enhance(s: Journey) {
  if (s.serial === s.processed) return;
  for (const m of s.enemies) {
    if (m.id <= s.processed) continue;
    if (s.elite) {
      m.max = m.hp = Math.ceil(m.max * 1.42);
      m.speed *= 1.18;
      m.power += 4;
    }
    if (m.type === 'chief') {
      const book = Math.floor((s.quest?.id ?? 0) / 6);
      m.max = m.hp = Math.round(m.max * (1 + book * 0.22));
      s.boss[m.id] = { until: s.now + 3.4, phase: 0 };
    }
  }
  s.processed = s.serial;
}
export function start(
  l: Legend,
  mode: Mode,
  id = 0,
  elite = false,
  seed = mode === 'daily' ? today() : 187601 + id * 39,
): Journey {
  if (mode === 'campaign' && !chapters[id]) throw new RangeError('Chapter');
  const kit = mode === 'daily' ? dailyKit(seed) : snapshot(l);
  const base = mode === 'campaign' ? startMission(id, kit.vow, seed) : begin(mode, seed, kit.vow);
  const climate = base.quest
    ? captions[id].weather
    : (['wind', 'mist', 'rain', 'snow'] as Weather[])[seed % 4];
  const s: Journey = {
    ...base,
    edition: 1,
    kit,
    elite: !!base.quest && elite,
    claimed: false,
    crown: false,
    learned: [],
    next: 0,
    echo: 0,
    sun: 3,
    below: false,
    climate,
    zones: base.quest ? fields(id) : [],
    blitz: 0,
    slowed: false,
    haste: 0,
    processed: 0,
    boss: {},
    first: seed,
    herald: 0,
  };
  grant(s, people[kit.hero].gift);
  if (gear(s, 10)) grant(s, 'thunder');
  if (s.elite) {
    s.step++;
    s.slide = Math.min(s.slide, 9);
  }
  s.learned = combinations(s);
  refresh(s);
  s.power += 10 * kit.talents[4];
  s.offers += kit.talents[8] + (gear(s, 9) ? 2 : 0);
  s.hp = s.spec.health;
  enhance(s);
  return s;
}
export function validJourney(s: Journey | null): s is Journey {
  if (
    !s ||
    s.edition !== 1 ||
    s.end ||
    s.claimed ||
    !people[s.kit?.hero] ||
    !s.hero ||
    !s.spec ||
    !s.rank ||
    !s.boss ||
    !(s.hp > 0 && Number.isFinite(s.now))
  )
    return false;
  if (
    s.mode === 'campaign'
      ? !s.quest || !chapters[s.quest.id] || !Array.isArray(s.quest.path)
      : !!s.quest || !['endless', 'story', 'daily'].includes(s.mode)
  )
    return false;
  if (
    ![
      s.enemies,
      s.zones,
      s.events,
      s.fx,
      s.danger,
      s.drops,
      s.flames,
      s.draft,
      s.kit.gear,
      s.kit.talents,
      s.learned,
    ].every(Array.isArray)
  )
    return false;
  return s.draft.every((k) => !!gifts[k]) && s.kit.talents.length === talents.length;
}
export function finish(l: Legend, s: Journey) {
  if (s.claimed || !s.end) return false;
  settle(l, s, s.kit, s.elite, s.learned);
  s.claimed = true;
  return true;
}

// Keep one slot useful for a combination the player is already building.
// A daily challenge uses the same deterministic sequence for everyone.
export function favorLink(s: Journey) {
  if (s.draft.length < 3) return;
  for (const [i, e] of evolutions.entries()) {
    if (s.learned[i]) continue;
    const a = rank(s.rank, e.mark),
      b = rank(s.rank, e.pair);
    if (a + b < 1 || (!a && b < 2)) continue;
    const next = a >= 2 ? e.pair : e.mark;
    if (s.draft.includes(next)) break;
    if (rollSeed(s) < 0.54) {
      s.draft[2] = next;
      break;
    }
  }
}
export function shuffle(s: Journey) {
  if (!redraw(s)) return false;
  favorLink(s);
  return true;
}
export function pick(s: Journey, k: Gift) {
  const old = s.spec.health,
    hp = s.hp;
  if (!choose(s, k)) return false;
  refresh(s);
  s.hp = k === 'bread' ? s.spec.health : Math.min(s.spec.health, hp + (s.spec.health > old ? 45 : 5));
  if (gear(s, 3)) s.power = Math.min(100, s.power + 24);
  const links = combinations(s);
  for (const [i, ok] of links.entries())
    if (ok && !s.learned[i]) {
      s.herald = i + 1;
      effect(s, 'call', s.hero, 0.62, 0, 203);
      s.events.push('seal');
    }
  s.learned = links;
  return true;
}
function heal(s: Journey, n: number) {
  s.hp = Math.min(s.spec.health, s.hp + n);
  effect(s, 'heal', s.hero, 0.67);
}
function pulse(s: Journey, r: number, strength: number) {
  effect(s, 'call', s.hero, 0.53, 0, r);
  for (const m of s.enemies)
    if (m.hp > 0 && dist2(m, s.hero) < r * r)
      damage(s, m, strength, Math.atan2(m.y - s.hero.y, m.x - s.hero.x), 162);
}
function wing(s: Journey, n: number) {
  const options = s.enemies
    .filter((m) => m.hp > 0 && dist2(m, s.hero) < 490 ** 2)
    .sort((a, b) => dist2(b, s.hero) - dist2(a, s.hero));
  for (const m of options.slice(0, n)) {
    const a = Math.atan2(m.y - s.hero.y, m.x - s.hero.x);
    effect(s, 'falcon', s.hero, 0.33, a, 2, m);
    damage(s, m, 53, a, 130);
  }
  if (options.length) s.events.push('hawk');
}
export function rally(s: Journey) {
  switch (s.kit.hero) {
    case 0:
      s.nextDash = 0;
      break;
    case 1:
      heal(s, 22);
      if (s.quest) s.quest.protect = Math.min(100, s.quest.protect + 13);
      break;
    case 2:
      for (const enemy of s.enemies) {
        enemy.stun = 2;
        enemy.wind = enemy.charge = 0;
      }
      s.blitz = 2;
      break;
    case 3:
      wing(s, 3);
      break;
  }
  if (gear(s, 6)) s.grace += 1.2;
  if (s.learned[5]) s.echo = 1;
}

export function area(s: Journey, dt: number, tickZones = true) {
  s.slowed = false;
  s.haste = Math.max(0, s.haste - dt);
  for (const zone of s.zones) {
    if (tickZones) zone.cool = Math.max(0, zone.cool - dt);
    if (zone.cool > 0 || dist2(s.hero, zone) > zone.r * zone.r) continue;
    if (zone.kind === 'bog') {
      s.slowed = true;
      continue;
    }
    if (zone.kind === 'spring') {
      heal(s, 27);
      s.grace = Math.max(s.grace, 1.05);
      if (s.quest) s.quest.protect = Math.min(100, s.quest.protect + 7);
    } else {
      s.haste = 7;
      s.nextDash = 0;
    }
    effect(s, 'flare', zone, 0.55, 0, 85);
    zone.cool = 22;
    s.events.push('heart');
  }
}
function warn(s: Journey, p: Point, r: number, delay = 1.82) {
  s.danger.push({ x: p.x, y: p.y, r, life: delay });
}
export function chiefs(s: Journey) {
  // Three distinct telegraphed patterns. They aim at the old position, so
  // changing direction is as effective as using an invulnerable dash.
  for (const m of s.enemies.slice()) {
    const b = s.boss[m.id];
    if (m.type !== 'chief' || m.hp <= 0 || !b || s.blitz > 0) continue;
    const kind = bossKind(s, m),
      ang = Math.atan2(s.hero.y - m.y, s.hero.x - m.x);
    if (!b.phase && m.hp <= 0.5 * m.max) {
      b.phase++;
      if (kind === 0) {
        for (let i = 0; i < 3; i++) {
          const a = ang + (i - 1) * 1.6,
            t = spawn(s, 'runner', { x: m.x + Math.cos(a) * 125, y: m.y + Math.sin(a) * 125 });
          t.band = m.band;
        }
      } else if (kind === 1) {
        for (let i = 0; i < 6; i++)
          warn(
            s,
            { x: m.x + Math.cos((i * Math.PI) / 3) * 165, y: m.y + Math.sin((i * Math.PI) / 3) * 165 },
            65,
            1.74,
          );
      } else {
        // Three lanes give an early opportunity to move between the gaps.
        for (let i = -1; i <= 1; i++) warn(s, { x: s.hero.x + i * 159, y: s.hero.y }, 68, 1.6 + 0.15 * i);
      }
      effect(s, 'flare', m, 0.68, 0, 130);
    }
    if (b.until > s.now || dist2(s.hero, m) > 440 ** 2) continue;
    b.until = s.now + (s.elite ? 4.6 : 6.4) - b.phase * 0.9;
    if (kind === 0) warn(s, s.hero, 87);
    else if (kind === 1) {
      for (let i = 0; i <= 2; i++) {
        warn(
          s,
          { x: m.x + Math.cos(ang) * (86 + i * 123), y: m.y + Math.sin(ang) * (86 + i * 123) },
          59,
          1.42 + i * 0.2,
        );
      }
    } else {
      warn(s, s.hero, 64, 1.6);
      const v = s.now * 0.7;
      for (let i = 0; i < 3; i++) {
        const a = v + (i * 2 * Math.PI) / 3;
        warn(s, { x: s.hero.x + Math.cos(a) * 161, y: s.hero.y + Math.sin(a) * 161 }, 63, 1.9);
      }
    }
  }
  for (const key in s.boss) if (!s.enemies.some((m) => m.id === Number(key))) delete s.boss[key];
}
export function links(s: Journey, dt: number, active = true) {
  if (s.learned[0] && (s.next -= dt) <= 0 && active) {
    wing(s, 1);
    s.next = 1.85;
  }
  if (s.learned[1]) s.bolt -= dt;
  if (s.learned[2] && s.dash > 0 && s.dash <= dt) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      s.flames.push({ x: s.hero.x + Math.cos(a) * 74, y: s.hero.y + Math.sin(a) * 74, life: 2.1 });
    }
  }
  if (s.learned[3] && (s.sun -= dt) <= 0 && active) {
    pulse(s, 192, 42);
    s.sun = 3;
  }
  if (s.learned[4]) {
    s.heart -= dt * 1.5;
    if (!s.below && s.hp <= s.spec.health * 0.5) {
      s.grace = 2;
      s.below = true;
      effect(s, 'flare', s.hero, 0.75, 0, 163);
    }
    if (s.hp > s.spec.health * 0.72) s.below = false;
  }
  if (s.echo > 0 && (s.echo -= dt) <= 0) {
    pulse(s, 256, 56);
    s.events.push('call');
  }
}
// Sample the danger before moving. A dash can cancel the very attack that
// opened the window. Several overlapping threats still grant only one counter.
export function counterWindow(s: Journey) {
  if (s.dash > 0 || s.nextDash > 0 || s.end || s.draft.length) return false;
  if (s.danger.some((d) => d.life > 0 && d.life <= 0.32 && dist2(d, s.hero) < d.r ** 2)) return true;
  return s.enemies.some((m) => {
    if (m.hp <= 0 || m.stun > 0 || m.wind <= 0 || m.wind > 0.3) return false;
    const reach = m.type === 'chief' ? 180 : m.type === 'runner' ? 130 : m.r + 32;
    if (dist2(m, s.hero) >= reach ** 2) return false;
    if (m.type !== 'chief' && m.type !== 'runner') return true;
    const x = s.hero.x - m.x, y = s.hero.y - m.y;
    return x * Math.cos(m.angle) + y * Math.sin(m.angle) >= 0 &&
      Math.abs(y * Math.cos(m.angle) - x * Math.sin(m.angle)) < m.r + 20;
  });
}
export function step(s: Journey, input: Input, dt: number) {
  if (s.end || s.draft.length) return;
  const { kills, dashId, shoutDelay } = s;
  const counter = input.dash && counterWindow(s);
  s.blitz = Math.max(0, s.blitz - dt);
  area(s, dt);
  chiefs(s);
  const spec = s.spec,
    temporary = !!((gear(s, 0) && s.hp >= spec.health) || s.slowed || s.haste);
  if (temporary)
    s.spec = {
      ...spec,
      speed: spec.speed * (s.slowed ? 0.69 : 1),
      period: spec.period * (s.haste ? 0.66 : 1),
      power: spec.power * (gear(s, 0) && s.hp >= spec.health ? 1.12 : 1),
    };
  links(s, dt);
  update(s, input, dt);
  s.spec = spec;
  if (
    (s.end as Run['end']) === 'lost' &&
    s.hp === 0 &&
    gear(s, 11) &&
    !s.crown &&
    (!s.quest || s.quest.protect > 0)
  ) {
    s.end = '';
    s.crown = true;
    s.hp = Math.ceil(s.spec.health / 2);
    s.grace = 3;
    s.events.push('seal');
    effect(s, 'flare', s.hero, 0.71, 0, 242);
  }
  if (s.end) return;
  enhance(s);
  if (s.shoutDelay > shoutDelay) rally(s);
  if (counter && s.dashId !== dashId) {
    s.counterUntil = s.now + 0.85;
    pulse(s, 196, 32);
    s.events.push('cut');
  }
  if (gear(s, 2) && s.dashId !== dashId) for (const d of s.drops) if (d.kind === 'star') d.drawn = true;
  if (gear(s, 1) && Math.floor(s.kills / 10) > Math.floor(kills / 10))
    heal(s, 6 * (Math.floor(s.kills / 10) - Math.floor(kills / 10)));
  if (s.draft.length) favorLink(s);
}
