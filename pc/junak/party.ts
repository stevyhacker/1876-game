import { manual, equip, validDuel, intercept, deflect, engage, targetXP, combatTick } from './duel.ts';
import { chapters } from './catalog.ts';
import {
  start,
  finish,
  links,
  rally,
  area,
  chiefs,
  refresh,
  enhance,
  pick,
  shuffle,
  combinations,
  favorLink,
  validJourney,
  type Journey,
} from '../../mobile/junak/adventure.ts';
import { blank, validLegend, people, unlocked as known, type Legend } from '../../mobile/junak/legacy.ts';
import {
  restore,
  move,
  strike,
  damage,
  contacts,
  crowd,
  rockfall,
  incoming,
  gather,
} from '../../v5/src/run.ts';
import { missionStep, scouts } from '../../v5/src/mission.ts';
import { contain, dist2, terrain, effect } from '../../v5/src/field.ts';
import { duration, gifts, today, type Mode, type Gift } from '../../v5/src/abilities.ts';
import { steerPath } from '../../v5/src/navigation.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import {
  armState,
  weapons,
  choosePath,
  armAttack,
  enlist,
  special,
  supportTime,
  projectiles,
  type Arm,
  type Gunner,
  type Raider,
  type Party,
  type Aim,
} from './arms.ts';
export type Roster = Legend & {
  desktop: 1;
  weapon: Arm;
  reserve: Arm;
  second: number;
  joined: boolean;
  history: number[];
  mastery: number[];
  coWins: number;
  rescues: number;
  uses: number[];
};
export const newRoster = (): Roster => ({
  ...blank(),
  desktop: 1,
  weapon: 0,
  reserve: 1,
  second: 1,
  joined: false,
  history: [],
  mastery: [0, 0, 0],
  uses: [0, 0, 0, 0, 0, 0],
  coWins: 0,
  rescues: 0,
});
const arm = (i: number) => Number.isInteger(i) && !!weapons[i];
export const allowed = (l: Roster, i: number) => !!people[i] && (i === 1 || known(l, i));
export function validRoster(l: Roster | null): l is Roster {
  try {
    return (
      validLegend(l) &&
      l.desktop === 1 &&
      arm(l.weapon) &&
      arm(l.reserve) &&
      allowed(l, l.second) &&
      l.second !== l.hero &&
      Array.isArray(l.history) &&
      l.history.length <= 16 &&
      l.mastery.length === 3 &&
      l.uses.length === 6 &&
      [...l.mastery, ...l.uses].every((k) => Number.isInteger(k) && k >= 0) &&
      l.stars.every((k) => [0, 1, 2, 3].includes(k)) &&
      typeof l.joined === 'boolean'
    );
  } catch {
    return false;
  }
}
export function available(l: Roster, mode: Mode, id: number, elite: boolean) {
  if (mode !== 'campaign') return !__DEMO__ && ['story', 'daily', 'endless'].includes(mode) && !elite;
  return !!chapters[id] && Number.isInteger(id) && unlocked(l) >= id && (!elite || !!l.stars[id]);
}
function withKit(l: Roster, mode: Mode, id: number, elite: boolean, n: 1 | 2, seed?: number): Gunner {
  const first = n === 1;
  const base = start(first ? l : { ...l, hero: l.second }, mode, id, elite, seed);
  const weapon: Arm = mode === 'daily' ? ((base.day % 3) as Arm) : first ? l.weapon : l.reserve;
  const player = { ...base, ...armState(weapon, n) };
  if (manual) equip(player);
  return player;
}
export function deploy(l: Roster, mode: Mode, id = 0, elite = false, seed?: number): Party {
  if (!validRoster(l) || !available(l, mode, id, elite)) throw Error('Chapter or roster unavailable');
  const s: Party = {
    ...withKit(l, mode, id, elite, 1, seed),
    pc: 1,
    ally: null,
    rounds: [],
    powder: [],
    assigned: 0,
    shots: 0,
  };
  if (l.joined && mode !== 'daily') {
    const p = (s.ally = withKit(l, mode, id, elite, 2, seed));
    p.hero.x += 44;
    p.hero.y += 23;
    contain(p.hero, terrain(s));
    p.dashId = 1e7;
    p.enemies = [];
    p.quest = null;
    p.zones = [];
    p.boss = {};
  }
  if (s.quest && s.quest.id >= 18) {
    // On the salt road, springs and dangers follow the actual trail bends.
    for (const [j, q] of s.zones.entries()) {
      const roads = chapters[id].roads;
      const way = roads[j % roads.length];
      const at = way[Math.min(way.length - 1, Math.floor(way.length * (0.24 + j * 0.19)))];
      const disk = { x: at.x + (j - 1) * 37, y: at.y + (j === 2 ? 112 : -38), r: 29 };
      contain(disk, terrain(s));
      q.x = disk.x;
      q.y = disk.y;
    }
  }
  enlist(s);
  if (__JUNAK_HOSTED__ && s.quest?.id === 0 && !s.ally && !elite && !l.stars[0]) {
    // Grahovo starts 285 units from the letter, already inside the 315-unit
    // ambush trigger. For a first solo run, teach the duel with two infantry
    // at that post. All later patrols, rewards and combat timings are intact.
    s.tutorial = true;
    s.quest.awake |= 1;
    let guards = 0;
    s.enemies = s.enemies.filter((m) => {
      if (m.band !== 0) return true;
      if (m.type !== 'line' || ++guards > 2) return false;
      m.sentry = undefined;
      return true;
    });
  }
  return s;
}
export function resumable(s: Party | null): s is Party {
  try {
    if (
      !s ||
      s.pc !== 1 ||
      s.end ||
      s.claimed ||
      (!s.hp && !s.ally?.hp) ||
      !validJourney(s.hp > 0 ? s : { ...s, hp: 1 })
    )
      return false;
    if (__DEMO__ && (s.mode !== 'campaign' || (s.quest?.id ?? 99) > 2)) return false;
    if (s.mode === 'daily' && (s.day !== today() || s.ally)) return false;
    if (
      !Number.isFinite(s.now) ||
      !Array.isArray(s.rounds) ||
      s.rounds.length > 96 ||
      !Array.isArray(s.powder) ||
      s.powder.length > 6 ||
      s.enemies.length > 355
    )
      return false;
    if (s.rounds.some((b) => !Array.isArray(b.skip) || !Number.isFinite(b.vx) || (b.caster === 2 && !s.ally)))
      return false;
    for (const e of s.enemies as Raider[]) {
      if (e.channel === undefined) continue;
      if (
        !Number.isFinite(e.channel) ||
        e.channel < 0 ||
        e.channel > supportTime ||
        (e.role !== 'doctor' && e.role !== 'drummer')
      )
        return false;
    }
    for (const p of [s, s.ally])
      if (
        p &&
        (!arm(p.weapon) ||
          (manual && !validDuel(p.duel)) ||
          ![0, 1, 2].includes(p.path) ||
          !p.kit ||
          !p.spec ||
          !people[p.kit.hero] ||
          ![p.hp, p.hero.x, p.hero.y, p.power, p.reload, p.aid].every(Number.isFinite) ||
          p.hp < 0 ||
          !Array.isArray(p.flames) ||
          !Array.isArray(p.learned))
      )
        return false;
    return !s.ally || (s.ally.number === 2 && s.ally.kit.hero !== s.kit.hero);
  } catch {
    return false;
  }
}
export const delayed = (s: Party) => !!(s.draft.length || choosePath(s));
export function choice(s: Party, k: Gift) {
  if (!s.draft.includes(k) || s.end) return false;
  const fallen = !s.hp,
    p = s.ally;
  if (!pick(s, k)) return false;
  if (fallen) s.hp = 0;
  if (p) {
    // The group chooses one gift. Hero gifts and personal health stay separate.
    const hp = p.hp;
    p.rank[k] = Math.min(gifts[k][3], (p.rank[k] ?? 0) + 1);
    p.learned = combinations(p);
    p.level = s.level;
    refresh(p);
    p.hp = hp
      ? k === 'bread'
        ? p.spec.health
        : Math.min(p.spec.health, hp + (k === 'heart' ? 45 : manual ? 0 : 5))
      : 0;
    if (p.kit.gear.includes(3)) p.power = Math.min(100, p.power + 24);
    p.grace = Math.max(0.85, p.grace);
  }
  return true;
}
export const reroll = (s: Party) => shuffle(s);
export function resolve(l: Roster, s: Party) {
  const badges: string[] = [];
  if (!finish(l, s)) return badges;
  const won = s.end === 'won',
    id = s.quest?.id;
  if (s.ally) {
    l.rescues += s.ally.revives + s.revives;
    if (won) {
      l.coWins++;
      if (id !== undefined) badges.push('ALLIES');
    }
  }
  for (const p of [s, s.ally])
    if (p) {
      if (p.learned.some(Boolean)) badges.push('COMBO');
      if (p.path) {
        badges.push('STEEL');
        l.uses[p.weapon * 2 + p.path - 1]++;
      }
      l.mastery[p.weapon] += p === s ? s.kills - (s.ally?.kills ?? 0) : p.kills;
    }
  l.history.unshift(won ? 1 : 0);
  l.history = l.history.slice(0, 16);
  if (won && s.quest) {
    badges.push('LETTER');
    if (s.quest.seal) badges.push('SECRET');
    if (s.elite) badges.push('HEROIC');
    if (id === 5) badges.push('BORDER');
    if (id === 17) badges.push('LAST');
    if (id === 23) badges.push('RETURN');
  } else if (won && s.mode === 'story') badges.push('DAWN');
  return [...new Set(badges)];
}
const distance = (a: Journey, b: Journey) => Math.sqrt(dist2(a.hero, b.hero));
export const aidSeconds = 1.85;
export const aidRadius = 91;
export const tether = 476;
function recover(a: Gunner, b: Gunner, dt: number) {
  if (a.hp || !b.hp) return;
  if (distance(a, b) < aidRadius && !b.dash && b.hit < 0.18) {
    a.aid += dt;
    if (a.aid >= aidSeconds) {
      a.hp = Math.ceil(a.spec.health * 0.43);
      a.aid = 0;
      a.grace = 2.75;
      b.grace = Math.max(1, b.grace);
      b.revives++;
      effect(b, 'flare', a.hero, 0.77, 0, 130);
      b.events.push('heart');
    }
  } else a.aid = Math.max(0, a.aid - dt * 0.55);
}
function bind(s: Party, p: Gunner) {
  // References are shared for exactly one simulation tick, never persisted twice.
  p.now = s.now;
  p.quest = s.quest;
  p.enemies = s.enemies;
  p.drops = s.drops;
  p.fx = s.fx;
  p.events = s.events;
  p.zones = s.zones;
  p.step = s.step;
  p.level = s.level;
}
function unbind(p: Gunner) {
  p.quest = null;
  p.enemies = [];
  p.drops = [];
  p.fx = [];
  p.events = [];
  p.zones = [];
}
function restrain(s: Party, p: Gunner) {
  const d = distance(s, p);
  if (d < tether * 0.84) return;
  const u = (s.hero.x - p.hero.x) / d,
    v = (s.hero.y - p.hero.y) / d;
  for (const [a, b, j] of [
    [s, p, 1],
    [p, s, -1],
  ] as const) {
    if (!a.hp) continue;
    const z = Math.max(0, (a.hero.vx * u + a.hero.vy * v) * j);
    const drag = Math.min(1, (d - tether * 0.84) / 56) * z;
    a.hero.vx -= u * drag * j;
    a.hero.vy -= v * drag * j;
    const extra = Math.max(0, d - tether) * (b.hp ? 0.5 : 1);
    a.hero.x -= u * extra * j;
    a.hero.y -= v * extra * j;
    contain(a.hero, terrain(s));
  }
}
function fighter(s: Party, p: Gunner, input: Aim, dt: number) {
  if (!p.hp) {
    p.hero.vx = p.hero.vy = 0;
    p.dash = p.swing = p.hit = p.recoil = 0;
    return;
  }
  const oldDash = p.dashId,
    oldCall = p.shoutDelay;
  p.grace = Math.max(0, p.grace - dt);
  p.hit = Math.max(0, p.hit - dt);
  if (p !== s) p.chain -= dt;
  p.blitz = Math.max(0, p.blitz - dt);
  if (p.rank.heal && (p.heart -= dt) <= 0) {
    p.heart = 5;
    restore(p, p.rank.heal * 2);
  }
  area(p, dt, p === s || !s.hp);
  const spec = p.spec;
  p.spec = {
    ...spec,
    speed: spec.speed * (p.slowed ? 0.69 : 1),
    period: spec.period * (p.haste ? 0.66 : 1) * (p.weapon === 0 ? 0.91 : 1),
    power: spec.power * (p.kit.gear.includes(0) && p.hp >= spec.health ? 1.12 : 1),
  };
  if (manual) {
    engage(s, p, input, dt);
    p.spec = spec;
    return;
  }
  links(p, dt);
  if (input.look !== undefined && !input.x && !input.y) p.aim = input.look;
  move(p, input, dt);
  if (p.dashId !== oldDash) {
    if (p.path === 2 && p.weapon === 0) p.reload = 0;
    if (p.kit.gear.includes(2)) for (const d of s.drops) if (d.kind === 'star') d.drawn = true;
  }
  if (p.shoutDelay > oldCall) rally(p);
  if (input.look !== undefined && !p.dash) p.hero.face = Math.cos(input.look) < 0 ? -1 : 1;
  strike(p, dt, p.weapon === 0 ? input.look : undefined);
  armAttack(s, p, input, dt);
  contacts(p, dt);
  p.spec = spec;
}
function crown(p: Gunner) {
  if (p.hp || p.crown || !p.kit.gear.includes(11)) return;
  p.hp = Math.ceil(p.spec.health / 2);
  p.crown = true;
  p.grace = 3;
  p.events.push('seal');
  effect(p, 'flare', p.hero, 0.68, 0, 188);
}
export const quantum = combatTick;
export function step(s: Party, a: Aim, b: Aim, dt = quantum) {
  if (s.end || delayed(s) || !(dt > 0) || dt > 0.05) return;
  s.now += dt;
  s.chain -= dt;
  const p = s.ally,
    extra = p?.kills ?? 0,
    big = p?.chiefs ?? 0,
    previous = s.kills;
  for (const e of s.fx) e.ttl -= dt;
  if (s.fx.length) s.fx = s.fx.filter((e) => e.ttl > 0);
  if (!s.quest) {
    const was = s.hp;
    incoming(s, dt, manual);
    if (!was) s.hp = 0;
  } else if (a.x || a.y || a.dash) s.quest.path = [];
  else {
    // Don't march straight past the first duel when using the objective
    // shortcut. The route continues after the guard is pushed back or beaten.
    // A direction, dash or tap elsewhere still takes over immediately.
    const target = s.quest.path.at(-1);
    const blocked =
      __JUNAK_HOSTED__ &&
      s.tutorial &&
      !s.quest.done &&
      target &&
      dist2(target, chapters[0].stops[0]) < 59 ** 2 &&
      s.enemies.some(
        (m) => m.band === 0 && m.hp > 0 && m.stun <= 0 && dist2(m, s.hero) < (0.8 * s.spec.radius) ** 2,
      );
    const nav = blocked ? null : steerPath(s);
    if (nav && (!manual || !a.action)) a = { ...a, ...nav };
  }
  if (p) bind(s, p);
  if (s.hp) chiefs(s);
  else if (p) {
    // Boss telegraphs track the surviving player.
    const leader = s.hero;
    s.hero = p.hero;
    chiefs(s);
    s.hero = leader;
  }
  fighter(s, s, a, dt);
  if (p) {
    fighter(s, p, b, dt);
    restrain(s, p);
    recover(s, p, dt);
    recover(p, s, dt);
  }
  if (s.quest?.team.length) scouts(s.hp ? s : p!, dt, (m, x, y) => damage(s, m, 31, Math.atan2(y, x), 110));
  special(s, dt);
  projectiles(s, dt, manual ? deflect : undefined);
  rockfall(s, dt, p ?? undefined);
  crowd(s, dt, p ?? undefined, manual ? intercept : undefined);
  if (p) {
    s.kills += p.kills - extra;
    s.chiefs += p.chiefs - big;
    s.longest = Math.max(p.longest, s.longest);
    p.power = Math.min(100, p.power + Math.max(0, s.kills - previous - (p.kills - extra)) * 1.35);
    s.power = Math.min(100, s.power + (p.kills - extra) * 1.35);
  }
  gather(s, dt, p ?? undefined, manual ? targetXP(s) : undefined);
  s.enemies = s.enemies.filter((m) => m.hp > 0);
  crown(s);
  if (p) crown(p);
  if ((!s.hp && !p?.hp) || (s.quest && s.quest.protect <= 0)) s.end = 'lost';
  else if (s.quest) {
    const was = s.hp,
      progress = s.quest.done,
      sealed = s.quest.seal,
      wave = s.quest.wave;
    missionStep(s, dt, p ?? undefined, manual);
    if (!was) s.hp = 0;
    if (p && p.hp) {
      if (!sealed && s.quest.seal) {
        p.hp = Math.min(p.spec.health, p.hp + 28);
        p.power = 100;
      }
      if (s.quest.done > progress || s.quest.wave > wave) {
        p.hp = Math.min(p.spec.health, p.hp + (manual ? 4 : 9));
        p.power = Math.min(100, p.power + (manual ? 8 : 17));
      }
    }
  } else if (s.mode !== 'endless' && s.now >= duration && s.chiefs >= 2) s.end = 'won';
  if (p) unbind(p);
  if (s.end) {
    s.draft = [];
    return;
  }
  enhance(s);
  enlist(s);
  const boost = Math.floor(s.kills / 10) - Math.floor(previous / 10);
  if (boost > 0) for (const q of [s, p]) if (q?.hp && q.kit.gear.includes(1)) restore(q, 6 * boost);
  if (s.draft.length) favorLink(s);
}
