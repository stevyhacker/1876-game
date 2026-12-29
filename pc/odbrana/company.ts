import { heroes } from '../../mobile/odbrana/arsenal.ts';
import { button, icon, modal, read, t, write } from '../core/desk.ts';
import { orderFor, decoration, fulfilled } from './daily.ts';
import { ValleyFront, equip } from './highlands.ts';
import type { Loadout } from '../../mobile/odbrana/front.ts';

const store = 'odbrana.valley.company.1';
type Service = { victories: number[]; kit: number };
const records = read<Service[]>(store, []);
const thresholds = [0, 1, 3, 6];
const service = heroes.map((_, i) => {
  const r = records?.[i];
  const victories = Array.isArray(r?.victories)
    ? [...new Set(r.victories.filter((id) => Number.isInteger(id) && id >= 0 && id < 48))]
    : [];
  return { victories, kit: r && thresholds[r.kit] <= victories.length ? r.kit : 0 };
});
const rank = (i: number) => thresholds.filter((n) => n <= service[i].victories.length).length - 1;
const gear = [
  [t('Pojas', 'Field sash'), t('Standardna oprema.', 'Standard equipment.')],
  [t('Opanci', 'Trail shoes'), t('Premještanje je 28% brže.', 'Move between posts 28% faster.')],
  [
    t('Toke', 'Silver breastplate'),
    t('24% više zdravlja, 11% sporiji hod.', 'Gain 24% health. Move 11% slower.'),
  ],
  [t('Rog', 'Signal horn'), t('Pojačanje se obnavlja 20% brže.', 'Recruits take 20% less time to recharge.')],
];
// Small engraved silhouettes stay legible in the narrow touch sheet.
const silhouettes = [
  '<path fill="#ab4331" d="M5 11Q20 16 36 11V25Q20 30 5 25Z"/><path d="M5 15Q20 20 36 15M5 21Q20 26 36 21"/><rect x="16" y="15" width="9" height="10" rx="2" fill="#b07e37"/><path d="M24 25L30 36M27 24L34 33"/>',
  '<path fill="#85462c" d="M6 20L8 9L20 13L23 20Q26 23 35 20Q37 28 29 30L9 29Q4 28 6 20Z"/><path d="M6 25Q22 30 35 24M10 12L18 20M16 12L10 19M18 16L23 25M22 20L17 24"/>',
  '<path fill="#8a3827" d="M6 35L8 9L15 5L20 16L25 5L32 9L34 35Z"/><path stroke="#ede0bc" stroke-width="3" stroke-dasharray="2 3" d="M11 13H15M10 18H30M10 23H30M10 28H30M25 13H29"/><path d="M20 16V35"/>',
  '<path fill="#b77934" d="M6 9Q9 32 32 31L36 15Q23 25 10 8Z"/><path d="M11 16Q8 33 28 29M27 20L29 30M6 10L12 7M33 14L37 15L33 33L29 32"/>',
];
const engraving = (j: number) =>
  '<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="#f9d58f" stroke-width="1.55" stroke-linejoin="round">' +
  silhouettes[j] +
  '</svg>';
const dayKey = 'odbrana.valley.daily.1';
const old = read<number[]>(dayKey, []);
const days = new Set(Array.isArray(old) ? old.filter(Number.isSafeInteger) : []);
export function today() {
  const order = orderFor();
  const instructions = [
    t('Sačuvaj 14 srca.', 'Finish with at least 14 hearts.'),
    t('Zatvori put odronom.', 'Use Rockfall on ◆ to block the road.'),
    t('Izgradi tri različite vrste građevina.', 'Build three different types of tower.'),
  ];
  return { ...order, done: days.has(order.day), description: instructions[order.goal], count: days.size };
}
export function medal(b: ValleyFront) {
  const { day } = today();
  if (days.has(day) || !fulfilled(b, day)) return '';
  const before = decoration(days.size);
  days.add(day);
  write(dayKey, [...days]);
  return (
    t('Dnevna straža', 'Daily watch') +
    ' · ' +
    days.size +
    (before !== decoration(days.size) ? t(' · Novi znak junaka', ' · New hero insignia') : '')
  );
}
export const loadCompany = (c: Loadout) => ({
  ...equip(c, service[c.hero].kit, rank(c.hero)),
  insignia: c.mode !== 'weekly' && !__DEMO__ ? decoration(days.size) : 0,
});
export function awardService(b: ValleyFront) {
  const i = b.config.hero,
    row = service[i],
    id = b.field.id;
  if (b.mode !== 'won' || b.config.mode !== 'story' || row.victories.includes(id)) return '';
  const prev = rank(i);
  row.victories.push(id);
  write(store, service);
  return (
    heroes[i].name +
    ' · ' +
    (rank(i) > prev
      ? t('Nova oprema', 'Gear unlocked') + ' · ' + gear[rank(i)][0]
      : t('Odbranjene oblasti', 'Distinct victories') + ' · ' + row.victories.length)
  );
}
export function armory(i: number, pick?: number) {
  const r = rank(i),
    row = service[i];
  if (pick !== undefined && Number.isInteger(pick) && pick >= 0 && pick <= r) {
    row.kit = pick;
    write(store, service);
  }
  modal(
    heroes[i].name + ' · ' + t('Oprema', 'Equipment'),
    `<div class="o-kit"><div class="p-kicker">${t('Čin', 'Rank')} ${['I', 'II', 'III', 'IV'][r]} · +${r * 4}% ${t('zdravlja', 'health')}</div>
    <p>${t(
      'Pobijedi na različitim kartama s ovim junakom. Sedmični izazov ima stalnu opremu.',
      'Win different campaign maps with this hero. Weekly challenges use fixed equipment.',
    )}</p>
    <p class="p-kicker">${t('Različite pobjede', 'Distinct victories')} · ${row.victories.length}</p>
    ${gear
      .slice(0, __DEMO__ ? 3 : 4)
      .map(([name, desc], j) =>
        button(
          'equip:' + j,
          engraving(j) +
            '<span><b>' +
            name +
            '</b><small>' +
            desc +
            '</small></span>' +
            (j > r
              ? '<strong>' + row.victories.length + ' / ' + thresholds[j] + '</strong>'
              : row.kit === j
                ? icon('check')
                : ''),
          'o-kit-item ' + (row.kit === j ? 'chosen' : ''),
          '',
          j > r,
        ),
      )
      .join('')}
    </div>`,
    true,
  );
}
