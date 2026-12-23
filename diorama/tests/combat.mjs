import assert from 'node:assert/strict';
import { newRoster, deploy, step, choice, resumable, quantum } from '../../pc/junak/party.ts';
import { choosePath, evolve, projectiles } from '../../pc/junak/arms.ts';
import { deflect, resumeDuel, validDuel, limit, parriedAt } from '../../pc/junak/duel.ts';
import { chapters } from '../../pc/junak/catalog.ts';
import { current } from '../../v5/src/mission.ts';
import { dist2, spawn } from '../../v5/src/field.ts';
import { send } from '../src/junak/orders.ts';
import { withinPar } from '../../shared/clock.ts';

const still = { x: 0, y: 0 };
const tick = (s, input = {}, other = still) => {
  step(s, { ...still, ...input }, other);
  s.events.length = 0;
};
const wait = (s, n) => {
  for (let i = 0; i < n; i++) tick(s);
};
function scene(weapon = 0, joined = false) {
  const book = newRoster();
  book.joined = joined;
  book.weapon = weapon;
  const s = deploy(book, 'campaign');
  s.grace = 0;
  s.enemies = [];
  return s;
}
function practiceTarget(s, dist = 41) {
  const m = spawn(s, 'line', { x: s.hero.x + dist, y: s.hero.y });
  m.cooldown = m.stun = 60;
  m.hp = m.max = 900;
  s.assigned = s.serial;
  return m;
}
function swing(s, n, at) {
  const m = practiceTarget(s);
  for (let k = 0; k < n; k++) tick(s, at.includes(k) ? { action: 'cut', look: 0 } : still);
  return m;
}
{
  const s = scene(),
    m = practiceTarget(s);
  s.rank.hawk = s.rank.circle = s.rank.thunder = 2;
  wait(s, 145);
  assert.equal(m.hp, m.max, 'No autonomous hits from gifts or a nearby blade');
  tick(s, { action: 'cut', look: Math.PI });
  wait(s, 43);
  assert.equal(m.hp, m.max, 'A deliberate miss must not trigger a companion');
  tick(s, { action: 'weapon', look: Math.PI });
  wait(s, 54);
  assert.equal(m.hp, m.max, 'Sweeping empty air must not trigger a companion');
  tick(s, { action: 'cut', look: 0 });
  assert.equal(m.hp, m.max, 'Contact is delayed until the blade lands');
  wait(s, 14);
  assert.ok(m.hp < m.max - 30, 'The blade and the companion both hit');
  assert.equal(s.duel.attacks, 3);
}
{
  const regular = scene(),
    early = scene();
  const a = swing(regular, 118, [0, 44, 88]),
    b = swing(early, 118, [0, 32, 64]);
  assert.equal(regular.duel.finishers, 1);
  assert.equal(early.duel.finishers, 0);
  assert.ok(regular.duel.stamina > early.duel.stamina && a.hp < b.hp);
  assert.equal(choosePath(regular), null);
  regular.kills = early.kills = 12;
  assert.equal(choosePath(early), null);
  assert.equal(choosePath(regular), regular);
  assert.equal(evolve(regular, 2), true);
  assert.equal(choosePath(regular), null);
}
{
  for (const [look, wind, good] of [
    [0, 0.115, true],
    [Math.PI, 0.115, false],
    [0, 0.32, false],
  ]) {
    const s = scene(),
      m = practiceTarget(s);
    m.wind = wind;
    m.angle = Math.PI;
    m.stun = 0;
    const health = s.hp;
    tick(s, { action: 'guard', look });
    wait(s, Math.ceil(wind / quantum) + 1);
    assert.equal(s.hp === health, good);
    assert.equal(s.duel.parries, Number(good));
    assert.equal(Number.isFinite(parriedAt(m)), good, 'only a stopped blade should recoil');
    if (good) assert.ok(s.now - parriedAt(m) <= quantum * 3);
    if (good) {
      assert.ok(s.duel.counter > 0 && m.stun > 0);
      tick(s, { action: 'cut' });
      wait(s, 15);
      assert.equal(s.duel.counters, 1);
      assert.ok(m.hp <= m.max - 90);
    }
  }
  const s = scene();
  tick(s, { action: 'guard', look: Math.PI });
  s.rounds.push({
    x: s.hero.x - 21,
    y: s.hero.y,
    vx: 401,
    vy: 0,
    left: 1,
    caster: 0,
    power: 32,
    pierce: 1,
    skip: [],
    tag: 'enemy',
  });
  projectiles(s, quantum, deflect);
  assert.equal(s.duel.parries, 1, 'Front-facing bullet deflection');
  assert.equal(s.rounds.length, 0);
}
{
  const s = scene(2);
  s.duel.stamina = 1;
  tick(s, { action: 'weapon' });
  assert.equal(s.duel.attacks, 0);
  assert.ok(s.duel.tired > 0);
  wait(s, 116);
  tick(s, { action: 'weapon', look: 0 });
  wait(s, 25);
  assert.equal(s.shots, 1);
  tick(s, { action: 'weapon', look: 0 });
  wait(s, 200);
  assert.equal(s.shots, 1, 'Reload must not store a second shot indefinitely');
  const saved = JSON.parse(JSON.stringify(s));
  assert.ok(resumable(saved));
  assert.ok(
    !validDuel({ ...saved.duel, beats: 3 }) && !validDuel(null) && !validDuel({ ...saved.duel, stamina: -2 }),
  );
  delete saved.duel;
  assert.ok(resumable(saved));
  resumeDuel(saved);
  assert.ok(saved.duel && saved.duel.stamina === 100);
  assert.equal(saved.shots, 1);
}
{
  const s = scene(1, true);
  tick(s, { action: 'cut' });
  wait(s, 20);
  assert.equal(s.duel.attacks, 1);
  assert.equal(s.ally.duel.attacks, 0);
  s.kills = 15;
  s.ally.duel.counters = 1;
  assert.equal(choosePath(s), s.ally);
  assert.equal(evolve(s, 1), true);
  assert.equal(s.path, 0);
  assert.ok(!choosePath(s));
  for (let k = 0; k < 4; k++) {
    s.drops.push({ x: s.hero.x, y: s.hero.y, kind: 'star', drawn: true, value: 65, life: 5 });
    tick(s);
    if (s.draft.length) choice(s, s.draft[0]);
  }
  assert.equal(s.level - 1, 2);
  assert.equal(s.ally.level, s.level);
  assert.equal(limit(s), 2);
}
console.log('Duel mechanics, input, saves, timing, co-op and gift caps passed.');
if (!process.argv.includes('--short')) {
  const total = chapters.length;
  assert.equal(total, __DEMO__ ? 3 : 24);
  function replay(id, style, mod = 'solo', w = 0, branch = 1) {
    const advanced = style === 'fight',
      mash = style === 'tap';
    function steer(s, p, k) {
      const d = p.duel;
      const a = { x: 0, y: 0 };
      const targets = s.enemies
        .filter((e) => !e.sentry && e.hp > 0)
        .sort((a, b) => dist2(a, p.hero) - dist2(b, p.hero));
      const near = targets[0];
      if (!p.hp || !near) return a;
      const next = dist2(near, p.hero) ** 0.5;
      const focus = targets.find(
        (m) =>
          (m.wind > 0 && m.wind < 0.13 && dist2(m, p.hero) < 56 ** 2) ||
          (m.charge > 0 && dist2(m, p.hero) < 77 ** 2),
      );
      if (k % 30 === 0 && mash) a.action = 'cut';
      if (style === 'heavy' && k % 17 === 0) a.action = 'weapon';
      if (advanced && k % 6 === 0) {
        a.call =
          p.power >= 100 &&
          next < 168 &&
          (targets.length >= 5 || p.hp < 45 || targets.some((e) => e.type === 'chief'));
        if (!d.cooldown || d.cooldown < 0.028 || (focus && d.surge > 0)) {
          if (d.counter) a.action = 'cut';
          else if (focus && !d.guardWait && d.stamina > 13) a.action = 'guard';
          else if (advanced && next < 90 && d.link > 0.223 && d.link < 0.534 && d.stamina > 11)
            a.action = 'cut';
          else if (advanced && d.link >= 0.534 && next < 100) return a;
          else if (p.reload < 0.03 && next < [133, 229, 394][p.weapon] && d.stamina > 24 && d.beats !== 2)
            a.action = 'weapon';
          else if (next < 104 && d.stamina > 12) a.action = 'cut';
        }
      }
      if (advanced && k % 6 === 0) {
        for (const h of [...s.danger, ...s.powder])
          if ((h.life ?? h.left) < 0.33 && dist2(p.hero, h) < (h.r ?? 90) ** 2) {
            const angle = Math.atan2(p.hero.y - h.y, p.hero.x - h.x);
            a.x = Math.cos(angle);
            a.y = Math.sin(angle);
            if (!p.nextDash) a.dash = true;
          }
      }
      return a;
    }

    const book = newRoster();
    book.stars.fill(3);
    book.weapon = Number(w);
    if (mod === 'elite' || mod === 'kit') {
      book.talents = [3, 3, 3, 2, 3, 3, 3, 3, 1];
    }
    book.joined = mod === 'coop';
    const c = chapters[id],
      s = deploy(book, 'campaign', id, mod === 'elite');
    const q = s.quest;
    let choices = 0;
    assert.equal(
      Object.values(s.rank).reduce((a, b) => a + b, 0),
      1,
      'Unexpected chapter boons',
    );
    for (let k = 0; k < 90 * 185 && !s.end; k++) {
      while (choosePath(s)) evolve(s, Number(branch));
      if (s.draft.length)
        choices += Number(
          choice(
            s,
            ['force', 'heart', 'thunder', 'circle', 'hawk', 'tempo', 'wind'].find((g) =>
              s.draft.includes(g),
            ) ?? s.draft[0],
          ),
        );
      if (k % 34 === 0) {
        const g = advanced && !q.seal ? c.seal : current(s);
        if (g && dist2(g, s.hero) > 35 ** 2) send(s, g);
      }
      const a = steer(s, s, k);
      const p = s.ally;
      const b = p ? steer(s, p, k) : { x: 0, y: 0 };
      if (p && dist2(s.hero, p.hero) > 46 ** 2) {
        b.x = s.hero.x - p.hero.x;
        b.y = s.hero.y - p.hero.y;
      }
      step(s, a, b);
      s.events.length = 0;
    }

    assert.ok(choices <= 2);
    return s.end === 'won' && (!advanced || (q.seal && withinPar(s.now, c.par)));
  }
  for (const style of ['idle', 'tap', 'heavy', 'fight', 'coop', 'elite']) {
    if (__DEMO__ && style === 'elite') continue;
    const wins = [];
    for (const id of chapters.keys()) {
      const ok =
        style === 'coop'
          ? replay(id, 'fight', 'coop')
          : style === 'elite'
            ? [0, 1, 2].some((w) => [1, 2].some((branch) => replay(id, 'fight', 'elite', w, branch)))
            : replay(id, style);
      if (ok) wins.push(id);
    }
    console.log(style, wins.length + '/' + total);
    if (style === 'idle') assert.equal(wins.length, 0);
    else if (['tap', 'heavy'].includes(style)) {
      if (!__DEMO__) assert.ok(wins.length <= total / 3);
    } else
      assert.equal(
        wins.length,
        total,
        'Missing ' + style + ' wins on ' + [...chapters.keys()].filter((i) => !wins.includes(i)),
      );
  }
}
