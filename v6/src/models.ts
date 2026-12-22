import { oval, poly, pine, surface, type Pen } from '../../src/art/land.ts';
import { random, mod } from '../../src/math.ts';
import { ink, path, stroke, box, halo } from '../../v2/src/stone.ts';
import { boulders, tree, type Palette } from '../../shared/country.ts';
import { fence, house, lamp, sheep, smoke } from '../../shared/homestead.ts';
import { koliba } from './cover.ts';
import { wild, board, type Spot, type Year, type Animal, type Kind } from './year.ts';
import type { Meadow } from './land.ts';

function dairy(c: Pen) {
  for (let j = 0; j < 3; j++) {
    const x = j * 13 - 6,
      y = (j % 2) * 3;
    box(c, ink, x - 6, y - 10, 14, 11);
    box(c, '#cd7320', x - 5, y - 8, 12, 8);
    oval(c, '#ffe599', x + 1, y - 8, 7, 4);
  }
}
function hay(c: Pen, x: number, y: number, s: number, snow = false) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  const r = random(559);
  oval(c, '#543b1b6b', 10, -2, 49, 14);
  stroke(c, ink, 6, [0, 0, -3, -94]);
  path(c, 'M-47-10Q-33-75-2-80Q30-78 45-8Q21 12-14 5Z', '#d88121', '#64321d', 3);
  poly(c, '#fcb634', [-44, -10, -25, -60, 0, -81, 16, -69, 17, -30, 12, -14, 2, 4]);
  for (let j = 0; j < 98; j++) {
    const u = r() * 1.84 - 0.94,
      v = r();
    const y = -v * 61 - 5,
      x = u * (43 - v * 24);
    poly(c, u > 0 ? (r() > 0.5 ? '#8d3f1d' : '#c56722') : r() > 0.5 ? '#f7ca4e' : '#ffea93', [
      x,
      y,
      x - u * 6,
      y - 13 * r(),
      x + 2,
      y - 4,
    ]);
  }
  if (snow) path(c, 'M-38-37Q-19-90 3-82Q25-80 30-47L18-42L5-57L-8-50L-23-52Z', '#fff6dc');
  c.restore();
}
function structure(c: Pen, k: Kind, p: Palette, snow: boolean) {
  const r = random(125);
  if (k !== 'pine' && k !== 'garden' && k !== 'wall') {
    oval(c, snow ? '#35476768' : '#62502d75', 0, 0, 63, 19);
    oval(c, snow ? '#ededde' : '#d9aa60', 0, -4, 63, 19);
    if (k !== 'fire' && k !== 'pen') fence(c, -48, 1, 41, 17, 4, true);
  }
  switch (k) {
    case 'hut':
      koliba(c, -6, -2, 0.395, snow);
      break;
    case 'home':
      house(c, 'home', 1, -1, 1.21, snow);
      break;
    case 'barn':
      house(c, 'barn', -1, 0, 1.07, snow);
      hay(c, 39, 6, 0.46, snow);
      break;
    case 'pen':
      fence(c, -63, -4, 61, -28, 5, true);
      fence(c, -2, -32, 65, 20, 5, true);
      house(c, 'pen', 0, 0, 0.9, snow);
      fence(c, -61, -4, 51, 21, 5, true);
      fence(c, 8, 18, 54, -29, 5, true);
      break;
    case 'dairy':
      koliba(c, 3, -5, 0.344, snow);
      dairy(c);
      break;
    case 'sawmill':
      house(c, 'saw', 0, 0, 1.13, snow);
      break;
    case 'quarry':
      house(c, 'pit', 0, 0, 1.12, snow);
      break;
    case 'spring':
      house(c, 'well', 0, 0, 1.32, snow);
      break;
    case 'haystack':
      fence(c, 5, -21, 53, 11, 5);
      hay(c, 17, -8, 0.84, snow);
      hay(c, -24, 1, 0.63, snow);
      hay(c, 42, 4, 0.49, snow);
      fence(c, 13, 15, 42, -10, 4);
      break;
    case 'orchard':
      for (let i = 0; i < 3; i++) {
        const x = i * 39 - 38,
          y = i % 2 ? 1 : -16;
        tree(c, x, y, 70 + (i % 2) * 18, p, r);
        if (!snow)
          for (let j = 0; j < 9; j++)
            oval(c, '#b52718', x + (r() - 0.5) * 43, y - 55 + (r() - 0.5) * 31, 3.6, 4.1);
      }
      break;
    case 'pine':
      for (let j = 0; j < 3; j++)
        pine(c, j * 29 - 30, -6, 88 + r() * 40, p.tree[0], r, snow ? p.tree[3] : p.tree[2]);
      break;
    case 'garden':
      fence(c, -38, -5, 77, 18, 6);
      for (let i = 0; i < 47; i++) {
        const x = (r() - 0.5) * 66,
          y = x * 0.2 - r() * 27;
        stroke(c, '#446738', 2, [x, y, x + 3, y - 19]);
        oval(c, snow ? '#fff8e3' : ['#b9211c', '#ffd249', '#ffecc0'][i % 3], x + 3, y - 20, 4.8, 4.7);
      }
      break;
    case 'wall':
      for (let j = 0; j < 3; j++) fence(c, -47, -13 - j * 8, 97, 24, 9, true);
      break;
    case 'fire':
      for (let j = 0; j < 9; j++) boulders(c, Math.cos(j * 0.71) * 25, Math.sin(j * 0.71) * 10, 14, p, r);
      stroke(c, '#693721', 7, [29, 8, 57, -5]);
      stroke(c, ink, 4, [34, 8, 35, 13]);
      stroke(c, ink, 4, [53, -2, 54, 6]);
      break;
  }
}
export function plate(c: Pen, p: Palette, item: Spot, snow: boolean) {
  const r = random(567);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (wild(item.kind)) {
    switch (item.kind) {
      case 'forest':
        for (let j = 0; j < 7; j++)
          tree(
            c,
            (j % 4) * 29 - 46,
            -24 + Math.floor(j / 4) * 22,
            47 + r() * 84,
            p,
            r,
            j === 0 || j > 2 || snow,
          );
        break;
      case 'stone':
        boulders(c, 3, -21, 81, p, r);
        boulders(c, -25, 4, 65, p, r);
        boulders(c, 41, 2, 42, p, r);
        break;
      case 'grass':
      case 'pasture': {
        const grass = item.kind === 'grass';
        oval(c, snow ? '#d1d9d5' : grass ? '#bca243' : '#609339', 1, 0, 68, 33);
        oval(c, snow ? '#efebe4' : grass ? '#ddbb58' : '#a8c84b', 1, -3, 67, 33);
        for (let j = 0; j < 197; j++) {
          const x = (r() - 0.5) * 133,
            y = (r() - 0.5) * 59 * Math.sqrt(1 - (x / 67) ** 2);
          const k = grass ? 17 : 9;
          poly(c, snow ? '#acbec6' : j % 3 ? p.grass[1] : p.grass[3], [
            x - 2,
            y,
            x - 3,
            y - k * 0.91,
            x,
            y - 2,
            x + 6,
            y - k * 0.8,
            x + 3,
            y,
          ]);
        }
        if (!grass) {
          fence(c, -53, -21, 44, -15, 4);
          fence(c, -9, -36, 69, 17, 5);
        } else hay(c, -12, -12, 0.66, snow);
        break;
      }
    }
  } else structure(c, item.kind, p, snow);
}
const plates = new Map<string, HTMLCanvasElement>();
function spot(f: Meadow, i: number, z: Spot, s: Year, active: boolean) {
  const { x, y } = f.sites[i],
    c = f.c,
    t = s.time,
    k = z.kind,
    u = f.scale,
    hot = s.season === 3;
  const key = s.season + k + f.p.sky[0];
  if (!plates.has(key)) {
    const ctx = surface(186, 192, 1.75);
    ctx.translate(91, 140);
    plate(ctx, f.p, z, hot);
    plates.set(key, ctx.canvas);
  }
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  if (active) {
    oval(c, '#fff4a841', 0, -4, 73, 39);
    c.beginPath();
    c.ellipse(0, -4, 70, 39, 0, 0, Math.PI * 2);
    c.lineWidth = 3;
    c.strokeStyle = '#fff7ba';
    c.stroke();
  }
  if (z.build > 0) {
    const r = random(i);
    fence(c, -57, -12, 71, 24, 6);
    fence(c, 14, 12, 51, -26, 4);
    for (let j = 0; j < 5; j++) boulders(c, r() * 75 - 45, -r() * 24, 22, f.p, r);
    for (const x of [-32, 0, 32]) {
      box(c, ink, x, -60, 6, 57);
      box(c, '#e9ac5e', x + 1, -60, 2, 56);
    }
    stroke(c, '#61351f', 7, [-35, -52, 34, -42]);
    for (let j = 0; j < 6; j++) {
      const a = mod(t * 1.3 + j * 0.166, 1);
      oval(c, '#ffe0a7a9', j * 13 - 34, -a * 44, 5 + 5 * a, 5 + 4 * a);
    }
    box(c, ink, -41, -22, 82, 10);
    box(c, '#ffd03f', -39, -20, 78 * (1 - z.build / 3.7), 6);
  } else {
    if (z.active > 0) {
      const v = Math.sin(z.active * Math.PI * 2);
      c.scale(1 - v * 0.032, 1 + v * 0.04);
    }
    c.drawImage(plates.get(key)!, -91, -140, 186, 192);
    if (k === 'hut' || k === 'home' || k === 'dairy')
      smoke(c, k === 'home' ? 15 : 14, k === 'home' ? -112 : k === 'hut' ? -109 : -96, 1, t + i, 1.52);
    if (z.level > 1) for (let j = 0; j < z.level; j++) oval(c, '#ffce5a', 18 + j * 8, -26, 3, 3);
    if (k === 'fire') {
      halo(c, 0, -16, 62, '#ffb7338e');
      for (let j = 0; j < 6; j++) {
        const t1 = mod(t * 2 + j * 0.38, 1);
        poly(c, j % 2 ? '#fc561a' : '#ffd94d', [-17 + j * 4, 0, -17 + j * 6, -14 - t1 * 26, -1 + j * 4, 0]);
      }
    }
    if (k === 'pasture' && s.destination === i) {
      c.strokeStyle = '#fff6a2';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(0, 1, 70, 35, 0, 0, (Math.PI * 2 * s.graze) / 3.2);
      c.stroke();
    }
  }
  c.restore();
}
function worker(
  c: Pen,
  a: Animal,
  x: number,
  y: number,
  s: number,
  face: number,
  t: number,
  skirt: boolean,
  busy: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(face * s, s);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const pace = Math.min(1, Math.hypot(a.vx, a.vy) / 60);
  const cycle = a.walk / 7.7,
    bob = -Math.cos(cycle * 2) * pace * 1.35 + 0.46 * Math.sin(t * 3 + a.offset);
  const swing = pace * Math.sin(cycle);
  oval(c, '#2d281e65', 2, 0, 17, 5);
  for (let j = 0; j < 2; j++) {
    const phase = cycle + j * Math.PI,
      v = pace * Math.sin(phase),
      dx = (j ? 1 : -1) * 3.5 + 10 * v,
      dy = -2 - pace * 6 * Math.max(0, Math.cos(phase));
    const knee = dx * 0.49 + 1 + Math.max(0, -dy - 2) * 0.85;
    stroke(c, ink, 6.6, [-2, -21 + bob, knee, -12 + bob * 0.45, dx, dy - 1, dx + 3.5, dy]);
    stroke(c, j ? '#efc683' : '#ba854a', 3.2, [knee, -13 + bob * 0.45, dx, dy - 2]);
    stroke(c, '#964916', 2.6, [dx - 1, dy - 1, dx + 3.5, dy]);
  }
  c.translate(0, bob);
  // The far sleeve swings in counterphase with the nearer one.
  const reach = skirt ? 14 : 8 - 9 * swing;
  stroke(c, ink, 7, [5, -41, 8, -32, reach, -26]);
  stroke(c, '#d1a96b', 4, [5, -41, 8, -32, reach, -26]);
  if (skirt) path(c, 'M-9-28L7-26L15-6L-15-5Z', '#31515b', ink, 2);
  else path(c, 'M-8-26L8-24Q14-16 7-10L1-12L-6-11Q-15-15-8-26Z', '#2f4d66', ink, 2);
  if (skirt) {
    poly(c, '#ffe6b1', [-5, -27, 6, -26, 11, -8, -5, -8]);
    stroke(c, '#b14529', 1.5, [-5, -11, 10, -11]);
  }
  path(c, 'M-9-28L-12-41Q-6-48 4-46L10-39L9-25L0-21Z', skirt ? '#922c20' : '#bc341b', ink, 2.4);
  poly(c, '#ffefc3', [1, -45, 6, -44, 8, -33, 5, -29]);
  stroke(c, '#ffcd62', 1.8, [0, -44, 4, -28, -6, -26]);
  for (let q = 0; q < 3; q++) oval(c, '#ffda74', -2 + q, -40 + q * 4, 1.25, 1.25);
  stroke(c, '#3d211c', 4, [-8, -25, 8, -26]);
  stroke(c, '#cd8737', 1.8, [-8, -25, 8, -26]);
  path(c, 'M-7-47L-8-57Q-6-63 6-59L8-54L11-51L9-50L8-46L2-44Z', '#efab61', ink, 1.8);
  poly(c, '#62301a', [-9, -57, 1, -58, -3, -54, -4, -49, -8, -49]);
  oval(c, ink, 6, -54, 1.1, 1.3);
  if (skirt) {
    path(c, 'M-10-49Q-15-64-2-65Q6-66 10-59L2-58L-5-48L-4-43L-18-39Z', '#cd311b', ink, 2);
    stroke(c, '#ff8652', 1.6, [-10, -52, -8, -59, -2, -62]);
  } else {
    path(c, 'M-10-54L-10-63L8-64L10-57Z', '#232126', ink, 2.1);
    path(c, 'M-10-63Q-5-67 7-65L9-61L-10-59Z', '#c82c1e', ink, 1.6);
    stroke(c, '#562914', 2.7, [2, -48, 6, -50, 10, -49]);
  }
  const dx = skirt ? 12 + swing * 3 : 2 + swing * 9 + 11 * Number(busy);
  const dy = busy ? -38 + Math.cos(t * 17) * 8 : skirt ? -29 : -24 + Math.abs(swing) * 3;
  const elbow = skirt ? -6 : -7 + swing * 4;
  stroke(c, ink, 8, [-7, -40, elbow, -32, dx, dy]);
  stroke(c, '#ffe7b8', 4.8, [-7, -40, elbow, -32, dx, dy]);
  if (skirt) {
    const lift = Math.max(0, swing) * 6;
    stroke(c, ink, 3.3, [dx + 1, -1 - lift, dx + 5, -53, dx + 2, -56, dx - 1, -54]);
    stroke(c, '#bc7a37', 1.2, [dx + 1, -2 - lift, dx + 5, -53, dx + 2, -56]);
  } else if (busy) {
    stroke(c, '#713817', 3, [dx, dy, dx + 8, dy - 19]);
    stroke(c, '#262227', 5, [dx + 4, dy - 20, dx + 13, dy - 17]);
  }
  oval(c, ink, dx, dy, 3.9, 3.7);
  oval(c, '#f0ad67', dx, dy, 2.55, 2.45);
  c.restore();
}
function dog(c: Pen, x: number, y: number, s: number, a: Animal, dir: number) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  c.lineCap = 'round';
  oval(c, '#211d196e', 0, 0, 20, 4);
  for (let j = 0; j < 4; j++) {
    const i = (j < 2 ? -1 : 1) * 9 + (j % 2) * 3,
      k = a.walk / 7 + (j === 0 || j === 3 ? 0 : Math.PI);
    stroke(c, ink, 3.4, [i, -12, i + 4 * Math.sin(k), -1 - Math.max(0, 4 * Math.cos(k))]);
  }
  stroke(c, ink, 5, [-11, -13, -22, -18 + 2 * Math.sin(a.walk / 8), -25, -26]);
  path(c, 'M-19-15L-9-21L5-19L14-27L18-21L26-19L21-15L15-15L11-7L-13-7Z', '#513324', ink, 2.2);
  poly(c, '#fff3cd', [1, -19, 13, -26, 9, -16, 12, -9, 5, -7]);
  poly(c, ink, [11, -25, 13, -34, 18, -26, 22, -28, 20, -20]);
  c.restore();
}
function direction(f: Meadow, a: Animal) {
  return f.small ? (Math.abs(a.vy) > 3 ? Math.sign(a.vy) : a.face) : a.face;
}
export function drawVillage(f: Meadow, s: Year, highlight: number, low: boolean) {
  const { c, scale: u } = f,
    m = board(s),
    t = s.time;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  f.paint(s, t, low);
  const layers: { y: number; draw: () => void }[] = [];
  m.forEach((p, i) => {
    if (p) layers.push({ y: f.sites[i].y, draw: () => spot(f, i, p, s, i === highlight) });
  });
  const busy = m.some((p) => p?.build);
  for (const a of [s.hand, s.guide, s.dog, ...s.sheep]) {
    const { x, y } = f.map(a),
      dir = direction(f, a);
    let draw;
    if (a === s.hand || a === s.guide)
      draw = () => worker(c, a, x, y, u * 1.1, dir, t, a === s.guide, busy && a === s.hand);
    else if (a === s.dog) draw = () => dog(c, x, y, u, a, dir);
    else
      draw = () =>
        sheep(
          c,
          x,
          y,
          u * (a.offset < 0.86 ? 0.9 : 1.12),
          Math.hypot(a.vx, a.vy) > 29 ? a.walk / 5 : t * 2.5 + a.offset,
          dir,
          Math.hypot(a.vx, a.vy) > 29,
          a.offset > 5.71,
        );
    layers.push({ y, draw });
  }
  layers.sort((a, b) => a.y - b.y);
  for (const item of layers) item.draw();
  const night = f.shade(s, low);
  m.forEach((p, i) => {
    if (!p || p.build || !['home', 'hut', 'dairy', 'barn'].includes(p.kind)) return;
    if (night < 0.15 && !(p.kind === 'home' && s.heat)) return;
    const { x, y } = f.sites[i];
    c.globalAlpha = p.kind === 'home' && s.heat ? 1 : night;
    lamp(c, x - u * 18, y - u * 20, u * 56, t);
    lamp(c, x + u * 17, y - u * 21, u * 38, t);
  });
  c.restore();
}
