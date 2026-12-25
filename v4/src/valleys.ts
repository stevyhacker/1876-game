// Along either road distance is expressed as a percentage from the home camp.
// This keeps the same battle on screen when a player rotates their phone.
export type Lane = 0 | 1;
export type Side = 1 | -1;
export type Role = 'band' | 'guard' | 'horse' | 'vuk' | 'chief';
export type UnitCard = Exclude<Role, 'chief'>;
export type Mode = 'campaign' | 'practice' | 'frontier';
export type Objective = 'camp' | 'bridges' | 'escort' | 'towers' | 'stand' | 'siege';
export type Order = [number, Lane, Exclude<Role, 'vuk'>];
export const kinds: UnitCard[] = ['band', 'guard', 'horse', 'vuk'];
export const roads: Lane[] = [0, 1];
export const units = {
  band: {
    name: 'Četa',
    cost: 3,
    life: 73,
    speed: 6.7,
    hit: 15,
    period: 0.96,
    desc: 'Tri borca. Zaustavljaju nalet konjice.',
  },
  guard: {
    name: 'Straža',
    cost: 4,
    life: 144,
    speed: 4.8,
    hit: 12,
    period: 1.06,
    desc: 'Drži položaj. Četa joj nanosi manju štetu.',
  },
  horse: {
    name: 'Konjica',
    cost: 5,
    life: 88,
    speed: 11,
    hit: 16,
    period: 0.92,
    desc: 'Brza na čistom putu, ali ne prestiže druge čete. Prvi nalet razbija stražu.',
  },
  vuk: {
    name: 'Vuk',
    cost: 0,
    life: 155,
    speed: 9.2,
    hit: 18,
    period: 0.98,
    desc: 'Vodi napad i jača saborce u blizini. Može preći na drugi put.',
  },
  chief: {
    name: 'Paša',
    cost: 0,
    life: 240,
    speed: 5.6,
    hit: 22,
    period: 1.14,
    desc: 'Predvodi osmansku vojsku.',
  },
};
export type Valley = {
  name: string;
  title: string;
  goal: Objective;
  brief: string;
  hint: string;
  tone: number;
  home: number;
  enemy: number;
  towers: [number, number];
  par: number;
  orders: Order[];
  repeat: number;
};
// Each scenario has a hand-authored opening. The two roads share a supply
// pool, so a feint on one changes the options for the heavier push on the other.
export const valleys: Valley[] = [
  {
    name: 'Grahovo',
    title: 'Prva zapovijest',
    goal: 'camp',
    brief: 'Osvoji plavi tabor',
    hint: 'Dodirni put da pošalješ četu. Odaberi Vuka, pa drugi put. Neprijateljski tabor pada kad se plava traka isprazni.',
    tone: 0,
    home: 300,
    enemy: 320,
    towers: [0, 0],
    par: 38,
    repeat: 5.8,
    orders: [
      [1, 0, 'band'],
      [7, 1, 'band'],
      [13, 1, 'guard'],
      [19, 0, 'band'],
      [25, 1, 'horse'],
      [31, 0, 'band'],
    ],
  },
  {
    name: 'Crni kuk',
    title: 'Dva mosta',
    goal: 'bridges',
    brief: 'Drži oba mosta 14 s',
    hint: 'Pređi sredinu puta da podigneš crveni barjak. Vrijeme se računa dok su oba mosta tvoja. Ako izgubiš jedan, osvoji ga opet.',
    tone: 1,
    home: 280,
    enemy: 0,
    towers: [0, 0],
    par: 42,
    repeat: 4.25,
    orders: [
      [0.8, 1, 'horse'],
      [2, 0, 'band'],
      [7, 0, 'guard'],
      [11, 1, 'guard'],
      [15, 0, 'horse'],
      [18, 1, 'horse'],
      [21, 1, 'band'],
      [24, 0, 'band'],
      [29, 0, 'guard'],
      [33, 1, 'chief'],
    ],
  },
  {
    name: 'Bišina',
    title: 'Posljednja kola',
    goal: 'escort',
    brief: 'Isprati oba karavana',
    hint: 'Za svaka kola pošalji pratnju istim putem. Kola čekaju ako nema nikoga ispred njih ili je put zakrčen. Oslobodi prolaz do drugog kraja.',
    tone: 3,
    home: 280,
    enemy: 0,
    towers: [0, 0],
    par: 56,
    repeat: 4,
    orders: [
      [1, 0, 'guard'],
      [3, 1, 'horse'],
      [8, 0, 'band'],
      [10, 0, 'guard'],
      [14, 1, 'band'],
      [18, 1, 'guard'],
      [22, 0, 'horse'],
      [26, 1, 'chief'],
      [31, 0, 'guard'],
      [34, 1, 'band'],
      [37, 0, 'horse'],
    ],
  },
  {
    name: 'Klanac',
    title: 'Stražarnice',
    goal: 'towers',
    brief: 'Zauzmi obje kule',
    hint: 'Svaki put vodi do jedne kule. Udar na jednu ne slabi drugu. Iskoristi poklič kad čete stignu do kula.',
    tone: 4,
    home: 275,
    enemy: 0,
    towers: [240, 300],
    par: 52,
    repeat: 3.9,
    orders: [
      [0.6, 0, 'horse'],
      [1.7, 1, 'guard'],
      [5, 0, 'band'],
      [9, 1, 'band'],
      [12, 0, 'guard'],
      [16, 0, 'horse'],
      [18, 1, 'horse'],
      [22, 1, 'band'],
      [26, 0, 'chief'],
      [30, 1, 'guard'],
      [33, 0, 'horse'],
      [35, 1, 'band'],
    ],
  },
  {
    name: 'Vrbica',
    title: 'Do svitanja',
    goal: 'stand',
    brief: 'Odbij pet talasa',
    hint: 'Sačuvaj crveni tabor. Tvoje čete čekaju kod mostova. Poklič vraća dio snage saborcima na oba puta.',
    tone: 2,
    home: 295,
    enemy: 0,
    towers: [0, 0],
    par: 80,
    repeat: 0,
    orders: [
      [1, 0, 'band'],
      [1, 1, 'horse'],
      [3, 1, 'band'],
      [11, 0, 'guard'],
      [11, 1, 'band'],
      [13, 0, 'horse'],
      [15, 1, 'horse'],
      [23, 1, 'guard'],
      [23, 0, 'chief'],
      [25, 1, 'guard'],
      [28, 1, 'horse'],
      [35, 0, 'guard'],
      [35, 1, 'guard'],
      [37, 0, 'horse'],
      [39, 1, 'horse'],
      [40, 0, 'band'],
      [47, 1, 'chief'],
      [47, 0, 'chief'],
      [49, 0, 'guard'],
      [49, 1, 'band'],
      [51, 1, 'horse'],
      [52, 0, 'horse'],
    ],
  },
  {
    name: 'Vučji do',
    title: 'Barjak na vrhu',
    goal: 'siege',
    brief: 'Zauzmi kule i plavi tabor',
    hint: 'Oslobodi oba puta da otvoriš prilaz plavom taboru. Kad ostane na pola snage, paša će povesti protivnapad.',
    tone: 0,
    home: 265,
    enemy: 520,
    towers: [212, 240],
    par: 91,
    repeat: 4.1,
    orders: [
      [0.6, 0, 'guard'],
      [2, 1, 'horse'],
      [4, 0, 'band'],
      [8, 1, 'guard'],
      [10, 1, 'band'],
      [13, 0, 'horse'],
      [16, 0, 'chief'],
      [19, 1, 'horse'],
      [22, 1, 'guard'],
      [26, 0, 'guard'],
      [27.5, 1, 'horse'],
      [30, 0, 'band'],
      [34, 1, 'guard'],
      [36, 0, 'horse'],
      [39, 1, 'band'],
      [42, 0, 'guard'],
      [44, 1, 'horse'],
    ],
  },
];
export const waves = [1, 11, 23, 35, 47];
export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
export const practice = {
  ...valleys[0],
  title: 'Vježba',
  name: 'Vježba',
  hint: 'Isprobaj čete i promijeni Vukov put. Zalihe se brže vraćaju.',
  enemy: 460,
  orders: [
    [4, 0, 'band'],
    [12, 1, 'guard'],
  ] as Order[],
  repeat: 9,
};
export const frontier = {
  ...valleys[4],
  title: 'Bez predaha',
  name: 'Odbrana',
  brief: 'Izdrži što duže',
  hint: 'Sačuvaj crveni tabor kroz sve jače talase. Pojačanja stižu sve češće.',
  repeat: 3.2,
};
export function plan(id: number, mode: Mode) {
  return mode === 'campaign' ? valleys[id] : mode === 'practice' ? practice : frontier;
}
export function journal() {
  return { stars: valleys.map(() => 0), times: valleys.map(() => 0), record: 0 };
}
export type Journal = ReturnType<typeof journal>;
export function unlocked(book: Journal) {
  const n = book.stars.findIndex((x) => x === 0);
  return n < 0 ? valleys.length - 1 : n;
}
