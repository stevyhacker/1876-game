import type { Plan, Words } from '../../mobile/odbrana/campaign.ts';

// This file is the three-map atlas for the demo. No full campaign import.
export const chapters = [
  {
    name: ['Tri straže', 'Three watches'] as Words,
    year: 1876,
    start: 0,
    end: 2,
    note: [
      'Od mlina do posljednje vatre. Sačuvaj put za glasnika kroz tri straže.',
      'A courier must cross the mountains before dawn. Keep the route open through three watches.',
    ] as Words,
  },
];
export const atlas: Plan[] = [
  [
    'Stari mlin',
    'Old mill',
    0,
    'sun',
    240,
    '0,264 165,264 235,114 446,114 434,434 663,493 760,295 981,295',
    'l sl ll lsll',
  ],
  [
    'Kameni most',
    'Stone bridge',
    1,
    'rain',
    305,
    '0,94 182,104 255,315 442,316 630,316 716,95 873,144 748,453 887,470 980,284|2:0,488 158,486',
    'll/s s/ll g/sls ls/hl gl/lls',
  ],
  [
    'Posljednja vatra',
    'Last beacon',
    2,
    'night',
    365,
    '0,127 258,125 350,360 230,580 508,634 666,335 796,162 999,229 927,530 1139,562 1244,317|2:0,542 160,542',
    'll/sl ls/hl gll/ll hsl/gg gll/fsl bgl/ss',
    'drummer',
    { width: 1280, height: 720, pads: 13, strength: 1.38 },
  ],
];
