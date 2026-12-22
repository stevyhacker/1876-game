import { Meadow } from '../../v6/src/land.ts';
import { drawVillage } from '../../v6/src/models.ts';
import { board, find, siteAt } from '../../v6/src/year.ts';
import { token } from '../../v6/src/produce.ts';
import { box, ink, halo, stroke, path } from '../../v2/src/stone.ts';
import { oval, poly, type Pen } from '../../src/art/land.ts';
import { age, field, type Farm, type Person, type Extra, type Stock } from './household.ts';

const signs: Record<Extra, string> = {
  wool: '<path fill="#f7edd3" d="M8 32Q-2 29 6 19Q2 10 13 10Q16-1 24 7Q35 5 33 16Q43 22 33 28Q32 39 20 34Q12 40 8 32Z"/><path d="M13 26Q3 17 18 15Q29 9 30 21Q30 32 19 28Q12 22 21 20" fill="none" stroke="#9a7257"/>',
  rug: '<path fill="#a72817" d="M6 4L35 6L32 36L4 33Z"/><path fill="#ffcd65" d="M22 9L30 21L18 31L8 18Z"/><path stroke="#fbc360" d="M10 4V1M17 4V1M24 4V1M30 4V1M8 39V34M15 39V35M22 39V35M28 39V35"/><path fill="#1a4947" d="M20 15L24 20L19 24L15 19Z"/>',
  rye: '<path stroke="#7e5118" d="M12 39L23 4M17 37L29 10"/><path fill="#ffd568" d="M16 30L8 19L16 22L10 11L19 16L22 2L26 15L34 12L27 21L33 23Z"/>',
  flax: '<path stroke="#146643" d="M9 39L20 9L31 33M19 39L24 17"/><path fill="#9299ef" d="M17 3L23 11L32 7L31 16L37 23L25 24L19 32L14 24L4 22L11 15L7 8L15 11Z"/><circle cx="20" cy="17" r="5" fill="#ffcd5a"/>',
  cabbage:
    '<circle fill="#6b913b" cx="20" cy="21" r="15"/><path fill="#cddd64" d="M19 36Q3 37 3 17Q15 14 21 29Q19 12 35 10Q41 28 19 36Z"/><path fill="none" d="M14 10Q27 7 21 14L14 20L26 22"/>',
  bread:
    '<path fill="#bc5e1b" d="M4 22Q12-2 30 9Q40 15 36 29Q12 39 4 28Z"/><path fill="#ffd57a" d="M3 23L10 13L14 21L12 10L17 8L23 18L22 6L28 8L34 22L29 24Z"/>',
  cream:
    '<path fill="#b4622d" d="M5 16L12 32L27 33L35 15Z"/><ellipse fill="#fff4c4" cx="20" cy="15" rx="16" ry="7"/><path stroke="#dd9c30" d="M13 15Q19 8 25 14"/>',
  aged: '<path fill="#ba731d" d="M4 14L34 13L35 25Q23 37 4 27Z"/><ellipse fill="#ffd955" cx="19" cy="14" rx="15" ry="7"/><path stroke="#ae3312" fill="none" stroke-width="4" d="M5 22Q15 29 35 20"/>',
  cloth:
    '<path fill="#fce2ad" d="M4 13L26 5L36 14V29L14 36L4 30Z"/><path fill="#367888" d="M4 18L14 23L36 16V23L14 30L4 25Z"/><path stroke="#d14427" d="M14 13L26 10"/>',
  coins:
    '<ellipse cx="20" cy="27" rx="17" ry="9" fill="#d4881d"/><path fill="#ffc34a" d="M3 16H36V23Q20 35 3 23Z"/><ellipse cx="19" cy="15" rx="16" ry="9" fill="#ffdc70"/><path fill="#b7651f" d="M11 15L20 10L29 15L20 20Z"/>',
};
export function sign(key: Stock) {
  if (key in signs)
    return `<svg class="good" aria-hidden="true" viewBox="0 0 40 40" stroke="${ink}" stroke-width="2" stroke-linejoin="round">${signs[key as Extra]}</svg>`;
  return token(key as 'wood');
}
export const colors = ['#ac3923', '#096650', '#495582', '#df8931', '#704748', '#3e6e88'];
export function face(s: Farm, p: Person) {
  const child = age(s, p) < 14,
    older = age(s, p) > 53;
  const tint = colors[p.job + 1],
    hair = older ? '#eadbbb' : p.id % 3 === 1 ? '#45291e' : '#1e2528';
  const cap =
    p.id % 2
      ? `<path fill="#b8361a" d="M13 21L14 9Q28 1 45 11L47 23Z"/><path fill="#283038" d="M13 15Q28 11 46 18V23L13 21Z"/>`
      : `<path fill="${tint}" d="M9 44L11 22Q15 1 33 5Q49 9 49 29L53 48L44 39L36 18L18 21L16 42Z"/><path stroke="#ffc662" fill="none" d="M13 32Q26 0 44 19"/>`;
  return `<svg class="kin-face" aria-hidden="true" viewBox="0 0 60 60" stroke="${ink}" stroke-width="2" stroke-linejoin="round">
 <circle fill="#f6c573" cx="30" cy="30" r="29"/><g transform="${child ? 'translate(4 9) scale(.86)' : ''}"><path fill="${tint}" d="M7 54L10 46L24 39L36 39L50 46L54 54Q32 64 7 54Z"/><path fill="${hair}" d="M16 36L13 18L25 9L41 12L47 30L39 39L20 39Z"/><path fill="#fac081" d="M17 20L36 14L43 25L41 37L33 45L24 42L17 33Z"/><path fill="#c87143" stroke="none" d="M35 18L42 23L40 36L32 44L34 36L31 32L35 27Z"/>${cap}
 <path fill="none" stroke-linecap="round" d="M20 26L26 25M34 25L39 26M24 28V29M36 28V29M30 29L28 34H31M27 38Q31 40 35 37"/>
 ${!child && p.id % 2 ? `<path fill="${hair}" stroke-width=".9" d="M30 34L36 35L42 39L34 38L30 36L24 39L18 38Z"/>` : ''}
 <path stroke="#eaa047" stroke-width="2" fill="none" d="M16 47L29 55L42 46M18 50L28 57L41 50"/></g></svg>`;
}
export class Valley extends Meadow {
  override shade(s: Farm, low: boolean) {
    return super.shade(s, low || (s.season === 3 && s.climate !== 'snow'));
  }
  override render(c: Pen, s: Farm) {
    const snow = s.season === 3;
    if (s.region === 1)
      this.p = {
        ...this.p,
        sky: ['#7098c6', '#ffc78a', '#ffe2ae'],
        peak: ['#283e5b', '#889cab', '#31415b', '#fff5de'],
        ...(!snow ? { field: ['#8c8d58', '#c3b05b', '#98a24f', '#99a759', '#5c713c'] } : {}),
      };
    if (s.region === 2)
      this.p = {
        ...this.p,
        sky: ['#3c8994', '#ffcd92', '#ffebba'],
        ...(!snow ? { field: ['#417754', '#539454', '#b5c254', '#5da362', '#2e5545'] } : {}),
      };
    super.render(c, s);
  }
}
function resident(
  c: Pen,
  x: number,
  y: number,
  u: number,
  color: string,
  t: number,
  dir: number,
  child: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(dir * u * (child ? 0.68 : 1), u * (child ? 0.68 : 1));
  oval(c, '#171e1b4c', 0, 0, 11, 3);
  for (const sign of [-1, 1]) {
    const leg = sign * 5 * Math.sin(t * 6);
    stroke(c, ink, 4, [sign * 2, -10, leg + sign * 3, -1, leg + sign * 3 + 2, -1]);
  }
  c.translate(0, Math.abs(Math.sin(t * 6)) * 1.5 - 1);
  path(c, 'M-5 -26L5 -26L8 -11L-7 -11Z', color, ink, 2);
  stroke(c, '#ffc770', 2, [-6, -16, 6, -16]);
  stroke(c, ink, 4, [-4, -24, Math.sin(t * 6) * 7, -17]);
  oval(c, ink, 1, -30, 6, 7);
  oval(c, '#ffcb81', 3, -30, 4, 5);
  path(c, 'M-5 -34Q1 -39 8 -34V-32H-6Z', '#c73219', ink, 1.5);
  c.restore();
}

function drawField(c: Pen, n: number, stage: number, t: number) {
  poly(c, ink, [-56, -25, 25, -29, 59, 0, 30, 23, -29, 24, -56, 9]);
  poly(c, '#855136', [-53, -23, 24, -26, 55, 0, 28, 21, -28, 21, -53, 8]);
  for (let k = 0; k < 3; k++) {
    stroke(c, '#55362b', 5, [-44, 4 + 8 * k, 27, -20 + 12 * k, 37, -18 + 12 * k]);
    for (let j = 0; j < 5; j++) {
      const x = j * 15 - 37 + k * 6,
        y = 3 + 8 * k - j * 5,
        h = Math.max(3, stage * (n === 2 ? 10 : 28));
      const stem = x + Math.sin(t * 2 + j + k) * 3 * stage;
      stroke(c, stage >= 1 ? '#f3b331' : '#b5ca5a', 2, [x, y, stem, y - h]);
      if (n === 2) {
        oval(c, '#203d25', x, y - h, h + 1, h * 0.8);
        oval(c, '#67a73e', x, y - h - 1, h, h * 0.7);
        stroke(c, '#c9e852', 2, [x - 4, y - h, x, y - h / 2, x + 6, y - h - 3]);
      } else if (stage > 0.4) {
        poly(c, '#99c537', [x, y, x - 5, y - 12, x, y - 6, x + 5, y - 8]);
        oval(c, n === 0 ? '#ffdb69' : '#8d90fd', stem, y - h, 3, n === 1 ? 3 : 6);
      }
    }
  }
}
export function village(f: Valley, s: Farm, glow: number, low: boolean) {
  drawVillage(f, s, glow, low);
  const { w, h, c, scale: u } = f;
  const t = low ? 0 : s.time;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const home = find(s, s.season === 1 ? 'hut' : 'home');
  const plots = board(s);
  for (const [i, p] of plots.entries()) {
    if (!p || p.build) continue;
    const { x, y } = f.sites[i],
      crop = field(s, i);
    if (!crop && p.kind !== 'home' && p.kind !== 'hut') continue;
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    if (crop) drawField(c, crop.seed, crop.age, t);
    else if (s.theme) {
      const flutter = Math.sin(t * 3) * 4;
      stroke(c, ink, 3, [35, -10, 35, -97]);
      oval(c, '#ffe884', 35, -99, 3, 3);
      path(c, `M36 -95l${28 + flutter} 3v25l${-28 - flutter} -4Z`, colors[s.theme], ink, 2);
      stroke(c, '#ffe397', 3, [40, -84, 48, -91, 57, -81, 48, -76, 40, -84]);
    }
    c.restore();
  }
  const center = siteAt(s, home >= 0 ? home : 8);
  for (const p of s.kin
    .filter(
      (p) =>
        p.id !== s.leader &&
        p.id !== s.trip?.member &&
        p.partner !== s.leader &&
        age(s, p) > 3 &&
        age(s, p) < 68,
    )
    .slice(0, 6)) {
    const theta = t * 0.47 + p.id * 1.72,
      dist = 48 + 10 * (p.id % 6);
    const a = f.map({ x: center.x + Math.cos(theta) * dist, y: center.y + Math.sin(theta * 1.8) * 51 + 48 });
    const dx = f.small ? Math.cos(theta * 1.8) : -Math.sin(theta);
    resident(c, a.x, a.y, u, colors[p.job + 1], t + p.id, dx > 0 ? 1 : -1, age(s, p) < 14);
  }
  if (s.climate === 'rain' || s.climate === 'mist') {
    box(c, '#38486422', 0, 0, w, h);
    if (!low && s.climate === 'rain')
      for (let i = 0; i < 100; i++) {
        const x = (i * 37 + t * 69) % (w + 10),
          y = (i * 53 + t * 378) % (h + 10);
        stroke(c, '#cdf0fb91', 1.2, [x, y, x + 2.1, y + 11]);
      }
    if (s.climate === 'mist')
      for (let i = 0; i < 9; i++)
        halo(c, ((i * 134 + t * 15) % (w + 400)) - 200, (i * 199) % h, 190, '#fffcf6a8');
  } else if (s.climate === 'hot') halo(c, w * 0.23, 14, h * 0.72, '#ffc04a77');
  else if (!low && s.climate === 'wind')
    for (let i = 0; i < 29; i++) {
      const x = ((i * 71 + t * 112) % (w + 40)) - 20,
        y = ((i * 85) % h) + 19 * Math.sin(t * 0.8 + i);
      oval(c, '#ffe089bd', x, y, 4 * u, 1.8 * u, Math.sin(t + i));
    }
  c.restore();
}
