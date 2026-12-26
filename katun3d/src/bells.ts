import { milestone } from './metrics.ts';
import { t, notify } from '../../pc/core/desk.ts';
import { register, rescue, deliver, headcount, type Search, type HighlandEstate } from './search.ts';
import { X, Z, bridgeZ, river } from './land.ts';
import { clearSpace, gap, damp, rotateTo, LambTrail, type Here } from './path.ts';
import { animal, type Model } from './people.ts';
import { Brush, seed, TAU, clamp, P } from './geometry.ts';
import type { Eyes } from './camera.ts';
import type { Ink } from './ink.ts';

export class Bells {
  private state: Search;
  private s: HighlandEstate;
  private eyes: Eyes;
  private lambs: {
    at: Here;
    model: Model;
    beacon: ReturnType<Brush['mesh']>;
    shadow: ReturnType<Brush['mesh']>;
    walk: number;
  }[] = [];
  private trail = new LambTrail();
  private tracking = -1;
  private refreshPath = 0;
  private button: HTMLButtonElement;
  private direction: SVGSVGElement;
  private text: HTMLElement;
  private distance: HTMLElement;
  private dirty = '';
  constructor(ink: Ink, e: Eyes, s: HighlandEstate, button: HTMLButtonElement) {
    this.eyes = e;
    this.s = s;
    this.state = register(s);
    this.button = button;
    this.direction = button.querySelector('svg')!;
    this.text = button.querySelector('strong')!;
    this.distance = button.querySelector('small')!;
    button.onclick = () => this.track();
    if (this.state.returned) {
      this.button.hidden = true;
      return;
    }
    const r = seed(s.region * 1167 + s.season * 3769 + 82171 + s.year);
    for (const [i, p] of [
      { x: -4.34, z: 2.41 },
      { x: 18.5 + r() * 6, z: 12.2 + r() * 5.18 },
      { x: 44.36, z: -1.2 - r() * 6 },
    ].entries()) {
      const at = clearSpace(p, e.hits, 0.83),
        m = animal(ink.castMembers, ink.mat.actor, false, i + 3);
      m.root.scale.setScalar(0.653);
      m.root.position.set(at.x, e.l.walkY(at.x, at.z), at.z);
      m.root.rotation.y = r() * TAU;
      const b = new Brush();
      b.rod([0, 0.041, 0], [0, 0.232, 0], 0.141, 0.062, 0xf9be3d, 7);
      b.oval(0, 0.239, 0, 0.082, 0.067, 0.086, P.gold, 6, 3);
      b.rod([0, 0.034, 0], [0, 0.071, 0], 0.164, 0.144, 0xf98e15, 7);
      b.oval(0, 0.019, 0, 0.048, 0.053, 0.048, P.cut, 5, 2);
      const beacon = b.mesh(ink.actors, ink.mat.flat);
      const shade = new Brush();
      shade.oval(0, 0, 0, 0.415, 0.012, 0.56, e.l.winter ? 0x9eb1cc : 0x426744, 12, 2);
      const shadow = shade.mesh(ink.actors, ink.mat.contact);
      shadow.scale.setScalar(ink.software ? 0.42 : m.root.scale.x);
      this.lambs.push({ at, model: m, beacon, shadow, walk: 0 });
    }
  }
  private waypoint() {
    const e = this.eyes;
    let best = Infinity,
      i = -1;
    for (let j = 0; j < 3; j++)
      if (!(this.state.found & (1 << j))) {
        const d = gap(this.lambs[j].at, e.person);
        if (d < best) {
          best = d;
          i = j;
        }
      }
    if (i >= 0) return { i, at: this.lambs[i].at };
    const sheep = this.s.sheep[0];
    return { i: 3, at: { x: X(sheep), z: Z(sheep) } };
  }
  track() {
    if (this.state.returned) return;
    milestone('first_action', { action: 'follow' });
    const e = this.eyes,
      p = e.person,
      { i, at } = this.waypoint();
    if (this.tracking >= 0 && p.target) {
      p.stop();
      this.tracking = -1;
      return;
    }
    this.tracking = i;
    this.refreshPath = 1.25;
    p.go(at, e.hits);
    if (p.target) e.heading = Math.atan2(p.x - p.target.x, p.z - p.target.z);
  }
  update(clock: number, dt: number) {
    const e = this.eyes,
      p = e.person,
      s = this.s,
      state = this.state;
    const visible = e.walking && !state.returned;
    for (const a of this.lambs) {
      a.model.root.visible = a.beacon.visible = a.shadow.visible = visible;
    }
    this.button.hidden = !visible;
    if (!visible) {
      this.trail.clear();
      return;
    }
    this.trail.record(p);
    let count = 0;
    for (const [i, a] of this.lambs.entries()) {
      const m = a.model.root;
      if (!(state.found & (1 << i)) && gap(p, a.at) < 1.82 && rescue(s, i)) {
        if (headcount(state.found) === 1) milestone('first_lamb');
        notify(
          state.found === 7
            ? t('Sva tri su tu! Vrati ih u stado.', 'All three found! Lead them to your flock.')
            : t('Jagnje te prati', 'A lamb is following you') + ' · ' + headcount(state.found) + '/3',
        );
        if (this.tracking === i) {
          p.stop();
          this.tracking = -1;
        }
      }
      const found = !!(state.found & (1 << i));
      a.beacon.visible = !found;
      let pace = 0;
      if (found) {
        const { x, z } = m.position;
        const travel = this.trail.follow(count++, m.position, dt);
        if (travel > 0) {
          m.position.y = e.l.walkY(m.position.x, m.position.z);
          a.walk += travel;
          pace = clamp(travel / (dt * m.scale.x));
          const facing = Math.atan2(m.position.x - x, m.position.z - z);
          m.rotation.y = rotateTo(m.rotation.y, facing, damp(10, dt));
        }
      } else {
        const q = clearSpace(a.at, e.hits, 0.614);
        a.at = q;
        m.position.set(q.x, e.l.walkY(q.x, q.z), q.z);
        a.beacon.position.set(q.x, m.position.y + 1.14 + 0.08 * Math.sin(clock * 4 + i), q.z);
        a.beacon.scale.setScalar(clamp(gap(p, q) / 9, 1, 2.5));
      }
      a.shadow.position.copy(m.position);
      a.shadow.position.y += 0.021;
      a.shadow.rotation.y = m.rotation.y;
      a.model.pose(clock + i * 3, a.walk * 5.128, pace);
    }
    const { i, at } = this.waypoint();
    if (i === 3 && s.sheep.some((a) => Math.hypot(X(a) - p.x, Z(a) - p.z) < 3.4) && deliver(s)) {
      p.stop();
      this.tracking = -1;
      this.button.hidden = true;
      milestone('rescue_complete');
      notify(
        t('Jagnjad su na sigurnom!', 'The lambs are safe!') +
          (s.creative ? '' : t('  +3 sijena · +2 vune', '  +3 hay · +2 wool')),
      );
      return;
    }
    if (this.tracking === 3 && p.target && (this.refreshPath -= dt) <= 0) {
      const end = p.hops.at(-1) ?? p.target;
      if (gap(end, at) > 3.14) p.go(at, e.hits);
      this.refreshPath = 1.25;
    }
    if (!p.target) this.tracking = -1;
    if (p.target && this.tracking >= 0) {
      const goal = p.target;
      e.heading = rotateTo(e.heading, Math.atan2(p.x - goal.x, p.z - goal.z), damp(4, dt));
    }
    const opposite = (p.x - river(p.z)) * (at.x - river(at.z)) < 0;
    const q = opposite && Math.abs(p.z - bridgeZ) > 1.4 ? { x: river(bridgeZ), z: bridgeZ } : at;
    const angle = Math.atan2(q.x - p.x, p.z - q.z) + e.heading;
    this.direction.style.transform = 'rotate(' + angle + 'rad)';
    const dist = Math.ceil(gap(p, at)),
      status = state.found + '|' + dist + '|' + this.tracking;
    if (status !== this.dirty) {
      this.dirty = status;
      this.text.textContent =
        i === 3
          ? t('Vrati se do stada', 'Return to the flock')
          : state.found
            ? t('Sljedeće jagnje', 'Next lamb') + ' · ' + headcount(state.found) + '/3'
            : t('Nađi jagnjad', 'Find the lambs') + '  0/3';
      this.distance.textContent =
        (this.tracking >= 0 ? t('Stani', 'Stop') : t('Pođi', 'Follow')) + ' · ' + dist + ' m';
      this.button.classList.toggle('following', this.tracking >= 0);
    }
  }
}
