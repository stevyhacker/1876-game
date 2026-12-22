import { clamp, TAU } from '../../src/math.ts';
import {
  begin,
  contain,
  terrain,
  dist2,
  effect,
  rollSeed,
  spawn,
  type Run,
  type Enemy,
  type Point,
  type Foe,
} from './field.ts';
import { chapters, type Chapter, type Quest } from './chapters.ts';

export type Marker = Point & {
  index: number;
  kind: 'letter' | 'fire' | 'scout' | 'chief' | 'home' | 'cart' | 'flag' | 'seal';
  lit: boolean;
  progress: number;
};
const distance = (a: Point, b: Point) => Math.sqrt(dist2(a, b));
export const lit = (q: Quest, i: number) => Boolean(q.mask & (1 << i));
export function protectedSite(q: Quest) {
  const a = chapters[q.id];
  return a.mission === 'caravan' ? q.escort : a.mission === 'defend' ? a.exit : null;
}
function notify(s: Run, line: string, howLong = 2) {
  const q = s.quest!;
  q.flash = line;
  q.until = s.now + howLong;
}
function squad(
  s: Run,
  origin: Point,
  n: number,
  band: number,
  guard = false,
  assault = false,
  boss = 0,
  ring = 101,
) {
  for (let k = 0; k < n; k++) {
    const chief = !!boss && k === 0;
    const a = k * 2.4 + band * 0.44,
      r = chief ? 0 : ring * (0.65 + rollSeed(s) * 0.76);
    const type: Foe = chief
      ? 'chief'
      : (k + 2) % 5 === 0
        ? 'runner'
        : k % 5 === 1 && s.quest!.id > 0
          ? 'guard'
          : 'line';
    const m = spawn(s, type, { x: origin.x + Math.cos(a) * r, y: origin.y + Math.sin(a) * r });
    m.band = band;
    m.goal = assault && k % 4 !== 2;
    if (guard) m.sentry = { ...origin };
    if (chief) {
      m.max = m.hp = boss;
      m.cooldown = 1.15;
    }
  }
}
function ambush(s: Run, i: number) {
  const q = s.quest!,
    a = chapters[q.id],
    p = a.stops[i];
  q.awake |= 1 << i;
  for (const m of s.enemies) if (m.band === i) m.sentry = undefined;
  const dx = p.x > 0 ? -1 : 1,
    dy = p.y > 0 ? -1 : 1;
  switch (a.mission) {
    case 'letters':
      squad(s, { x: p.x + dx * 235, y: p.y + dy * 151 }, 6, i);
      break;
    case 'fires':
      squad(s, { x: p.x + dx * 244, y: p.y + dy * 104 }, 9, i);
      squad(s, { x: p.x - dx * 139, y: p.y + dy * 186 }, 5, i);
      break;
    case 'scouts':
      squad(s, { x: p.x + dx * 185, y: p.y + dy * 139 }, 4 + i, i);
      break;
    case 'summit':
      if (i === 2) {
        squad(s, p, 11, 2, false, false, 1000);
        q.phase = 1;
        s.events.push('boss');
        notify(s, 'Paša je na visoravni!');
      } else {
        squad(s, p, 9, i, false, false, 410);
        s.events.push('boss');
        notify(s, 'Zapovjednik tabora');
      }
      break;
  }
}
export function startMission(id: number, vow = 0, seed = 187601 + id * 39) {
  const a = chapters[id],
    s = begin('campaign', seed, vow, id);
  switch (a.mission) {
    case 'letters':
      a.stops.forEach((p, i) => squad(s, p, 5 + i * 2, i, true));
      squad(s, a.exit, 8, 3, true);
      break;
    case 'fires':
      a.stops.forEach((p, i) => squad(s, p, 5 + i, i, true));
      break;
    case 'scouts':
      a.stops.forEach((p, i) => squad(s, p, 7 + i, i, true));
      break;
    case 'summit':
      squad(s, { x: -23, y: 238 }, 10, 4);
      break;
    case 'caravan':
      squad(s, { x: -448, y: 180 }, 5, 0, false, true);
      break;
    case 'defend':
      break;
  }
  return s;
}
export function markers(s: Run): Marker[] {
  const q = s.quest!;
  const a = chapters[q.id];
  const pins: Marker[] = [];
  const add = (p: Point, index: number, kind: Marker['kind'], done = false, progress = 0) =>
    pins.push({ x: p.x, y: p.y, index, kind, lit: done, progress });
  if (a.mission === 'defend') add(a.exit, 0, 'flag', false, q.protect / 100);
  else if (a.mission === 'caravan') {
    add(q.escort, 0, 'cart', false, q.protect / 100);
    if (distance(q.escort, a.exit) > 124) add(a.exit, 3, 'home', true);
  } else {
    for (const [i, p] of a.stops.entries()) {
      if (a.mission === 'summit' && i === 2 && q.done < 2) continue;
      if ((a.mission === 'letters' || a.mission === 'scouts') && lit(q, i)) continue;
      const type =
        a.mission === 'letters'
          ? 'letter'
          : a.mission === 'fires'
            ? 'fire'
            : a.mission === 'scouts'
              ? 'scout'
              : 'chief';
      if (type === 'chief' && lit(q, i)) continue;
      const captain =
        type === 'chief' ? s.enemies.find((m) => m.band === i && m.type === 'chief') : undefined;
      add(captain ?? p, i, type, lit(q, i), q.fills[i]);
    }
    if (q.done === a.stops.length && a.mission !== 'fires')
      add(a.exit, 3, 'home', false, q.phase === 3 ? q.fills[2] : 0);
  }
  if (!q.seal) add(a.seal, 4, 'seal');
  return pins;
}
export function current(s: Run) {
  const q = s.quest!;
  const active = markers(s).filter((m) => !m.lit && m.kind !== 'seal');
  const selected = active.find((m) => m.index === q.selected);
  if (selected) return selected;
  return active.sort((a, b) => dist2(a, s.hero) - dist2(b, s.hero))[0];
}
export function goalText(s: Run) {
  const q = s.quest!,
    a = chapters[q.id];
  switch (a.mission) {
    case 'letters':
      return q.done === 3 ? 'Odnesi pisma u kulu' : 'Pokupi pisma · ' + q.done + '/3';
    case 'fires':
      return 'Zapali vatre · ' + q.done + '/3';
    case 'caravan':
      return (
        (distance(s.hero, q.escort) > 192 ? 'Vrati se do karavana' : 'Prati karavan') +
        ' · ' +
        Math.ceil(q.protect) +
        '%'
      );
    case 'scouts':
      return q.done === 3
        ? 'Izvedi četu iz klanca'
        : q.awake !== q.mask
          ? 'Savladaj stražu · ' + q.done + '/3'
          : 'Oslobodi izviđače · ' + q.done + '/3';
    case 'defend':
      return 'Sačuvaj barjak · ' + Math.ceil(q.protect) + '%';
    case 'summit':
      return q.done === 3
        ? 'Podigni barjak'
        : q.done === 2
          ? 'Savladaj pašu'
          : 'Savladaj zapovjednike · ' + q.done + '/2';
  }
}
export function protectHit(s: Run, m: Enemy) {
  const q = s.quest;
  if (!q || q.invulnerable > 0) return;
  const at = protectedSite(q);
  if (!at) return;
  q.protect = Math.max(0, q.protect - (m.type === 'chief' ? 12 : m.type === 'guard' ? 7 : 4));
  q.invulnerable = 0.48;
  effect(s, 'hit', at, 0.43, m.angle, 1.5);
  s.events.push('hit');
  if (q.protect <= 0) s.end = 'lost';
}
function objective(s: Run, index: number, p: Point, name: string) {
  const q = s.quest!;
  q.mask |= 1 << index;
  q.done++;
  q.fills[index] = 1;
  q.selected = -1;
  q.path = [];
  s.events.push('goal');
  notify(s, name, 1.6);
  effect(s, 'flare', p, 0.7, 0, 118);
  s.hp = Math.min(s.spec.health, s.hp + (s.limitedSupplies ? 4 : 9) + (s.vow === 2 ? 12 : 0));
  s.power = Math.min(100, s.power + (s.limitedSupplies ? 8 : 17));
}
// Both players can light beacons and pick up letters. A fallen partner
// cannot progress an objective simply by remaining in its circle.
function approach(s: Run, p: Point, partner?: Run) {
  const first = s.hp > 0 ? distance(s.hero, p) : Infinity;
  return partner && partner.hp > 0 ? Math.min(first, distance(partner.hero, p)) : first;
}
function travel(s: Run, a: Chapter, q: Quest, dt: number, partner?: Run) {
  const wagon = q.escort,
    close = approach(s, wagon, partner) < 192;
  const next = a.stops[q.leg + 1];
  const guards = s.enemies.filter((m) => m.goal && dist2(m, wagon) < 90 ** 2);
  if (next && close && !guards.length) {
    const d = distance(wagon, next),
      v = Math.min(dt * 48, d);
    wagon.x += ((next.x - wagon.x) * v) / (d || 1);
    wagon.y += ((next.y - wagon.y) * v) / (d || 1);
    q.distance += v;
    if (d <= v + 0.001) {
      q.leg++;
      if (q.leg === 1 || q.leg === 3 || q.leg === 5) {
        q.wave++;
        const fork = a.stops[q.leg + 1];
        squad(s, fork, 9 + q.wave * 2, q.wave, false, true);
        squad(
          s,
          { x: wagon.x - 179, y: wagon.y + (q.wave % 2 ? 200 : -200) },
          4 + q.wave,
          q.wave,
          false,
          true,
        );
        s.events.push('wave');
        notify(s, 'Zasjeda · ' + q.wave + '/3');
      }
    }
  } else if (!next && close && !s.enemies.some((m) => m.goal)) s.end = 'won';
  if (guards.length && q.until < s.now) notify(s, 'Raščisti put karavanu!', 1.2);
  if (!next && s.enemies.some((m) => m.goal) && q.until < s.now) notify(s, 'Odbij posljednju zasjedu', 1.5);
}
function hold(s: Run, a: Chapter, q: Quest, dt: number) {
  if (s.enemies.length) return;
  if (q.wave === 4) {
    s.end = 'won';
    return;
  }
  if ((q.cooldown -= dt) > 0) return;
  q.cooldown = 1.75;
  const p = a.stops[q.wave],
    i = q.wave++;
  const boss = q.wave === 4;
  squad(s, p, 11 + i * 4, i, false, true, boss ? 360 : 0, 114);
  if (i > 0) squad(s, a.stops[(i + 2) % 4], 4 + i, i, false, true);
  if (i > 0) {
    q.protect = Math.min(100, q.protect + 8);
    s.hp = Math.min(s.spec.health, s.hp + (s.vow === 2 ? 12 : 4));
  }
  notify(s, ['Sa sjeverozapada!', 'Četa zdesna!', 'Dolaze s juga!', 'Posljednji nalet!'][i]);
  s.events.push(boss ? 'boss' : 'wave');
}
function summit(s: Run, q: Quest, partner?: Run) {
  const a = chapters[q.id];
  if (q.done === 2 && !(q.awake & 4) && approach(s, a.exit, partner) < 390) ambush(s, 2);
  const boss = s.enemies.find((m) => m.type === 'chief' && m.band === 2);
  if (boss && q.phase === 1 && boss.hp < boss.max * 0.54) {
    q.phase = 2;
    notify(s, 'Pojačanje s oba krila!');
    s.events.push('boss');
    for (const side of [-1, 1]) squad(s, { x: boss.x + side * 200, y: boss.y + 135 }, 9, 5);
    s.slide = 1;
  }
  for (let i = 0; i < 3; i++) {
    if (q.awake & (1 << i) && !lit(q, i) && !s.enemies.some((m) => m.band === i && m.type === 'chief')) {
      objective(s, i, a.stops[i], i === 2 ? 'Paša je pao · podigni barjak!' : 'Tabor je osvojen!');
      if (i === 2) {
        q.phase = 3;
        q.fills[2] = 0;
      }
    }
  }
}
// An occupied objective is unsafe to search or light in close combat.
export function contested(s: Run, at: Point) {
  return s.enemies.some((m) => m.hp > 0 && m.stun <= 0 && dist2(at, m) < 103 ** 2);
}
export function missionStep(s: Run, dt: number, partner?: Run, secure = false) {
  const q = s.quest!,
    a = chapters[q.id];
  q.invulnerable = Math.max(0, q.invulnerable - dt);
  if (!q.seal && approach(s, a.seal, partner) < 63) {
    q.seal = true;
    notify(s, 'Pronađen je pečat!');
    effect(s, 'flare', a.seal, 0.7, 0, 140);
    s.events.push('seal');
    s.hp = Math.min(s.spec.health, s.hp + 28);
    s.power = 100;
  }
  if (a.mission === 'caravan') {
    travel(s, a, q, dt, partner);
    return;
  }
  if (a.mission === 'defend') {
    hold(s, a, q, dt);
    return;
  }
  if (q.done === 3) {
    if (a.mission === 'scouts' && s.enemies.some((m) => m.band === 3)) {
      if (approach(s, a.exit, partner) < 128 && s.now >= q.until) notify(s, 'Oslobodi prolaz!', 1.3);
      return;
    }
    if (approach(s, a.exit, partner) < 85) {
      if (a.mission !== 'summit' || (q.fills[2] += dt / 2.7) >= 1) s.end = 'won';
    } else if (a.mission === 'summit') q.fills[2] = Math.max(0, q.fills[2] - dt * 0.25);
    return;
  }
  for (const [i, p] of a.stops.entries()) {
    if (lit(q, i) || (a.mission === 'summit' && i === 2)) continue;
    const d = approach(s, p, partner);
    if (d < 315 && !(q.awake & (1 << i))) ambush(s, i);
    if (secure && (a.mission === 'letters' || a.mission === 'fires') && d < 99 && contested(s, p)) continue;
    if (a.mission === 'letters' && d < 59) {
      objective(s, i, p, 'Pisma · ' + (q.done + 1) + '/3');
      if (q.done === 3) squad(s, a.exit, 8, 3);
    } else if (a.mission === 'fires') {
      q.fills[i] = clamp(q.fills[i] + dt * (d < 99 ? 1 / 4.3 : -0.105));
      if (q.fills[i] === 1) objective(s, i, p, 'Vatra je upaljena!');
    } else if (a.mission === 'scouts' && d < 93 && !s.enemies.some((m) => m.band === i)) {
      objective(s, i, p, 'Izviđač je slobodan!');
      q.team.push({ ...p, face: 1, travel: 0, swing: 0, wait: 0.2 });
      if (q.done === 3) {
        squad(s, a.exit, 18, 3, true);
        notify(s, 'Sa izviđačima oslobodi prolaz!', 2.2);
      }
    }
  }
  if (a.mission === 'summit') summit(s, q, partner);
  if (q.done === 3 && a.mission === 'fires') s.end = 'won';
}
// Freed scouts travel in a staggered formation. The player never loses a
// mission to a companion getting caught behind a rock.
export function scouts(s: Run, dt: number, attack: (m: Enemy, dx: number, dy: number) => void) {
  const q = s.quest!;
  for (const [i, u] of q.team.entries()) {
    u.wait -= dt;
    u.swing = Math.max(0, u.swing - dt);
    const target = s.enemies
      .filter((m) => m.hp > 0 && dist2(m, u) < 96 ** 2)
      .sort((a, b) => dist2(a, u) - dist2(b, u))[0];
    if (target && u.wait <= 0) {
      const dx = target.x - u.x,
        dy = target.y - u.y;
      u.face = Math.sign(dx) || 1;
      u.swing = 0.32;
      u.wait = 0.85;
      attack(target, dx, dy);
    }
    const t = (i * TAU) / 3 + 0.35,
      x = s.hero.x + Math.cos(t) * 59,
      y = s.hero.y + Math.sin(t) * 59;
    const d = Math.hypot(x - u.x, y - u.y) || 1;
    const k = Math.min(1, dt * Math.min(5, (172 + d * 0.55) / d));
    if (!u.swing && Math.abs(x - u.x) > 7) u.face = Math.sign(x - u.x);
    u.travel += k * d;
    u.x += (x - u.x) * k;
    u.y += (y - u.y) * k;
    const body = { x: u.x, y: u.y, r: 11 };
    contain(body, terrain(s));
    u.x = body.x;
    u.y = body.y;
  }
}
