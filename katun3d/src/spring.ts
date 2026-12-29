import { notify, t } from '../../pc/core/desk.ts';
import { Brush, group, TAU, P, clamp } from './geometry.ts';
import { bridgeZ, river, water } from './land.ts';
import { clearSpace, damp, gap, rotateTo } from './path.ts';
import { headcount, register, supper, type HighlandEstate } from './search.ts';
import { splash } from './music.ts';
import type { Ink } from './ink.ts';
import type { Eyes } from './camera.ts';
import type { Fields } from './world.ts';

const bridge = { x: river(bridgeZ), z: bridgeZ };

// A second route branches off at the crossing. It never blocks the rescue,
// the farm goals, or manual walking. Fishing and tending the fire use the
// same clock as walking, independent of the estate time multiplier.
export class Spring {
  private e: Eyes;
  private s: HighlandEstate;
  private fields: Fields;
  private btn: HTMLButtonElement;
  private fire;
  private flames;
  private fish;
  private ripple;
  private float;
  private spoon;
  private rod;
  private frame = 0;
  private dinner = 0;
  private lastHome = '';
  private cast = -1;
  private stirred = 0;
  private since = 0;
  private following = false;
  private bite = false;
  private land = false;
  private save: () => void;
  private stopEscort: () => void;
  private spot = { x: 0, z: 0 };
  private title = '';
  constructor(
    parent: HTMLElement,
    ink: Ink,
    e: Eyes,
    s: HighlandEstate,
    fields: Fields,
    save: () => void,
    stopEscort: () => void,
  ) {
    this.e = e;
    this.stopEscort = stopEscort;
    this.s = s;
    this.fields = fields;
    this.save = save;
    const btn = (this.btn = document.createElement('button'));
    btn.type = 'button';
    btn.hidden = true;
    btn.className = 'k-supper';
    btn.innerHTML = '<strong></strong><small></small><i></i>';
    btn.onclick = () => this.act();
    parent.append(btn);
    const fire = (this.fire = group(ink.actors));
    const hearth = new Brush();
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        x = Math.sin(a),
        z = Math.cos(a);
      hearth.oval(0.57 * x, 0.06, 0.57 * z, 0.17, 0.14, 0.17, i % 2 ? 0x877767 : 0x5a5250, 7, 4, 0.12);
      if (i % 4 === 0) hearth.rod([0.52 * x, 0, 0.52 * z], [0, 1.28, 0], 0.045, 0.034, P.bark);
      if (i % 2 === 0) hearth.rod([0.42 * x, 0.13, 0.42 * z], [0, 0.22, 0], 0.09, 0.065, 0x713d26);
    }
    hearth.lathe(
      [
        [0.34, 0.16],
        [0.39, 0.29],
        [0.61, 0.34],
        [0.69, 0.28],
        [0.72, 0.32],
        [0.74, 0.32],
      ],
      [0x512b26, 0x492e31, 0x362531, 0x2c1d27, 0xcd8e54],
      16,
    );
    hearth.cap(hearth.ring(0.722, 0.297, 0.297, 0, 0, 0, 16), 0xcc7029);
    hearth.line(
      [
        [-0.3, 0.68, 0],
        [-0.19, 0.94, 0],
        [0, 1.06, 0],
        [0.19, 0.94, 0],
        [0.3, 0.68, 0],
      ],
      0.021,
      0x31232a,
    );
    hearth.rod([0, 0.99, 0], [0, 1.24, 0], 0.018, 0.021, 0x322632);
    hearth.mesh(fire, ink.mat.actor);
    const paddle = new Brush();
    paddle.rod([0.11, 0.68, 0.1], [0.39, 1.15, 0.18], 0.024, 0.035, 0xda904e);
    this.spoon = paddle.mesh(fire, ink.mat.actor);
    this.flames = Array.from({ length: 3 }, (_, j) => {
      const flame = new Brush();
      for (let i = j; i < 12; i += 3) {
        const a = (i * TAU) / 12,
          x = 0.29 * Math.sin(a),
          z = 0.29 * Math.cos(a);
        flame.rod(
          [x, 0.14, z],
          [x * 1.2, 0.34 + 0.14 * Math.sin(i), z * 1.2],
          0.103,
          0.002,
          i % 2 ? 0xff9624 : 0xffda57,
        );
        flame.oval(x, 0.6 + 0.29 * Math.sin(i), z, 0.013, 0.027, 0.013, 0xffb443, 4, 2);
      }
      return flame.mesh(fire, ink.mat.flat);
    });
    const trout = new Brush();
    trout.oval(0, 0, 0, 0.081, 0.105, 0.31, 0x73ac9d, 11, 6);
    trout.oval(0, -0.037, 0, 0.073, 0.069, 0.282, 0xffdc88);
    trout.rod([0, 0, -0.22], [0, 0, -0.39], 0.035, 0.106, 0xe7753a, 5);
    for (const side of [-1, 1]) trout.oval(0.056 * side, 0.028, 0.18, 0.017, 0.019, 0.019, P.ink, 6, 4);
    this.fish = trout.mesh(ink.actors, ink.mat.actor);
    const ring = new Brush();
    ring.join(ring.ring(0, 0.93, 0.93, 0, 0, 0, 24), ring.ring(0.006, 1, 1, 0, 0, 0, 24), 0xc5fbea);
    this.ripple = ring.mesh(ink.actors, ink.mat.flat);
    const bob = new Brush();
    bob.oval(0, 0, 0, 0.088, 0.135, 0.088, 0xff4723);
    bob.rod([0, 0.06, 0], [0, 0.146, 0], 0.085, 0.042, 0xffeb9e);
    const rod = new Brush();
    const bx = bridge.x,
      z = bridgeZ - 4;
    rod.rod([bx + 0.52, 0.49, bridgeZ - 0.43], [river(z) + 0.39, 2.07, z + 0.37], 0.041, 0.014, 0xc18b44, 7);
    rod.rod([river(z) + 0.39, 2.07, z + 0.37], [river(z) + 0.39, water, z + 0.37], 0.009, 0.006, 0xfadeac, 5);
    this.rod = rod.mesh(ink.actors, ink.mat.actor);
    this.float = bob.mesh(ink.actors, ink.mat.flat);
    this.update(0, 0);
  }
  get gathering() {
    return (this.land && register(this.s).meal === 'trout' && register(this.s).returned) || this.dinner > 0
      ? this.fire.position
      : null;
  }
  get nearby() {
    return !this.btn.hidden && this.land;
  }
  private get goal() {
    return register(this.s).meal ? this.spot : bridge;
  }
  talk(name: string) {
    const { meal, found, returned } = register(this.s);
    const text = !(found & 1)
      ? t('Čujem zvonce ispred kuće. Bjela je blizu!', 'I hear a bell by the house. Bjela is close!')
      : !(found & 2)
        ? t('Runa je otrčala niz livadu. Prati psa!', 'Runa ran into the meadow. Follow the dog!')
        : !(found & 4)
          ? t(
              'Zora je prešla most. Tamo skaču i pastrmke!',
              'Zora crossed the bridge. Watch for jumping trout!',
            )
          : !returned
            ? t('Dovedi jagnjad do ovaca.', 'Lead the lambs to their mothers.')
            : !meal
              ? t(
                  'Na mostu je štap. Povuci kad plovak potone!',
                  'I left a rod on the bridge. Pull when the float dips!',
                )
              : meal === 'trout'
                ? t(
                    'Vatra je spremna. Promiješaj čorbu tri puta.',
                    'The fire is ready. Stir the soup three times.',
                  )
                : t(
                    'Sjutra krećemo u planinu. Spremi sjenik i šest snopova!',
                    'We head uphill tomorrow. Pack six hay bundles and build a shed!',
                  );
    notify(name + ' · ' + text);
  }
  act() {
    if (this.btn.hidden) return;
    const p = this.e.person,
      state = register(this.s);
    if (!this.land) {
      if (this.following && p.target) {
        p.stop();
        this.following = false;
        return;
      }
      this.stopEscort();
      p.go(this.goal, this.e.hits);
      this.following = true;
      return;
    }
    p.stop();
    if (!state.meal) {
      if (this.cast < 0) {
        this.cast = 0;
        this.frame = 1;
        splash();
        return;
      }
      if (!this.bite) {
        notify(t('Sačekaj da plovak potone…', 'Wait for the float to dip…'));
        return;
      }
      if (supper(this.s, 'fish')) {
        this.cast = -1;
        this.bite = false;
        this.land = false;
        this.e.look = 0.23;
        this.save();
        splash();
        notify(
          state.returned
            ? t('Pastrmka! Hajde do vatre.', 'A trout! Back to the fire.')
            : t('Pastrmka! Vrati jagnjad pa ćemo večerati.', 'A trout! Bring the lambs back for supper.'),
        );
      }
    } else if (state.returned && this.since >= 0.48) {
      this.frame = 1;
      this.since = 0;
      if (++this.stirred === 3 && supper(this.s, 'serve')) {
        this.dinner = 17;
        this.save();
        notify(t('Večera je spremna! Za put +2 hljeba', 'Supper is ready! +2 loaves for the journey'));
      }
    }
  }
  update(tick: number, dt: number) {
    const { s, e, btn, fire } = this,
      p = e.person,
      state = register(s);
    const home = Array.from(this.fields.plots.values()).find((q) => q.k === 'home');
    const stamp = home?.stamp ?? '';
    if (stamp !== this.lastHome && home) {
      this.lastHome = stamp;
      const spot = clearSpace({ x: home.x + 2.6, z: home.z + 3.7 }, e.hits, 1.12);
      fire.position.set(spot.x, e.l.walkY(spot.x, spot.z), spot.z);
      this.spot = clearSpace({ x: spot.x, z: spot.z + 1.7 }, e.hits);
    }
    fire.visible = !!home;
    this.flames.forEach(
      (m, i) => (m.scale.y = 1 + 0.14 * Math.sin(11 * tick + i * 2.1) + 0.08 * Math.sin(16 * tick + i * 3)),
    );
    this.dinner = Math.max(0, this.dinner - dt);
    this.since += dt;
    this.spoon.rotation.y = -TAU * clamp(this.since / 0.54);
    const phase = (tick % 3.7) / 3.7,
      jump = clamp(phase * 4);
    const z = bridgeZ - 4;
    this.fish.position.set(river(z), water - 0.17 + 2.64 * jump * (1 - jump), z - 0.89 + jump * 1.18);
    this.fish.rotation.x = (jump - 0.5) * 2.5;
    this.fish.visible = jump < 1;
    this.ripple.position.set(river(z), water + 0.046, z + 0.29);
    this.ripple.scale.setScalar(0.1 + 0.88 * clamp((phase - 0.22) * 2.1));
    this.ripple.visible = phase > 0.22 && phase < 0.69;
    this.land = gap(p, this.goal) < (state.meal ? 0.89 : 0.84);
    if (!e.walking || !this.land) {
      this.cast = -1;
      this.bite = false;
    }
    this.rod.visible = this.float.visible = this.cast >= 0;
    if (!e.walking || !this.land) this.frame = 0;
    if (this.following && p.target) {
      const end = p.hops.at(-1) ?? p.target;
      if (gap(end, this.goal) > 1) this.following = false;
    }
    if (this.frame > 0) {
      this.frame -= dt;
      const q = state.meal ? fire.position : { x: river(z) + 0.39, z: z + 0.37 };
      const angle = Math.atan2(p.x - q.x, p.z - q.z);
      e.heading = rotateTo(e.heading, angle + (state.meal ? 0.36 : 0.19), damp(8, dt));
      p.yaw = rotateTo(p.yaw, angle + Math.PI, damp(8, dt));
      e.look += ((state.meal ? 0.46 : 0.89) - e.look) * damp(8, dt);
    }
    if (this.cast >= 0) {
      this.cast += dt;
      const pull = this.cast % 3.8;
      const bite = pull >= 1.7 && pull < 3.28;
      if (bite && !this.bite) splash();
      this.bite = bite;
      this.float.position.set(
        river(z) + 0.39,
        water + (bite ? -0.075 : 0.18) + 0.047 * Math.sin(tick * (bite ? 22 : 4)),
        z + 0.37,
      );
    }
    btn.hidden =
      !e.walking ||
      state.meal === 'shared' ||
      (!state.returned && (!!state.meal || (!this.land && headcount(state.found) < 2)));
    if (btn.hidden) {
      this.following = false;
      return;
    }
    if (!p.target) this.following = false;
    if (this.following && p.target) {
      const to = p.target;
      e.heading = rotateTo(e.heading, Math.atan2(p.x - to.x, p.z - to.z), damp(5, dt));
      if (this.land) {
        p.stop();
        this.frame = 1.2;
        this.following = false;
      }
    }

    const title = !this.land
      ? state.meal
        ? t('Porodična večera', 'Family supper')
        : t('Pecaj na mostu', 'Fish at the bridge')
      : state.meal
        ? t('Promiješaj', 'Stir the pot') + ' · ' + this.stirred + '/3'
        : this.cast < 0
          ? t('Zabaci udicu', 'Cast a line')
          : this.bite
            ? t('Povuci!', 'Reel in!')
            : t('Čekaj trzaj…', 'Wait for a bite…');
    const detail = this.land
      ? this.cast >= 0 && !this.bite
        ? t('Prati plovak', 'Watch the float')
        : t('Dodirni ili R', 'Tap or press R')
      : (this.following ? t('Stani', 'Stop') : t('Pođi', 'Follow')) +
        ' · ' +
        Math.ceil(gap(p, this.goal)) +
        ' m';
    if (this.title !== title + detail) {
      this.title = title + detail;
      btn.firstElementChild!.textContent = title;
      btn.children[1].textContent = detail;
      btn.dataset.action = this.land
        ? state.meal
          ? 'stir'
          : this.cast < 0
            ? 'cast'
            : this.bite
              ? 'reel'
              : 'wait'
        : 'walk';
    }
    btn.style.setProperty(
      '--progress',
      String(
        state.meal
          ? Math.min(this.since / 0.48, 1)
          : this.cast < 0
            ? 0
            : Math.min((this.cast % 3.8) / 1.7, 1),
      ),
    );
  }
}
