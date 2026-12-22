import type { Words } from './campaign.ts';
export const vows: { name: Words; detail: Words }[] = [
  {
    name: ['Četiri ognjišta', 'Four hearths'],
    detail: [
      'U istom trenutku smiješ imati najviše četiri građevine.',
      'Have at most four buildings on the field at once.',
    ],
  },
  {
    name: ['Razni zanati', 'Many trades'],
    detail: ['Od svake vrste možeš podići samo jednu građevinu.', 'Build only one of each kind at a time.'],
  },
  {
    name: ['Bez smjene', 'No relief'],
    detail: [
      'Osloni se na svoju družinu. Pojačanje ne stiže.',
      'Your company stands alone. Recruits are unavailable.',
    ],
  },
  {
    name: ['Niski bedemi', 'Low walls'],
    detail: ['Građevine se mogu poboljšati samo do II stepena.', 'Buildings may only reach tier II.'],
  },
  {
    name: ['Mirna brda', 'Quiet hills'],
    detail: ['Sačuvaj put bez odrona.', 'Defend the road without rockfall.'],
  },
  {
    name: ['Posljednji bedem', 'Last redoubt'],
    detail: [
      'Čuvaj samo deset srca. Ni obnova ne prelazi tu granicu.',
      'Guard ten hearts. Healing cannot raise that limit.',
    ],
  },
];
export const vowOf = (id: number) => id % vows.length;
export const sealNames: Words[] = [
  ['Kolo mlina', 'Waterwheel'],
  ['Kameni vrh', 'Stone peak'],
  ['Luk mosta', 'Bridge arch'],
  ['Noćna vatra', 'Night fire'],
  ['Barjak', 'Standard'],
  ['Grančica', 'Sprig'],
  ['Bedem', 'Rampart'],
];
// Symbols are original keepsakes for the campaign, not reconstructions of historical insignia.
const designs = [
  'M30 13V47M13 30H47M18 18L42 42M18 42L42 18 M30 17a13 13 0 1 0 .01 0 M30 25a5 5 0 1 0 .01 0',
  'M12 41L29 16L36 26L40 21L49 41Z M22 28L26 30L30 26L35 30M39 29L31 41 M39 14v3',
  'M13 39V27Q30 13 47 27V39H41Q30 16 19 39Z M20 25L23 29M40 25L37 29M30 20V25M18 44Q24 40 30 44T42 44',
  'M18 37Q12 29 25 22Q24 29 29 29Q35 19 29 12Q48 23 41 37ZM25 37L30 29L34 37M21 46L39 40M21 40L39 46',
  'M22 45V14M23 17C30 10 35 24 45 16L43 32C33 39 30 24 23 31ZM14 45H31',
  'M20 45Q25 30 39 17M32 26Q33 12 44 14Q43 23 32 26M25 35Q34 25 43 33Q33 43 25 35M25 33Q12 25 23 16Q29 27 25 33',
  'M16 44L19 28H16V17H22V22H27V17H33V22H38V17H44V28H41L44 44H35V37A5 5 0 0 0 25 37V44ZM19 28H41',
];
const enamel = ['#276663', '#395370', '#246287', '#92281b', '#aa351c', '#416439', '#624662'];
export function seal(i: number) {
  return `<svg class="wax" viewBox="0 0 60 60" aria-hidden="true">
  <circle cx="30" cy="30" r="28" fill="#623919" stroke="#ffdb89" stroke-width="2"/>
  <circle cx="30" cy="30" r="25" fill="${enamel[i]}" stroke="#feb55b" stroke-dasharray="1.8 2.7" stroke-width="3"/>
  <circle cx="30" cy="30" r="21.5" fill="none" stroke="#e7b769"/>
  <path d="${designs[i]}" stroke="#ffe6a6" stroke-width="2.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
 </svg>`;
}
