import { world, type World } from '../world/stage.ts';
import { pose, stone, wood, tint, random } from '../world/carve.ts';
import { Hearths, brazier, colors, barrel, crate, burn, post } from '../world/forge.ts';
import { rowan, outcrop, fir, peaks, scrub } from '../world/highlands.ts';
import { wall, cottage, keep, slate, roofTile } from '../world/masonry.ts';
import { figure } from '../world/figures.ts';

export class Dusk {
  private host: HTMLElement;
  private fires = new Hearths();
  private t = 0;
  constructor(host: HTMLElement) {
    this.host = host;
  }
  resize(w: number, h: number) {
    if (this.host.hidden) return;
    const v = world();
    v.mount(
      this.host,
      w,
      h,
      this,
      { night: 0.83, mist: 1, portrait: true, sun: [-0.62, 1, -0.28] },
      () => 0,
      (a) => this.backdrop(a),
    );
    this.paint(this.t);
  }
  private backdrop(v: World) {
    this.fires = new Hearths();
    const r = random(681),
      f = this.fires;
    v.lightBox(40, 7, 45, 523);
    v.fixed((g) => {
      peaks(g, r, -715, -365, 307);
      peaks(g, r, -474, -271, 214, true);
      for (let j = 0; j < 38; j++) {
        g.atPoint(r() * 860 - 370, -163, -242 + r() * 127, r(), () =>
          outcrop(g, r, 74, 73 + r() * 67, 81, 0x646573),
        );
      }
      for (let j = 0; j < 75; j++) {
        g.atPoint(r() * 804 - 370, -81, -287 + r() * 158, r(), () => fir(g, 29 + r() * 89, r, false, 0));
      }
    });
    v.fixed((g) => {
      for (let j = 0; j < 36; j++)
        g.atPoint(r() * 781 - 310, -158, -80 + r() * 187, r(), () =>
          outcrop(g, r, 70, 56 + r() * 67, 69, 0x54565a),
        );
      for (let j = 0; j < 13; j++)
        g.atPoint(83 + (j % 5) * 46 + r() * 23, -126, -148 + ((j / 5) | 0) * 31, r(), () =>
          outcrop(g, r, 66, 137 + r() * 34, 53, 0x77756a, 0x4c632f),
        );
      g.atPoint(146, -5, -109, -0.38, () => keep(g, f, r, true), 0.69);
      g.atPoint(213, -21, -87, 0.39, () => keep(g, f, r, false), 0.67);
      g.atPoint(96, -11, -118, -0.4, () => wall(g, r, 93, 49, 9, 24));
      g.atPoint(181, -10, -72, 0.11, () => wall(g, r, 79, 42, 8, 18));
      for (let j = 0; j < 5; j++) g.block(153 + j * 14, 35, -74 - j * 1.48, 9, 10, 12, 0x978a77, stone, 1);
      g.atPoint(97, 38, -116, -0.37, () => colors(g, 57, 0xbf151b, 29));
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 5; j++) {
          const x = -209 + j * 59 + r() * 17,
            z = -144 + k * 56 + r() * 15;
          g.atPoint(
            x,
            -87 + r() * 22,
            z,
            r() - 0.45,
            () => cottage(g, f, r, r() > 0.45 ? slate : roofTile, 0),
            0.44 + r() * 0.26,
          );
        }
      for (let j = 0; j < 23; j++) {
        const x = r() * 446 - 71;
        g.atPoint(x, -78, r() * 156 - 117, r(), () => fir(g, 60 + r() * 83, r));
      }
    });
    v.fixed((g) => {
      g.at(pose(105, 0, 138, -0.25), () => {
        g.block(0, -51, 80, 870, 93, 300, 0x746a61, stone);
        for (let j = -4; j < 8; j++)
          for (let i = -8; i < 9; i++) {
            const x = i * 28 + (j % 2) * 14;
            g.block(
              x,
              -3.8 - r() * 0.82,
              j * 18,
              27.5,
              8,
              17.52,
              tint(0x847974, 0.7 + r() * 0.47),
              stone,
              1.53,
            );
          }
        g.atPoint(0, -3, -59, 0, () => wall(g, r, 470, 33, 3, 21, 0x928571, 1.65));
        for (let j = -6; j <= 6; j++) {
          g.block(j * 39, 32, -59, 38.3, 7, 25, tint(0xa2947d, 0.81 + 0.25 * r()), stone, 1.89);
          if (j % 2 === 0) {
            g.block(j * 39, 43, -59, 30, 18.66, 19, 0x8a7f6d, stone, 1.71);
            g.block(j * 39, 55, -59, 35, 7.13, 24, 0x9c9078, stone, 1.33);
          }
        }
        for (let j = 0; j < 12; j++)
          g.atPoint(-148 + r() * 355, -2, -39 + r() * 11, r(), () => scrub(g, r, 5 + r() * 10));
        g.atPoint(99, 1, 12, 0.14, () => barrel(g, 38));
        g.atPoint(122, -1, 18, 0.14, () => crate(g, 27));
        g.atPoint(77, -1, 25, 0.14, () => barrel(g, 21));
        g.atPoint(127, 0, 6, -0.48, () => post(g, f, 108), 1.29);
      });
      g.atPoint(177, 0, 100, -0.04, () => colors(g, 151, 0xb6141e, 65));
      g.atPoint(21, 0, 150, 0, () => brazier(g), 1.59);
      g.atPoint(306, -12, 108, 0, () => fir(g, 251, r));
      g.atPoint(-115, -21, 274, 1, () => rowan(g, 170, r));
      for (let i = 0; i < 9; i++)
        g.atPoint(153 + r() * 181, 0, 185 + r() * 92, r(), () => scrub(g, r, 22, 0x455927));
      g.rod([216, 13, 118], [233, 13, 204], 6.21, 0x78502f, wood);
    });
  }
  paint(t: number) {
    if (this.host.hidden) return;
    const dt = t - this.t;
    this.t = t;
    const v = world();
    const tall = v.w < v.h;
    const scale = tall ? Math.min(v.w / 268, v.h / 496) : Math.min(v.h / 311, v.w / 430),
      aspect = v.w / scale;
    v.start(
      t,
      (tall ? 85 : 104 - aspect * 0.192) + Math.sin(t * 0.26) * 2,
      48,
      84,
      scale,
      0.48 + Math.sin(t * 0.16) * 0.009,
    );
    this.fires.light(v);
    burn(v, 21, 39, 150, 1.72, 150);
    v.lamp(49, 104, 214, 195);
    figure(v, { x: 103, y: 0, z: 161, yaw: -0.46, size: 2.03, pose: 'lookout', coat: 'vuk' });
    for (let i = 0; i < 71; i++) {
      const u = (i * 0.718 + t * 0.138) % 1;
      v.sparks.add(
        21 + u * (109 * Math.sin(i * 384) + 59),
        43 + u * 195,
        151 + u * (45 + (i % 31)),
        0.62 + (i % 2),
        1.8,
        0xff982f,
        1 - u,
        -1.3,
        -0.33,
      );
    }
    v.end(dt);
  }
}
