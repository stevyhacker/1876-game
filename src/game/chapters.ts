import { random } from '../math.ts';

export type Move = 'jump' | 'attack' | 'dash';
export type Hazard = 'wall' | 'guard' | 'volley' | 'duel';
export interface Mark {
  kind: Hazard;
  x: number;
  // A seal is either in a jump arc, or near the path just after an encounter.
  seal?: 'high' | 'low';
  sequence?: Move[];
}
export interface Chapter {
  name: string;
  numeral: string;
  when: string;
  mission: string;
  note: string;
  speed: number;
  duration: number;
  length: number;
  marks: Mark[];
}

export const verbs: Record<Move, string> = { jump: 'Skok', attack: 'Napad', dash: 'Izmak' };
export const symbols: Record<Hazard, Move> = { wall: 'jump', guard: 'attack', volley: 'dash', duel: 'attack' };

type Cue = [time: number, kind: Hazard, bonus?: 'high' | 'low' | Move[]];
function route(data: Omit<Chapter, 'marks' | 'length'>, cues: Cue[]): Chapter {
  const marks = cues.map(([sec, kind, bonus]) => ({
    x: sec * data.speed,
    kind,
    seal: Array.isArray(bonus) ? undefined : bonus,
    sequence: Array.isArray(bonus) ? bonus : undefined,
  }));
  return { ...data, length: data.speed * data.duration, marks };
}

// Seconds at a steady run. Deliberately authored gaps give each encounter
// a readable approach at the narrower portrait field of view, too.
export const chapters = [
  route(
    {
      name: 'Grahovo',
      numeral: 'I',
      when: 'Početak jula 1876.',
      mission: 'Prenesi poruku četi na granici.',
      note: 'Na početku Veljeg rata crnogorska vojska kreće prema Hercegovini. Na tom putu pridružuju joj se hercegovački ustanici.',
      speed: 330,
      duration: 30,
    },
    [
      [3.9, 'wall', 'high'],
      [6.7, 'guard'],
      [9.1, 'guard'],
      [10.95, 'wall'],
      [13.05, 'guard', 'low'],
      [14.7, 'guard'],
      [16.3, 'wall'],
      [18.4, 'volley'],
      [21.1, 'guard'],
      [22.55, 'wall', 'high'],
      [24.35, 'volley'],
      [26.4, 'guard'],
      [27.55, 'guard'],
    ],
  ),
  route(
    {
      name: 'Bišina',
      numeral: 'II',
      when: 'Jul 1876.',
      mission: 'Zaštiti odstupnicu Sjevernog odreda.',
      note: 'Poslije neuspjeha na Bišini, nedaleko od Nevesinja, Sjeverni odred se povlači. Put ga vodi nazad prema Vrbici.',
      speed: 354,
      duration: 34,
    },
    [
      [3, 'guard'],
      [4.3, 'guard'],
      [5.66, 'wall', 'high'],
      [7.25, 'volley'],
      [9, 'wall'],
      [10.65, 'guard'],
      [11.83, 'guard'],
      [13.15, 'volley', 'low'],
      [15.2, 'wall'],
      [16.54, 'guard'],
      [17.75, 'volley'],
      [19.55, 'guard'],
      [20.65, 'guard'],
      [22, 'wall', 'high'],
      [23.58, 'guard'],
      [25.1, 'duel', ['dash', 'attack']],
      [27.5, 'volley'],
      [29.27, 'wall'],
      [30.58, 'guard'],
      [31.65, 'guard'],
    ],
  ),
  route(
    {
      name: 'Vrbica',
      numeral: 'III',
      when: '27. jul 1876. · Predveče',
      mission: 'Probij se do logora prije svitanja.',
      note: 'Uoči bitke crnogorski i hercegovački borci okupljaju se kod Vrbice. Osmanske snage pod Muktar-pašom stižu u Bileću.',
      speed: 370,
      duration: 38,
    },
    [
      [2.7, 'volley'],
      [4.45, 'wall'],
      [5.8, 'guard'],
      [6.76, 'guard'],
      [8.25, 'wall', 'high'],
      [9.58, 'guard'],
      [10.7, 'volley'],
      [12.46, 'wall'],
      [13.82, 'guard'],
      [14.9, 'guard'],
      [16.32, 'duel', ['jump', 'attack', 'attack']],
      [18.75, 'wall'],
      [20.32, 'volley', 'low'],
      [21.84, 'guard'],
      [22.95, 'guard'],
      [24.25, 'wall'],
      [25.6, 'volley'],
      [27.3, 'wall', 'high'],
      [28.78, 'guard'],
      [29.8, 'guard'],
      [30.77, 'guard'],
      [32.11, 'volley'],
      [33.84, 'wall'],
      [35.04, 'guard'],
      [36, 'guard'],
    ],
  ),
  route(
    {
      name: 'Vučji do',
      numeral: 'IV',
      when: '28. jul 1876. · Jutro',
      mission: 'Odbij osmanski napad i stigni do barjaka.',
      note: 'Na Vučjem dolu, istočno od Bileće, crnogorske snage i hercegovački ustanici pod vođstvom knjaza Nikole odnijeli su pobjedu. Velji rat trajao je do 1878. godine.',
      speed: 388,
      duration: 45,
    },
    [
      [2.8, 'guard'],
      [3.79, 'guard'],
      [4.95, 'wall'],
      [6.16, 'volley'],
      [7.65, 'guard'],
      [8.59, 'guard'],
      [9.9, 'wall', 'high'],
      [11.24, 'volley'],
      [12.98, 'wall'],
      [14.34, 'duel', ['dash', 'jump', 'attack']],
      [16.71, 'guard'],
      [17.79, 'volley'],
      [19.38, 'wall'],
      [20.64, 'guard'],
      [21.59, 'guard'],
      [22.88, 'volley', 'low'],
      [24.45, 'guard'],
      [25.54, 'wall'],
      [26.76, 'wall'],
      [28.1, 'volley'],
      [29.56, 'guard'],
      [30.54, 'guard'],
      [31.49, 'guard'],
      [32.71, 'wall', 'high'],
      [34.05, 'volley'],
      [35.54, 'guard'],
      [36.55, 'wall'],
      [37.73, 'guard'],
      [38.68, 'guard'],
      [40, 'volley'],
      [42.25, 'duel', ['jump', 'attack', 'dash', 'attack', 'jump', 'attack']],
    ],
  ),
];

export function ground(x: number, stage: number) {
  const t = x + stage * 1859;
  return 15 * Math.sin(t / 400) + 8 * Math.sin(t / 130) + 3 * Math.cos(t / 61) + 4 * stage * Math.sin(t / 220);
}
export const grade = (x: number, stage: number) => (ground(x + 1, stage) - ground(x - 1, stage)) * 0.5;

// A replay keeps the same places and seal positions. Change only the encounters
// with room on both sides for any of the three moves. Duel endings stay legible.
export function heroicRoute(stage: number, seed: number): Chapter {
  const base = chapters[stage];
  const speed = base.speed * 1.16;
  const r = random(seed);
  const alternatives: Hazard[] = ['guard', 'wall', 'volley'];
  const moves: Move[] = ['jump', 'dash', 'attack'];
  const marks: Mark[] = [];
  for (let i = 0; i < base.marks.length; i++) {
    const mark = base.marks[i];
    const after = base.marks[i + 1];
    const before = marks.at(-1);
    if (mark.sequence) {
      const sequence: Move[] = [];
      for (let j = 0; j < mark.sequence.length + 1; j++) {
        const options = moves.filter((a) => a !== sequence.at(-1));
        sequence.push(options[Math.floor(r() * options.length)]);
      }
      marks.push({ ...mark, sequence: [...sequence, 'attack'] });
      continue;
    }
    const left = (mark.x - (before?.x ?? 0)) / speed;
    const right = ((after?.x ?? base.length) - mark.x) / speed;
    if (!mark.seal && left > 1.2 && right > 1.23) {
      const kinds = alternatives.filter((kind) => {
        if (kind === 'volley') return before?.kind !== 'volley' && after?.kind !== 'volley';
        return kind !== 'wall' || (before?.kind !== 'wall' && after?.kind !== 'wall');
      });
      marks.push({ x: mark.x, kind: kinds[Math.floor(r() * kinds.length)] });
    } else marks.push({ ...mark });
  }
  return { ...base, speed, duration: base.length / speed, marks };
}
