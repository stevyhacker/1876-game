import { Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D, type Material } from 'three';
import { Brush, seed, TAU, tint, type V } from '../../katun3d/src/geometry.ts';
import { LANE, type Hurdle, type Route } from '../../v3/src/courses.ts';
import type { Race, Rider } from '../../v3/src/race.ts';
import { deflection } from './impact.ts';
import { prepare } from './paint.ts';

function rail() {
  const b = new Brush();
  for (const side of [-1, 1]) {
    const x = side * 0.924;
    b.rod([x, 0, 0], [x, 0.729, 0], 0.067, 0.064, 0x713b23, 8, 0xffc97d);
    for (const y of [0.16, 0.59]) b.rod([x, y - 0.058, 0], [x, y + 0.058, 0], 0.081, 0.081, 0x42271e, 8);
    b.rod([x, 0.66, 0], [x, 0.707, 0], 0.069, 0.069, 0xffbe67, 8);
  }
  for (const y of [0.198, 0.55]) {
    for (let k = 0; k < 5; k++) {
      const x = (k - 2.5) * 0.399;
      b.rod([x, y, 0.062], [x + 0.399, y, 0.062], 0.069, 0.069, k % 2 ? 0xffefcf : 0xc6291c, 9);
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const x = s * (0.875 + k * 0.033);
        b.rod([x, y, 0.062], [x + s * 0.028, y, 0.062], 0.079, 0.079, k === 1 ? 0x62301b : 0xc28a4c, 8);
      }
  }
  return b;
}

function bundle() {
  const b = new Brush(),
    rng = seed(283);
  // Two independently rolling sheaves per lane. Keep the knots proud
  // of the stalks and slightly fray the ends, including the exposed sides.
  b.box(0, 0.294, 0, 0.88, 0.544, 0.78, 0xbc7326, 0, 0xe8ad43, 0xbb7827);
  for (let i = 0; i < 30; i++) {
    const x = rng() * 0.9 - 0.45,
      y = 0.525 + rng() * 0.121;
    const color = tint(0xd6922d, rng() * 0.56 - 0.18);
    b.rod([x, 0.02, 0.397], [x + 0.078 * rng() - 0.039, y, 0.395], 0.019, 0.03, color, 3);
    const end = x - 0.081 + rng() * 0.145;
    b.rod([x, y, 0.395], [end, 0.543 + rng() * 0.104, -0.39], 0.03, 0.039, color, 3);
    b.tri([x - 0.036, y, 0.38], [x + 0.107 * rng(), y + 0.14 * rng(), 0.48], [x + 0.021, y, 0.41], 0xf8c25f);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const y = 0.044 + i * 0.061,
        x = side * (0.434 + rng() * 0.03);
      b.rod([x, y, 0.395], [x, y + 0.074 * rng(), -0.4], 0.033, 0.045, tint(0xc9832e, rng() * 0.32), 4);
    }
    const x = side * 0.26;
    b.box(x, 0.311, 0, 0.058, 0.65, 0.89, 0x61361c, 0, 0x9d5824);
    b.rod([x, 0.234, 0.455], [x, 0.309, 0.455], 0.048, 0.038, 0xb97435, 6);
  }
  return b;
}

function pool(width: number) {
  const b = new Brush(),
    rng = seed(173);
  const edge = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
  const point = (a: number, s: number, h: number): V => [
    edge(Math.cos(a)) * width * 0.5 * s,
    h,
    edge(Math.sin(a)) * 1.21 * s,
  ];
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48,
      c = ((i + 1) * TAU) / 48;
    b.tri([0, 0.064, 0], point(c, 0.9, 0.053), point(a, 0.9, 0.053), 0x205b75, 0x46b0c1, 0x41a7bb);
    b.quad(
      point(a, 0.9, 0.053),
      point(c, 0.9, 0.053),
      point(c, 1, 0.037),
      point(a, 1, 0.037),
      0x65bfca,
      0x74bdc1,
      0x947653,
      0x947653,
    );
    const [x, y, z] = point(a, 0.84 * Math.sqrt(rng()), 0.077);
    b.rod([x - 0.08, y, z], [x + 0.18, y, z], 0.014, 0.005, 0xb3fafe, 3);
  }
  return b;
}

const pieces = 36;
const debrisColors = {
  water: [0x5ecfff, 0x9decff, 0xecffff],
  hay: [0xf7b93d, 0xffdc72, 0xb97615],
  rail: [0xe6a352, 0xffe0a6, 0x98371d],
};
export function hurdles(world: Object3D, route: Route, material: Material) {
  const timber = rail(),
    straw = bundle();
  const sections = route.obstacles.flatMap((gate, index) => {
    const water = gate.kind === 'water',
      width = gate.right - gate.left + 1;
    const brush = water ? pool(width * LANE) : gate.kind === 'rail' ? timber : straw;
    return Array.from({ length: water ? 1 : width }, (_, i) => {
      const lane = water ? (gate.left + gate.right) / 2 : gate.left + i;
      const x = route.bend(gate.at) + lane * LANE;
      const mesh = brush.mesh(world, material, x, route.rise(gate.at), -gate.at);
      prepare(mesh, !water);
      const twin = gate.kind === 'hay' ? mesh.clone() : null;
      if (twin) world.add(twin);
      return { gate, index, mesh, lane, x, twin };
    });
  });
  // One pool across all six horses. Recompute trajectories directly from
  // the penalty timer, including the first displayed frame after a hitch.
  const fragments = new InstancedMesh(new IcosahedronGeometry(1), new MeshBasicMaterial(), pieces * 6);
  fragments.frustumCulled = false;
  world.add(fragments);
  const dummy = new Object3D(),
    color = new Color(),
    rng = seed(3547);
  const scatter = Array.from({ length: pieces }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    width: 0.36 + rng() * 1.87,
    velocity: 1.2 + rng() * 4.1,
    delay: rng() * 0.096,
    lift: 1.38 + 3.36 * rng(),
    size: 0.015 + 0.029 * rng(),
    spin: 6 + rng() * 9,
  }));
  const hits = new Map<Rider, { gate: Hurdle; x: number }>();
  let current: Race;
  return (game: Race, d: number, replay: boolean, reduced: boolean) => {
    if (game !== current) {
      current = game;
      hits.clear();
    }
    // A lane change after the strike must not drag a broken panel or
    // its debris into a neighbouring lane. Both use the same contact point.
    if (!replay)
      for (const r of game.pack) {
        if (!r.rattle || (game.trial && r.id)) continue;
        const gate = route.obstacles[r.gate - 1];
        if (!gate || hits.get(r)?.gate === gate) continue;
        const age = (gate.kind === 'water' ? 0.4 : 0.72) - r.rattle;
        hits.set(r, { gate, x: r.x - r.vx * age });
      }
    for (const { gate, index, mesh, lane, x, twin } of sections) {
      const ahead = gate.at - d;
      mesh.visible = ahead > -10 && ahead < 112;
      if (twin) twin.visible = mesh.visible;
      if (!mesh.visible || gate.kind === 'water') continue;
      let amount = 0;
      if (!replay && ahead < 80) {
        for (const racer of game.pack) {
          if (game.trial && racer.id) continue;
          const hit = hits.get(racer);
          amount = Math.max(
            amount,
            deflection(racer, index, gate, lane, hit?.gate === gate ? hit.x : racer.x),
          );
        }
      }
      mesh.castShadow = ahead < 24;
      if (gate.kind === 'rail') mesh.rotation.x = -amount * 1.495;
      else if (twin) {
        // Let the horse pass between the bundles without pressing the
        // straw through the road, even on the uphill section of Bišina.
        for (const side of [-1, 1]) {
          const half = side > 0 ? twin : mesh;
          const travel = (side > 0 ? 0.48 : 0.34) * amount;
          half.castShadow = mesh.castShadow;
          half.scale.set(1 - 0.29 * amount, 1 - 0.62 * amount, 1 + 0.12 * amount);
          half.rotation.set(-0.24 * amount, side * 0.19 * amount, -side * 0.31 * amount);
          half.position.set(
            x + side * (0.49 + 0.245 * amount),
            route.rise(gate.at + travel) + 0.188 * amount,
            -gate.at - travel,
          );
        }
      }
    }
    let count = 0;
    if (!reduced && !replay)
      for (const r of game.pack) {
        if (!r.rattle || (game.trial && r.id)) continue;
        const hit = hits.get(r);
        if (!hit || Math.abs(hit.gate.at - d) > 37) continue;
        const { gate } = hit;
        const water = gate.kind === 'water',
          rail = gate.kind === 'rail';
        const age = (water ? 0.4 : 0.72) - r.rattle;
        const x = route.bend(gate.at) + hit.x;
        for (const [i, f] of scatter.entries()) {
          const t = age - f.delay;
          if (t < 0) continue;
          const h = (water ? 0.057 : rail ? 0.49 : 0.53) + f.lift * (water ? 1.51 : 1) * t - 6.8 * t * t;
          if (h < 0) continue;
          const size = f.size * (water ? 1.56 : 1) * (1 - smoothEnd(t, water ? 0.305 : 0.55));
          if (!size) continue;
          const offset = t * f.velocity;
          dummy.position.set(
            x + f.side * (0.22 + f.width * (0.24 + (water ? 2.35 : 1.39) * t)),
            route.rise(gate.at + offset) + h,
            -gate.at - offset,
          );
          dummy.rotation.set(water ? 0.28 : t * f.spin, 0.07 * i, water ? -f.side * 0.73 : t * f.spin + i);
          dummy.scale.set(size * 0.66, size * (water ? 2.2 : rail ? 2.8 : 5.1), size * 0.55);
          dummy.updateMatrix();
          fragments.setMatrixAt(count, dummy.matrix);
          fragments.setColorAt(count++, color.set(debrisColors[gate.kind][i % 3]));
        }
      }
    fragments.count = count;
    fragments.visible = count > 0;
    if (count) {
      fragments.instanceMatrix.needsUpdate = true;
      fragments.instanceColor!.needsUpdate = true;
    }
  };
}
function smoothEnd(t: number, duration: number) {
  return Math.min(1, (t * t * t) / duration ** 3);
}
