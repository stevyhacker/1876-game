import assert from 'node:assert/strict';
import { board, find, has, siteAt, goals, wild, type Kind } from '../../v6/src/year.ts';
import {
  mate,
  age,
  chief,
  trade,
  register,
  shear,
  make,
  field,
  tend,
  plant,
  available,
  deliver,
} from '../../mobile/katun/household.ts';
import {
  badges,
  canLeave,
  start,
  place,
  clear,
  fits,
  safe,
  simulate,
  suggest,
  travel,
  openWinter,
  danger,
  protect,
  forage,
  milestone,
} from '../katun/estate.ts';
import { deal, goods, price, recruit, contract, improveRoad } from '../katun/market.ts';
import { visit, marry, succeed, canSucceed, gift, mayWed } from '../katun/family.ts';
declare const __DEMO__: boolean;

for (const region of __DEMO__ ? [0] : [0, 1, 2]) {
  let s = start(region);
  const advance = (seconds: number) => {
    for (let i = 0; i < Math.ceil(seconds * 30); i++) {
      simulate(s, 1 / 30);
      s.events.length = 0;
    }
    assert.ok(safe(s), 'valid after running ' + seconds);
    for (const member of [s.dog, s.guide, s.hand, ...s.sheep]) {
      assert.ok(
        Number.isFinite(member.x) && member.x >= 0 && member.x <= 1000 && member.y >= 0 && member.y <= 640,
      );
    }
  };
  const store = () => {
    const copy = JSON.parse(JSON.stringify(s));
    assert.ok(safe(copy));
    assert.deepEqual(s, copy);
    s = copy;
  };
  const build = (kind: Kind) => {
    const p = suggest(s, kind);
    assert.ok(p);
    assert.equal(place(s, kind, p), true, 'place ' + kind);
    assert.equal(place(s, kind, p), false);
    assert.deepEqual(siteAt(s, s.last), p);
  };
  const gather = () => {
    for (const kind of ['forest', 'stone', 'grass'] as const) while (forage(s, kind)) {}
  };
  assert.equal(safe(s), true);
  assert.equal(place(s, 'dairy', { x: 0, y: 42 }), false);
  assert.equal(travel(s), false);
  assert.ok(visit(s, 0));
  assert.ok(!visit(s, 0));
  assert.ok(!marry(s, 0));
  assert.ok(gift(s, 1));
  assert.ok(!gift(s, 1));
  assert.ok(available(s, 0) > 0);
  assert.ok(shear(s));
  assert.ok(!shear(s));
  assert.ok(contract(s, 0));
  assert.ok(!deliver(s, 0));
  assert.ok(make(s, 2));
  assert.ok(forage(s, 'pasture'));
  gather();
  build('haystack');
  advance(15);
  gather();
  assert.ok(s.milked > 0);
  assert.ok(s.stock.rug);
  assert.ok(canLeave(s));
  store();
  assert.ok(travel(s));
  assert.equal(s.season, 1);
  assert.ok(visit(s, 0));
  gather();
  forage(s, 'pasture');
  build('hut');
  build('dairy');
  advance(32);
  assert.ok(s.made >= 3, 'summer dairy');
  assert.ok(has(s, 'dairy'));
  store();
  assert.ok(travel(s));
  assert.equal(s.season, 2);
  gather();
  build('barn');
  assert.ok(trade(s, 0));
  advance(5);
  if (__DEMO__) {
    assert.ok(travel(s));
    assert.equal(s.finished, true);
    assert.equal(s.tour, 3);
    assert.equal(s.season, 2);
    assert.equal(travel(s), false);
    store();
    assert.throws(() => start(1));
    assert.throws(() => start(0, true));
    assert.ok(!safe({ ...s, season: 3 }));
    console.log('First Summer · 3 stages complete. Cannot enter winter or open other estates.');
    continue;
  }
  assert.ok(danger(s));
  assert.ok(protect(s, true));
  assert.ok(!protect(s, true));
  assert.equal(s.protected, 1);
  assert.ok(visit(s, 0));
  assert.ok(mayWed(s, 0));
  assert.ok(marry(s, 0));
  assert.ok(!marry(s, 0));
  assert.equal(s.weddings, 1);
  assert.equal(s.kin.find((q) => q.id === s.heir)?.partner, 4);
  assert.ok(deal(s, 0, 'rug', false));
  assert.ok(improveRoad(s, 0));
  gather();
  build('home');
  build('garden');
  advance(5);
  const plot = find(s, 'garden');
  assert.ok(plant(s, plot, 0));
  assert.ok(field(s, plot));
  const other = suggest(s, 'garden', { x: 100, y: 230 });
  assert.ok(other && fits(s, 'garden', other));
  assert.ok(place(s, 'garden', other, plot));
  assert.ok(field(s, plot));
  advance(22);
  assert.ok(tend(s, plot));
  assert.ok(!field(s, plot));
  const city = s.towns[0],
    old = city.cash,
    stock = s.stock.wood;
  assert.ok(deal(s, 0, 'wood', false));
  assert.equal(s.stock.wood, stock - 1);
  assert.ok(city.cash < old);
  assert.ok(deal(s, 0, 'wood', true));
  assert.ok(city.cash >= old);
  while (s.stock.coins < 7) assert.ok(deal(s, 1, 'stone', false));
  assert.ok(recruit(s));
  assert.ok(!clear(s, find(s, 'home')));
  for (const i of [0, 1, 2]) for (const k of goods) assert.ok(price(s, i, k, true) >= price(s, i, k, false));
  gather();
  assert.ok(travel(s));
  assert.equal(s.season, 3);
  assert.ok(openWinter(s, 'heat'));
  assert.ok(openWinter(s, 'feed'));
  store();
  assert.ok(travel(s));
  assert.equal(s.year, 1877);
  // Follow a household through succession. No editor money or creative inventory.
  for (let i = 0; i < 3 * 4; i++) {
    assert.ok(safe(s));
    gather();
    if (s.season <= 1) {
      forage(s, 'pasture');
      advance(64);
    }
    if (s.season === 2) {
      assert.ok(trade(s, 0));
      advance(15);
      gather();
    }
    if (s.season === 3) {
      openWinter(s, 'heat');
      openWinter(s, 'feed');
    }
    if (danger(s)) protect(s, s.season === 2);
    assert.ok(travel(s), 'travel ' + s.year + ' ' + s.season + ' ' + JSON.stringify(goals(s)));
  }
  assert.ok(canSucceed(s));
  assert.ok(succeed(s));
  assert.equal(s.house, 2);
  assert.equal(chief(s).name, 'Jovana');
  assert.ok(age(s, chief(s)) >= 18);
  register(s);
  store();
  assert.ok(s.lineage.length === 2 && s.losses > 0 && s.births > 0);
  console.log(
    'Region',
    region,
    'year',
    s.year,
    'economic simulation, marriage, succession, weather and grazing passed.',
    badges(s),
    milestone(s).map((x) => x.n),
  );
  // Keep the farm running with normal resources until the entire regional story is won.
  build('home');
  build('pen');
  build('garden');
  advance(18);
  gather();
  assert.ok(recruit(s));
  for (let i = 0; !s.achieved && i < 32; i++) {
    gather();
    if (s.season === 0) {
      shear(s);
      mate(s, 0, 2);
    }
    if (s.season <= 1) {
      forage(s, 'pasture');
      advance(74);
    }
    if (s.season === 0 || s.season === 2) {
      for (const [j, q] of board(s).entries())
        if (q?.kind === 'garden' && !q.build) {
          assert.ok(plant(s, j, 0));
          tend(s, j);
          advance(32);
          assert.ok(tend(s, j));
        }
      if (s.season === 2) {
        if (region === 1 && s.sheep.length < 14) trade(s, 5);
        assert.ok(trade(s, 0));
      }
    }
    if (s.season === 3) {
      openWinter(s, 'heat');
      openWinter(s, 'feed');
    }
    if (danger(s)) protect(s, true) || protect(s, false);
    if (region !== 1 || s.stock.cheese > 6) for (const j of [0, 1, 2]) contract(s, j);
    gather();
    assert.ok(travel(s), 'next year ' + s.year + ' ' + s.season + ' ' + JSON.stringify(goals(s)));
    store();
  }
  assert.ok(s.achieved, 'regional victory ' + region + ' ' + milestone(s).map((x) => x.n));
  console.log(
    'Completed regional legacy',
    region,
    'in',
    s.year,
    milestone(s).map((x) => x.n),
  );
  const creative = start(region, true);
  for (let i = 0; i < 40; i++) {
    const k = (['garden', 'wall', 'fire', 'pine'] as const)[i % 4],
      p = suggest(creative, k);
    assert.ok(p);
    assert.ok(place(creative, k, p));
  }
  assert.ok(board(creative).filter((p) => p && !wild(p.kind)).length > 40);
  assert.ok(travel(creative, 3));
  assert.ok(!badges(creative).length);
}
