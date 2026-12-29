import { ready, submitted } from './pacing.ts';
import { type World, world } from '../world/stage.ts';
import { pose, random, stone, wood, tint, water, turn, metal, type V } from '../world/carve.ts';
import { lantern, Hearths, burn, colors, barrel, crate, iron, pine } from '../world/forge.ts';
import { rowan, fir, scrub, boulder, peaks, outcrop } from '../world/highlands.ts';
import { cottage, wall, keep, slate } from '../world/masonry.ts';
import { figure } from '../world/figures.ts';
import { Mill } from './mill.ts';
import { cannon } from '../world/artillery.ts';

export class MillValley {
  private host: HTMLElement;
  private width = 0;
  h = 0;
  private millis = 0;
  private hearths = new Hearths();
  private mill = new Mill(4, 0, 0, -0.42);
  constructor(host: HTMLElement) {
    this.host = host;
  }
  // The canvas migrates between the cover and battle. Remount even at the
  // same screen size when returning from a match or the map editor.
  get w() {
    return world().canvas.parentElement === this.host ? this.width : 0;
  }
  resize(w: number, h: number) {
    if (this.host.hidden) return;
    this.width = w;
    this.h = h;
    const v = world();
    v.mount(
      this.host,
      w,
      h,
      this,
      { night: 0.49, mist: 0.96, portrait: true, wind: 1.1, sun: [-0.84, 1, -0.46] },
      () => 0,
      (k) => this.land(k),
    );
    this.paint(this.millis, true);
  }
  private land(v: World) {
    this.hearths = new Hearths();
    const f = this.hearths,
      dice = random(702),
      r = () => dice();
    const mill = this.mill;
    v.lightBox(0, 22, 0, 596);
    v.fixed((g) => {
      peaks(g, r, -787, -230, 296);
      peaks(g, r, -519, -168, 207, true);
      for (let i = 0; i < 54; i++) {
        const x = r() * 830 - 483;
        g.atPoint(x, -124, r() * 127 - 346, r(), () => outcrop(g, r, 76, 142 + r() * 152, 84, 0x6f7077));
      }
      for (let i = 0; i < 74; i++) {
        const x = r() * 730 - 366;
        g.atPoint(x, -74 + r() * 37, -255 + r() * 196, r(), () => fir(g, 92 + r() * 142, r));
      }
      // The rear wall descends by a flight of heavy stone steps to the mill.
      g.atPoint(129, 0, -87, -0.28, () => {
        wall(g, r, 316, 53, 6, 26, 0xa48f7b);
        for (let j = -4; j <= 4; j++) {
          g.block(32 * j, 55, 0, 31.9, 7, 31, 0xb1a494, stone, 1);
          g.block(32 * j, 64, 0, 21, 17, 22, 0xa89f8e, stone, 1.55);
        }
      });
      g.atPoint(151, 0, -43, -0.16, () => keep(g, f, r, false), 0.85);
      g.atPoint(-224, -12, -67, 0.31, () => keep(g, f, r, true), 0.92);

      g.atPoint(156, -28, -18, 0, () => outcrop(g, r, 81, 45, 66, 0x817b76, 0x576239));
      g.atPoint(147, 10, 28, -0.39, () => rowan(g, 103, r, 0xb3591d));
      g.atPoint(201, -16, 34, -0.21, () => fir(g, 234, r));
      for (let j = 0; j < 19; j++) {
        const x = 130 + j * 8;
        g.block(x, 38 - j * 2.4, -55 + j * 5, 11, 11, 43, 0xb7a489, stone, 1.3);
      }
    });
    // The millrace runs in front of the building and below the field gun.
    v.fixed((g) => {
      for (let j = -9; j < 17; j++) {
        for (let i = -25; i < 11; i++) {
          const x = i * 29,
            z = j * 24;
          const pt = (a: number, b: number): V => [x + a * 29, -13, z + 24 * b];
          g.face(pt(0, 0), pt(0, 1), pt(1, 1), pt(1, 0), 0x1c5357, water);
        }
      }
      g.at(mill.frame.clone(), () => {
        g.block(0, -19, -23, 495, 29, 136, 0x6e6653, stone, 3);
        for (let i = 0; i < 4; i++) {
          const ax = -158 - i * 103;
          g.block(ax, -12, -4, 105, 34, 119, 0x776b62, stone, 2);
          g.atPoint(ax, -18, 49, 0, () => wall(g, r, 104, 24, 3, 12, 0x877d6c));
          g.atPoint(
            ax,
            5,
            -12 + r() * 13,
            r() * 0.23,
            () => cottage(g, f, r, i % 2 ? slate : 0x9c4125),
            0.85,
          );
        }
        millHouseFoot();
        function millHouseFoot() {
          for (let i = -2; i <= 2; i++) {
            g.atPoint(99 + i * 26, -22, 10 + r() * 54, 0.11, () =>
              boulder(g, r, 31 + r() * 10, 30 + r() * 8, 0x727136),
            );
            g.atPoint(-165 + i * 33, -22, r() * 42, 0.11, () => boulder(g, r, 43, 64 + r() * 56, 0x566532));
          }
          for (let j = 0; j < 9; j++)
            g.atPoint(89 + r() * 57, 3, r() * 56, r(), () => scrub(g, r, 8 + r() * 13, 0x778326, true));
        }
      });
      mill.build(g, f, r);
      for (let i = 0; i < 47; i++) {
        const x = -445 + r() * 224,
          z = 131 + r() * 183;
        g.atPoint(x, -18, z, r(), () => boulder(g, r, 27 + r() * 19, 31 + r() * 27, 0x656f3a));
        if (i % 3 === 0 && x < -198) g.atPoint(x, 6, z + 0.7, r(), () => fir(g, 87 + r() * 117, r));
      }
      for (let j = 0; j < 14; j++) {
        const x = -71 - j * 2.44,
          z = 53 + j * 4.6;
        g.atPoint(x, -24, z, 0.21, () => boulder(g, r, 16 + r() * 6, 17 + r() * 14, 0x58602e));
      }
      g.atPoint(-129, 20, 152, 0.18, () => {
        for (let j = -7; j <= 7; j++)
          g.block(0, 0, j * 9.4, 55, 6.3, 9.14, tint(pine, 0.74 + r() * 0.52), wood, 0.81);
        for (const s of [-1, 1]) {
          g.block(s * 24, 16, 0, 3.52, 3.79, 144, 0x79351e, wood, 0.61);
          for (let i = -2; i <= 2; i++) g.block(s * 24, 0, i * 33, 5.36, 43, 5.36, 0x64352a, wood, 0.52);
        }
        lantern(g, 24, 24, -64, f, 1.21);
      });
      for (let k = 0; k < 10; k++)
        g.atPoint(107 + r() * 80, -16, 56 + r() * 71, k, () =>
          boulder(g, r, 23 + r() * 29, 25 + r() * 26, 0x7b7135),
        );
      for (let j = 0; j < 5; j++)
        g.atPoint(114 + r() * 33, 17, 58 + r() * 35, j, () => scrub(g, r, 17, 0x688330));
      for (let i = -1; i <= 1; i++) {
        g.atPoint(95 + i * 20, -14, 171 - i * 16, 0, () => boulder(g, r, 22, 19, 0x6e683c));
      }
    });
    // Foreground gunnery platform.
    v.fixed((g) => {
      g.atPoint(62, 0, 305, -0.27, () => {
        g.block(0, -36, 0, 411, 106, 151, 0x766457, stone, 3);
        g.atPoint(0, -34, -73, 0, () => wall(g, r, 410, 56, 6, 18, 0x8c8376, 1.26));
        for (let j = -4; j <= 5; j++)
          for (let i = -6; i < 7; i++)
            g.block(
              32 * i + (j % 2) * 15,
              19 - r() * 0.53,
              j * 16,
              31.71,
              7,
              15.78,
              tint(0x988577, 0.72 + r() * 0.39),
              stone,
              1.42,
            );
        for (let j = -6; j <= 6; j++) {
          const x = j * 32;
          if (j === -6 || j === -5) continue;
          g.block(x, 31, -68, 31.6, 18, 18, 0x8c8076, stone, 1.69);
          g.block(x, 42, -68, 31.9, 6.3, 21, 0xa49487, stone, 1.5);
          if (j % 2 === 0) {
            g.block(x, 54, -68, 26, 18, 18, 0x8f8173, stone, 1.96);
            g.block(x, 65, -68, 28, 5.4, 20, 0xb3a186, stone, 1.38);
          }
        }
        g.atPoint(58, 23, -45, -0.2, () => colors(g, 168, 0xb7181f, 58));
        g.atPoint(-76, 23, -51, 0, () => barrel(g, 39));
        g.atPoint(-97, 23, -33, -0.33, () => crate(g, 29));
        g.atPoint(106, 23, -25, -0.04, () => barrel(g, 28));
        g.atPoint(79, 23, -25, 0, () => crate(g, 26));
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 3; i++) g.oval(62 + i * 9, 27, -10 + j * 9, 4.4, 4.4, 4.4, iron, metal);
        g.oval(67, 34, -5, 4.4, 4.4, 4.4, iron, metal);
        lantern(g, -63, 68, -64, f, 1.47);
        lantern(g, 92, 69, -64, f, 1.64);
        for (let x = -4; x < 5; x++)
          g.atPoint(-111 + x * 15, 21, r() * 41 - 6, r(), () => scrub(g, r, 13 + r() * 9, 0x647325));
      });
      g.atPoint(208, 9, 259, r(), () => fir(g, 143, r));
      g.atPoint(-203, -24, 328, r(), () => rowan(g, 132, r));
    });
  }
  paint(t: number, force = false) {
    if (this.host.hidden || !ready(this, force)) return;
    const dt = t - this.millis;
    this.millis = t;
    const v = world(),
      tall = v.w < v.h;
    const scale = tall ? Math.min(v.w / 327, v.h / 547) : Math.min(v.h / 400, v.w / 494);
    v.start(
      t,
      (tall ? -4 : 0 - (v.w / scale) * 0.176) + Math.sin(t * 0.21) * 2.1,
      40,
      65,
      scale,
      0.543 + Math.sin(t * 0.17) * 0.013,
    );
    this.hearths.light(v);
    this.mill.turn(v);
    v.lamp(-4, 111, 108, 184, false, 1.56);
    v.lamp(74, 83, 312, 163, false, 1.45);
    cannon(v, pose(14, 23, 286, -1.08, 0, 0, 2.08), 0, 3, 1, 0.3);
    figure(v, { x: 77, y: 23, z: 275, yaw: -0.93, size: 1.32, pose: 'lookout', coat: 'vuk' });
    burn(v, -273, 36, 80, 1.31, 146);
    for (let i = 0; i < 49; i++) {
      const u = (i * 0.172 + t * 0.087) % 1;
      v.sparks.add(
        -135 + u * 231 + Math.sin(i * 12.9) * 73,
        21 + u * 140,
        (i % 3) * 110,
        1.18,
        1.4,
        0xffb54d,
        0.9 * Math.sin(Math.PI * u),
        -1.29,
        -0.46,
      );
    }
    for (let i = 0; i < 41; i++) {
      const u = (t * 0.173 + i * 0.716) % 1;
      const x = -140 + u * 334,
        z = 64 + (i % 9) * 17 + i;
      v.sparks.add(
        x,
        -12.4,
        z,
        8 + (i % 8),
        0.86,
        0x6fcbef,
        Math.sin(u * turn * 0.5) * 0.53,
        -0.68,
        0.17,
        true,
      );
    }
    v.end(dt);
    submitted();
  }
}
