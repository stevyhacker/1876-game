import { withinPar } from '../../shared/clock.ts';
import type { Point, Stone } from './field.ts';
import type { Gift } from './abilities.ts';

export type Mission = 'letters' | 'fires' | 'caravan' | 'scouts' | 'defend' | 'summit';
export type Chapter = {
  place: string;
  title: string;
  story: string;
  hint: string;
  mission: Mission;
  start: Point;
  stops: Point[];
  exit: Point;
  seal: Point;
  par: number;
  tone: number;
  night: number;
  gifts: Gift[];
  roads: Point[][];
  rocks: Stone[];
};
const p = (x: number, y: number): Point => ({ x, y });
const path = (...a: number[]) => Array.from({ length: a.length / 2 }, (_, i) => p(a[i * 2], a[i * 2 + 1]));
function items(kind: Stone['kind'], r: number, ...a: number[]): Stone[] {
  return path(...a).map((q) => ({ ...q, kind, r }));
}
// The roads, villages and objectives are composed together. Coordinates are on
// the ground plane, independent of the phone's aspect ratio and camera position.
export const chapters: Chapter[] = [
  {
    place: 'Grahovo',
    title: 'Pisma za štab',
    mission: 'letters',
    story: 'Glasniku su se u klancu rasula tri pisma. Pronađi ih i odnesi u kulu iznad sela.',
    hint: 'Priđi svakom pismu, pa se vrati do kule sa crvenim barjakom.',
    start: p(-570, 310),
    stops: path(-458, 48, 143, -361, 656, 108),
    exit: p(-52, 427),
    seal: p(-697, -376),
    par: 24,
    tone: 1,
    night: 0.02,
    gifts: [],
    roads: [
      path(
        -944,
        494,
        -570,
        310,
        -458,
        48,
        -205,
        -140,
        143,
        -361,
        470,
        -248,
        656,
        108,
        338,
        289,
        -52,
        427,
        -570,
        310,
      ),
      path(-755, -564, -697, -376, -458, 48),
      path(-215, -144, -95, 70, -52, 427),
      path(656, 108, 985, -92),
    ],
    rocks: [
      ...items('hut', 39, -690, 184, -596, 16, -251, -253, 288, 176, 790, -190),
      ...items('tower', 43, -102, 536),
      ...items(
        'pine',
        23,
        -742,
        61,
        -292,
        145,
        -173,
        204,
        449,
        -21,
        -464,
        -460,
        366,
        -393,
        -625,
        -507,
        678,
        348,
      ),
      ...items('ruin', 28, -35, -371, 432, 390, -267, 458),
      ...items('rock', 41, -817, -113, 161, 7, 248, -119, -476, -274, 318, 520, 775, 269),
    ],
  },
  {
    place: 'Crni kuk',
    title: 'Vatre na grebenu',
    mission: 'fires',
    story: 'Izmaglica je prekrila prevoj. Zapali vatru na tri uzvišenja da četa nađe put.',
    hint: 'Ostani u zlatnom krugu dok se ne zatvori. Ako izađeš, plamen će polako utihnuti.',
    start: p(3, 395),
    stops: path(-594, 22, 2, -426, 610, 86),
    exit: p(3, 395),
    seal: p(666, -421),
    par: 38,
    tone: 2,
    night: 0.81,
    gifts: ['trail'],
    roads: [
      path(-6, 625, 3, 395, -331, 251, -594, 22, -405, -293, 2, -426, 356, -306, 610, 86, 380, 299, 3, 395),
      path(3, 395, 99, -120, 2, -426),
      path(357, -301, 666, -421, 881, -587),
    ],
    rocks: [
      ...items(
        'rock',
        52,
        -178,
        14,
        -245,
        -126,
        249,
        -170,
        388,
        65,
        -671,
        302,
        -498,
        -418,
        512,
        -480,
        -815,
        -51,
        853,
        108,
      ),
      ...items('ruin', 24, -380, 70, 13, -117, 400, 440, -136, -383),
      ...items(
        'pine',
        24,
        -343,
        -413,
        -820,
        157,
        216,
        65,
        -230,
        354,
        256,
        479,
        731,
        301,
        820,
        -306,
        -593,
        -297,
        71,
        550,
      ),
      ...items('hut', 32, -139, 478, 835, 406),
    ],
  },
  {
    place: 'Bišina',
    title: 'Posljednji karavan',
    mission: 'caravan',
    story:
      'Karavan sa zalihama kreće preko Bišine. Otprati ga do kamenog mosta prije nego što izgubi sav teret.',
    hint: 'Drži se karavana. Čeka te ako odmakneš. Odbij tri zasjede i prati ga preko mosta.',
    start: p(-693, 251),
    stops: path(-727, 332, -444, 222, -315, -18, -69, -199, 147, -81, 324, -142, 487, -342, 733, -369),
    exit: p(733, -369),
    seal: p(157, 198),
    par: 54,
    tone: 0,
    night: 0.09,
    gifts: ['reach'],
    roads: [
      path(
        -941,
        415,
        -727,
        332,
        -444,
        222,
        -315,
        -18,
        -69,
        -199,
        147,
        -81,
        324,
        -142,
        487,
        -342,
        733,
        -369,
        967,
        -374,
      ),
      path(-315, -18, -584, -224, -791, -465),
      path(147, -81, 157, 198, 410, 419),
    ],
    rocks: [
      ...items(
        'rock',
        51,
        -713,
        82,
        -453,
        -73,
        -184,
        -355,
        59,
        -408,
        234,
        -332,
        460,
        50,
        308,
        192,
        -147,
        174,
        -345,
        417,
        27,
        273,
        -664,
        -432,
        620,
        -98,
      ),
      ...items(
        'pine',
        23,
        -620,
        -46,
        -841,
        259,
        283,
        350,
        -423,
        -326,
        -243,
        -249,
        385,
        -497,
        569,
        -536,
        681,
        -207,
        -103,
        286,
        -575,
        440,
        25,
        362,
      ),
      ...items('ruin', 32, 58, -8, -502, 95, 553, 288, -369, -470),
      ...items('hut', 36, 833, -489, 795, -200, -725, 491),
    ],
  },
  {
    place: 'Klanac',
    title: 'Nestali izviđači',
    mission: 'scouts',
    story: 'Tri izviđača ostala su iza čete. Skloni ih iz logora i izvedi ih kroz klanac.',
    hint: 'Priđi izviđaču i savladaj njegovu stražu. Oslobođeni borci pomažu ti na putu do prolaza.',
    start: p(-662, 321),
    stops: path(-537, -203, 39, 258, 488, -351),
    exit: p(776, 292),
    seal: p(-86, -433),
    par: 43,
    tone: 1,
    night: 0.33,
    gifts: ['hawk'],
    roads: [
      path(-659, 644, -662, 321, -537, -203, -86, -433, 488, -351, 698, -118, 776, 292, 954, 416),
      path(-662, 321, -271, 100, 39, 258, 342, 187, 776, 292),
      path(-537, -203, -255, -16, 39, 258, 202, -53, 488, -351),
    ],
    rocks: [
      ...items('camp', 40, -625, -271, -50, 204, 389, -418),
      ...items('tower', 44, 820, 182),
      ...items(
        'pine',
        24,
        -420,
        -39,
        -843,
        -222,
        -567,
        444,
        367,
        60,
        630,
        -237,
        249,
        282,
        140,
        434,
        -441,
        -366,
        -76,
        -137,
        614,
        398,
        295,
        -281,
      ),
      ...items(
        'rock',
        46,
        -373,
        246,
        69,
        -219,
        -296,
        -298,
        418,
        355,
        526,
        -42,
        732,
        -506,
        -787,
        7,
        -199,
        390,
      ),
      ...items('ruin', 29, -128, 48, 142, 76, 233, -460),
    ],
  },
  {
    place: 'Vrbica',
    title: 'Noćna straža',
    mission: 'defend',
    story: 'Tabor je opkoljen. Sačuvaj barjak dok se četa okuplja na Vrbici.',
    hint: 'Odbij četiri čete. Plava traka pokazuje koliko barjak može izdržati. Poklič obnavlja dio njegove snage.',
    start: p(-45, 100),
    stops: path(-586, -249, 518, -243, 422, 375, -504, 329),
    exit: p(0, 0),
    seal: p(299, -242),
    par: 73,
    tone: 2,
    night: 0.91,
    gifts: ['circle', 'cheer'],
    roads: [
      path(-965, -422, -586, -249, 0, 0, 422, 375, 901, 592),
      path(-839, 600, -504, 329, 0, 0, 518, -243, 852, -616),
      path(-344, 1, -240, -274, 95, -351, 368, 42, 140, 285, -190, 275, -344, 1),
    ],
    rocks: [
      ...items('camp', 42, -169, -42, 153, 10, -108, 227, 267, -362, -414, -401, 643, -110),
      ...items('fire', 20, -72, -152, 424, 66, -337, 384),
      ...items('ruin', 26, 294, 88, -301, -72, 104, -214, -34, 268),
      ...items('rock', 42, 643, 249, -686, -82, -573, 180, 142, 483),
      ...items('pine', 21, -489, 59, -384, -460, -745, 266, 573, -417, 381, 491, 707, 16, -67, -413),
    ],
  },
  {
    place: 'Vučji do',
    title: 'Barjak na visoravni',
    mission: 'summit',
    story:
      'Sviće na Vučjem dolu. Savladaj zapovjednike u oba tabora, zatim pašu u sredini. Podigni barjak na vrhu.',
    hint: 'Izaberi lijevi ili desni tabor. Izmakni se naletu zapovjednika. Kad paša padne, vrati se u zlatni krug na vrhu.',
    start: p(-55, 475),
    stops: path(-605, 6, 590, -38, 0, -389),
    exit: p(0, -389),
    seal: p(-652, -460),
    par: 68,
    tone: 3,
    night: 0.24,
    gifts: ['thunder', 'reach'],
    roads: [
      path(
        -87,
        679,
        -55,
        475,
        -367,
        310,
        -605,
        6,
        -436,
        -260,
        0,
        -389,
        392,
        -248,
        590,
        -38,
        372,
        294,
        -55,
        475,
      ),
      path(-605, 6, -96, 75, 590, -38),
      path(0, -389, -96, 75, -55, 475),
      path(-436, -260, -652, -460, -879, -627),
    ],
    rocks: [
      ...items('camp', 39, -717, -77, 698, -125, 127, -471, -114, -505),
      ...items('tower', 42, 774, 350, -762, 302),
      ...items('rock', 44, -265, -31, 311, -85, 105, 244, -490, 425, 630, 268, 449, -461, -867, -292),
      ...items('pine', 23, 27, -151, 226, -247, 384, 127, -388, -405, -198, 308, -589, 246, 469, 454),
      ...items('ruin', 25, 15, 305, -400, 88, 162, 163, -315, -242),
    ],
  },
];
export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
export type Companion = Point & { face: number; travel: number; swing: number; wait: number };
export type Quest = {
  id: number;
  mask: number;
  awake: number;
  done: number;
  fills: number[];
  seal: boolean;
  protect: number;
  escort: Point;
  distance: number;
  leg: number;
  team: Companion[];
  wave: number;
  cooldown: number;
  phase: number;
  invulnerable: number;
  flash: string;
  until: number;
  selected: number;
  path: Point[];
};
export function newQuest(id: number): Quest {
  const a = chapters[id];
  return {
    id,
    mask: 0,
    awake: 0,
    done: 0,
    fills: a.stops.map(() => 0),
    seal: false,
    protect: 100,
    escort: { ...a.stops[0] },
    distance: 0,
    leg: 0,
    team: [],
    wave: 0,
    cooldown: 1.2,
    phase: 0,
    invulnerable: 0,
    flash: '',
    until: 0,
    selected: -1,
    path: [],
  };
}
export type Logbook = { stars: number[]; times: number[]; scores: number[] };
export const emptyBook = (): Logbook => ({
  stars: chapters.map(() => 0),
  times: chapters.map(() => 0),
  scores: chapters.map(() => 0),
});
export const unlocked = (book: Logbook) => {
  const n = book.stars.indexOf(0);
  return n < 0 ? chapters.length - 1 : n;
};
export function badges(q: Quest, seconds: number) {
  return 1 + (q.seal ? 1 : 0) + (withinPar(seconds, chapters[q.id].par) ? 1 : 0);
}
export function reward(book: Logbook, q: Quest, seconds: number, points: number) {
  const { id } = q;
  book.stars[id] = Math.max(book.stars[id], badges(q, seconds));
  book.times[id] = Math.min(book.times[id] || Infinity, seconds);
  book.scores[id] = Math.max(book.scores[id], points);
}
