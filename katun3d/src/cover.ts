import { Vector3 } from 'three';
import { readyMenu } from './metrics.ts';
import { icon, openDesk, t, reduced } from '../../pc/core/desk.ts';
import { Brush, clamp, mix, smooth } from './geometry.ts';
import { birds } from './world.ts';
import { house, fence } from './buildings.ts';
import { mount, walkNext } from './stage.ts';
import { land, landscape, pine, rock } from './land.ts';
import { human, animal, type Model } from './people.ts';
import type { Ink } from './ink.ts';

export class Pasture {
  private box: HTMLElement;
  private ink!: Ink;
  private cast: Model[] = [];
  private flight!: (t: number) => void;
  private x = 0;
  private y = 0;
  private z = 0;
  private drift = 0;
  constructor(parent: HTMLElement) {
    this.box = parent;
    const menu = document.getElementById('k-home')!;
    new MutationObserver(() => {
      const brand = menu.querySelector('.p-imprint');
      if (!brand || brand.querySelector('.dimension')) return;
      brand.querySelector('h1')?.setAttribute('aria-label', 'Katun 1876 3D');
      brand.insertAdjacentHTML('beforeend', '<div class="dimension">3D</div>');
      const begin = menu.querySelector<HTMLButtonElement>('[data-pc="begin"]')!;
      const deck = menu.querySelector('.p-deck')!;
      const resuming = !!menu.querySelector('.p-byline');
      const play = begin.cloneNode(true) as HTMLButtonElement;
      play.removeAttribute('data-pc');
      play.classList.add('trail-start');
      play.type = 'button';
      if (resuming) {
        play.className = 'p-text trail-start';
        play.innerHTML = icon('play') + t('U šetnju', 'Walk');
        deck.prepend(play);
      } else {
        play.querySelector('span')!.innerHTML = icon('play') + t('Nađi jagnjad', 'Find the lambs');
        begin.before(play);
        begin.className = 'p-text farm-start';
        begin.innerHTML = icon('leaf') + t('Imanje', 'Farm');
        deck.prepend(begin);
        const regions = deck.querySelector('[data-pc="regions"]');
        if (regions) regions.innerHTML = icon('map') + t('Krajevi', 'Valleys');
      }
      play.onclick = () => {
        walkNext();
        begin.click();
      };
      readyMenu(resuming);
    }).observe(menu, { childList: true });
    window.addEventListener(
      'keydown',
      (event) => {
        const primary = menu.querySelector<HTMLButtonElement>('.primary.trail-start');
        if (
          event.code !== 'Enter' ||
          event.metaKey ||
          event.altKey ||
          event.ctrlKey ||
          !primary ||
          openDesk() ||
          (event.target as Element)?.closest?.('button')
        )
          return;
        event.stopImmediatePropagation();
        event.preventDefault();
        primary.click();
      },
      true,
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        if (this.box.hidden || reduced()) return;
        this.drift = clamp(e.clientX / innerWidth) * 2 - 1;
      },
      { passive: true },
    );
  }
  private build() {
    const { ink } = mount(this.box, true);
    this.ink = ink;
    const l = land(0, 0, true);
    landscape(ink, l);
    this.flight = birds(ink, true);
    const b = new Brush();
    for (const [x, z, h] of [
      [-6, -6, 2.7],
      [-8, -5, 3.6],
      [-9, -4, 3.5],
      [-4, -8, 3.1],
      [7, -8, 5.4],
      [9, -7, 7.2],
      [10, -6, 8.6],
      [5.2, -10, 4.9],
      [3, -14, 3.3],
    ])
      pine(b, x, l.y(x, z), z, h, l);
    const hut = new Brush();
    house(hut, l, 'hut');
    b.stamp(hut, 3.968, -1.151, -5.66, -0.96, 0.739);
    const tiny = new Brush();
    house(tiny, l, 'home', 1, true);
    for (const [x, z, s] of [
      [-4.1, -6, 0.377],
      [-5.43, -7, 0.31],
      [-2.88, -7.1, 0.323],
      [-0.61, -10, 0.272],
    ])
      b.stamp(tiny, x, l.y(x, z) - 0.13, z, 0.371, s);
    const fenceRow = new Brush();
    fence(fenceRow, -3.08, 0, 2.39, 0, 8, 0.595);
    b.stamp(fenceRow, -0.42, -0.195, -1.552, -0.027, 0.78);
    for (let i = 0; i < 37; i++) {
      const x = (l.rand() - 0.5) * 7,
        z = -1.4 - l.rand() * 1.49;
      rock(
        b,
        x,
        l.y(x, z) - 0.064,
        z,
        0.07 + l.rand() * 0.24,
        0.04 + l.rand() * 0.247,
        0.112 + l.rand() * 0.172,
        l,
      );
    }
    b.mesh(ink.props, ink.mat.stone);
    this.cast = [human(ink.castMembers, ink, true, true)];
    this.cast[0].root.position.y = l.y(0, 0);
    this.cast[0].root.rotation.y = -0.71;
    const animals = [
      [-0.746, 0.114, -1.08, 0.663],
      [0.609, 0.204, 0.449, 0.56],
      [0.472, 0.6, 0.31, 0.426],
      [-1.69, -0.79, 1.1, 0.49],
    ];
    for (const [i, [x, z, yaw, size]] of animals.entries()) {
      const a = animal(ink.castMembers, ink.mat.actor, false, i, true);
      a.root.position.set(x, l.y(x, z), z);
      a.root.rotation.y = yaw;
      a.root.scale.setScalar(size);
      this.cast.push(a);
    }
  }
  resize(w: number, h: number) {
    if (!this.ink || this.ink.canvas.parentElement !== this.box) this.build();
    const ink = this.ink;
    ink.fit(w, h);
    const a = w / h,
      k = smooth((a - 0.65) / 0.61);
    this.x = mix(-0.123, -0.198 * Math.min(a, 2.31) * 2.67, k);
    this.y = mix(0.913, 0.631, k);
    this.z = mix(6.8, 3.97, k);
    ink.camera.fov = 38;
    ink.camera.updateProjectionMatrix();
    ink.camera.position.set(this.x, this.y, this.z);
    ink.camera.lookAt(this.x, mix(0.969, 0.914, k), 0);
    ink.camera.updateMatrixWorld();
    const v = new Vector3(mix(0.16, 0.398, k), mix(0.19, 0.392, k), 0.99)
      .unproject(ink.camera)
      .sub(ink.camera.position)
      .normalize();
    ink.setSun(v.x, v.y, v.z, mix(0.125, 0.189, k));
    this.paint(0);
  }
  paint(angle: number) {
    if (this.box.hidden) return;
    const ink = this.ink,
      t = angle / 1.8;
    const camera = ink.camera;
    if (!ink.software)
      camera.position.x +=
        (this.x + Math.sin(t * 0.29) * 0.037 + this.drift * 0.125 - camera.position.x) * 0.11;
    camera.lookAt(this.x, mix(0.969, 0.914, smooth((camera.aspect - 0.65) / 0.61)), 0);
    this.cast.forEach((a, i) => a.pose(t * 0.79 + i * 0.39, 0, 0));
    this.flight(t);
    ink.draw(t);
  }
}
