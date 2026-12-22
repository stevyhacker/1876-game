import { clamp, random, TAU } from '../../src/math.ts';
import { chapters, newQuest, type Quest } from './chapters.ts';
import { attributes, type Mode, type Gift, type Ranks } from './abilities.ts';

export type Point = { x: number; y: number };
export type Body = Point & { r: number };
export type Motion = Body & { vx: number; vy: number; travel: number; face: number };
export type Stone = Body & { kind: 'pine' | 'rock' | 'tower' | 'fire' | 'post' | 'ruin' | 'hut' | 'camp' };
export const edge = { x: 935, y: 640 };
export const obstacles: Stone[] = [
  { x: -220, y: -181, r: 47, kind: 'tower' },
  { x: 235, y: -127, r: 27, kind: 'rock' },
  { x: -174, y: 100, r: 19, kind: 'fire' },
  { x: 180, y: 166, r: 24, kind: 'ruin' },
  { x: 50, y: -224, r: 13, kind: 'post' },
  { x: 23, y: 302, r: 22, kind: 'rock' },
  { x: -460, y: -20, r: 34, kind: 'ruin' },
  { x: 485, y: 36, r: 29, kind: 'rock' },
  { x: -340, y: 308, r: 25, kind: 'rock' },
  { x: 438, y: 310, r: 18, kind: 'fire' },
  { x: -400, y: -368, r: 21, kind: 'pine' },
  { x: 401, y: -414, r: 28, kind: 'ruin' },
  { x: -712, y: 46, r: 21, kind: 'post' },
  { x: 736, y: -174, r: 18, kind: 'fire' },
  { x: -75, y: -468, r: 38, kind: 'rock' },
  { x: 684, y: 392, r: 44, kind: 'tower' },
  { x: -644, y: -382, r: 36, kind: 'tower' },
  { x: 742, y: 129, r: 20, kind: 'pine' },
  { x: -695, y: 402, r: 24, kind: 'ruin' },
  { x: 225, y: 488, r: 14, kind: 'post' },
];
export type Foe = 'line' | 'runner' | 'guard' | 'chief';
export const stats = {
  line: { hp: 21, power: 8, speed: 49, r: 12, h: 52 },
  runner: { hp: 16, power: 11, speed: 91, r: 10, h: 47 },
  guard: { hp: 55, power: 13, speed: 39, r: 15, h: 61 },
  chief: { hp: 360, power: 19, speed: 50, r: 23, h: 85 },
};
export type Enemy = Motion & {
  id: number;
  type: Foe;
  band: number;
  sentry?: Point;
  goal: boolean;
  hp: number;
  max: number;
  speed: number;
  power: number;
  stun: number;
  hit: number;
  cooldown: number;
  wind: number;
  charge: number;
  angle: number;
  burn: number;
  orbit: number;
  dash: number;
  // Optional facing angle for a braced shield.
  brace?: number;
};
export type Drop = Point & { value: number; life: number; kind: 'star' | 'fruit' | 'magnet'; drawn: boolean };
export type Fx = Point & {
  kind: 'cut' | 'dash' | 'hit' | 'thunder' | 'falcon' | 'fall' | 'call' | 'spark' | 'heal' | 'flare' | 'dust';
  ttl: number;
  span: number;
  angle: number;
  size: number;
  to?: Point;
  type?: Foe;
};
export type SoundCue =
  'hit' | 'cut' | 'dash' | 'call' | 'loot' | 'heart' | 'wave' | 'boss' | 'thunder' | 'hawk' | 'goal' | 'seal';
export type Input = { x: number; y: number; dash?: boolean; call?: boolean };
export type Run = {
  limitedSupplies?: boolean;
  mode: Mode;
  quest: Quest | null;
  // Persist the challenge date with its snapshot because the random seed advances.
  day: number;
  seed: number;
  vow: number;
  now: number;
  hero: Motion;
  aim: number;
  hp: number;
  rank: Ranks;
  spec: ReturnType<typeof attributes>;
  kills: number;
  chiefs: number;
  combo: number;
  longest: number;
  chain: number;
  xp: number;
  level: number;
  draft: Gift[];
  offers: number;
  strike: number;
  swing: number;
  direction: number;
  dash: number;
  nextDash: number;
  dashId: number;
  dashAngle: number;
  grace: number;
  power: number;
  hit: number;
  enemies: Enemy[];
  drops: Drop[];
  fx: Fx[];
  events: SoundCue[];
  cool: number;
  step: number;
  shift: number;
  serial: number;
  bird: number;
  bolt: number;
  flames: (Point & { life: number })[];
  heart: number;
  trail: number;
  shoutDelay: number;
  slide: number;
  danger: (Point & { life: number; r: number })[];
  end: 'won' | 'lost' | '';
};
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export function pushOut(a: Body, b: Body) {
  const r = a.r + b.r,
    dx = a.x - b.x,
    dy = a.y - b.y;
  if (Math.abs(dx) >= r || Math.abs(dy) >= r) return;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return;
  if (!d2) {
    a.x += r;
    return;
  }
  const diff = r / Math.sqrt(d2) - 1;
  a.x += dx * diff;
  a.y += dy * diff;
}
export function terrain(s: Run) {
  return s.quest ? chapters[s.quest.id].rocks : obstacles;
}
export function contain(a: Body, rocks = obstacles) {
  for (const b of rocks) pushOut(a, b);
  a.x = clamp(a.x, -edge.x + a.r, edge.x - a.r);
  a.y = clamp(a.y, -edge.y + a.r, edge.y - a.r);
}
export function rollSeed(s: Run) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
export function spawn(s: Run, type: Foe, where?: Point) {
  const data = stats[type],
    lvl = s.step - 1,
    r = () => rollSeed(s);
  let x = 0,
    y = 0;
  if (where) {
    x = where.x;
    y = where.y;
  } else {
    // Even when the player is at an edge, reinforcements form beyond the inner ring.
    for (let k = 0; k < 14; k++) {
      const angle = r() * TAU,
        d = (type === 'chief' ? 380 : 370) + r() * 220;
      x = s.hero.x + Math.cos(angle) * d;
      y = s.hero.y + Math.sin(angle) * d;
      if (Math.abs(x) < edge.x && Math.abs(y) < edge.y) break;
    }
    x = clamp(x, -edge.x + 28, edge.x - 28);
    y = clamp(y, -edge.y + 28, edge.y - 28);
    if (dist2(s.hero, { x, y }) < 290 * 290) {
      x = s.hero.x + (s.hero.x < 0 ? 355 : -355);
      y = s.hero.y;
    }
  }
  const hp = Math.round(data.hp * (1 + lvl * (type === 'chief' ? 0.32 : 0.29)));
  const m: Enemy = {
    x,
    y,
    type,
    band: -1,
    goal: false,
    id: ++s.serial,
    hp,
    max: hp,
    r: data.r,
    power: data.power + Math.floor(lvl * 0.95),
    speed: (data.speed + Math.min(72, lvl * 5)) * (0.9 + r() * 0.22),
    vx: 0,
    vy: 0,
    face: x > s.hero.x ? -1 : 1,
    travel: r() * 44,
    cooldown: 0.48 + r(),
    wind: 0,
    charge: 0,
    angle: 0,
    hit: 0,
    stun: 0,
    orbit: 0,
    burn: 0,
    dash: -1,
  };
  contain(m, terrain(s));
  s.enemies.push(m);
  return m;
}
export function begin(mode: Mode = 'story', seed = 1876, vow = 0, chapter = 0): Run {
  if (mode === 'daily') vow = 0;
  const hero: Motion = { x: 0, y: 0, r: 14, vx: 0, vy: 0, face: 1, travel: 0 },
    spec = attributes({}, vow);
  const s: Run = {
    mode,
    quest: mode === 'campaign' ? newQuest(chapter) : null,
    day: mode === 'daily' ? seed : 0,
    vow,
    seed,
    hero,
    now: 0,
    hp: spec.health,
    aim: 0,
    rank: {},
    spec,
    kills: 0,
    chiefs: 0,
    combo: 0,
    longest: 0,
    chain: 0,
    level: 1,
    xp: 0,
    draft: [],
    offers: 1,
    strike: 0.34,
    swing: 0,
    direction: 0,
    dash: 0,
    nextDash: 0,
    dashId: 0,
    dashAngle: 0,
    grace: 0,
    power: 0,
    hit: 0,
    enemies: [],
    drops: [],
    fx: [],
    events: [],
    cool: 0.45,
    step: 1,
    shift: 30,
    serial: 0,
    bird: 0.2,
    bolt: 0.1,
    flames: [],
    heart: 5,
    trail: 0,
    shoutDelay: 0,
    slide: 11,
    danger: [],
    end: '',
  };
  if (s.quest) {
    const level = chapters[chapter];
    Object.assign(hero, level.start);
    for (const k of level.gifts) s.rank[k] = 1;
    s.spec = attributes(s.rank, vow);
    s.step = level.intensity ?? 1 + Math.floor(chapter / 2);
    s.hp = s.spec.health;
    s.slide = level.mission === 'caravan' ? 8 : level.mission === 'scouts' ? 12 : 1e8;
    s.power = chapter === 0 ? 0 : 35;
    return s;
  }
  const opening = random(seed);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399 + opening() * 0.22,
      d = 111 + (i % 6) * 30 + opening() * 21;
    spawn(s, i === 9 || i === 16 ? 'runner' : 'line', { x: Math.cos(a) * d, y: Math.sin(a) * d });
  }
  return s;
}
export function effect(
  s: Run,
  kind: Fx['kind'],
  p: Point,
  span: number,
  angle = 0,
  size = 1,
  to?: Point,
  type?: Foe,
) {
  if (s.fx.length < 225)
    s.fx.push({
      x: p.x,
      y: p.y,
      kind,
      ttl: span,
      span,
      angle,
      size,
      to: to ? { x: to.x, y: to.y } : undefined,
      type,
    });
}
export const score = (s: Run) =>
  s.kills * 10 +
  s.chiefs * 240 +
  s.longest * 3 +
  (s.quest
    ? Math.max(0, Math.floor((chapters[s.quest.id].par * 1.3 - s.now) * 8)) + (s.quest.seal ? 250 : 0)
    : Math.floor(s.now) * 2) +
  (s.end === 'won' ? 500 : 0);
export function orbit(s: Run) {
  const n = s.rank.circle ?? 0;
  return Array.from({ length: n ? n + 1 : 0 }, (_, i) => {
    const a = s.now * (2.71 + n * 0.25) + (i * TAU) / (n + 1),
      r = 85 + 7 * n;
    return { x: s.hero.x + Math.cos(a) * r, y: s.hero.y + Math.sin(a) * r };
  });
}
