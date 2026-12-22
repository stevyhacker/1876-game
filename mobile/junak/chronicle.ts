import { chapters, roman, type Chapter, type Mission } from '../../v5/src/chapters.ts';
import type { Point, Stone } from '../../v5/src/field.ts';
import type { Gift } from '../../v5/src/abilities.ts';

// The first six entries come from the browser edition. The additional books
// live in this app's module graph and tell fictional stories set in the hills.
export type Words = [string, string];
export type Weather = 'wind' | 'rain' | 'snow' | 'mist' | 'clear';
export const books: Words[] = [
  ['Put do Vučjeg dola', 'Road to Vučji do'],
  ['Preko Morače', 'Across the Morača'],
  ['Bijeli vrhovi', 'White peaks'],
];
export const hints: Record<Mission, string> = {
  letters: 'Pass through all three letters, then take them to the tower with the red flag.',
  fires: 'Stay in each gold circle until the fire catches. Progress fades slowly if you leave.',
  scouts: 'Defeat the guards, approach each scout, then lead your team out through the pass.',
  caravan: 'Stay beside the cart or it will stop. Repel three ambushes and cross the bridge.',
  defend: 'Hold off four waves. The blue bar shows the flag’s strength. A rally restores some of it.',
  summit: 'Take both camps, then face the commander. Dodge his rush and raise the flag in the gold ring.',
};
export const captions: { title: Words; story: Words; hint: Words; weather: Weather }[] = chapters.map(
  (a, i) => ({
    title: [
      a.title,
      [
        'Letters for the camp',
        'Ridge fires',
        'The last caravan',
        'Missing scouts',
        'Night watch',
        'The highland flag',
      ][i],
    ],
    story: [
      a.story,
      [
        'A courier lost three letters in the pass. Find them and carry them to the tower above the village.',
        'Mist has swallowed the pass. Light the three hilltop fires to guide the company home.',
        'The last cart carries food for the village. See it safely across the bridge.',
        'Three scouts were left behind. Free them and lead them out of the gorge.',
        'The camp is surrounded. Guard the flag until your company reaches Vrbica.',
        'The path to the plateau runs between two camps. Take them both, then raise your flag at Vučji do.',
      ][i],
    ],
    hint: [a.hint, hints[a.mission]],
    weather: (['clear', 'mist', 'rain', 'wind', 'clear', 'wind'] as Weather[])[i],
  }),
);
type Terrain = Partial<Record<Stone['kind'], number[]>>;
type Trail = {
  place: string;
  title: Words;
  story: Words;
  mission: Mission;
  weather: Weather;
  intensity: number;
  par: number;
  tone: number;
  night: number;
  start: number[];
  stops: number[];
  exit: number[];
  seal: number[];
  gifts: Gift[];
  ways: number[][];
  terrain: Terrain;
};
const path = (a: number[]): Point[] =>
  Array.from({ length: a.length / 2 }, (_, i) => ({ x: a[i * 2], y: a[i * 2 + 1] }));
const point = (a: number[]) => path(a)[0];
const size: Record<Stone['kind'], number> = {
  camp: 37,
  tower: 46,
  pine: 20,
  hut: 32,
  ruin: 30,
  rock: 36,
  fire: 19,
  post: 14,
};
export function add(a: Trail) {
  const { place, title, story, mission, weather, tone, night, terrain, gifts, par, intensity } = a;
  const rocks: Stone[] = [];
  for (const [type, xy] of Object.entries(terrain)) {
    const kind = type as Stone['kind'];
    for (const p of path(xy!)) rocks.push({ ...p, kind, r: size[kind] });
  }
  const hint: Words = [chapters.find((q) => q.mission === mission)!.hint, hints[mission]];
  captions.push({ title, story, hint, weather });
  const chapter: Chapter = {
    place,
    title: title[0],
    mission,
    story: story[0],
    hint: hint[0],
    start: point(a.start),
    stops: path(a.stops),
    exit: point(a.exit),
    seal: point(a.seal),
    par,
    tone,
    night,
    gifts,
    intensity,
    roads: a.ways.map(path),
    rocks,
  };
  chapters.push(chapter);
}
roman.push('VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII');

add({
  place: 'Medun',
  title: ['Tri glasa', 'Three voices'],
  story: [
    'Kiša je sprala tragove na putu za Medun. U tri tabora neko još čeka poziv.',
    'Rain has washed away the trail to Medun. Someone in each of the three camps is still waiting for your call.',
  ],
  mission: 'scouts',
  weather: 'rain',
  intensity: 3,
  par: 53,
  tone: 1,
  night: 0.23,
  gifts: ['cheer', 'pull'],
  start: [-735, -385],
  stops: [-587, 301, 92, -309, 651, 201],
  exit: [595, -440],
  seal: [70, 482],
  ways: [
    [
      -955, -524, -735, -385, -495, -153, -587, 301, -341, 251, 70, 482, 342, 298, 651, 201, 498, -88, 595,
      -440, 905, -620,
    ],
    [-587, 301, -186, 116, 92, -309, 498, -88],
    [92, -309, -297, -225, -735, -385],
  ],
  terrain: {
    camp: [-703, 226, 8, -406, 754, 127],
    tower: [729, -471, -266, 340],
    pine: [-835, -340, -765, 51, -460, 450, 312, -77, 459, 173, 873, 422],
    rock: [-386, -84, 27, 174, 221, -480, -112, 443],
    post: [507, -494, 651, 499],
    fire: [-545, 403, 195, -303, 697, 323],
  },
});
add({
  place: 'Fundina',
  title: ['Svjetlo na jugu', 'Southern lights'],
  story: [
    'Po prvoj kiši utihnule su vatre nad Fundinom. Iz doline se još vidi samo blijeda svjetlost.',
    'The first rain has put out the fires above Fundina. Only a faint glow still reaches the valley.',
  ],
  mission: 'fires',
  weather: 'mist',
  intensity: 3,
  par: 48,
  tone: 0,
  night: 0.71,
  gifts: ['trail', 'wind'],
  start: [24, 481],
  stops: [-674, -187, 27, -385, 690, -82],
  exit: [24, 481],
  seal: [543, 433],
  ways: [
    [21, 695, 24, 481, -196, 234, -674, -187, -748, -407, -939, -602],
    [-674, -187, -312, -102, 27, -385, 403, -175, 690, -82, 932, -150],
    [690, -82, 543, 433, 245, 254, 24, 481],
    [27, -385, 197, -19, -196, 234],
  ],
  terrain: {
    ruin: [-815, -275, 77, -510, 763, -215],
    hut: [-436, 357, 448, 66],
    pine: [-390, -343, -307, -401, -191, -95, 379, -400, 752, 395, 490, 552],
    rock: [-413, 68, 77, 188, 512, -301, 110, -139],
    post: [130, 486, -643, 127],
    fire: [-575, 500],
  },
});
add({
  place: 'Zeta',
  title: ['Čekanje na mostu', 'Wait at the bridge'],
  story: [
    'Voda raste, a na drugoj obali još nema nikoga. Posljednja kola čekaju da otvoriš put.',
    'Water is rising and the far bank is deserted. The last cart waits for you to clear the road.',
  ],
  mission: 'caravan',
  weather: 'rain',
  intensity: 3,
  par: 69,
  tone: 2,
  night: 0.32,
  gifts: ['circle', 'reach'],
  start: [-735, 365],
  stops: [-715, 312, -459, 160, -230, -90, -53, -220, 219, -47, 366, -243, 535, -346, 792, -384],
  exit: [792, -384],
  seal: [-680, -154],
  ways: [
    [
      -1000, 405, -715, 312, -459, 160, -230, -90, -53, -220, 219, -47, 366, -243, 535, -346, 792, -384, 950,
      -474,
    ],
    [-941, -315, -680, -154, -459, 160, -312, 395, 142, 446, 398, 281, 219, -47],
  ],
  terrain: {
    hut: [-815, 448, -525, -214, 289, 401, 819, -521],
    pine: [-694, 114, -363, -45, 182, -362, 52, 49, 446, 409, 740, -146],
    rock: [-361, 319, -109, -411, 330, 126, 436, -422],
    ruin: [-21, 319],
    tower: [-810, -301, 838, 177],
    post: [449, -186],
  },
});
add({
  place: 'Rijeka Crnojevića',
  title: ['Tri pečata', 'Three seals'],
  story: [
    'Na pazaru su se pomiješale torbe. Raznesi pisma prije nego što se magla povuče sa vode.',
    'Bags have been mixed up at the market. Recover the letters before the mist lifts off the water.',
  ],
  mission: 'letters',
  weather: 'mist',
  intensity: 4,
  par: 34,
  tone: 1,
  night: 0.15,
  gifts: ['hawk', 'wind'],
  start: [-727, 73],
  stops: [-496, -430, 687, -266, 463, 361],
  exit: [-595, 445],
  seal: [-6, 128],
  ways: [
    [
      -974, 102, -727, 73, -496, -430, -56, -535, 192, -322, 687, -266, 770, -5, 463, 361, -34, 399, -595, 445,
      -727, 73,
    ],
    [-727, 73, -309, -172, -6, 128, 321, 48, 687, -266],
    [-6, 128, -34, 399],
  ],
  terrain: {
    tower: [-710, 490, -116, -298],
    hut: [-461, 384, 610, -423, 576, 434],
    ruin: [-642, -259, 411, -174],
    rock: [-394, -50, -307, 236, 208, 266, 789, 201],
    pine: [-872, 332, -141, 266, 123, -56, 400, 568, 807, -325],
    post: [-413, -347, 30, 507],
    fire: [264, 458],
  },
});
add({
  place: 'Morača',
  title: ['Straža pod stijenom', 'Under the cliffs'],
  story: [
    'Čuje se tutanj iz klisure. Četiri puta vode do barjaka na obali.',
    'A rumble echoes out of the gorge. Four trails lead down to the flag on the riverbank.',
  ],
  mission: 'defend',
  weather: 'wind',
  intensity: 4,
  par: 85,
  tone: 2,
  night: 0.54,
  gifts: ['circle', 'force', 'cheer'],
  start: [-130, 155],
  stops: [-708, -358, 616, -185, 138, 470, -460, 364],
  exit: [-110, 79],
  seal: [-309, -220],
  ways: [
    [-954, -554, -708, -358, -486, -182, -110, 79, 278, -101, 616, -185, 937, -302],
    [277, 644, 138, 470, -110, 79, -460, 364, -828, 521],
    [-309, -220, -110, 79],
  ],
  terrain: {
    tower: [-425, 83, 143, -357],
    rock: [-279, 261, 236, 119, -561, -51, 558, 198],
    pine: [-709, 187, -719, 225, 592, -413, -545, 466, 341, 454, 17, -441, 762, 39],
    hut: [-758, 455, 439, -384],
    fire: [-49, -132, 133, 291],
    ruin: [460, 23],
  },
});
add({
  place: 'Sinjajevina',
  title: ['Gospodar magle', 'Keeper of the mist'],
  story: [
    'Sa visoravni se čuje rog. Pronađi oba tabora, a zatim prati zvuk kroz maglu.',
    'A horn sounds from the plateau. Find both camps, then follow the sound through the mist.',
  ],
  mission: 'summit',
  weather: 'mist',
  intensity: 4,
  par: 80,
  tone: 3,
  night: 0.79,
  gifts: ['thunder', 'force', 'pull'],
  start: [643, 428],
  stops: [-584, 186, 621, -129, -186, -424],
  exit: [-186, -424],
  seal: [-702, -358],
  ways: [
    [899, 606, 643, 428, 155, 238, -584, 186, -702, -358, -186, -424, 208, -154, 621, -129, 643, 428],
    [-584, 186, -258, -104, -186, -424],
    [155, 238, 208, -154],
    [155, 238, -117, 454, -504, 601],
  ],
  terrain: {
    camp: [-718, 103, 785, -169],
    fire: [-635, 330, 592, -277],
    tower: [-283, -529, 35, -466],
    pine: [-405, 413, -491, -351, 138, 48, 358, 523, 743, 251, 443, -371],
    rock: [-271, 128, -59, 30, 463, 214, 282, -325],
    ruin: [-829, -451, 86, 440],
    post: [-99, -294, -132, 297],
  },
});

add({
  place: 'Kolašin',
  title: ['Tanki led', 'Thin ice'],
  story: [
    'Prvi snijeg zatrpao je tragove iza glasnika. Pronađi pisma prije mraka.',
    'The first snow has buried the courier’s tracks. Recover the letters before dark.',
  ],
  mission: 'letters',
  weather: 'snow',
  intensity: 4,
  par: 34,
  tone: 2,
  night: 0.31,
  gifts: ['trail', 'pull', 'wind'],
  start: [-127, -488],
  stops: [-719, 33, 31, 459, 718, -2],
  exit: [-45, -68],
  seal: [317, -393],
  ways: [
    [
      -364, -678, -127, -488, -507, -231, -719, 33, -481, 403, 31, 459, 529, 277, 718, -2, 408, -101, -45, -68,
      -127, -488,
    ],
    [317, -393, 408, -101],
    [-719, 33, -45, -68, 31, 459],
  ],
  terrain: {
    tower: [-138, -156, 491, -436],
    camp: [-761, 195],
    hut: [-181, 461, 756, 210, -70, 560],
    pine: [-759, -244, -590, 138, -298, -379, 521, 119, 220, 294, 920, -154, 133, -472],
    rock: [-238, 106, 318, 128, 626, -246, -395, 315],
    fire: [40, 134],
    post: [881, 33, -294, -89],
  },
});
add({
  place: 'Bjelasica',
  title: ['U zavjetrini', 'Shelter from the wind'],
  story: [
    'Mećava je rasturila karavan. Odvedi kola sa zalihama do ognjišta s druge strane mosta.',
    'A blizzard has scattered the caravan. Lead the supply cart to the hearth beyond the bridge.',
  ],
  mission: 'caravan',
  weather: 'snow',
  intensity: 4,
  par: 81,
  tone: 3,
  night: 0.43,
  gifts: ['hawk', 'reach', 'heal'],
  start: [-758, 364],
  stops: [-740, 297, -385, 237, -110, 410, 172, 207, 152, -89, 313, -319, 541, -355, 806, -387],
  exit: [806, -387],
  seal: [-371, -154],
  ways: [
    [
      -939, 354, -740, 297, -385, 237, -110, 410, 172, 207, 152, -89, 313, -319, 541, -355, 806, -387, 925,
      -461,
    ],
    [-385, 237, -371, -154, -69, -440, 313, -319],
    [172, 207, 397, 380, 765, 420],
  ],
  terrain: {
    ruin: [-454, 57, -187, -372, 436, 199],
    hut: [-594, -327, 720, -504, -830, 498],
    rock: [-120, 165, 294, 67, -627, -9, 5, -186, 810, 33],
    pine: [23, 520, 309, 362, 369, -80, -251, 523, -688, -365, 214, -458, 611, 89],
    post: [-507, 342, 812, -269],
    fire: [-303, -267, 543, -469],
  },
});
add({
  place: 'Biogradska gora',
  title: ['Šapat iz šume', 'Whispers in the forest'],
  story: [
    'Iza stabala kriju se tri straže. Nađi drugove i izvedi ih iz stare šume.',
    'Three patrols lie hidden in the trees. Gather your companions and lead them out of the old forest.',
  ],
  mission: 'scouts',
  weather: 'mist',
  intensity: 4,
  par: 59,
  tone: 0,
  night: 0.49,
  gifts: ['circle', 'hawk', 'heart'],
  start: [667, 290],
  stops: [673, -324, -39, 163, -623, -284],
  exit: [-709, 399],
  seal: [-53, -456],
  ways: [
    [
      925, 444, 667, 290, 578, 64, 673, -324, 303, -135, -39, 163, -339, -113, -623, -284, -533, 82, -709, 399,
      -892, 469,
    ],
    [-623, -284, -53, -456, 673, -324],
    [-709, 399, -359, 287, -39, 163, 314, 405, 667, 290],
  ],
  terrain: {
    camp: [797, -246, -103, 51, -701, -404],
    fire: [673, -454, 36, 278, -746, -199],
    pine: [
      -804, 43, -781, 144, -671, 62, -393, 456, -293, 407, -387, -356, -89, -245, 105, -217, 360, 24, 484, 338,
      480, 402, 741, 97, 841, 124, 641, 486, 302, -446,
    ],
    rock: [-308, 66, 350, 242, -571, 454],
    ruin: [491, -299, -158, 490],
  },
});
add({
  place: 'Tara',
  title: ['Odjek kanjona', 'Echo of the canyon'],
  story: [
    'Vjetar nosi glasove preko rijeke. Čuvaj barjak na uskom putu dok se četa ne vrati.',
    'Voices carry across the river on the wind. Hold the flag on the narrow trail until the company returns.',
  ],
  mission: 'defend',
  weather: 'wind',
  intensity: 5,
  par: 87,
  tone: 1,
  night: 0.26,
  gifts: ['thunder', 'tempo', 'circle'],
  start: [154, -4],
  stops: [-521, -408, 747, 78, -90, 515, -623, 216],
  exit: [104, -66],
  seal: [404, -405],
  ways: [
    [-874, -558, -521, -408, -244, -181, 104, -66, 362, -46, 747, 78, 971, 316],
    [404, -405, 104, -66, 72, 243, -90, 515, -158, 688],
    [-623, 216, -293, 120, 104, -66],
  ],
  terrain: {
    ruin: [-253, 303, 404, 216],
    rock: [-334, -38, -424, 6, 138, 356, 579, -238, -45, -328],
    tower: [-443, 410, 681, 360],
    pine: [350, 428, 693, -349, 18, -479, -691, -221, -693, -166, -531, 307],
    post: [228, 242, 274, -290],
    fire: [-111, -18],
  },
});
add({
  place: 'Durmitor',
  title: ['Tri noćna ognja', 'Three fires in the night'],
  story: [
    'Tri porodice traže put iz zavijane doline. Zapali visoke vatre da ih dočekaju.',
    'Three families are looking for a path out of the snowbound valley. Light the high beacons to show them the way.',
  ],
  mission: 'fires',
  weather: 'snow',
  intensity: 5,
  par: 52,
  tone: 3,
  night: 0.89,
  gifts: ['trail', 'cheer', 'heal'],
  start: [-789, -99],
  stops: [-355, 345, 109, -349, 672, 218],
  exit: [-789, -99],
  seal: [-544, -397],
  ways: [
    [-981, -37, -789, -99, -593, 109, -355, 345, -44, 203, 109, -349, 397, -152, 672, 218, 931, 458],
    [-789, -99, -544, -397, -174, -183, 109, -349],
    [-355, 345, -7, 435, 277, 274, 672, 218],
  ],
  terrain: {
    ruin: [-486, 396, 163, -505, 744, 77],
    rock: [-227, -337, 486, 105, -246, 75, 101, 264, 583, -361, -60, -547, -724, 245],
    tower: [-780, -415],
    pine: [131, 42, 314, 375, 567, 480, -306, -116, -217, 438, -132, 489, -581, 281, 825, 308],
    hut: [352, -367, -673, -210],
    post: [358, 163, 547, 299],
  },
});
add({
  place: 'Lovćen',
  title: ['Kad svane', 'When dawn breaks'],
  story: [
    'Posljednji uspon. Na vrhu još gori jedna svijeća. Zauzmi oba tabora i podigni barjak prije prvih zraka.',
    'One last climb. A single candle burns on the peak. Take both camps and raise the flag before first light.',
  ],
  mission: 'summit',
  weather: 'snow',
  intensity: 5,
  par: 87,
  tone: 3,
  night: 0.69,
  gifts: ['thunder', 'tempo', 'heart', 'reach'],
  start: [-38, 478],
  stops: [-662, -49, 617, 143, 142, -464],
  exit: [142, -464],
  seal: [-516, -478],
  ways: [
    [
      -148, 727, -38, 478, -356, 257, -662, -49, -516, -478, -249, -295, 142, -464, 485, -178, 617, 143, 375,
      266, -38, 478,
    ],
    [-662, -49, -212, 21, 142, -464],
    [-212, 21, 203, 99, 617, 143],
    [-38, 478, 203, 99, 142, -464],
  ],
  terrain: {
    tower: [-14, -544, 278, -531],
    camp: [-797, -134, 741, 249],
    rock: [-383, -139, -498, 156, 72, -115, 332, -204, 125, 361, 477, 6],
    fire: [-727, 100, 711, 29, -61, -393],
    pine: [-701, -372, -646, 436, -254, 489, -133, -220, 382, 495, 817, -427, 457, -381],
    ruin: [-829, 349, 694, -297],
    post: [-316, -397, 257, 335],
  },
});
export { chapters, roman };
