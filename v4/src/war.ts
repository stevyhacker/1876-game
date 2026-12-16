import { withinPar } from '../../shared/clock.ts';
import { clamp } from '../../src/math.ts';
import {
  roads,
  units,
  waves,
  plan,
  type Journal,
  type Mode,
  type Lane,
  type Side,
  type Role,
  type UnitCard,
  type Order,
} from './valleys.ts';

export const limit = 10,
  spacing = 6.8,
  hold = 14,
  transit = 1.45,
  towerAt = 81;
export type Squad = {
  id: number;
  role: Role;
  lane: Lane;
  side: Side;
  at: number;
  life: number;
  max: number;
  pace: number;
  travel: number;
  swing: number;
  cool: number;
  stun: number;
  recoil: number;
  push: number;
  runup: number;
  cross: number;
  from: number;
  to: number;
};
export type Post = { meter: number; owner: 0 | Side; tower: number; cart: number; support: number };
export type Effect = {
  type: 'burst' | 'clash' | 'fall' | 'heal' | 'order' | 'flag' | 'cry' | 'rush' | 'breach';
  lane: Lane;
  side: Side;
  at: number;
  life: number;
  age: number;
  size: number;
};
export type Battle = {
  mode: Mode;
  level: number;
  started: boolean;
  now: number;
  supply: number;
  morale: number;
  boost: number;
  home: number;
  enemy: number;
  serial: number;
  deployed: number;
  fallen: number;
  units: Squad[];
  posts: Post[];
  orders: Order[];
  cycle: number;
  due: number;
  crossing: number;
  recall: number;
  control: number;
  wave: number;
  lastStand: boolean;
  end: '' | 'won' | 'lost';
  note: string;
  until: number;
  fx: Effect[];
};
export function battle(level = 0, mode: Mode = 'campaign'): Battle {
  const l = plan(level, mode);
  return {
    mode,
    level,
    started: false,
    now: 0,
    supply: 7,
    morale: 20,
    boost: 0,
    home: l.home,
    enemy: l.enemy,
    serial: 0,
    deployed: 0,
    fallen: 0,
    units: [],
    posts: roads.map((lane) => ({ meter: 0, owner: 0, tower: l.towers[lane], cart: 0, support: 0 })),
    orders: l.orders.slice(),
    cycle: 0,
    due: l.orders.at(-1)![0] + l.repeat,
    crossing: 0,
    recall: 0,
    control: 0,
    wave: 0,
    lastStand: false,
    end: '',
    note: '',
    until: 0,
    fx: [],
  };
}
export const levelOf = (s: Battle) => plan(s.level, s.mode);
export const leader = (s: Battle) => s.units.find((b) => b.role === 'vuk');
export const upcoming = (s: Battle, lane: Lane) => s.orders.find((b) => b[1] === lane);
export function message(s: Battle, text: string, seconds = 1.75) {
  s.note = text;
  s.until = s.now + seconds;
}
function emit(s: Battle, type: Effect['type'], lane: Lane, side: Side, at: number, life = 0.48, size = 1) {
  s.fx.push({ type, lane, side, at, age: 0, life, size });
}
function arrival(s: Battle, lane: Lane, role: Role, side: Side) {
  const level = levelOf(s),
    guard = level.goal === 'stand';
  const scale =
    side === 1
      ? 1
      : (s.mode === 'practice' ? 0.72 : s.level === 0 ? 0.83 : 1) *
        (1 + (s.mode === 'frontier' ? Math.floor(s.now / 40) * 0.24 : 0));
  const max = Math.round(units[role].life * scale);
  const spawn = side === 1 ? 1 : 99;
  const at = s.units
    .filter((u) => u.side === side && u.lane === lane && !u.cross)
    .reduce((x, u) => (side === 1 ? Math.min(x, u.at - spacing) : Math.max(x, u.at + spacing)), spawn);
  // Dispatched reinforcements can briefly queue inside the gate, in order.
  const u: Squad = {
    id: ++s.serial,
    role,
    side,
    lane,
    at,
    life: max,
    max,
    pace: 0,
    travel: 0,
    swing: 0,
    cool: 0.06,
    stun: 0,
    recoil: 0,
    push: 0,
    runup: 0,
    cross: 0,
    from: 0,
    to: 0,
  };
  s.units.push(u);
  emit(s, 'order', lane, side, spawn, 0.59, guard ? 1.1 : 1);
  return u;
}
export const missing = (s: Battle, kind: UnitCard) =>
  Math.max(0, Math.ceil(units[kind].cost - s.supply - 1e-7));
// Once a road already holds four squads the same gesture reinforces the
// front ranks. Spending on a larger card buys a longer boost.
export function full(s: Battle, lane: Lane) {
  let count = 0;
  for (const u of s.units) if (u.side === 1 && u.lane === lane && u.role !== 'vuk') count++;
  return count >= 4;
}
export function canSend(s: Battle, kind: UnitCard, lane: Lane) {
  if (s.end) return 'Bitka je završena';
  if (kind === 'vuk') {
    if (s.recall > 0) return 'Vuk se oporavlja · ' + Math.ceil(s.recall) + ' s';
    if (s.crossing > 0) return 'Vuk može preći za ' + Math.ceil(s.crossing) + ' s';
    if (leader(s)?.lane === lane) return 'Vuk je već na ovom putu';
  } else {
    if (missing(s, kind)) return 'Sačekaj zalihe · nedostaje ' + missing(s, kind);
    if (full(s, lane) && s.posts[lane].support > 0)
      return 'Pojačanje traje još ' + Math.ceil(s.posts[lane].support) + ' s';
  }
  return '';
}
export function dispatch(s: Battle, kind: UnitCard, lane: Lane) {
  if (canSend(s, kind, lane)) return false;
  s.started = true;
  const hero = leader(s);
  if (kind !== 'vuk' && full(s, lane)) {
    const cost = units[kind].cost;
    s.posts[lane].support = cost + 1;
    s.supply = Math.max(0, s.supply - cost);
    const ranks = s.units
      .filter((u) => u.side === 1 && u.lane === lane && !u.cross)
      .sort((a, b) => b.at - a.at);
    for (const u of ranks.slice(0, 2)) {
      u.life = Math.min(u.max, u.life + cost * 6);
      emit(s, 'heal', lane, 1, u.at, 0.75);
    }
    emit(s, 'cry', lane, 1, 0, 0.65);
    return true;
  }
  if (kind === 'vuk' && hero) {
    hero.cross = transit;
    hero.from = hero.at;
    hero.lane = lane;
    const flank = front(s, lane, 1),
      threat = front(s, lane, -1);
    hero.to = clamp((flank?.at ?? 26) + 3, 1, Math.max(1, (threat?.at ?? 100) - spacing));
    hero.swing = hero.stun = hero.push = hero.recoil = hero.pace = 0;
    s.crossing = 5;
  } else {
    arrival(s, lane, kind, 1);
    s.supply = Math.max(0, s.supply - units[kind].cost);
    if (kind === 'vuk') s.crossing = 4;
    s.deployed++;
  }
  return true;
}
export function rally(s: Battle) {
  if (!s.started || s.end || s.morale < 100 || s.boost > 0) return false;
  s.boost = 4.5;
  s.morale = 0;
  for (const u of s.units) {
    if (u.side === 1) {
      u.life = Math.min(u.max, u.life + 23);
      u.cool = 0;
      u.stun = 0;
      emit(s, 'heal', u.lane, 1, u.at, 0.82);
    } else if (u.role !== 'chief') u.stun = 0.81;
  }
  for (const lane of roads) emit(s, 'cry', lane, 1, 0, 0.72);
  message(s, 'Poklič · naprijed!', 1.3);
  return true;
}
function front(s: Battle, lane: Lane, side: Side) {
  let first: Squad | undefined;
  for (const u of s.units)
    if (u.lane === lane && u.side === side && !u.cross && (!first || (u.at - first.at) * side > 0)) first = u;
  return first;
}
function morale(s: Battle, n: number) {
  if (s.boost <= 0) s.morale = Math.min(100, s.morale + n);
}
export const preserved = (s: Battle) => Math.floor((s.home * 100) / levelOf(s).home);
export function outcome(s: Battle) {
  return s.end === 'won' ? 1 + Number(withinPar(s.now, levelOf(s).par)) + Number(preserved(s) >= 70) : 0;
}
export function record(book: Journal, s: Battle) {
  if (s.mode === 'frontier') book.record = Math.max(book.record, s.now);
  else if (s.mode === 'campaign' && s.end === 'won') {
    book.stars[s.level] = Math.max(book.stars[s.level], outcome(s));
    book.times[s.level] = Math.min(book.times[s.level] || Infinity, s.now);
  }
}
function schedule(s: Battle) {
  const l = levelOf(s);
  if (l.repeat && s.due <= s.now + 8) {
    const roles: Exclude<Role, 'vuk'>[] = [
      'band',
      'horse',
      'guard',
      'band',
      'guard',
      'horse',
      'band',
      'chief',
    ];
    const lane = ([0, 1, 1, 0, 1, 0, 0, 1] as const)[s.cycle % 8];
    const kind = roles[s.cycle % roles.length];
    s.orders.push([s.due, lane, kind]);
    s.due += s.mode === 'frontier' ? Math.max(1.65, l.repeat - s.now / 115) : l.repeat;
    s.cycle++;
  }
  if (l.goal === 'stand') {
    const n =
      s.mode === 'frontier' && s.now >= 57
        ? 6 + Math.floor((s.now - 57) / 10)
        : waves.filter((t) => s.now >= t).length;
    if (n > s.wave) {
      s.wave = n;
      message(s, 'Talas ' + n + (s.mode === 'frontier' ? '' : ' od 5'));
    }
  }
  while (s.orders.length && s.orders[0][0] <= s.now) {
    const [, lane, role] = s.orders.shift()!;
    arrival(s, lane, role, -1);
  }
}
// The first rank engages at full strength. The next can assist, while any
// further ranks must wait for space. A fast unit cannot pass through a slow one.
function progress(s: Battle, u: Squad, others: Squad[], foe: Squad | undefined, dt: number) {
  const l = levelOf(s),
    p = s.posts[u.lane],
    own = u.side === 1;
  if (u.stun > 0) {
    u.pace = 0;
    return;
  }
  const tower = own && p.tower > 0;
  const blocked = own && (l.goal === 'towers' || (l.goal === 'siege' && s.posts.some((b) => b.tower > 0)));
  const fort = own ? (tower ? towerAt : blocked ? 93 : 100) : 0;
  const stop = own && l.goal === 'stand' ? 60 : own && l.goal === 'bridges' ? 62 : fort;
  const gap = (foe ? foe.at : u.side * 300) - u.at;
  const rank = others.indexOf(u);
  const ahead = others[rank - 1];
  const room = ahead ? (ahead.at - u.at) * u.side - spacing : Infinity;
  // When Vuk joins an occupied rank, form up behind him without stacking.
  const target = Math.min((stop - u.at) * u.side - (stop === fort ? 3.8 : 0), gap * u.side - spacing, room);
  const speed = units[u.role].speed * (own && s.boost ? 1.38 : 1);
  const delta = room < -0.01 ? Math.max(room, -dt * 17) : Math.min(Math.max(0, target), speed * dt);
  u.pace += (delta / dt - u.pace) * (1 - Math.exp(-22 * dt));
  u.at += u.side * delta;
  u.travel += Math.abs(delta);
  u.runup += Math.max(delta, 0);
  if (u.cool > 0 || rank > 1 || u.at < -0.01 || u.at > 100.01) return;
  const reach = rank ? spacing * 2 + 0.6 : spacing + 0.65;
  const opposing = foe && gap * u.side <= reach;
  const structure =
    (fort - u.at) * u.side <= (rank ? spacing : 0) + 4.05 && (tower || !own || (l.enemy > 0 && !blocked));
  if (!opposing && !structure) return;
  const stats = units[u.role];
  const vuk = own && others.some((b) => b.role === 'vuk' && b !== u && Math.abs(b.at - u.at) < 14);
  const boost = own && s.boost > 0;
  const strong = u.role === 'horse' && u.runup >= 10;
  u.cool = stats.period * (boost ? 0.7 : 1);
  u.swing = 0.42;
  u.runup = 0;
  let power = stats.hit;
  if (opposing) {
    if (foe.role === 'guard' && u.role === 'band') power *= 0.49;
    if (foe.role === 'band' && u.role === 'horse') power *= 0.65;
    else if (strong) {
      power += foe.role === 'guard' ? 62 : 28;
      foe.stun = 0.48;
      emit(s, 'rush', u.lane, u.side, foe.at, 0.48);
    }
  } else if (strong) power += 21;
  const damage = Math.round(
    power * (rank ? 0.63 : 1) * (vuk ? 1.28 : 1) * (boost ? 1.18 : 1) * (own && p.support > 0 ? 1.32 : 1),
  );
  if (opposing) {
    foe.life -= damage;
    foe.recoil = 0.2;
    emit(s, 'clash', u.lane, u.side, (foe.at + u.at) / 2, 0.29, strong ? 1.35 : 1);
  } else {
    if (tower) {
      p.tower = Math.max(0, p.tower - damage);
      if (!p.tower) {
        morale(s, 22);
        emit(s, 'breach', u.lane, 1, towerAt, 0.72);
        message(
          s,
          s.posts.every((b) => !b.tower) && l.goal === 'siege' ? 'Put je otvoren!' : 'Kula je zauzeta!',
        );
      }
    } else if (own) {
      s.enemy = Math.max(0, s.enemy - damage);
    } else s.home = Math.max(0, s.home - damage);
    emit(s, 'burst', u.lane, u.side, fort, 0.42);
  }
  if (own) morale(s, 1.4);
}
function laneObjective(s: Battle, lane: Lane, dt: number) {
  const p = s.posts[lane],
    l = levelOf(s);
  const friends = front(s, lane, 1),
    attackers = front(s, lane, -1);
  const side = (friends?.at ?? 0) >= 49 ? 1 : (attackers?.at ?? 100) <= 51 ? -1 : 0;
  // A crossing belongs to its last occupier until the other side gets across.
  if (side) {
    p.meter = clamp(p.meter + side * dt * 1.23, -1, 1);
    if (side * p.meter === 1 && p.owner !== side) {
      p.owner = side;
      emit(s, 'flag', lane, side, 50, 0.85);
      if (side === 1) {
        s.supply = Math.min(limit, s.supply + 1);
        morale(s, 10);
      }
    } else if (p.owner === -side && p.meter * side >= 0) p.owner = 0;
  }
  if (l.goal === 'escort' && p.cart < 90) {
    const previous = p.cart;
    if ((friends?.at ?? 0) > p.cart + 4 && (attackers?.at ?? 100) > p.cart + 9) {
      p.cart = Math.min(90, p.cart + dt * 3.6);
    }
    if (p.cart >= 90 && previous < 90) {
      message(s, 'Karavan je stigao!');
      emit(s, 'flag', lane, 1, 90, 0.8);
      morale(s, 18);
    }
  }
}
function checkpoint(s: Battle, dt: number) {
  const l = levelOf(s);
  if (s.home <= 0) {
    s.end = 'lost';
    return;
  }
  if (l.goal === 'siege' && !s.lastStand && s.enemy <= l.enemy / 2) {
    s.lastStand = true;
    message(s, 'Paša predvodi protivnapad!', 2.4);
    // Give the reserves time to emerge. Stagger the entire front rank,
    // then let the units ease back instead of snapping to the new positions.
    for (const lane of roads) {
      for (const u of s.units)
        if (u.lane === lane && u.side === 1 && !u.cross && u.at > 55) {
          u.push = Math.min(12, (u.at - 55) * 0.45);
          u.stun = 0.57;
          u.recoil = 0.3;
        }
      arrival(s, lane, 'chief', -1);
      emit(s, 'rush', lane, -1, 94, 0.65);
    }
  }
  switch (l.goal) {
    case 'camp':
    case 'siege':
      if (s.enemy <= 0) s.end = 'won';
      break;
    case 'bridges':
      if (s.posts.every((p) => p.owner === 1)) s.control += dt;
      if (s.control >= hold) s.end = 'won';
      break;
    case 'escort':
      if (s.posts.every((p) => p.cart >= 90)) s.end = 'won';
      break;
    case 'towers':
      if (s.posts.every((p) => !p.tower)) s.end = 'won';
      break;
    case 'stand':
      if (s.mode === 'campaign' && !s.orders.length && !s.units.some((u) => u.side === -1)) s.end = 'won';
  }
}
export function objective(s: Battle) {
  const l = levelOf(s);
  switch (l.goal) {
    case 'bridges':
      return 'Drži oba mosta · ' + Math.min(hold, Math.floor(s.control)) + ' / ' + hold + ' s';
    case 'escort':
      return 'Isprati karavane · ' + s.posts.filter((p) => p.cart >= 90).length + '/2';
    case 'towers':
      return 'Zauzmi kule · ' + s.posts.filter((p) => !p.tower).length + '/2';
    case 'stand':
      return (
        'Odbij napad · ' +
        (s.mode === 'frontier' ? 'talas ' + Math.max(s.wave, 1) : Math.max(s.wave, 1) + '/5')
      );
    case 'siege':
      if (s.posts.some((p) => p.tower))
        return 'Zauzmi kule · ' + s.posts.filter((p) => !p.tower).length + '/2';
  }
  return 'Osvoji plavi tabor';
}
export function tick(s: Battle, dt: number) {
  if (!s.started || s.end) return;
  s.now += dt;
  s.boost = Math.max(0, s.boost - dt);
  s.crossing = Math.max(0, s.crossing - dt);
  s.recall = Math.max(0, s.recall - dt);
  for (const f of s.fx) f.age += dt;
  if (s.fx.length) s.fx = s.fx.filter((f) => f.age < f.life);
  const income = s.mode === 'practice' ? 1.85 : 1 + s.posts.filter((p) => p.owner === 1).length * 0.1;
  s.supply = Math.min(limit, s.supply + dt * income);
  morale(s, dt * 2.5);
  for (const p of s.posts) p.support = Math.max(0, p.support - dt);
  schedule(s);
  for (const u of s.units) {
    for (const key of ['swing', 'recoil', 'cool', 'stun'] as const) u[key] = Math.max(0, u[key] - dt);
    if (u.push > 0) {
      const moved = Math.min(u.push, dt * (7 + 8 * u.push));
      u.at -= moved;
      u.push -= moved;
    }
    if (u.cross) {
      const limit = (front(s, u.lane, -1)?.at ?? 100) - spacing;
      u.to = Math.min(u.to, Math.max(1, limit));
      u.cross = Math.max(0, u.cross - dt);
      u.at = u.from + (u.to - u.from) * (1 - u.cross / transit);
      if (!u.cross) {
        u.cool = 0;
        emit(s, 'heal', u.lane, 1, u.at);
        for (const f of s.units)
          if (f.lane === u.lane && f.side === 1 && Math.abs(u.at - f.at) < 12)
            f.life = Math.min(f.max, f.life + 14);
      }
    }
  }
  for (const lane of roads) {
    const fighters = s.units.filter((u) => u.lane === lane && !u.cross);
    const red = fighters.filter((u) => u.side === 1).sort((a, b) => b.at - a.at);
    const blue = fighters.filter((u) => u.side === -1).sort((a, b) => a.at - b.at);
    for (const u of red) progress(s, u, red, blue[0], dt);
    for (const u of blue) progress(s, u, blue, red[0], dt);
  }
  for (const u of s.units)
    if (u.life <= 0) {
      emit(s, 'fall', u.lane, u.side, u.at, 0.6);
      if (u.role === 'vuk') {
        s.recall = 10;
        message(s, 'Vuk se vraća za 10 s');
      }
      if (u.side === -1) {
        s.fallen++;
        morale(s, 8);
      } else morale(s, 5);
    }
  s.units = s.units.filter((u) => u.life > 0);
  for (const lane of roads) laneObjective(s, lane, dt);
  checkpoint(s, dt);
}
