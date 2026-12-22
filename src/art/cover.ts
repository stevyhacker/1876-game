import { clamp, random } from '../math.ts';
import { banner } from './banner.ts';
import {
  crag,
  elevation,
  flock,
  oval,
  pine,
  poly,
  ridge,
  sky,
  skyline,
  sun,
  village,
  wash,
} from './land.ts';
import type { Pen, Point } from './land.ts';
import warrior from './warrior.svg?raw';
import wordmark from './wordmark.svg?raw';
import eagle from './eagle.svg?raw';
import { icon, primary } from './icons.ts';

export function coverMenu(resume: boolean) {
  return `
    <canvas class="panorama" aria-hidden="true"></canvas>
    <canvas class="wind" aria-hidden="true"></canvas>
    <div class="portrait">${warrior}</div>
    <div class="footshade"></div>
    <div class="mast">
      <div class="crest">${eagle}</div>
      <h1 aria-label="Vučji do 1876">${wordmark}<span class="date">1876</span></h1>
    </div>
    <div class="start">${primary('play', resume ? 'Nastavi' : 'Igraj')}</div>
    <nav aria-label="Glavni meni">
      <button data-action="campaign">${icon('map')}<span>Pohod</span></button><i></i>
      <button data-action="help">${icon('gamepad')}<span>Kako igrati</span></button><i></i>
      <button data-action="history">${icon('book')}<span>Zapisi</span></button>
    </nav>
  `;
}

// Two tiles made in memory. Paper has continuous grain and fibres, the ink
// plate has pinholes and hairline scratches where the paper shows through.
export function paper() {
  const r = random(980);
  for (const mask of [false, true]) {
    const side = mask ? 364 : 400;
    // These tiles are read back once at startup and then used as CSS masks.
    // A graphics device change must never freeze a transparent mask into a
    // data URL that would hide the menu buttons and the campaign map.
    const tile = document.createElement('canvas');
    tile.width = tile.height = side;
    const c = tile.getContext('2d', { willReadFrequently: true });
    if (!c) continue;
    const im = c.createImageData(side, side);
    for (let j = 0; j < im.data.length; j += 4) {
      const grain = (r() + r() + r()) / 3;
      im.data[j] = im.data[j + 1] = im.data[j + 2] = mask ? 0 : 255 * grain;
      im.data[j + 3] = mask ? 255 - 60 * grain ** 4 : 255;
    }
    c.putImageData(im, 0, 0);
    if (mask) c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 4400; i++) {
      c.globalAlpha = r() * 0.74;
      const len = r() ** 7;
      const x = r() * side,
        y = r() * side;
      const color = r() < 0.5 ? '#3c2919' : '#fcf5db';
      if (i % 9) oval(c, color, x, y, 0.4 + 1.2 * len, 0.3 + 0.9 * r(), r() * 6);
      else poly(c, color, [x, y, x + len * 17, y - len * 7, x + len * 8, y + 1 - len * 3]);
    }
    const url = tile.toDataURL();
    if (url === 'data:,' || c.isContextLost?.() || !c.getImageData(0, 0, 1, 1).data[3]) continue;
    document.documentElement.style.setProperty(mask ? '--worn' : '--paper', `url(${url})`);
  }
}

export function fit(canvas: HTMLCanvasElement, w: number, h: number, cap = 2) {
  const scale = Math.min(cap, window.devicePixelRatio || 1, Math.sqrt(3_600_000 / (w * h)));
  const c = canvas.getContext('2d')!;
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  c.scale(scale, scale);
  return c;
}

function landscape(c: Pen, w: number, h: number, small: boolean, hx: number, hy: number, hh: number) {
  const r = random(1876);
  sky(c, w, h, ['#e7b979', '#f7dfae', '#ffe7b4', '#ec9951'], 35, 0.4);
  sun(c, hx + hh * 0.39, hy + hh * 0.273, hh * 0.226, '#ffedbc', '#ffdb86a0');
  c.save();
  // Crop the valley on tall displays so houses and trees keep their proportions.
  const sx = Math.max(w / 1600, h / 1100);
  const valleyX = small ? 220 - (w / sx) * 0.097 : 0;
  c.scale(sx, h / 900);
  c.translate(-valleyX, 0);
  const edge = small ? -78 : 0;
  const normalize = (points: number[]) =>
    points.map((p, i): Point => [(1600 * i) / (points.length - 1), p + edge]);
  const ranges = [
    skyline(
      normalize([490, 545, 574, 607, 593, 547, 565, 517, 536, 491, 455, 530, 608, 599, 553, 453, 436]),
      52,
      98,
    ),
    skyline(
      normalize([538, 561, 620, 619, 659, 597, 614, 586, 507, 535, 610, 665, 660, 591, 549, 594, 518]),
      49,
      181,
    ),
    skyline(
      normalize([573, 626, 661, 659, 690, 689, 637, 651, 601, 623, 704, 680, 632, 589, 598, 577, 582]),
      38,
      287,
    ),
    skyline(
      normalize([726, 681, 680, 706, 725, 742, 743, 687, 672, 687, 692, 686, 679, 632, 653, 626, 632]),
      31,
      32,
    ),
    skyline(
      normalize([720, 744, 770, 754, 778, 764, 740, 733, 667, 680, 678, 660, 692, 693, 725, 715, 642]),
      18,
      42,
    ),
  ];
  const inks = [
    ['#bdaca0', '#efcea0', '#988d81', '#ffe1af'],
    ['#879492', '#d8bc90', '#667583', '#f7deb0'],
    ['#536e73', '#a9a283', '#395767', '#eed39e'],
    ['#435756', '#727454', '#304752', '#e6b06b'],
    ['#213740', '#324540', '#192c34', '#6b704d'],
  ];
  for (let i = 0; i < ranges.length; i++) {
    ridge(c, ranges[i], 902, inks[i], 333 + i, i === 3 ? 0.62 : 1);
    if (i >= 2)
      for (let j = 0; j < 155; j++) {
        const x = r() * 1600;
        const y = elevation(ranges[i], x) + 9 * r() + 3;
        pine(c, x, y, 5 + r() * i ** 2, inks[i][2], r);
      }
    if (i === 3) village(c, 220, elevation(ranges[3], 220) + 4, small ? 0.66 : 0.88, false);
  }
  for (const side of [-1, 1]) {
    c.save();
    if (side === 1) {
      c.translate(1600, 0);
      c.scale(-1, 1);
    }
    for (let i = 0; i < 23; i++) {
      const x = r() * 170;
      pine(c, x, 807, 40 + r() * (168 - x * 0.83), '#142931', r, '#354238');
    }
    c.restore();
  }
  c.fillStyle = wash(c, 680, 900, ['#10222c00', '#101c26e1', '#101821']);
  c.fillRect(0, 678, 1600, 222);
  for (let i = 0; i < 85; i++) {
    const x = r() * 1710 - 55;
    crag(
      c,
      x,
      897 + r() * 15,
      25 + r() * 135,
      10 + ((95 * Math.abs(800 - x)) / 800) * r(),
      ['#091824', '#192932', '#544b37'],
      r,
    );
  }
  c.restore();
}

export class Cover {
  el: HTMLElement;
  wind!: Pen;
  width = 0;
  height = 0;
  hh = 0;
  hx = 0;
  hy = 0;
  small = false;

  constructor(el: HTMLElement) {
    this.el = el;
    const motes = document.createElement('div');
    motes.className = 'motes';
    const r = random(113);
    motes.innerHTML = Array.from(
      { length: 35 },
      () =>
        `<i style="left:${(r() * 105).toFixed(2)}%;--n:${(2 + 5 * r()).toFixed(1)}px;animation-delay:-${r() * 10}s;animation-duration:${5 + 5 * r()}s"></i>`,
    ).join('');
    this.el.appendChild(motes);
  }

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
    const small = (this.small = w / h <= 1.03);
    const hh = (this.hh = small ? h * 0.724 : clamp(w * 0.61, h * 1.02, h * 1.24));
    const hx = (this.hx = (small ? 0.611 : 0.755) * w - hh * 0.424);
    const hy = (this.hy = small ? h * 0.276 : -0.013 * h);
    const picture = this.el.querySelector<HTMLElement>('.portrait')!;
    picture.style.cssText = `left:${hx}px;top:${hy}px;height:${hh}px;width:${(hh * 820) / 920}px`;
    const c = fit(this.el.querySelector('.panorama')!, w, h);
    this.wind = fit(this.el.querySelector('.wind')!, w, h, 1.4);
    landscape(c, w, h, small, hx, hy, hh);
    this.paint(0);
  }
  paint(time: number) {
    const { wind: c, width: w, height: h, hx, hy, hh, small } = this;
    c.clearRect(0, 0, w, h);
    const bw = Math.max(0.52 * hh, w - hx - 0.32 * hh);
    const x = hx + 0.517 * hh;
    const y = hy + 0.202 * hh;
    poly(c, '#573528', [
      x,
      y,
      x - 2,
      y - 38,
      x + 4,
      y - 32,
      x + hh * 0.126,
      y + hh * 0.48,
      x + hh * 0.11,
      y + hh * 0.5,
    ]);
    banner(c, x, y, bw, hh * 0.377, time, true);
    const length = small ? 0.9 * w : 0.65 * w;
    const dx = ((time * 16 + 0.146 * w) % (length + 180)) - 30;
    const dy = (small ? 0.53 : 0.556) * h - Math.sin(time * 0.32) * 6;
    flock(c, dx, dy, clamp(h / 1060, 0.4, 0.93), time, '#273239');
  }
}
