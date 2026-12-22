import type { Post } from '../../v2/src/battle.ts';
import type { Words } from './campaign.ts';

type Branch = { name: Words; tip: Words };
type Blueprint = {
  title: Words;
  role: Words;
  shape: Post;
  cost: [number, number, number];
  range: number;
  description: Words;
  forks: [Branch, Branch];
};
export const designs: Blueprint[] = [
  {
    title: ['Kula', 'Tower'],
    role: ['Brz napad', 'Rapid fire'],
    shape: 'tower',
    cost: [70, 95, 150],
    range: 190,
    description: [
      'Prati najbližeg protivnika do cilja. Dodirni za promjenu prioriteta.',
      'Tracks the nearest threat to the gate. Tap a built tower to change its priority.',
    ],
    forks: [
      { name: ['Stražara', 'Sentry'], tip: ['Dva brza pogotka.', 'Two rapid strikes.'] },
      {
        name: ['Vidikovac', 'Lookout'],
        tip: ['Duži domet i dvostruki udar.', 'Long range and double impact.'],
      },
    ],
  },
  {
    title: ['Četa', 'Company'],
    role: ['Zadržava', 'Blocks'],
    shape: 'company',
    cost: [80, 105, 140],
    range: 185,
    description: [
      'Čuva put oko znaka. Promijeni mjesto okupljanja po potrebi.',
      'Guards the rally point. Move it to another stretch of road when needed.',
    ],
    forks: [
      { name: ['Pobratimi', 'Brotherhood'], tip: ['Dvostruka snaga odbrane.', 'Twice the health.'] },
      { name: ['Izviđači', 'Pathfinders'], tip: ['Brže stižu i češće djeluju.', 'Move and act faster.'] },
    ],
  },
  {
    title: ['Gradina', 'Keep'],
    role: ['Po grupi', 'Area'],
    shape: 'keep',
    cost: [115, 145, 195],
    range: 179,
    description: [
      'Jedan udar zahvata grupu. Najbolje radi uz četu.',
      'Hits a group at once. Pair it with a company.',
    ],
    forks: [
      { name: ['Potres', 'Quake'], tip: ['Zaustavlja grupu na tren.', 'Briefly stuns the group.'] },
      { name: ['Lavina', 'Avalanche'], tip: ['Širi udar i više štete.', 'Larger, heavier impacts.'] },
    ],
  },
  {
    title: ['Zvonik', 'Belfry'],
    role: ['Usporava', 'Slows'],
    shape: 'bell',
    cost: [95, 110, 165],
    range: 147,
    description: [
      'Usporava i otkriva. Obližnje kule bolje vide kroz maglu i u mraku.',
      'Slows and reveals. Nearby buildings see through fog and darkness.',
    ],
    forks: [
      { name: ['Jeka', 'Echo'], tip: ['Usporava na širem prostoru.', 'Slows across a wider area.'] },
      { name: ['Otkucaj', 'Chime'], tip: ['Pogađa tri puta jače.', 'Each ring hits three times as hard.'] },
    ],
  },
  {
    title: ['Sokolana', 'Falconry'],
    role: ['Lov iz visine', 'Hunter'],
    shape: 'tower',
    cost: [135, 125, 180],
    range: 236,
    description: [
      'Soko prelijeće dug put i bira najjačeg u grupi.',
      'A long-ranging falcon seeks the strongest member of a group.',
    ],
    forks: [
      {
        name: ['Par sokola', 'Pair'],
        tip: ['Drugi soko bira drugu metu.', 'A second falcon seeks a second target.'],
      },
      { name: ['Orao', 'Eagle'], tip: ['Dvostruka snaga i duži domet.', 'Double strength and longer reach.'] },
    ],
  },
  {
    title: ['Zdenac', 'Well'],
    role: ['Liječi', 'Healing'],
    shape: 'bell',
    cost: [85, 90, 130],
    range: 164,
    description: [
      'Oporavlja borce i junaka. Posebno vrijedi po vrućini.',
      'Restores health to nearby allies. Especially effective in the heat.',
    ],
    forks: [
      { name: ['Vrelo', 'Spring'], tip: ['Budi pale borce ranije.', 'Revives nearby allies early.'] },
      { name: ['Travarka', 'Herbalist'], tip: ['Liječi dvostruko jače.', 'Doubles healing.'] },
    ],
  },
  {
    title: ['Kovačnica', 'Forge'],
    role: ['Podrška', 'Support'],
    shape: 'keep',
    cost: [115, 125, 165],
    range: 173,
    description: [
      'Ubrzava rad obližnjih kula, gradina i sokolana. Djeluje samo najjača.',
      'Speeds nearby towers, keeps and falconries. Only the strongest bonus applies.',
    ],
    forks: [
      { name: ['Mijeh', 'Bellows'], tip: ['Još brži rad.', 'A greater speed bonus.'] },
      { name: ['Žar', 'Embers'], tip: ['Jači pogoci u krugu.', 'Increases impact in its radius.'] },
    ],
  },
  {
    title: ['Pazar', 'Market'],
    role: ['Prihod', 'Income'],
    shape: 'company',
    cost: [95, 115, 145],
    range: 147,
    description: [
      'Donosi zlatnike dok traje talas. Samo jedan pazar po mapi.',
      'Earns gold during a wave. One market per map.',
    ],
    forks: [
      { name: ['Karavan', 'Caravan'], tip: ['Donosi zlato češće.', 'Brings gold more often.'] },
      { name: ['Moba', 'Gathering'], tip: ['Šalje dobrovoljce na put.', 'Sends volunteers to the road.'] },
    ],
  },
];
export const heroes: {
  name: string;
  from: Words;
  ability: Words;
  tip: Words;
  wait: number;
  unlock: number;
  color: string;
}[] = [
  {
    name: 'Vuk',
    from: ['Grahovo', 'Grahovo'],
    ability: ['Poklič', 'Rally'],
    tip: [
      'Oporavlja i ubrzava sve saborce na 7 sekundi.',
      'Restores all allies and boosts their speed for 7 seconds.',
    ],
    wait: 23,
    unlock: 0,
    color: '#bd3b24',
  },
  {
    name: 'Jela',
    from: ['Kuči', 'Kuči'],
    ability: ['Izvor', 'Renewal'],
    tip: ['Oživljava pale i obnavlja dva srca barjaka.', 'Revives allies and restores two flag hearts.'],
    wait: 34,
    unlock: 3,
    color: '#117571',
  },
  {
    name: 'Novak',
    from: ['Banjani', 'Banjani'],
    ability: ['Zastoj', 'Stillness'],
    tip: ['Zaustavlja čitav talas na tri sekunde.', 'Stops the whole wave for three seconds.'],
    wait: 25,
    unlock: 8,
    color: '#354e79',
  },
  {
    name: 'Milica',
    from: ['Rudine', 'Rudine'],
    ability: ['Krilati zov', 'Hawk call'],
    tip: [
      'Sokolovi prelijeću sve prolaze i obaraju najjače.',
      'Hawks sweep every road, striking the strongest foes.',
    ],
    wait: 27,
    unlock: 14,
    color: '#99621c',
  },
];
export const doctrines: { name: Words; tip: Words }[] = [
  {
    name: ['Graditelji', 'Builders'],
    tip: ['Prvo poboljšanje svake zgrade košta 20 manje.', 'Each first upgrade costs 20 less.'],
  },
  {
    name: ['Čuvari', 'Wardens'],
    tip: ['Svaki preživljeni talas vraća jedno srce.', 'Restore one heart after each wave.'],
  },
  {
    name: ['Glasnici', 'Heralds'],
    tip: [
      'Dvostruka nagrada za rani poziv. Moći su spremne 20% ranije.',
      'Double early-wave rewards. Powers recharge 20% faster.',
    ],
  },
];
export const talents: { id: 'coins' | 'stone' | 'hearts' | 'time'; name: Words; info: Words }[] = [
  { id: 'coins', name: ['Zalihe', 'Supplies'], info: ['+25 zlata na početku', '+25 starting gold'] },
  { id: 'stone', name: ['Zidari', 'Masons'], info: ['+6% snage građevina', '+6% building power'] },
  { id: 'hearts', name: ['Sloga', 'Kinship'], info: ['+20% zdravlja boraca', '+20% ally health'] },
  { id: 'time', name: ['Hitrost', 'Swiftness'], info: ['10% brži oporavak moći', '10% quicker powers'] },
];
