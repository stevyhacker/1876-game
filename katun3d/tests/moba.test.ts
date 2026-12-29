import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, MeshBasicMaterial } from 'three';
import { board, type Season } from '../../v6/src/year.ts';
import { safe, start } from '../../pc/katun/estate.ts';
import { familyWork, proceeds, workSite, workTogether } from '../src/moba.ts';
import { animal } from '../src/flock.ts';

Object.assign(globalThis, { __DEMO__: false });

test('each seasonal choice in all three valleys gathers the displayed supplies and bonds once per save', () => {
  for (const region of [0, 1, 2])
    for (const season of [0, 1, 2, 3] as Season[])
      for (const choice of [0, 1]) {
        const s = start(region);
        s.season = season;
        const offer = familyWork(s)!;
        assert.ok(offer && !offer.done);
        const task = offer.tasks[choice];
        const i = workSite(s, task);
        assert.ok(i >= 0, task.kind);
        const previous = { ...s.stock };
        const expected = { ...previous };
        for (const [key, n] of Object.entries(proceeds(task))) expected[key as keyof typeof expected] += n;
        const result = workTogether(s, i)!;
        assert.equal(result.bond, offer.bond + 1);
        assert.equal(result.member.id, offer.member.id);
        assert.ok(board(s)[i]!.wait > 0);
        assert.deepEqual(s.stock, expected);
        assert.equal(s.events.length, 1);
        const event = s.events[0];
        assert.equal(event.value, expected[event.good] - previous[event.good]);
        const saved = JSON.parse(JSON.stringify(s));
        assert.ok(safe(saved));
        assert.equal(familyWork(saved)?.done, task);
        assert.equal(workTogether(saved, workSite(saved, offer.tasks[1 - choice])), undefined);
        assert.deepEqual(saved.stock, expected);
        saved.year++;
        assert.ok(!familyWork(saved)?.done);
      }
});

test('exhausted sites, invalid actions, solo farms, travellers and creative mode never award phantom work', () => {
  const s = start();
  const { member, tasks } = familyWork(s)!;
  const i = workSite(s, tasks[0]);
  board(s)[i]!.wait = 1;
  const before = structuredClone(s);
  for (const bad of [i, i + 0.1, -1, 500]) assert.equal(workTogether(s, bad), undefined);
  assert.deepEqual(s, before);
  assert.equal(familyWork(start(0, true)), undefined);
  s.trip = { member: member.id } as NonNullable<typeof s.trip>;
  assert.notEqual(familyWork(s)?.member.id, member.id);
  s.kin = [member, s.kin.find((p) => p.id === s.leader)!];
  assert.equal(familyWork(s), undefined);
  s.trip = null;
  s.kin = s.kin.slice(1);
  assert.equal(familyWork(s), undefined);
});

test('the experience award only applies when crossing the maximum bond once', () => {
  const s = start();
  const { member } = familyWork(s)!;
  s.kin = [member, s.kin.find((p) => p.id === s.leader)!];
  s.ties[member.id] = 4;
  const prior = member.years;
  for (const season of [0, 1] as Season[]) {
    s.season = season;
    const task = familyWork(s)!.tasks[0];
    assert.equal(workTogether(s, workSite(s, task))?.bond, 5);
    assert.equal(member.years, prior + 6);
  }
});

test('an approaching shepherd turns the head and perks ears without moving hooves or snapping at the seam', () => {
  for (const dog of [false, true]) {
    const m = animal(new Group(), new MeshBasicMaterial(), dog, 3, false, 0xbc3027);
    const head = m.root.children[0].children[0];
    const before = head.rotation.y;
    const hoof = m.root.children.at(-1)!.position.clone();
    for (let i = 0; i < 60; i++) {
      m.attend({ x: 1.5, z: 0 }, 1 / 60);
      m.pose(0, 0, 0);
    }
    assert.ok(head.rotation.y > 0.8);
    assert.ok(head.children[0].rotation.z !== 0);
    assert.deepEqual(m.root.children.at(-1)!.position, hoof);
    const look = head.rotation.y;
    m.attend({ x: -0.01, z: -2 }, 1 / 60);
    m.pose(0, 0, 0);
    assert.ok(Math.abs(head.rotation.y - look) < 0.15);
    for (let i = 0; i < 100; i++) m.attend(null, 1 / 60);
    m.pose(0, 0, 0);
    assert.ok(Math.abs(head.rotation.y - before) < 0.001);
  }
});
