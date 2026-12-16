import { clamp, lerp, mod, smooth, TAU } from '../../src/math.ts';
import { oval, poly } from '../../src/art/land.ts';
import type { Pen } from '../../src/art/land.ts';
import { stroke } from '../../v2/src/stone.ts';
import { hoofPhases, type Rider } from './race.ts';

const ink = '#101c28',
  gold = '#ffce69',
  cream = '#ffedbc';
const coats = [
  ['#402227', '#77311f', '#b95224', '#f9a84e', '#16232c', '#40505a'],
  ['#131c29', '#23333e', '#435964', '#a8bdba', '#101827', '#435364'],
  ['#615c60', '#9c9e9a', '#dedac3', '#ffedbf', '#293542', '#778188'],
  ['#542829', '#a34727', '#d57437', '#ffcd6d', '#572823', '#c26536'],
  ['#413432', '#825a3c', '#cd9c61', '#ffe395', '#242330', '#554948'],
  ['#433846', '#6a5660', '#927675', '#ecbc83', '#2d2733', '#66555f'],
];
export const silks = [
  ['#76191d', '#c32b18', '#ff5926', '#ffcf5e'],
  ['#15273b', '#23527e', '#4d88a2', '#cee4de'],
  ['#23403b', '#196553', '#4b9970', '#ffce72'],
  ['#623623', '#bd7420', '#ebad40', '#fff0bf'],
  ['#45283b', '#74354c', '#bc5762', '#fbd09a'],
  ['#233846', '#a99579', '#ecd4a3', '#523e30'],
];
const shapes = new Map<string, Path2D>();
function print(c: Pen, d: string, fill: string, line = '', width = 1.6) {
  let p = shapes.get(d);
  if (!p) {
    p = new Path2D(d);
    shapes.set(d, p);
  }
  c.fillStyle = fill;
  c.fill(p);
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(p);
  }
}

// Tapered bone segments. Each aligns to its two moving joints, so neither
// the contour nor the narrow sunlit edge separates from the hoof.
function limb(
  c: Pen,
  x: number,
  y: number,
  x2: number,
  y2: number,
  a: number,
  b: number,
  dark: string,
  light: string,
) {
  const dx = x2 - x,
    dy = y2 - y;
  const l = Math.max(0.01, Math.hypot(dx, dy)),
    u = dy / l,
    v = -dx / l;
  const p = x - u * a,
    q = y - v * a,
    m = x2 - u * b,
    n = y2 - v * b;
  poly(c, ink, [p, q, x + u * a, y + v * a, x2 + u * b, y2 + v * b, m, n]);
  poly(c, dark, [
    p + 1,
    q + 1,
    x + u * (a - 1.8),
    y + v * (a - 1.8),
    x2 + u * (b - 1),
    y2 + v * (b - 1),
    m + 1,
    n,
  ]);
  poly(c, light, [p + 1, q, x - u * a * 0.39, y - v * a * 0.39, m + 1, n, m, n]);
}
function leg(
  c: Pen,
  pal: string[],
  side: number,
  near: boolean,
  phase: number,
  running: number,
  bob: number,
  lift: number,
  tilt: number,
  stocking: boolean,
) {
  // Four distinct contacts followed by the suspension phase. The near
  // pair pushes back towards the viewer as the far pair reaches forward.
  const legIndex = (near ? 0 : 2) + (side < 0 ? 0 : 1);
  const t = mod(phase - hoofPhases[legIndex], 1);
  const support = 0.255;
  const air = clamp((t - support) / (1 - support));
  const swing = Math.sin(air * Math.PI);
  const reach = running * (t < support ? lerp(-1, 1, t / support) : Math.cos(Math.PI * air));
  const fold = clamp(swing * running + lift * 1.25);
  const rootX = side * (near ? 19 : 13) + tilt * (near ? 0 : 12);
  const rootY = (near ? -84 : -98) + bob;
  const hoofX = rootX + side * (running * (3 + 5 * reach) - 2.5 * fold) + tilt * (near ? -8 : 15);
  const hoofY = (near ? -6 : -29) + reach * (near ? 12 : 10) - fold * (near ? 22 : 29) + lift * (near ? 3 : -5);
  const kneeX = lerp(rootX, hoofX, 0.57) + side * (near ? 3 : 5) + side * fold * 2;
  const kneeY = lerp(rootY, hoofY, 0.53) + fold * (near ? 8 : -8) + reach * 3;
  const dark = near ? pal[1] : pal[0],
    light = near ? pal[2] : pal[1];
  limb(c, rootX, rootY, kneeX, kneeY, near ? 13 : 10, 6.2, dark, light);
  oval(c, ink, kneeX, kneeY, 6.4, 6.2);
  oval(c, dark, kneeX - 0.3, kneeY, 5, 5);
  const pasternX = hoofX + side * 1.2;
  const pasternY = hoofY - 5 + fold * 3;
  limb(c, kneeX, kneeY, pasternX, pasternY, 5.3, 4.6, stocking ? '#ceb991' : pal[0], stocking ? cream : pal[2]);
  c.save();
  c.translate(hoofX, hoofY);
  c.rotate(side * fold * 0.16);
  print(c, 'M-4-6L4-6 6 2 4 6-5 6-6 1Z', ink);
  print(c, 'M-4-3L4-4-2-1-3 4Z', near ? '#91785c' : '#493a35');
  if (fold > 0.38) print(c, 'M-4 1L0 3 4 1 3 5-4 5Z', '#756351');
  c.restore();
}

function neck(c: Pen, pal: string[], stride: number, run: number, air: number, yaw: number) {
  // The horse looks into each turn. Use a continuous shear while its head
  // crosses the rider's shoulder, then expose the profile on the other side.
  c.save();
  c.transform(yaw, 0, 0, 1, 0, 0);
  const nod = run * Math.sin(stride + 1) * 5;
  print(c, 'M-23-86Q-26-121 -4-147Q11-173 42-155L58-136Q33-110 30-72Z', pal[1], ink, 3);
  print(c, 'M10-144Q25-166 42-152L49-139Q30-127 26-85L20-111 18-98Z', pal[2]);
  print(c, 'M25-146Q40-152 47-142L30-129 28-116 27-135Z', pal[3]);
  print(c, 'M13-157Q-18-160-26-117L-15-124-26-102-2-119 9-140 5-126 26-144 36-154Z', pal[4], ink);
  c.translate(41, -147 + nod - air * 8);
  c.rotate(0.02 + run * 0.082 * Math.sin(stride) - air * 0.115);
  print(c, 'M-7-4Q-18-12-13-31Q0-23 1-11Z', pal[2], ink, 2.6);
  print(c, 'M-6-10-12-27-4-17Z', pal[3]);
  print(c, 'M-12-4Q-7-19 10-14L17-28Q22-16 16-9L20 0 31 15 31 22 27 26 17 26 7 17Q-9 19-12-4Z', pal[2], ink, 2.7);
  print(c, 'M-8-8L1-13 10-10 15-20 13-7 19 8 27 18 16 20 3 12-4 18-6 1Z', pal[1]);
  print(c, 'M10-10 17-22 13-6 21 5 16 4Z', pal[3]);
  print(c, 'M-15 2Q-18-17-8-17L6-14-4-7 -2-1-8-5-9 9Z', pal[4]);
  print(c, 'M14-2 18-1 16 2 12 1ZM22 17 30 16 31 22 28 25 19 24 13 21Z', ink);
  stroke(c, ink, 4, [-7, -10, 10, -5, 18, 19, 28, 13]);
  stroke(c, '#da5e21', 1.8, [-7, -10, 10, -5, 18, 19, 28, 13]);
  oval(c, gold, 9, -6, 2.35, 2.35);
  oval(c, gold, 17, 17, 2.7, 2.7);
  // Taut reins lead from the cheek back to both hands.
  stroke(c, ink, 2, [17, 18, 9, 26, -7, 35, -22, 29]);
  stroke(c, '#f6b151', 0.95, [17, 19, 8, 27, -6, 36, -23, 29]);
  c.restore();
}

function rider(
  c: Pen,
  pal: string[],
  side: number,
  stride: number,
  run: number,
  air: number,
  id: number,
  t: number,
) {
  const spring = run * Math.sin(stride - 0.8);
  const low = run * 0.06 + air * 0.11;
  c.save();
  c.translate(side * 4, -108 + spring * 2.8 - air * 3);
  c.rotate(0.072 * side + Math.sin(stride) * 0.018 * run);
  c.scale(1, 1 - low);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.translate(0, -spring * 1.45);
    // Bent knee, loose trousers, leather boot and stirrup
    print(c, 'M9-8Q30-14 42 9L41 31 32 37 18 28Z', '#263846', ink, 2);
    print(c, 'M25-4L36 4 39 18 34 13 36 22 27 12 36 28 30 26 21 7Z', '#52616a');
    print(c, 'M33 28 42 23 40 47 46 53 41 58 31 56 32 42Z', '#49272a', ink, 2);
    print(c, 'M36 30 42 28 37 43 36 52 33 52Z', '#ba6434');
    stroke(c, gold, 1.55, [37, 16, 44, 31, 46, 55, 39, 59, 32, 57]);
    c.restore();
  }
  // White linen sleeves, waistcoat and woven sash
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.translate(0, side * d * 2.5);
    print(c, 'M15-55Q30-56 36-41L44-23 37-13 27-12 17-29Z', '#bc7c4e', ink, 2.5);
    print(c, 'M21-49 29-49 35-38 30-40 38-31 37-26 42-23 36-16 27-18Z', cream);
    print(c, 'M31-39L36-31 31-33 34-27 28-30 28-18 23-30Z', '#e2a660');
    print(c, 'M41-24 35-24 41-22 35-17 31-18 38-14 45-23Z', ink);
    c.restore();
  }
  print(c, 'M-25-48-12-56 14-55 25-48 22-24 18-9 22 0-23 0-18-13Z', pal[1], ink, 2.7);
  print(c, 'M-24-48-14-53-19-39-14-15-20-9Z', pal[2]);
  print(c, 'M13-54 24-48 19-28 18-15 13-7-12-6 15-17 13-31 18-40Z', pal[0]);
  stroke(c, pal[3], 1.6, [-17, -52, -20, -43, -14, -15, 14, -15, 20, -43, 17, -52]);
  stroke(c, pal[3], 1, [-13, -53, -17, -43, -12, -18, 12, -18, 17, -43, 13, -53]);
  if (!id) {
    // Gold thread in the form of the double-headed eagle.
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      print(
        c,
        'M0-39 3-44 7-43 5-42 6-40 3-41 2-37Q7-40 13-42L11-38 8-36 13-37 10-34 6-33 10-31 5-31 4-33 2-29 6-26 3-26 4-23 0-26Z',
        pal[3],
      );
      c.restore();
    }
    print(c, 'M-3-36H3V-31L0-29-3-31Z', pal[0]);
  } else {
    print(c, 'M0-44 11-34 0-23-11-34ZM0-40-6-34 0-28 6-34Z', pal[3]);
    print(c, 'M0-39 6-34 0-29-6-34Z', pal[1]);
  }
  print(c, 'M-21-11Q0-7 21-11L23 1-23 2Z', '#9a301e', ink, 2);
  print(c, 'M-22-10Q-4-5 22-9L21-5-15-5Z', '#f47433');
  stroke(c, gold, 1.3, [-21, -3, -10, -2, 19, -4]);
  const fly = 4 * Math.sin(stride + 1) * run + Math.sin(t * 3) * 3;
  poly(c, ink, [-13, -9, -34, -7 + fly, -53 - run * 13, 4 + fly, -42, 6 + fly, -50, 12 + fly, -26, 9, -12, 2]);
  poly(c, pal[1], [-14, -7, -33, -5 + fly, -47 - run * 13, 3 + fly, -37, 4 + fly, -45, 10 + fly, -27, 7, -13, 0]);
  poly(c, pal[2], [-16, -7, -35, -5 + fly, -47 - run * 12, 3 + fly, -34, -1 + fly]);
  // Collar, ears, windblown hair and a low red Montenegrin cap.
  c.translate(side * 3, -60 + spring * 0.67);
  c.rotate(-side * 0.07);
  print(c, 'M-15 3L-10-1 11-1 15 4 11 11-12 10Z', cream, ink, 1.6);
  print(c, 'M-13-11L12-11 10 3 0 7-11 2Z', '#a75230', ink);
  oval(c, '#eea359', -12, -6, 3.4, 5.6);
  oval(c, '#c46b40', 12, -6, 3.4, 5.6);
  print(c, 'M-13-16 13-15 11-5 14 1 8-1 11 5 6 3 5 7 1 4-5 7-4 3-12 6-9 0-15 2-11-5Z', ink);
  print(c, 'M-11-10L-3-8-8-1-7-6-11-3ZM3-9L9-8 7-2Z', '#40505c');
  print(c, 'M-15-12-14-23Q0-29 14-23L15-12Q3-7-15-12Z', ink, ink, 1.5);
  print(c, 'M-14-22Q0-27 14-22L12-18Q0-15-14-19Z', id ? pal[1] : '#ed3920');
  print(c, 'M-13-22Q-5-25 8-23L-6-22-13-20Z', gold);
  stroke(c, '#615142', 1.2, [-12, -16, -2, -14, 12, -16]);
  c.restore();
}

// Local coordinate origin is the contact patch of the hind hooves.
export function drawMount(
  c: Pen,
  r: Rider,
  x: number,
  foot: number,
  unit: number,
  t: number,
  yaw: number,
  lean: number,
) {
  const pal = coats[r.coat];
  const phase = mod(r.stride, 1),
    cycle = phase * TAU;
  const run = clamp(r.speed / 10);
  const rest = Math.sin(t * 2.2 + r.id);
  const air = smooth(r.height / 0.93);
  const land = r.landed * Math.sin(r.landed * 12);
  const bob =
    (Math.sin(cycle - 1.3) * 4.2 + 1.2 * Math.sin(cycle * 2)) * run +
    rest * (1 - run) * 1.4 +
    land * 32 +
    r.rattle * Math.sin(t * 42) * 5;
  const roll = run * Math.sin(cycle + 0.5) * 0.032 + lean * 0.057;
  c.save();
  c.translate(x, foot);
  c.scale(unit, unit);
  c.lineJoin = 'round';
  for (const side of [-1, 1]) leg(c, pal, side, false, phase, run, bob, air, lean, false);
  c.save();
  c.translate(lean * 4, bob);
  neck(c, pal, cycle, run, air, yaw);
  print(c, 'M-29-72Q-38-125 0-126Q39-126 29-72Z', pal[0], ink, 2.3);
  print(c, 'M-35-113Q-4-123 34-112L37-68 23-57-28-59-38-67Z', '#8b2d21', ink, 2.7);
  stroke(c, gold, 2, [-33, -105, -34, -69, -24, -62, 23, -62, 34, -69, 33, -104]);
  rider(c, silks[r.id], lean, cycle, run, air, r.id, t);
  c.restore();
  for (const side of [-1, 1]) leg(c, pal, side, true, phase, run, bob, air, lean, side === -1 || r.coat === 2);
  c.translate(lean * 2, bob - 81);
  c.rotate(roll);
  // Croup and flanks. The blanket and saddle cantle are above the hips.
  print(
    c,
    'M-33 1Q-36-17-24-28Q-16-35 0-31Q19-35 27-25Q37-15 33 7L28 21 25 31 17 34 9 22 0 17-11 23-17 33-26 30-29 18Z',
    pal[1],
    ink,
    3,
  );
  print(c, 'M-32 7Q-34-27-10-28L-2-23-7-9-11-6-15 12-16 1-21 18-25 9-27 17Z', pal[2]);
  print(c, 'M-31 3Q-29-20-17-24L-10-22-22-16-19-15-27-10-29 6Z', pal[3]);
  print(c, 'M4-27Q24-32 30-12L25-17 28-7 17-14 11 0 6-7Z', pal[2]);
  print(c, 'M7-17L16-13 10-3 17 7 26 2 31-10 31 3 24 24 18 31 14 22 0 12-13 20-11 6-20-3-11 1-6-14Z', pal[0]);
  print(c, 'M-26-26Q-21-32-1-30Q19-34 27-26L22-22Q-3-28-21-21Z', '#693023', ink, 1.9);
  stroke(c, '#e69541', 1.7, [-22, -26, -3, -29, 20, -26]);
  // The tail trails the lateral acceleration and lags the pelvis in flight.
  const swish = lerp(Math.sin(t * 3.3 + r.id) * 5, Math.sin(cycle - 0.7) * 8, run);
  const dx = swish - lean * 21 + 9 * Math.sin(t * 2.25 + r.id) + air * 12;
  const dy = 62 - 14 * run - air * 23 + 4 * Math.cos(cycle) * run;
  c.beginPath();
  c.moveTo(-9, -12);
  c.bezierCurveTo(-11, 12, dx - 4, dy - 18, dx - 18, dy + 3);
  c.lineTo(dx - 7, dy - 4);
  c.lineTo(dx - 11, dy + 9);
  c.quadraticCurveTo(dx + 7, dy + 3, dx + 9, dy - 13);
  c.lineTo(dx + 8, dy);
  c.bezierCurveTo(dx + 21, dy - 23, 10, 10, 9, -11);
  c.quadraticCurveTo(2, -21, -9, -12);
  c.fillStyle = pal[4];
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 2.3;
  c.stroke();
  c.beginPath();
  c.moveTo(-7, -8);
  c.bezierCurveTo(-5, 10, dx + 5, dy - 23, dx - 8, dy - 4);
  c.bezierCurveTo(dx + 12, dy - 24, 3, 13, -2, -9);
  c.fillStyle = pal[5];
  c.fill();
  c.beginPath();
  c.moveTo(5, -9);
  c.bezierCurveTo(4, 16, dx + 17, dy - 23, dx + 3, dy - 1);
  c.strokeStyle = pal[5];
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}
