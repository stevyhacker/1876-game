import { clamp, smooth } from '../../src/math.ts';

export const LANE = 2.04; // metres between lines through the field
export const EDGE = 5.52;
export const STEP = 1 / 120;
export const COUNTDOWN = 3;
export const tracks = [
  { name: 'Grahovo', length: 660, time: 'Podne', quote: 'Siđi u polje i uhvati ritam galopa.' },
  { name: 'Bišina', length: 820, time: 'Predveče', quote: 'Prati stazu kroz borove i preko drvenog mosta.' },
  { name: 'Vrbica', length: 960, time: 'Noć', quote: 'Plamen kraj puta osvjetljava oštre zavoje.' },
  { name: 'Vučji do', length: 1120, time: 'Zora', quote: 'Još jedan uspon do posljednjeg barjaka.' },
] as const;

export const stable = [
  {
    name: 'Dorat',
    coat: 0,
    trait: 'Izdržljivost',
    note: 'Dugo drži galop i brzo vraća snagu.',
    sprint: 18.4,
    cruise: 12.7,
    drain: 11.5,
    recharge: 11.6,
    handling: 1,
    leap: 4.78,
  },
  {
    name: 'Vranac',
    coat: 1,
    trait: 'Brzina',
    note: 'Najbrži u završnici. Čuvaj snagu za cilj.',
    sprint: 19.7,
    cruise: 12.4,
    drain: 14.1,
    recharge: 9.9,
    handling: 0.91,
    leap: 4.66,
  },
  {
    name: 'Zelenko',
    coat: 2,
    trait: 'Okretnost',
    note: 'Lako mijenja pravac i najviše skače.',
    sprint: 18.1,
    cruise: 13.1,
    drain: 12.2,
    recharge: 10.8,
    handling: 1.28,
    leap: 5.08,
  },
] as const;
export type Horse = {
  [K in keyof (typeof stable)[number]]: (typeof stable)[number][K] extends number ? number : string;
};

export type Hurdle = {
  at: number;
  kind: 'rail' | 'hay' | 'water';
  left: number;
  right: number;
  height: number;
};
export type Shoe = { at: number; lane: number };
export type Route = {
  index: number;
  name: string;
  length: number;
  obstacles: Hurdle[];
  shoes: Shoe[];
  bridges: [number, number][];
  bend: (m: number) => number;
  rise: (m: number) => number;
};
type Gate = [number, Hurdle['kind'], number?, number?];
// Author the approach as well as the gate. The open ends let a rider
// choose between a longer line and jumping straight through a bend.
const gates: Gate[][] = [
  [
    [104, 'rail'],
    [186, 'hay', -2, 0],
    [266, 'water', 0, 2],
    [351, 'rail'],
    [428, 'hay', -1, 1],
    [512, 'rail'],
    [593, 'hay', 0, 2],
  ],
  [
    [79, 'hay', -2, 0],
    [143, 'rail'],
    [218, 'water', 0, 2],
    [283, 'hay', -1, 2],
    [371, 'rail'],
    [438, 'hay', -2, 1],
    [501, 'rail'],
    [565, 'water', -2, 2],
    [634, 'hay', -1, 1],
    [705, 'rail'],
    [763, 'hay', -2, 0],
  ],
  [
    [77, 'rail'],
    [143, 'hay', -2, 1],
    [197, 'hay', 0, 2],
    [267, 'rail'],
    [320, 'water', -1, 2],
    [391, 'rail'],
    [457, 'hay', -1, 1],
    [516, 'hay', -2, 0],
    [575, 'rail'],
    [640, 'hay', -1, 2],
    [692, 'water'],
    [746, 'rail'],
    [796, 'hay', -2, 0],
    [850, 'hay', 0, 2],
    [907, 'rail'],
  ],
  [
    [76, 'hay', -1, 1],
    [136, 'rail'],
    [202, 'water', -2, 1],
    [254, 'rail'],
    [307, 'hay', -1, 2],
    [359, 'rail'],
    [416, 'hay', -2, 0],
    [462, 'hay', 0, 2],
    [524, 'rail'],
    [570, 'water'],
    [638, 'hay', -2, 1],
    [682, 'rail'],
    [741, 'hay', -1, 2],
    [791, 'rail'],
    [850, 'water', -2, 0],
    [895, 'hay', 0, 2],
    [957, 'rail'],
    [1008, 'hay', -1, 1],
    [1069, 'rail'],
  ],
];
const lines = [
  [0, 1, 2, -1, -2, 0, 2, 1, -1, -2, 0, -1, -2],
  [0, -1, 1, 2, 1, -1, -2, -1, 1, 2, 0, -1, -2, 0, 2, 1],
  [0, -1, 1, 2, 0, -2, -1, 1, 2, 0, -2, 0, 2, 0, -2, -1, 1, 2, 0],
  [0, 1, 2, 0, -2, 0, 2, 1, -1, -2, 0, 2, 1, -1, -2, 0, 2, 0, -2, -1, 1, 2, 0],
];
// Indices of groups with a third shoe. Keep the course fixed across
// releases so saved runs continue to face the same racing line.
const triples = [
  [1, 4, 6, 7, 9, 10, 11, 12],
  [1, 3, 5, 10, 13, 14],
  [0, 6, 9, 10, 13, 15, 16],
  [0, 2, 4, 6, 9, 10, 11, 12, 15, 19, 20, 22],
];
const bridges: [number, number][][] = [
  [],
  [
    [300, 350],
    [583, 617],
  ],
  [[213, 247]],
  [
    [477, 510],
    [807, 831],
  ],
];
export function course(index: number): Route {
  const { length, name } = tracks[index];
  const obstacles: Hurdle[] = gates[index].map(([at, kind, left = -2, right = 2]) => ({
    at,
    kind,
    left,
    right,
    height: kind === 'water' ? 0.18 : kind === 'hay' ? 0.61 : 0.53,
  }));
  // Groups of two or three gilded shoes trace a readable racing line.
  const shoes: Shoe[] = [];
  lines[index].forEach((lane, j) => {
    const at = 31 + Math.round((j * (length - 78)) / (lines[index].length - 1));
    const count = triples[index].includes(j) ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const z = at + k * 10;
      if (!obstacles.some((o) => Math.abs(o.at - z) < 9)) shoes.push({ at: z, lane });
    }
  });
  const a = 0.022 + 0.0024 * index;
  const phase = index * 1.41;
  // Damp out curvature at both ends for a straight starting grid and run-in.
  const envelope = (m: number) => smooth((m + 10) / 94) * smooth((length + 6 - m) / 87);
  const bend = (m: number) =>
    envelope(m) * ((9.2 + index * 0.7) * Math.sin(m * a + phase) + 2.6 * Math.sin(m * 0.049 + phase));
  const rise = (m: number) =>
    envelope(m) * (1.05 * Math.sin(m * 0.035 + phase) + 2.15 * Math.sin(m * 0.019 - phase));
  return { index, name, length, obstacles, shoes, bend, rise, bridges: bridges[index] };
}
export function clearsLane(gate: Hurdle, x: number) {
  return x < (gate.left - 0.57) * LANE || x > (gate.right + 0.57) * LANE;
}
export const laneOf = (x: number) => clamp(Math.round(x / LANE), -2, 2);
export const formatTime = (seconds: number) => {
  const hundredths = Math.round(seconds * 100);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    Math.floor(hundredths / 6000) + ':' + pad(Math.floor(hundredths / 100) % 60) + ',' + pad(hundredths % 100)
  );
};
