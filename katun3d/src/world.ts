import { Mesh, Object3D, InstancedMesh, Vector3 } from 'three';
import type { Estate } from '../../pc/katun/estate.ts';
import { board, siteAt, wild, type Item, type Animal } from '../../v6/src/year.ts';
import { colors } from '../../mobile/katun/graphics.ts';
import { field, age } from '../../mobile/katun/household.ts';
import { Brush, group, disposeTree, clamp, TAU, P, seed, mix } from './geometry.ts';
import { X, Z, estateLand, type Land, type Hit } from './land.ts';
import { makePlot, roads, homes } from './buildings.ts';
import { animal, human, type Model } from './people.ts';
import type { Eyes } from './camera.ts';
import type { Ink } from './ink.ts';
import { Walker, gap, type Here, rotateTo, clearSpace, damp } from './path.ts';

export type Plot = {
  x: number;
  y: number;
  z: number;
  k: Item;
  i: number;
  h: number;
  body: Mesh;
  hit?: Hit;
  stamp: string;
  scaffold?: Mesh;
  duration: number;
};
export class Fields {
  plots = new Map<number, Plot>();
  private l: Land;
  private ink: Ink;
  private eyes: Eyes;
  private s: Estate;
  private smoke: InstancedMesh;
  private temp = new Object3D();
  private gain: Map<number, number> = new Map();
  private ring: Mesh;
  private sheds: Plot[] = [];
  constructor(ink: Ink, eyes: Eyes, s: Estate) {
    this.l = eyes.l;
    this.eyes = eyes;
    this.ink = ink;
    this.s = s;
    roads(ink, this.l, s);
    const f = new Brush();
    f.oval(0, 0, 0, 0.342, 0.331, 0.342, 0xdddbe4, 9, 5, 0.084);
    this.smoke = new InstancedMesh(f.geometry(), ink.mat.smoke, 112);
    this.smoke.frustumCulled = false;
    ink.actors.add(this.smoke);
    const b = new Brush();
    b.join(b.ring(0, 0.965, 0.965, 0, 0, 0, 48), b.ring(0.012, 1, 1, 0, 0, 0, 48), 0xffd961);
    this.ring = b.mesh(ink.actors, ink.mat.flat);
    this.ring.visible = false;
    this.reconcile();
  }
  burst(i: number) {
    this.gain.set(i, 1);
  }
  reconcile() {
    const { ink, s, plots, l } = this;
    let dirty = false;
    const state = board(s);
    for (const [i, p] of state.entries()) {
      const old = plots.get(i);
      const site = siteAt(s, i),
        crop = p?.kind === 'garden' ? field(s, i) : undefined;
      const stamp = p
        ? [
            site.x,
            site.y,
            p.kind,
            p.level,
            p.kind === 'home' || p.kind === 'hut' ? s.theme : 0,
            !!p.build,
            crop?.seed,
            Math.floor((crop?.age ?? 0) * 5),
          ].join('/')
        : '';
      if (stamp === (old?.stamp ?? '')) continue;
      if (old) {
        old.scaffold?.geometry.dispose();
        old.scaffold?.removeFromParent();
        old.body.removeFromParent();
        old.body.geometry.dispose();
        plots.delete(i);
      }
      dirty = true;
      if (!p) continue;
      const a = estateLand(s);
      a.rand = seed(1876 + i * 1669 + s.region * 733);
      const { b, high, rx, rz, box } = makePlot(a, p, crop);
      if (s.theme && (p.kind === 'home' || p.kind === 'hut')) {
        const x = 1.932,
          z = 1.318,
          h = 4.01;
        const band = parseInt(colors[s.theme].slice(1), 16);
        b.rod([x, 0, z], [x, h, z], 0.046, 0.031, P.bark);
        b.oval(x, h + 0.084, z, 0.092, 0.092, 0.092, P.gold, 6, 3);
        const at = (u: number, v: number): [number, number, number] => [
          x + u,
          h - v - 0.09 - u * 0.127,
          z + 0.118 * Math.sin(u * 5.2),
        ];
        for (let j = 0; j < 6; j++) {
          const u = j / 5;
          b.quad(at(u, 0), at(u + 0.2, 0), at(u + 0.2, 0.784), at(u, 0.784), band);
          b.line([at(u, 0.71), at(u + 0.2, 0.71)], 0.02, P.gold, 4);
        }
        b.line(
          [at(0.19, 0.34), at(0.57, 0.073), at(0.932, 0.34), at(0.57, 0.64), at(0.19, 0.34)],
          0.029,
          P.gold,
          5,
        );
      }
      const x = X(site),
        z = Z(site),
        y = l.y(x, z);
      const yaw = homes.includes(p.kind) ? -0.183 + 0.301 * a.rand() : 0;
      const body = b.mesh(ink.props, ink.mat.stone, x, y, z, yaw);
      const hit = rx ? { x, y: y + high, z: p.kind === 'pen' ? z - 0.76 : z, rx, rz, i, box } : undefined;
      body.userData.plot = i;
      let scaffold: Mesh | undefined;
      if (p.build && high > 0.68) {
        const frame = new Brush();
        const w = rx + 0.32,
          h = Math.max(0.86, high * 0.68);
        for (const side of [-1, 1]) {
          const z = side * (rz + 0.27);
          for (const end of [-w, w]) frame.rod([end, -0.21, z], [end, h, z], 0.075, 0.063, P.bark);
          frame.rod([-w, 0.18, z], [w, h - 0.24, z], 0.048, 0.052, P.wood);
          frame.rod([-w, h - 0.24, z], [w, 0.18, z], 0.048, 0.052, P.wood);
          frame.box(0, h - 0.14, z, w * 2 + 0.38, 0.109, 0.34, P.wood, 0, P.cut);
        }
        scaffold = frame.mesh(ink.props, ink.mat.stone, x, y, z, yaw);
        body.scale.y = 0.14;
      }
      plots.set(i, { x, y, z, k: p.kind, i, h: high, body, hit, stamp, scaffold, duration: p.build });
    }
    if (dirty) {
      const wash = ink.ground;
      wash.resetPlots();
      for (const { x, z, k, body } of plots.values()) {
        if (homes.includes(k)) {
          const angle = body.rotation.y;
          wash.pool(x, z, 3.57, 3.29, 1, 0.78);
          wash.pool(x + Math.sin(angle) * 2, z + Math.cos(angle) * 2, 1.77, 1.94, 0.41, 0.91, 0, 0.48);
          for (const s of [-1, 1])
            wash.pool(
              x + s * 1.827 * Math.cos(angle),
              z - s * 1.827 * Math.sin(angle),
              1.414,
              1.95,
              0.38,
              0,
              0,
              0.51,
            );
        } else if (k === 'spring' || k === 'fire') {
          wash.pool(x, z, 2.65, 2.61, 0.86, 1);
          if (k === 'fire') wash.pool(x, z, 3.38, 3.38, 0.49, 0, 1);
        } else {
          wash.pool(x, z, 2.93, 2.49, 0.78, k === 'pen' ? 0.98 : 0);
        }
      }
      wash.map.needsUpdate = true;
      ink.shade();
      this.eyes.hits = l.hits.concat([...plots.values()].flatMap((p) => (p.hit ? [p.hit] : [])));
      this.sheds = [...plots.values()].filter(
        (p) => p.k === 'home' || p.k === 'hut' || p.k === 'dairy' || p.k === 'fire',
      );
      const p = this.eyes.person;
      const legal = clearSpace(p, this.eyes.hits);
      if (legal.x !== p.x || legal.z !== p.z) p.teleport(legal, this.l, this.eyes.hits);
    }
    return dirty;
  }
  update(t: number, dt: number, select: number, calm: boolean) {
    const state = board(this.s);
    this.ring.visible = false;
    for (const q of this.plots.values()) {
      const p = state[q.i];
      if (!p) continue;
      const cooldown = p.wait > 0 && wild(p.kind) && p.kind !== 'pasture';
      const progress = 1 - clamp(p.build / Math.max(q.duration, 0.01));
      const target = p.build ? 0.16 + 0.84 * progress : cooldown ? 0.743 : 1;
      if (q.scaffold) q.scaffold.scale.y = 0.3 + 0.7 * clamp(progress * 3);
      const pulse = this.gain.get(q.i);
      const bump = calm || !pulse ? 0 : Math.sin(pulse * Math.PI) * 0.14;
      if (pulse) {
        if (pulse > dt * 2.47) this.gain.set(q.i, pulse - dt * 2.47);
        else this.gain.delete(q.i);
      }
      q.body.scale.y = mix(q.body.scale.y, target + bump, damp(12, dt));
      if (select === q.i) {
        this.ring.position.set(q.x, q.y + 0.159, q.z);
        this.ring.scale.set(q.k === 'pasture' ? 3.21 : 2.86, 1, q.k === 'pasture' ? 3.21 : 2.5);
        this.ring.visible = true;
      }
    }
    let n = 0;
    for (const p of this.sheds) {
      if (state[p.i]?.build || n > 104) continue;
      const fire = p.k === 'fire';
      const origin = p.body.localToWorld(
        new Vector3(fire ? 0 : 0.826, fire ? 1.49 : p.h + 0.31, fire ? 0 : -0.722),
      );
      for (let j = 0; j < 7; j++) {
        const u = (t * 0.292 + j / 7 + p.i * 0.636) % 1;
        const s = (0.522 + 0.91 * u) * Math.sin(Math.PI * u) ** 0.564;
        this.temp.position.set(
          origin.x + u * u * (this.s.climate === 'wind' ? 2.8 : 1.09) + Math.sin(u * 8 + p.i) * 0.092,
          origin.y + u * 2.54,
          origin.z + Math.sin(t * 0.63 + u * 7) * 0.099,
        );
        this.temp.scale.setScalar(s);
        this.temp.rotation.y = t * 0.613 + u;
        this.temp.updateMatrix();
        this.smoke.setMatrixAt(n++, this.temp.matrix);
      }
    }
    this.smoke.count = n;
    this.smoke.instanceMatrix.needsUpdate = true;
  }
}

export class Flock {
  private ink: Ink;
  private eyes: Eyes;
  private s: Estate;
  private guide: Model;
  private hand: Model;
  talking?: string;
  private scout = new Walker();
  private destination?: Here;
  private lastWalk = false;
  private dog: ReturnType<typeof animal>;
  private herd: ReturnType<typeof animal>[] = [];
  private folks: Model[] = [];
  private relatives = new Map<number, { model: Model; job: number }>();
  private shadows: InstancedMesh;
  private marker = new Object3D();
  private n = 0;
  constructor(ink: Ink, eyes: Eyes, s: Estate) {
    this.ink = ink;
    this.eyes = eyes;
    this.s = s;
    this.guide = human(ink.castMembers, ink);
    this.hand = human(ink.castMembers, ink, false);
    this.dog = animal(ink.castMembers, ink.mat.actor, true, 0);
    const b = new Brush();
    b.oval(0, 0, 0, 0.421, 0.017, 0.558, eyes.l.winter ? 0x9eb1cc : 0x426744, 14, 2);
    this.shadows = new InstancedMesh(b.geometry(), ink.mat.contact, 63);
    this.shadows.frustumCulled = false;
    ink.actors.add(this.shadows);
  }
  private shadow(m: Object3D, size: number) {
    this.marker.position.copy(m.position);
    this.marker.position.y = this.eyes.l.walkY(m.position.x, m.position.z) + 0.022;
    const height = m.position.y - this.marker.position.y;
    const contact = clamp(1 - height * 1.37, 0.17, 1);
    this.marker.scale.setScalar(size * (this.ink.software ? 0.63 : 1.014) * contact);
    this.marker.rotation.y = m.rotation.y;
    this.marker.updateMatrix();
    this.shadows.setMatrixAt(this.n++, this.marker.matrix);
  }
  private draw(
    model: Model | ReturnType<typeof animal>,
    a: Animal,
    t: number,
    dt: number,
    size: number,
    human = false,
  ) {
    const x = X(a),
      z = Z(a),
      r = model.root;
    const v = Math.hypot(a.vx, a.vy);
    r.position.set(x, this.eyes.l.y(x, z), z);
    r.scale.setScalar(size);
    if (v > 4) r.rotation.y = rotateTo(r.rotation.y, Math.atan2(a.vx, a.vy), damp(10, dt));
    if ('attend' in model) model.attend(this.eyes.walking ? this.eyes.person : null, dt);
    model.pose(t, a.walk * (human ? 0.191 : 0.314), clamp(v * 0.031));
    this.shadow(r, size);
  }
  update(t: number, dt: number, explorationTime = t, gathering?: Here | null) {
    const { guide, hand, dog, eyes, herd, s, ink } = this;
    this.n = 0;
    for (let i = herd.length; i < s.sheep.length; i++)
      herd.push(animal(ink.castMembers, ink.mat.actor, false, i));
    while (herd.length > s.sheep.length) {
      const m = herd.pop()!;
      m.root.removeFromParent();
      disposeTree(m.root);
    }
    const scale = eyes.walking ? 1 : 1 + 0.47 * clamp((eyes.scale - 14) / 42);
    for (const [i, m] of herd.entries()) {
      const born = s.breeding[i]?.born;
      this.draw(
        m,
        s.sheep[i],
        t + i * 0.683,
        dt,
        scale * (born === s.year && s.year > 1876 ? 0.718 : 1 + ((i % 5) - 2) * 0.043),
      );
    }
    // On a walk the farm dog scouts the next bend, pausing for Stana.
    // Use the shepherd navigation mesh so he crosses by the bridge too.
    if (eyes.walking) {
      const scout = this.scout,
        p = eyes.person;
      if (!this.lastWalk) {
        scout.teleport({ x: p.x - 1.15, z: p.z - 1.28 }, eyes.l, eyes.hits);
        this.destination = undefined;
      }
      const goal = p.target ?? p;
      if (!this.destination || gap(this.destination, goal) > 1.9) {
        this.destination = { x: goal.x, z: goal.z };
        scout.go(goal, eyes.hits);
      }
      const ahead = gap(scout, p);
      // Arriving at a shared waypoint can put both walkers on the same
      // plank. Step aside along the deck before settling by her feet.
      if (!p.target && ahead < 1.07) {
        const side = scout.x < p.x ? -1 : 1;
        scout.stop();
        this.destination = { x: p.x, z: p.z };
        scout.step(dt, side * Math.min(0.7, (1.08 - ahead) * 2), 0, false, eyes.l, eyes.hits);
      } else if (p.target ? ahead < 3.8 || gap(scout, goal) > gap(p, goal) : ahead > 1.55)
        scout.step(dt, 0, 0, (ahead > 2.7 && !p.target) || p.pace > 0.8, eyes.l, eyes.hits);
      else scout.pace *= Math.exp(-10 * dt);
      const m = dog.root;
      m.position.set(scout.x, scout.y, scout.z);
      m.rotation.y = rotateTo(
        m.rotation.y,
        scout.pace > 0.04 ? scout.yaw : Math.atan2(p.x - scout.x, p.z - scout.z),
        damp(9, dt),
      );
      m.scale.setScalar(0.88);
      dog.attend(p, dt);
      dog.pose(explorationTime, scout.distance * 5.13, scout.pace);
      this.shadow(m, 0.88);
    } else this.draw(dog, s.dog, t, dt, scale);
    this.lastWalk = eyes.walking;
    this.draw(hand, s.hand, t, dt, scale * 0.938, true);
    guide.root.visible = !eyes.walking || eyes.scale > 1.075;
    if (eyes.walking) {
      const p = eyes.person;
      guide.root.position.set(p.x, p.y, p.z);
      guide.root.rotation.y = p.yaw;
      guide.root.scale.setScalar(1);
      guide.pose(explorationTime, p.distance * 3.167, p.pace, p.footing(eyes.l));
      this.shadow(guide.root, 0.94);
    } else this.draw(guide, s.guide, t, dt, scale, true);
    const family = s.kin
      .filter(
        (p) =>
          p.id !== s.leader &&
          p.id !== s.trip?.member &&
          p.partner !== s.leader &&
          age(s, p) > 3 &&
          age(s, p) < 68,
      )
      .slice(0, 6);
    const farm = board(s).findIndex((c) => c?.kind === (s.season === 1 ? 'hut' : 'home'));
    const center = siteAt(s, farm >= 0 ? farm : 8);
    for (const [id, q] of this.relatives) {
      const person = family.find((p) => p.id === id);
      if (!person || q.job !== person.job) {
        disposeTree(q.model.root);
        q.model.root.removeFromParent();
        this.relatives.delete(id);
      }
    }
    this.talking = undefined;
    let closest = 2.72;
    for (const k of family) {
      let member = this.relatives.get(k.id);
      if (!member) {
        member = {
          model: human(
            ink.castMembers,
            ink,
            k.id % 2 === 0,
            false,
            parseInt(colors[k.job + 1].slice(1), 16),
            true,
          ),
          job: k.job,
        };
        this.relatives.set(k.id, member);
      }
      const actorTime = eyes.walking ? explorationTime : t;
      const o = member.model.root,
        theta = actorTime * 0.46 + k.id * 1.73,
        station = 4.35 + (k.id % 4) * 0.679;
      const x = X(center) + station * Math.cos(theta),
        z = Z(center) + 5.15 + Math.sin(theta * 1.3) * 1.67;
      const w = (age(s, k) < 14 ? 0.64 : 0.906) * scale;
      const angle = (family.indexOf(k) - (family.length - 1) * 0.5) * 0.91;
      const dest = gathering
        ? { x: gathering.x + 1.65 * Math.sin(angle), z: gathering.z - 1.65 * Math.cos(angle) }
        : { x, z };
      if (!o.userData.arrived) {
        o.position.set(dest.x, 0, dest.z);
        o.userData.arrived = true;
      }
      const dx = dest.x - o.position.x,
        dz = dest.z - o.position.z;
      const step =
        Math.min(dt * 1.92, Math.hypot(dx, dz)) *
        (eyes.walking && !gathering ? clamp((gap(eyes.person, o.position) - 1.8) / 1.22) : 1);
      const facing = Math.atan2(dx, dz);
      o.position.x += step * Math.sin(facing);
      o.position.z += step * Math.cos(facing);
      o.position.y = eyes.l.y(o.position.x, o.position.z);
      const greet = eyes.walking && !gathering ? clamp((5.8 - gap(eyes.person, o.position)) / 2.1) : 0;
      const distance = gap(eyes.person, o.position);
      if (eyes.walking && distance < closest) {
        this.talking = k.name;
        closest = distance;
      }
      const focus = gathering ?? eyes.person;
      const looking = greet > 0.12 || (gathering && step < dt * 0.2);
      const look = looking ? Math.atan2(focus.x - o.position.x, focus.z - o.position.z) : facing;
      o.rotation.y = rotateTo(o.rotation.y, look, damp(7, dt));
      o.scale.setScalar(w);
      member.model.pose(
        actorTime + k.id,
        actorTime * 6.31,
        clamp(step / Math.max(dt * 2, 0.001)),
        undefined,
        greet * clamp(0.5 + Math.sin(actorTime * 1.68 + k.id)),
      );
      this.shadow(o, w);
    }
    const count = Math.min(8, s.families * 2);
    for (let i = count; i < this.folks.length; i++) this.folks[i].root.visible = false;
    if (count > 0) {
      const map = board(s),
        homes = map.flatMap((c, i) => (c && !c.build && (c.kind === 'home' || c.kind === 'hut') ? [i] : []));
      const jobs = map.flatMap((c, i) =>
        c && !c.build && ['quarry', 'forest', 'garden', 'dairy', 'sawmill', 'haystack'].includes(c.kind)
          ? [i]
          : [],
      );
      for (let i = this.folks.length; i < count; i++)
        this.folks.push(human(ink.castMembers, ink, i % 2 === 0));
      for (const [i, m] of this.folks.entries()) {
        m.root.visible = !!(homes.length && jobs.length && i < count);
        if (!m.root.visible) continue;
        const a = siteAt(s, homes[(1 + Math.floor(i / 2)) % homes.length]),
          b = siteAt(s, jobs[(i + s.year) % jobs.length]);
        const u = ((t * 53) / (Math.hypot(b.x - a.x, b.y - a.y) + 100) + i * 0.27) % 2;
        const q = clamp((1 - Math.abs(1 - u)) * 1.32 - 0.14);
        const x = mix(X(a), X(b), q) + Math.sin(i) * 1.53,
          z = mix(Z(a), Z(b), q) + 1.87 + 1.1 * Math.sin(q * Math.PI + i);
        m.root.position.set(x, eyes.l.y(x, z), z);
        const yaw = Math.atan2(b.x - a.x, b.y - a.y) + (u > 1 ? Math.PI : 0);
        m.root.rotation.y = rotateTo(m.root.rotation.y, yaw, damp(9, dt));
        m.root.scale.setScalar(scale * 0.83);
        m.pose(t + i, t * 10, +(q > 0 && q < 1));
        this.shadow(m.root, scale * 0.83);
      }
    }
    this.shadows.count = this.n;
    this.shadows.instanceMatrix.needsUpdate = true;
  }
}

export function birds(ink: Ink, cover = false) {
  const flock = group(ink.actors);
  const wings: Mesh[] = [];
  const r = seed(256);
  for (let j = 0; j < 7; j++) {
    const o = group(flock, -j * 0.967, Math.sin(j * 1.6) * 0.412, r() * 3.23);
    for (const s of [-1, 1]) {
      const b = new Brush();
      b.tri([0, 0, 0.108], [s * 0.204, 0.073, 0.04], [0, 0.014, -0.145], P.ink);
      b.tri([s * 0.204, 0.073, 0.04], [0, 0.014, -0.145], [s * 0.436, 0.045, -0.128], P.ink);
      wings.push(b.mesh(o, ink.mat.stone));
    }
  }
  return (t: number) => {
    flock.position.set(
      cover ? Math.sin(t * 0.085 + 0.22) * 11 + 3.4 : Math.cos(t * 0.093) * 28,
      cover ? 4.15 : 11.2 + Math.cos(t * 0.17) * 2.45,
      cover ? -21 : -20 + Math.sin(t * 0.093) * 18,
    );
    flock.rotation.y = cover ? 0.15 : -t * 0.093;
    for (const [i, o] of wings.entries())
      o.rotation.z = Math.sin(t * 5.816 + Math.floor(i / 2) * 2.01) * 0.576 * (i % 2 ? 1 : -1);
  };
}
export class Weather {
  private cloud: InstancedMesh;
  private drop = new Object3D();
  private points: { x: number; y: number; z: number; k: number }[] = [];
  constructor(ink: Ink) {
    const b = new Brush(),
      r = seed(2227);
    b.oval(0, 0, 0, 1, 1, 1, 0xfffce9, 4, 2);
    this.cloud = new InstancedMesh(b.geometry(), ink.mat.flat, 620);
    this.cloud.frustumCulled = false;
    ink.actors.add(this.cloud);
    for (let i = 0; i < 620; i++) this.points.push({ x: r(), y: r(), z: r(), k: r() });
  }
  update(e: Eyes, t: number, weather: string) {
    const rain = weather === 'rain',
      snow = weather === 'snow';
    const show = snow || rain || weather === 'clear' || weather === 'hot' || weather === 'wind';
    this.cloud.visible = show;
    if (!show) return;
    const n = snow || rain ? 620 : 97;
    const walking = e.walking,
      spread = walking ? 25 : 73;
    for (let i = 0; i < n; i++) {
      const p = this.points[i],
        u = (p.y + t * (snow ? 0.088 : rain ? 0.71 : 0.051)) % 1;
      const x = (p.x - 0.5) * spread + e.focus.x + Math.sin(t * 0.794 + p.z * TAU) * 1.67;
      const z = (p.z - 0.5) * spread + e.focus.z;
      const y = rain || snow ? (1 - u) * (walking ? 12 : 21) : e.l.y(x, z) + 0.4 + u * 3.84;
      const sz = (0.015 + 0.021 * p.k) * (walking ? 0.681 : 1.49);
      this.drop.position.set(x, y, z);
      this.drop.scale.set(sz * (rain ? 0.43 : 1), rain ? 0.193 : sz, sz);
      this.drop.rotation.z = rain ? 0.18 : 0;
      this.drop.updateMatrix();
      this.cloud.setMatrixAt(i, this.drop.matrix);
    }
    this.cloud.count = n;
    this.cloud.instanceMatrix.needsUpdate = true;
  }
}
