import assert from 'node:assert/strict';
import { chapters, books, captions } from '../junak/catalog.ts';
import { deploy, step, resolve, resumable, choice, newRoster, validRoster, quantum } from '../junak/party.ts';
import {
  armAttack,
  classes,
  choosePath,
  evolve,
  projectiles,
  special,
  type Party,
  type Raider,
  type Arm,
} from '../junak/arms.ts';
import { current } from '../../v5/src/mission.ts';
import { Camera } from '../../v5/src/camera.ts';
import { Basin, scenery } from '../../v5/src/basin.ts';
import { terrain, dist2, spawn } from '../../v5/src/field.ts';
import { route, send } from '../../v5/src/navigation.ts';
import { withinPar } from '../../shared/clock.ts';
import { damage } from '../../v5/src/run.ts';
import type { Gift } from '../../v5/src/abilities.ts';
declare const __DEMO__: boolean;
const still = { x: 0, y: 0, call: true };
const wanted: Gift[] = ['circle', 'thunder', 'hawk', 'tempo', 'force', 'heart', 'reach', 'cheer', 'trail'];
const types = new Set<string>();
export function pickNext(s: Party, path = 1) {
  for (let n = 0; n < 2 && choosePath(s); n++) assert.ok(evolve(s, path === 1 ? 1 : 2));
  if (s.draft.length) assert.ok(choice(s, wanted.find((k) => s.draft.includes(k)) ?? s.draft[0]));
}
export function run(s: Party, seal = true, path = 1) {
  const q = s.quest!,
    map = chapters[q.id];
  let lowest = s.hp;
  for (let frame = 0; frame < quantum ** -1 * 143 && !s.end; frame++) {
    pickNext(s, path);
    if (!(frame % 37)) {
      const goal = seal && !q.seal ? map.seal : current(s);
      if (goal && dist2(goal, s.hero) > 40 ** 2) send(s, goal);
      for (const m of s.enemies as Raider[]) if (m.role) types.add(m.role);
    }
    const b = s.ally;
    const follow =
      b && dist2(b.hero, s.hero) > 52 ** 2
        ? { x: s.hero.x - b.hero.x, y: s.hero.y - b.hero.y, call: true }
        : still;
    const defend = s.elite && map.mission === 'defend';
    const orbit = defend
      ? {
          x: map.exit.x + Math.cos(s.now * 1.9) * 71 - s.hero.x,
          y: map.exit.y + Math.sin(s.now * 1.9) * 71 - s.hero.y,
          call: true,
          dash: s.hit > 0.23,
        }
      : still;
    step(s, orbit, follow);
    s.events.length = 0;
    lowest = Math.min(lowest, s.hp);
    if (frame === 325) assert.ok(resumable(JSON.parse(JSON.stringify(s))));
  }
  return { s, lowest };
}
// The scenery layer, camera and mouse pointer must agree under a pan, zoom,
// camera shake and co-op framing. Sample in screen space, including the edges.
for (const [w, h] of [
  [960, 590],
  [1280, 800],
  [1920, 1080],
  [3440, 1440],
  [3840, 2160],
]) {
  const cam = new Camera(w, h);
  for (const scale of [0.79, 1, 1.25])
    for (const duo of [false, true]) {
      Object.assign(cam, {
        x: duo ? -439 : 471,
        y: duo ? 301 : -190,
        focus: h * (duo ? 0.529 : 0.556),
        depth: h * 1.42,
        shakeX: 2.43,
        shakeY: -1.36,
        scale: Math.min(w / 874, h / 546) * scale,
      });
      for (let i = 0; i <= 10; i++)
        for (let j = 0; j <= 8; j++) {
          const px = (w * i) / 10,
            py = (h * j) / 8;
          const world = cam.pick(px, py);
          const q = cam.locate(world);
          assert.ok(Math.hypot(q.x - px, q.y - py) < 1e-6);
        }
    }
}
{
  const noop = () => {};
  const ctx = {
    globalAlpha: 1,
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
  };
  const b = Object.assign(Object.create(Basin.prototype), {
    w: 960,
    h: 590,
    c: ctx,
    locate: () => ({ x: 300, y: 240, s: 1 }),
  });
  const pine = { x: 345, y: 234, r: 21, kind: 'pine' } as const;
  const behind = { x: 381, y: 154 },
    clear = { x: 443, y: 83 },
    front = { x: 342, y: 262 };
  for (const [one, two, fade] of [
    [clear, behind, true],
    [behind, front, true],
    [front, clear, false],
    [clear, undefined, false],
  ] as const) {
    ctx.globalAlpha = 1;
    scenery(b, pine, 6, one, two);
    assert.equal(ctx.globalAlpha, fade ? 0.42 : 1);
  }
}
console.log('Floor projection and co-op visibility passed.');
const n = __DEMO__ ? 3 : 24;
assert.equal(chapters.length, n);
assert.equal(captions.length, n);
assert.equal(books.length, __DEMO__ ? 1 : 4);
assert.equal(new Set(chapters.map((c) => JSON.stringify(c.stops))).size, n);
const l = newRoster();
assert.ok(validRoster(l));
assert.throws(() => deploy(l, 'campaign', 1));
assert.throws(() => deploy(l, 'campaign', 0, true));
if (__DEMO__) for (const m of ['story', 'daily', 'endless'] as const) assert.throws(() => deploy(l, m));
const failed: string[] = [];
for (const [i, c] of chapters.entries()) {
  for (const p of [...c.stops, c.exit, c.seal, c.start]) {
    const way = route(c.start, p, c.rocks);
    assert.ok(way.length && dist2(p, way.at(-1)!) < 12 ** 2, c.place + ' ' + JSON.stringify(p));
  }
  let wins = 0,
    report = [];
  for (const w of [0, 1, 2] as Arm[]) {
    l.weapon = w;
    const { s, lowest } = run(deploy(l, 'campaign', i), true, w === 1 ? 2 : 1);
    if (!s.end)
      report.push(
        'TIMEOUT' + s.quest?.done + ' ' + s.enemies.length + ' ' + s.quest?.mask + ' ' + s.quest?.wave,
      );
    const good = s.end === 'won' && s.quest!.seal && withinPar(s.now, c.par);
    if (good) {
      wins++;
      if (wins === 1) {
        resolve(l, s);
        assert.ok(validRoster(l));
        assert.equal(l.stars[i], 3);
        assert.equal(resolve(l, s).length, 0);
      }
    }
    report.push((good ? '+' : s.end === 'won' ? '~' : '-') + s.now.toFixed(1) + 's ' + lowest + 'hp');
  }
  console.log(i, c.place, 'par ' + c.par, report.join(' | '));
  if (!wins) {
    failed.push(c.place);
    l.stars[i] = 1;
  }
}
console.log('New variants', Array.from(types));
assert.deepEqual(failed, []);
assert.equal(l.clears, n);
assert.throws(() => deploy(l, 'campaign', n));
if (!__DEMO__) for (const k of Object.keys(classes)) assert.ok(types.has(k), k);

const pair = newRoster();
pair.joined = true;
const coFailed = [];
for (let i = 0; i < n; i++) {
  let best = 0;
  for (const weapon of [1, 0, 2] as Arm[]) {
    pair.reserve = weapon;
    pair.weapon = weapon === 2 ? 0 : 2;
    const { s } = run(deploy(pair, 'campaign', i));
    if (s.end === 'won' && s.quest!.seal && withinPar(s.now, chapters[i].par)) {
      const badges = resolve(pair, s);
      assert.ok(badges.includes('ALLIES'));
      best = 1;
      break;
    }
  }
  if (!best) {
    coFailed.push(i);
    pair.stars[i] = 1;
  }
}
assert.deepEqual(coFailed, []);
assert.equal(pair.coWins, n);
console.log('Two-player campaign cleared, including secret seals and par times.');
{
  // A downed courier cannot take a letter. The active partner can, and
  // standing next to the courier long enough restores control.
  const s = deploy(pair, 'campaign', 0);
  const p = s.ally!;
  s.hp = 0;
  Object.assign(s.hero, chapters[0].stops[0]);
  p.hero.x = s.hero.x + 204;
  p.hero.y = s.hero.y + 12;
  s.enemies = [];
  step(s, still, still);
  assert.equal(s.quest!.done, 0);
  Object.assign(p.hero, s.hero);
  step(s, still, still);
  assert.equal(s.quest!.done, 1);
  assert.equal(s.hp, 0);
  assert.ok(resumable(JSON.parse(JSON.stringify(s))));
  s.enemies = [];
  for (let k = 0; k < 181; k++) step(s, still, still);
  assert.ok(s.hp > 0);
  assert.equal(p.revives, 1);
  p.hp = s.hp = 0;
  step(s, still, still);
  assert.equal(s.end, 'lost');
}
{
  // A continuation of a co-op mission must match uninterrupted simulation.
  let s = deploy(pair, 'campaign', 2);
  const tick = (u: Party, i: number) => {
    if (!u.end) pickNext(u);
    step(
      u,
      { x: Math.sin(i * 0.004), y: Math.cos(i * 0.005), dash: i % 188 === 0 },
      { x: -0.36, y: -0.21, call: true },
    );
    u.events.length = 0;
  };
  for (let i = 0; i < 420; i++) tick(s, i);
  const clone = JSON.parse(JSON.stringify(s));
  assert.ok(resumable(clone));
  for (let i = 420; i < 800; i++) {
    tick(s, i);
    tick(clone, i);
  }
  assert.equal(JSON.stringify(clone), JSON.stringify(s));
  assert.notEqual(s.ally!.hero.x, s.hero.x);
}
{
  // Blocked and unobstructed shots, the shield's unprotected side, enemy telegraph.
  const s = deploy(l, 'campaign', 0);
  s.enemies = [];
  s.weapon = 2;
  s.path = 2;
  s.reload = 0;
  const rock = terrain(s).find((e) => e.kind === 'rock' && Math.abs(e.x) < 530)!;
  s.hero.x = rock.x - 83;
  s.hero.y = rock.y;
  const victim: Raider = spawn(s, 'guard', { x: rock.x + 83, y: rock.y });
  armAttack(s, s, { x: 0, y: 0, look: 0 }, quantum);
  for (let i = 0; i < 42; i++) projectiles(s, quantum);
  assert.equal(victim.max, victim.hp);
  s.hero.x = victim.x - 47;
  s.reload = 0;
  armAttack(s, s, { x: 0, y: 0, look: 0 }, quantum);
  for (let i = 0; i < 27; i++) projectiles(s, quantum);
  assert.ok(victim.hp < victim.max);
  victim.hp = 100;
  victim.brace = Math.PI;
  damage(s, victim, 12, 0, 0);
  const blocked = 100 - victim.hp;
  victim.hp = 100;
  damage(s, victim, 12, Math.PI, 0);
  assert.ok(100 - victim.hp > blocked * 2);
  victim.role = 'marksman';
  victim.sentry = undefined;
  victim.stun = 0;
  victim.skill = 0;
  s.hero.x -= 148;
  s.rounds = [];
  special(s, quantum);
  assert.ok(victim.prepare);
  assert.equal(s.rounds.length, 0);
  for (let i = 0; i < 98; i++) special(s, quantum);
  assert.ok(s.rounds.some((r) => r.tag === 'enemy'));
}
console.log(
  'Revive, simultaneous KO, secondary objectives, save equivalence, cover, facing and telegraphs passed.',
);

if (!__DEMO__) {
  // Heroic runs with loadouts earned in the normal campaign.
  const elite = { ...l, gear: [1, 5, 10], talents: [2, 3, 3, 2, 3, 2, 3, 2, 2] };
  assert.ok(validRoster(elite));
  let won = 0;
  for (const i of chapters.keys()) {
    const oldWon = won;
    for (const w of [0, 2, 1] as Arm[]) {
      elite.weapon = w;
      const { s } = run(deploy(elite, 'campaign', i, true), false);
      if (s.end === 'won') {
        resolve(elite, s);
        won++;
        break;
      }
    }
    if (oldWon === won) console.log('missing', i, chapters[i].place);
  }
  console.log('Heroic cleared with unlocked equipment', won, n);
  assert.equal(won, n);
  for (const mode of ['story', 'endless', 'daily'] as const) {
    const s = deploy(elite, mode);
    for (let j = 0; j < 195 * 60 && !s.end; j++) {
      pickNext(s);
      step(
        s,
        { x: Math.sin(j / 84) * 0.62, y: Math.cos(j / 84) * 0.56, dash: j % 154 === 0, call: true },
        still,
        1 / 60,
      );
      s.events.length = 0;
      assert.ok(s.enemies.length < 355);
    }
    assert.ok(s.kills > 50);
    assert.ok(s.now > 12);
    if (mode === 'story') assert.equal(s.end, 'won');
    if (mode === 'endless') assert.notEqual(s.end, 'won');
    console.log('Survival', mode, Math.round(s.now), s.kills, s.end);
  }
}
