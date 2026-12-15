import { clamp, lerp, mod, random, smooth, TAU } from '../../src/math.ts';
import { fit } from '../../src/art/cover.ts';
import { flock, oval, poly, surface } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { halo, stroke } from '../../v2/src/stone.ts';
import { drawMount } from './rider.ts';
import type { Race, Rider, Cue } from './race.ts';
import { layout, Stamps, Peaks, paints } from './scenery.ts';
import type { Place } from './scenery.ts';
import { Lens, ground, bridgeRail, far } from './road.ts';
import { arch, horseshoe, hurdle, pickup } from './markers.ts';

type ObjectOnRoad = { at: number; kind: 'gate' | 'shoe' | 'bridge' | 'finish' | 'place' | 'horse'; id: number };
type Dust = {
  at: number;
  x: number;
  lift: number;
  vx: number;
  vy: number;
  life: number;
  ttl: number;
  size: number;
  fill: string;
  twinkle: boolean;
};
export class Scene {
  canvas: HTMLCanvasElement;
  c!: Pen;
  lens!: Lens;
  race: Race;
  stamps: Stamps;
  places: Place[];
  mountains!: Peaks;
  shoe = horseshoe();
  private silhouette = surface(342, 450);
  props: ObjectOnRoad[] = [];
  particles: Dust[] = [];
  rng = random(667);
  camera = 0;
  time = 0;
  coast = 0;
  racers: Rider[] = [];
  reduced = false;
  yaw: number[] = [];
  lastBeat: number[] = [];
  private airborne: number[] = [];
  constructor(canvas: HTMLCanvasElement, game: Race, reduced: boolean) {
    this.canvas = canvas;
    this.race = game;
    this.reduced = reduced;
    const track = game.track;
    this.stamps = new Stamps(game.index);
    this.places = layout(track);
    const add = (at: number, kind: ObjectOnRoad['kind'], id = 0) => this.props.push({ at, kind, id });
    this.places.forEach((o, i) => add(o.at, 'place', i));
    track.obstacles.forEach((o, i) => add(o.at, 'gate', i));
    track.shoes.forEach((s, i) => add(s.at, 'shoe', i));
    for (const [a, b] of track.bridges) for (let j = a; j <= b; j++) add(j, 'bridge');
    add(track.length, 'finish');
    this.props.sort((a, b) => b.at - a.at);
    this.yaw = game.pack.map((r) => (r.x > 0 ? -0.86 : 0.89));
    this.airborne = game.pack.map(() => 0);
    this.lastBeat = game.pack.map(() => 0);
    this.resize();
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!(w && h)) return;
    this.c = fit(this.canvas, w, h, Math.min(2, Math.sqrt(2_100_000 / (w * h))));
    const meter = this.canvas.parentElement?.querySelector<HTMLElement>('.vitals');
    this.lens = new Lens(this.race.track, w, h, meter?.offsetTop ?? h);
    this.mountains = new Peaks(this.race.index, w / h);
  }
  private scatter(r: Rider, spark: boolean, n: number, wet = false) {
    const rand = this.rng;
    const paint = paints[this.race.index];
    for (let j = 0; j < n; j++) {
      const ttl = (spark ? 0.37 : 0.22) + rand() * 0.3;
      const x = (rand() - 0.5) * 0.87;
      this.particles.push({
        at: r.d - 0.4 + rand() * 0.7,
        x: r.x + x,
        lift: spark ? 1 : 0,
        vx: (spark ? 4.2 : 1.8) * x,
        vy: (spark ? 3 : wet ? 2.2 : 1) + rand() * (wet ? 3 : 1.8),
        life: ttl,
        ttl,
        fill: spark
          ? j % 2
            ? '#ffef88'
            : '#fffad2'
          : wet
            ? j % 2
              ? '#93dddb'
              : '#fff8bd'
            : j % 3
              ? paint.hot
              : paint.cold,
        size: spark ? 0.05 + rand() * 0.06 : wet ? 0.03 + rand() * 0.034 : 0.031 + rand() * 0.086,
        twinkle: spark,
      });
    }
  }
  effect(event: Cue) {
    if (this.reduced) return;
    const p = this.race.player;
    if (event === 'streak' || event === 'shoe') this.scatter(p, true, event === 'streak' ? 23 : 12);
    if (event === 'hit' || event === 'land' || event === 'splash') this.scatter(p, false, 18, event === 'splash');
  }
  private advance(dt: number) {
    const done = this.race.phase === 'finish';
    if (done && !this.reduced) this.coast += dt;
    // The official result freezes at the line. Keep the runners cantering
    // through the gate on a separate, briefly slowed presentation clock.
    const runout = this.coast * (0.44 - 0.13 * this.coast);
    const pack = (this.racers = this.race.pack.map((r) => {
      if (!done && !r.finish) return r;
      const delta = runout + (r.finish ? Math.max(0, this.race.elapsed - r.finish) : 0);
      const travel = r.speed * delta;
      return { ...r, d: r.d + travel, stride: r.stride + travel / (3.9 + 0.18 * r.speed) };
    }));
    const player = pack[0];
    this.time += dt;
    this.camera = lerp(this.camera, player.x, 1 - Math.exp(-dt * 9));
    this.lens.move(player, this.camera, !this.reduced, this.time);
    for (const r of pack) {
      const id = r.id;
      const onTurn = Math.abs(r.vx) > 1.7;
      const direction = onTurn ? Math.sign(r.vx) : Math.sign(this.yaw[id]) || 1;
      this.yaw[id] = lerp(this.yaw[id], direction * (onTurn ? 1.055 : 0.9), 1 - Math.exp(-dt * 6.55));
      this.airborne[id] = lerp(this.airborne[id], r.height, 1 - Math.exp(-dt * 23));
      const beat = Math.floor(r.stride * 2);
      if (
        beat !== this.lastBeat[id] &&
        !r.finish &&
        r.height === 0 &&
        r.speed > 3 &&
        !this.reduced &&
        Math.abs(r.d - player.d) < 22
      ) {
        this.scatter(r, false, r.wet ? 8 : r.id ? 2 : 4, !!r.wet);
      }
      this.lastBeat[id] = beat;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const f = this.particles[i];
      f.life -= dt;
      f.x += f.vx * dt;
      f.lift += f.vy * dt;
      f.vy -= 7.5 * dt;
      if (f.life <= 0 || f.lift < 0 || f.at < player.d - 5) this.particles.splice(i, 1);
    }
  }
  private scenery(place: Place) {
    const { c, lens, stamps } = this;
    const p = lens.project(place.at);
    const x = p.x + p.q * place.x;
    const size = p.q * place.scale;
    if (x < -size * 0.51 || x > lens.w + size * 0.51) return;
    const dist = p.at - lens.pos;
    const sign = place.x < 0 ? -1 : 1;
    const art = stamps.get(place.kind, place.variant);
    if (dist > 101) c.globalAlpha = clamp((far - dist) / 51);
    if (place.kind === 'lamp' && dist < 55) {
      halo(c, x, p.y - 0.42 * size, size * (0.53 + Math.sin(this.time * 10 + p.at) * 0.03), '#ff7e2d91');
      oval(c, '#ffad4780', x, p.y, size * 0.41, size * 0.098);
    }
    if (place.kind === 'flag' || place.kind === 'lamp') {
      const flap = this.reduced ? 0 : Math.sin(this.time * 5 + p.at);
      c.save();
      c.translate(x, p.y);
      c.transform(sign * (1 + flap * 0.042), flap * 0.036, 0.032 * flap, 1, 0, 0);
      c.drawImage(art, -size * 0.5, -size * 0.896, size, size);
      c.restore();
    } else c.drawImage(art, x - size * 0.5, p.y - size * 0.896, size, size);
    if (dist > 101) c.globalAlpha = 1;
  }
  private horse(r: Rider) {
    const { lens, c } = this;
    const p = lens.project(r.d);
    const x = p.x + p.q * r.x;
    const s = p.unit;
    if (x < -100 * s || x > lens.w + 100 * s) return;
    const height = this.airborne[r.id];
    const bottom = p.y - height * s * 67;
    const dz = r.d - lens.pos;
    if (r.id) {
      const fade = smooth((dz + 4.0) / 2.85) * smooth((127 - dz) / 48);
      if (fade <= 0.01) return;
      const overlap = Math.hypot(dz, r.x - this.racers[0].x);
      c.globalAlpha = fade * (this.race.trial ? 0.48 * smooth(overlap / 1.7) : 1);
      if (c.globalAlpha === 0) {
        c.globalAlpha = 1;
        return;
      }
    }
    oval(c, '#291c2469', x + s * 7, p.y - 9 * s, s * (45 - height * 6), s * (17 - height * 4), 0.022);
    oval(c, '#25192370', x, p.y - 10 * s, s * (29 - height * 10), s * (10 - height * 3));
    if (!r.id && r.kick > 0.7 && !this.reduced) halo(c, x, bottom - 54 * s, 91 * s, '#ffb43270');
    const z = r.d,
      bend = this.race.track.bend;
    const corner = clamp((bend(z + 9) - 2 * bend(z) + bend(z - 9)) * 1.4, -1, 1);
    const lean = clamp(r.vx * 0.128 + corner * 0.48, -1, 1);
    if (c.globalAlpha < 0.999) {
      // Fade an overtaken rider as a whole, without revealing the hidden joints.
      const temp = this.silhouette;
      temp.clearRect(0, 0, 342, 450);
      drawMount(temp, r, 171, 414, 2, this.time, this.yaw[r.id], lean);
      c.drawImage(temp.canvas, x - 85.5 * s, bottom - 207 * s, 171 * s, 225 * s);
    } else drawMount(c, r, x, bottom, s, this.time, this.yaw[r.id], lean);
    if (r.id) c.globalAlpha = 1;
  }
  private dust() {
    const { c, lens } = this;
    for (const f of this.particles) {
      const p = lens.project(f.at);
      const x = p.x + p.q * f.x,
        y = p.y - p.q * f.lift;
      const t = f.life / f.ttl,
        s = f.size * p.q * (f.twinkle ? 1 : 1.6 - t);
      c.globalAlpha = clamp(t * 1.4) * (f.twinkle ? 1 : 0.63);
      if (f.twinkle)
        poly(c, f.fill, [
          x,
          y - s * 2,
          x + s * 0.44,
          y - s * 0.35,
          x + 1.4 * s,
          y,
          x + s * 0.3,
          y + s * 0.23,
          x,
          y + 1.74 * s,
          x - s * 0.26,
          y + s * 0.28,
          x - 1.6 * s,
          y,
          x - s * 0.28,
          y - s * 0.2,
        ]);
      else oval(c, f.fill, x, y, s, s * 0.58, 0.1);
    }
    c.globalAlpha = 1;
  }
  draw(dt: number) {
    if (!this.lens) return;
    this.advance(dt);
    const { c, lens, time: t, race } = this;
    const { w, h, pos } = lens;
    this.mountains.paint(c, w, h, lens.heading, lens.shift * 0.4 - lens.delta);
    if (race.index !== 2)
      flock(
        c,
        mod(t * 15 + w * 0.18 - lens.heading * 107, w + 160) - 68,
        h * 0.204,
        clamp(h / 1180, 0.28, 1.1),
        this.reduced ? 0 : t,
        '#3d373d',
      );
    ground(c, lens);
    const visible: ObjectOnRoad[] = [];
    for (const o of this.props) {
      if (o.at > pos + far) continue;
      if (o.at < pos - 6) break;
      visible.push(o);
    }
    for (const r of this.racers) {
      if (r.d >= pos - 4 && r.d <= pos + 126) visible.push({ at: r.d, kind: 'horse', id: r.id });
    }
    visible.sort((a, b) => b.at - a.at);
    for (const o of visible) {
      switch (o.kind) {
        case 'place':
          this.scenery(this.places[o.id]);
          break;
        case 'bridge':
          bridgeRail(c, lens, o.at);
          break;
        case 'horse':
          this.horse(this.racers[o.id]);
          break;
        case 'finish':
          arch(c, lens.project(o.at), this.reduced ? 0 : t);
          break;
        case 'gate': {
          if (o.at < pos - 0.3 && race.player.height > 0.2 && race.track.obstacles[o.id].kind !== 'water')
            c.globalAlpha = 0.55;
          hurdle(c, race.track.obstacles[o.id], lens.project(o.at));
          c.globalAlpha = 1;
          break;
        }
        case 'shoe': {
          const s = race.track.shoes[o.id];
          if (o.at >= pos) pickup(c, this.shoe, lens.project(o.at), s.lane, this.reduced ? 0 : t);
          break;
        }
      }
    }
    this.dust();
    if (this.reduced) return;
    // Passing streaks stay in the periphery, out of the sight line.
    const speed = smooth((race.player.speed - 16.8) / 3.9);
    if (speed > 0.006) {
      for (let i = 0; i < 18; i++) {
        const k = mod(t * 2.9 + i * 0.137, 1);
        c.globalAlpha = speed * 0.57 * Math.sin(k * Math.PI);
        const left = i % 2 === 0;
        const x0 = w * 0.5 + (left ? -w : w) * (0.381 + k * 0.19);
        const y = h * (0.16 + mod(i * 0.386, 0.83));
        stroke(c, '#ffedcf', 1.1 + k * 1.45, [
          x0,
          y,
          x0 + (left ? -1 : 1) * k * 0.12 * w,
          y + (y - h * 0.36) * k * 0.21,
        ]);
      }
      c.globalAlpha = 1;
    }
    if (race.index === 2)
      for (let i = 0; i < 32; i++) {
        const x = mod(i * 89.6 - t * 11, w),
          y = h * (0.52 + Math.sin(i + t * 0.8) * 0.217);
        c.globalAlpha = 0.58 + 0.34 * Math.sin(t * 3 + i * TAU * 0.12);
        oval(c, '#ffe585', x, y, 1.15, 1.28);
      }
    c.globalAlpha = 1;
    if (this.coast > 0 && race.rank <= (race.trial ? 1 : 3)) {
      const age = this.coast,
        ink = ['#c42b17', '#ffcb60', '#ffedba', '#8b2416'];
      for (let j = 0; j < 88; j++) {
        const side = j % 2 ? 1 : -1;
        const f = mod(j * 0.61804, 1);
        const x = w * 0.5 + side * (0.51 - age * (0.13 + f * 0.44)) * w;
        const y =
          h * (0.67 + mod(j * 0.373, 1) * 0.31 - age * (0.76 + 0.98 * mod(j * 0.717, 1)) + age * age * 1.14);
        const r = clamp(h * 0.005, 1.7, 8);
        const angle = j * 1.276 + age * (7 + 12 * f);
        stroke(c, ink[j % 4], r, [x, y, x + r * 2.96 * Math.sin(angle), y + r * 2 * Math.cos(angle)]);
      }
    }
    if (race.player.rattle > 0.12) {
      const g = c.createRadialGradient(w / 2, h / 2, h * 0.12, w / 2, h / 2, Math.max(w, h) * 0.66);
      g.addColorStop(0, '#b62c1900');
      g.addColorStop(1, '#b62b19ab');
      c.globalAlpha = race.player.rattle;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }
  }
}
