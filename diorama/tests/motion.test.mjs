import { RenderBudget } from '../src/world/resolution.ts';
import { Brook } from '../src/world/brook.ts';
import { Vector3 } from 'three';
import { figure } from '../src/world/figures.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Footwork, Samples, difference, fencing, stepAt } from '../src/world/motion.ts';
import { Trails } from '../src/world/trails.ts';
import { pose } from '../src/world/carve.ts';

function close(a, b, epsilon = 1e-7) {
  assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b);
}
test('fixed-step interpolation gives even camera and body travel without touching simulation state', () => {
  for (const hz of [90, 60])
    for (const fps of [30, 60, 75, 120, 144]) {
      const frames = new Samples(),
        p = { x: 0, y: 0, vx: 144, vy: -45 };
      let k = 0;
      for (let i = 1; i <= fps; i++) {
        const target = (i * hz) / fps;
        while (k < Math.floor(target)) {
          frames.capture(p);
          p.x += p.vx / hz;
          p.y += p.vy / hz;
          k++;
        }
        const before = { ...p };
        frames.fraction = target - k;
        const pos = frames.at(p);
        close(pos.x, (Math.max(0, target - 1) * 144) / hz);
        close(pos.y, (-Math.max(0, target - 1) * 45) / hz);
        assert.deepEqual(p, before);
      }
      p.x += 240;
      assert.equal(frames.at(p).x, p.x, 'teleport');
    }
});
test('support feet stay at a fixed ground coordinate and cross the stride seam continuously', () => {
  for (const run of [0, 0.33, 0.65, 1]) {
    const length = 44 + run * 51,
      support = 0.57 * (1 - run) + 0.309 * run;
    for (let j = 0; j <= 40; j++) {
      const t = (j / 40) * support,
        p = stepAt(t, length, run);
      close(t * length + p.along, (length * support) / 2);
      close(p.lift, 0);
    }
    for (const t of [0, support, 1]) {
      const delta = 0.000001;
      close(
        (stepAt(t + delta, length, run).along - stepAt(t - delta, length, run).along) / (delta * 2),
        -length,
        0.003,
      );
    }
    const peak = stepAt((1 + support) * 0.5, length, run);
    assert(peak.lift >= 5.5);
    close(peak.along, 0);
  }
});
test('turns take the short way and a dodge is one bounding step across refresh rates', () => {
  for (const fps of [30, 60, 120]) {
    const track = new Footwork(),
      actor = { x: 0, z: 0, yaw: Math.PI - 0.02, player: true, pace: 1 };
    track.advance(actor, 0);
    actor.yaw = -Math.PI + 0.04;
    actor.dash = 1;
    for (let j = 1; j < fps * 0.275; j++) {
      actor.z -= 650 / fps;
      track.advance(actor, j / fps);
    }
    assert(Math.abs(difference(track.yaw, actor.yaw)) < 0.002);
    assert(track.lunge > 0.99);
    assert(track.phase < 0.41);
    const before = { ...track };
    track.advance(actor, before.time);
    assert.deepEqual({ ...track }, before);
  }
});
test('the cutting edge crosses centre on the combat tick even on a reverse, heavy or parry riposte', () => {
  for (const contact of [0.117 / 0.34, 0.184 / 0.46, 0.15 / 0.405, 0.61]) {
    for (const beat of [1, 2, 3, 4]) {
      const hit = fencing(contact, contact, beat);
      close(hit.yaw, 0);
      close(hit.power, 1);
      close(hit.trail, 1);
      assert(hit.z > 19);
      for (const u of [0, 1]) {
        const rest = fencing(u, contact, beat);
        close(rest.power, 0);
        close(rest.trail, 0);
        close(rest.shift, 0);
      }
      if (beat !== 4)
        assert.equal(Math.sign(fencing(contact * 0.85, contact, beat).yaw), beat === 2 ? 1 : -1);
    }
  }
});
test('world-space trails fade in game time, keep depth testing and never connect two fighters', () => {
  const trails = new Trails(),
    a = {},
    b = {};
  trails.clear();
  trails.record(a, pose(), 0, 1, true, true);
  trails.record(b, pose(0, 0, 32), 0, 1, true, true);
  trails.finish();
  assert.equal(trails.mesh.visible, false);
  trails.record(a, pose(0, 0, 0, 0.15, 0.16), 1 / 60, 1, true, true);
  trails.finish();
  assert.equal(trails.mesh.visible, true);
  assert.equal(trails.mesh.material.depthTest, true);
  assert.equal(trails.mesh.geometry.drawRange.count, 12);
  trails.clear();
  trails.record(a, pose(), 0.25, 0, true, true);
  trails.finish();
  assert.equal(trails.mesh.visible, false);
});

function mount() {
  const world = {
    time: 0,
    scale: 3,
    groundY() {
      return 0;
    },
    shadow: { add() {} },
    contact() {},
    trails: { record() {} },
    put(label, m) {
      this.poses[label] ??= [];
      this.poses[label].push(m);
    },
  };
  const key = {};
  return (now, o) => {
    world.time = now;
    world.poses = {};
    figure(world, { x: 0, y: 0, z: 0, yaw: 0, key, player: true, coat: 'vuk', ...o });
    for (const matrices of Object.values(world.poses))
      for (const m of matrices) assert.ok(m.elements.every(Number.isFinite));
    const sword = world.poses.weapon0[0];
    return {
      tip: new Vector3(0, 38.4, 4.22).applyMatrix4(sword),
      hand: new Vector3().applyMatrix4(sword),
      feet: world.poses.shoe.map((m) => new Vector3().applyMatrix4(m)),
    };
  };
}
test('actual sword and hand stay together and strike forward on the four combat contacts', () => {
  for (const beat of [1, 2, 3, 4]) {
    const render = mount();
    const span = beat === 3 ? 0.46 : 0.34,
      contact = (beat === 3 ? 0.184 : 0.117) / span;
    let prior, dist;
    for (let i = -6; i <= Math.ceil(60 * span) + 3; i++) {
      const { tip, hand } = render(1 + i / 60, {
        beat,
        contact,
        attack: i < 0 ? 0 : Math.max(0, 1 - i / (60 * span)),
      });
      if (prior) assert.ok(tip.distanceTo(prior) < 33, 'sword snapped between rendered frames');
      dist ??= tip.distanceTo(hand);
      close(tip.distanceTo(hand), dist, 1e-4);
      assert.ok(tip.y >= 4.18);
      prior = tip;
    }
    const hit = render(2, { beat, contact, attack: 1 - contact });
    assert.ok(hit.tip.z > 73 && Math.abs(hit.tip.x) < 11 && hit.tip.y > 23);
  }
});
test('idle soles stay planted, forward and backward runs keep the blade above ground', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI]) {
    const render = mount();
    let start;
    for (let i = 0; i < 120; i++) {
      const z = (Math.max(i - 30, 0) * 166) / 60;
      const { tip, feet } = render(2 + i / 60, { yaw, z, pace: z ? 1 : 0 });
      start ??= feet;
      if (!z) for (let j = 0; j < 2; j++) assert.ok(feet[j].distanceTo(start[j]) < 0.001);
      assert.ok(tip.y >= 4.18);
    }
  }
});
test('arc subdivisions preserve blade radius on fast cuts and reset across pauses', () => {
  const trails = new Trails(),
    key = {};
  for (const [t, yaw] of [
    [0, -0.8],
    [1 / 60, 0.8],
  ])
    trails.record(key, pose(0, 0, 0, yaw, 1.4), t, 1, true, true);
  trails.finish();
  const { geometry } = trails.mesh;
  assert.ok(geometry.drawRange.count >= 48);
  const vertices = geometry.getAttribute('position');
  for (let i = 0; i < geometry.drawRange.count; i++) assert.ok(Number.isFinite(vertices.getX(i)));
  trails.clear();
  trails.record(key, pose(), 0.2, 1, true, true);
  trails.finish();
  assert.equal(trails.mesh.visible, false);
});

test('bridge deck stays straight across a bend and footsteps disturb only open water', () => {
  for (const horizontal of [true, false]) {
    const xz = (x, t) => (horizontal ? [t, x] : [x, t]);
    const info = {
      line: (t) => 0.012 * t * t,
      height: (t) => -8 + 0.019 * t,
      radius: 60,
      seed: 1,
      horizontal,
    };
    const river = new Brook(info);
    river.road(
      [
        [-80, -60],
        [80, 60],
      ].map(([a, b]) => {
        const [x, y] = xz(a, b);
        return { x, y };
      }),
      32,
      true,
    );
    // The road passes through the river centre at (0,0). It crosses a bend,
    // but the deck is rigid and the far edge should still carry an actor.
    const h = river.terrain(() => 8);
    for (const s of [-39, -9, 0, 21, 39]) {
      const height = h(...xz(s, s * 0.75));
      assert.ok(Math.abs(height - (-6 + 0.019 * s * 0.75)) < 0.04);
    }
    for (let x = -48; x <= 48; x += 4) {
      for (let z = -69; z <= 69; z += 1) {
        // A steeper transition would fold over itself at the play camera's
        // elevation, making the same screen pixel pick two ground positions.
        const slope = (h(x, z + 0.25) - h(x, z)) / 0.25;
        assert.ok(slope < Math.tan(0.616), 'unpickable bank at ' + [x, z]);
      }
    }
    let marks = [];
    const v = { groundY: h, time: 1, visible: () => true, dust: { add: (...args) => marks.push(args) } };
    const foot = {};
    const plant = (side, coords, brook = river) => brook.plant(v, foot, side, ...xz(...coords), 1, 1);
    function animate(time) {
      v.time = time;
      marks = [];
      river.animate(v);
      return marks.filter((a) => a[7] > 0.1).length;
    }
    plant(-1, [9, 6.75]);
    assert.equal(animate(1.03), 0);
    plant(1, [130, 0]);
    assert.equal(animate(1.05), 0);
    plant(-1, [info.line(85), 85]);
    plant(-1, [info.line(85), 85]);
    assert.equal(animate(1.09), 1);
    const radius = marks[0][3];
    assert.equal(animate(1.18), 1);
    assert.ok(marks[0][3] > radius);
    plant(1, [info.line(95), 95]);
    assert.equal(animate(1.33), 2);
    assert.equal(animate(2.01), 0);
    const ice = new Brook({ ...info, icy: true });
    plant(1, [info.line(85), 85], ice);
    ice.animate(v);
    assert.equal(marks.length, 0);
  }
});

test('resolution stays steady at 60 and 144 Hz and survives isolated long frames', () => {
  const budget = new RenderBudget();
  close(budget.scale(1920, 1080, 1), 1);
  close(budget.scale(800, 600, 2), 1.5);
  const initial = budget.scale(3840, 2160, 2);
  for (const rate of [60, 144]) {
    for (let i = 0; i < 300; i++) {
      assert.equal(budget.observe(i % 70 === 0 ? 0.2 : 1 / rate, 2706, 1522), false);
    }
  }
  close(budget.scale(3840, 2160, 2), initial);
});

test('slow frames lower the actual Retina and 4K buffer cost within one second', () => {
  for (const [w, h, dpr, soft] of [
    [1920, 1080, 2, false],
    [3840, 2160, 1, false],
    [1920, 1080, 1, true],
  ]) {
    const budget = new RenderBudget(soft);
    const start = budget.scale(w, h, dpr);
    let changes = 0;
    for (let i = 0; i < 360; i++) {
      const before = budget.scale(w, h, dpr);
      if (budget.observe(1 / 35, Math.round(w * before), Math.round(h * before))) {
        changes++;
        assert.ok(budget.scale(w, h, dpr) < before);
      }
      if (i === 34) assert.ok(budget.scale(w, h, dpr) < start);
    }
    assert.ok(changes > 0 && changes < 6);
    const scale = budget.scale(w, h, dpr);
    assert.ok(w * h * scale ** 2 >= (soft ? 270000 : 1050000));
    for (let i = 0; i < 240; i++)
      assert.equal(budget.observe(1 / 60, Math.round(w * scale), Math.round(h * scale)), false);
  }
});
