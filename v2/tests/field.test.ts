import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fields, nearest, distance, pt, schedule, nextWave } from '../src/field.ts';
import { Atlas } from '../src/map.ts';
import { blank, Chronicle, readSave, saveKey } from '../src/records.ts';

test('All four battlefields have one flag, unobstructed roads and 26 valid campaign waves', () => {
  assert.deepEqual(
    fields.map((f) => f.name),
    ['Grahovo', 'Bišina', 'Vrbica', 'Vučji do'],
  );
  assert.equal(fields.flatMap((f) => f.waves).length, 26);
  for (const [stage, f] of fields.entries()) {
    for (const road of f.roads) {
      assert.ok(road.length > 1050);
      assert.deepEqual(road.at(road.length), f.roads[0].at(f.roads[0].length));
      for (let d = 0; d < road.length; d += 4) {
        const next = road.at(d + 4);
        assert.ok(distance(road.at(d), next) <= 4.001);
        assert.ok(distance(next, road.closest(next)) < 0.001);
      }
    }
    for (const point of f.sites) {
      assert.ok(distance(nearest(f.roads, point), point) > 61);
      assert.ok(f.sites.every((other) => point === other || distance(point, other) > 120));
    }
    for (let n = 0; n < f.waves.length + 24; n++) {
      const queue = schedule(nextWave(stage, n));
      assert.ok(queue.length >= 7);
      for (let j = 0; j < queue.length; j++) {
        assert.ok(f.roads[queue[j].road]);
        assert.ok(queue[j].time >= (queue[j - 1]?.time ?? 0));
        if (n < f.waves.length && queue[j].kind === 'chief') {
          assert.equal(stage, 3);
          assert.equal(n, 7);
        }
      }
    }
  }
  assert.equal(schedule(fields[3].waves.at(-1)!).filter((e) => e.kind === 'chief').length, 1);
});

test('Projection reverses exactly, including portrait, cutouts and tablet layouts', () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [932, 430],
    [834, 1194],
    [1024, 768],
    [1366, 768],
  ]) {
    const a = new Atlas(w, h, { top: 65, bottom: 90, left: w > h ? 28 : 0, right: 0 });
    for (const f of fields) {
      for (const v of [...f.sites, f.start, ...f.roads.map((r) => r.at(496))]) {
        const screen = a.screen(v);
        assert.ok(screen.x > 0 && screen.y > 0 && screen.x < w && screen.y < h);
        assert.ok(distance(a.world(screen), v) < 1e-8);
      }
    }
    assert.equal(a.portrait, w < h);
    assert.equal(a.screen(pt(0, 0)).x, a.left);
    assert.ok(a.touch >= 42);
  }
});

test('Old, invalid and overspent saves cannot create extra upgrades', () => {
  for (const raw of [null, '{', '0', 'null', '{"lines":true}']) assert.deepEqual(readSave(raw).perks, blank());
  const sample = readSave(
    JSON.stringify({
      lines: [
        { stars: 6, score: -12 },
        { stars: 2, bestWave: 3.2 },
      ],
      perks: { hearts: 8, time: 8, coins: 8, stone: -4 },
    }),
  );
  assert.deepEqual(sample.perks, { coins: 3, stone: 0, hearts: 2, time: 0 });
  assert.equal(sample.lines[0].score, 0);
  assert.equal(sample.lines[1].bestWave, 0);
  assert.equal(sample.lines.length, 4);
});
test('Campaign and endless records are independent, saved and reassignable', () => {
  const store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  });
  try {
    const book = new Chronicle();
    assert.equal(book.next, 0);
    assert.equal(book.grant('coins'), false);
    book.record(0, 3, 8212, false, 5);
    book.record(0, 1, 123, false, 5);
    book.record(0, 0, 700000, true, 17);
    for (let i = 0; i < 3; i++) assert.ok(book.grant('stone'));
    assert.equal(book.grant('stone'), false);
    assert.deepEqual([...store.keys()], [saveKey]);
    const copy = new Chronicle();
    assert.equal(copy.available, 0);
    assert.deepEqual(copy.data.lines[0], { stars: 3, score: 8212, bestWave: 17 });
    assert.equal(copy.next, 1);
    copy.reset();
    assert.equal(copy.available, 3);
    for (let i = 1; i < 4; i++) copy.record(i, 2, 10, false, 3);
    assert.ok(new Chronicle().cleared);
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
test('No storage permission still allows progress during play', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw Error('denied');
    },
  });
  try {
    const book = new Chronicle();
    book.record(0, 2, 7113, false, 5);
    assert.equal(book.next, 1);
    assert.equal(book.grant('time'), true);
    assert.equal(book.persistent, false);
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('The share card and canonical page belong to the separate V2 deployment', () => {
  const base = 'https://odbrana-1876.stevyhacker.workers.dev/';
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const png = readFileSync(new URL('../public/odbrana.png', import.meta.url));
  assert.match(html, /lang="cnr-Latn"/);
  assert.ok(html.includes('rel="canonical" href="' + base + '"'));
  for (const tag of ['og:image', 'twitter:image'])
    assert.ok(html.includes(tag + '" content="' + base + 'odbrana.png"'));
  assert.ok(!html.includes('vucji-do-1876.stevyhacker.'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.ok(png.length < 300 * 1024);
});
