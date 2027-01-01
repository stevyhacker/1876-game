import { maps } from '../../mobile/odbrana/campaign.ts';
import type { Tape } from '../../mobile/odbrana/front.ts';
import { button, pic, read, t, write } from '../core/desk.ts';
import { today } from './company.ts';
import { dayNumber, orderFor } from './daily.ts';
import type { ValleyFront } from './highlands.ts';
import { rows } from './profile.ts';
import { advanceBook, patrolBonus, restoreBook, standing, watchBonus, type WatchBook } from './watch.ts';

const key = 'odbrana.valley.watch.1';
const slot = 'odbrana.valley.sortie.1';
let book: WatchBook;
function ledger() {
  return book ??= restoreBook(
    read<WatchBook | null>(key, null),
    rows.map((_, id) => maps[id].waves.length),
    rows.map((r) => r.stars > 0),
    dayNumber(),
  );
}

// A daily sortie uses campaign rules and earns stars, but never consumes the
// player's ongoing campaign checkpoint. Expires with that day's order.
export function sortie(day: number) {
  const entry = read<{ day: number; save: Tape } | null>(slot, null);
  if (entry?.day === day && entry.save?.config?.mode === 'story' && entry.save.config.id === orderFor(day).map)
    return entry.save;
}
export function saveSortie(day: number, save: Tape | null) {
  if (day === dayNumber()) write(slot, save && { day, save });
}

export function credit(b: ValleyFront, previous: number) {
  const none = { gain: 0, patrol: false };
  if (b.config.mode !== 'story' || b.field.id >= rows.length) return none;
  const data = ledger();
  const before = standing(data, 0).points;
  const patrols = data.patrols.length;
  if (!advanceBook(data, dayNumber(), b.field.id, previous, b.cleared)) return none;
  write(key, data);
  return { gain: standing(data, 0).points - before, patrol: data.patrols.length > patrols };
}

const colors = ['#47616c', '#a3432d', '#276e61', '#34548c', '#823457', '#a02427', '#a46519'];
const titles = () => [
  t('Regrut', 'Recruit'), t('Stražar', 'Sentry'), t('Izviđač', 'Scout'),
  t('Barjaktar', 'Standard bearer'), t('Zapovjednik', 'Commander'),
  t('Čuvar klanca', 'Keeper of the pass'), t('Čuvar planina', 'Warden of the peaks'),
];

export function rank() {
  const watch = today();
  const data = ledger();
  const level = standing(data, watch.count);
  const patrol = data.patrols.includes(watch.day) ? 2 : data.day === watch.day ? data.stamps.length : 0;
  return { ...level, title: titles()[level.level], watch, patrol };
}

// The same embroidered colours appear on the cover and beside the hero.
export function pennant(n: number) {
  const stars = Array.from({ length: n }, (_, j) => {
    const x = 20 + 5 * (j - (n - 1) / 2);
    return '<path d="M' + x + ' 7l2 3-2 3-2-3Z"/>';
  }).join('');
  return `<svg class="o-pennant" aria-hidden="true" viewBox="0 0 40 48" fill="#ffdd91">
    <path d="M3 3H37V34L20 45 3 34Z" fill="${colors[n]}" stroke="#e5b665" stroke-width="2"/>
    <path d="M6 5V32L20 41 34 32V5" fill="none" stroke="#ffe8ad" opacity=".55"/>
    <path d="M20 14L32 31 23 27 20 33 17 27 8 31Z"/><path d="M20 19L24 25 20 23 16 25Z" fill="${colors[n]}"/>
    ${stars}<path d="M1 2H39" stroke="#ffdf94" stroke-width="3"/></svg>`;
}
const renown = () => t('Ugled', 'Renown');
const mapName = (id: number) => t(maps[id].name, maps[id].en);
export const dailyName = () => t('Dnevna straža', 'Daily watch');
export function watchLink() {
  const w = today();
  const message = w.done
    ? t('Sjutra', 'Tomorrow') + ' · ' + mapName(orderFor(w.day + 1).map)
    : dailyName() + ' · ' + mapName(w.map) + ' +' + watchBonus;
  return button('watch', pic('clock', message), 'p-text small');
}
export function ribbon() {
  const r = rank();
  const label = sortie(r.watch.day) ? t('Nastavi stražu', 'Resume watch') : dailyName();
  return `<button class="o-watch" data-pc="watch" data-day="${r.watch.day}" type="button">${pennant(r.level)}
    <span>${r.title}<small>${renown()} · ${r.points}${r.target ? ' / ' + r.target : ''}</small></span>
    <span>${label} ${r.watch.done ? '✓' : '›'}<small>${t('Patrola', 'Patrol')} · ${r.patrol}/2</small></span></button>`;
}

export function journal() {
  const r = rank(), w = r.watch, next = orderFor(w.day + 1);
  const reward = (done: boolean, points: number) => done ? '✓' : '+' + points;
  const marks = [1, 3, 7].map((n) => `<i class="${w.count >= n ? 'earned' : ''}">${n}</i>`).join('');
  return `<div class="o-journal" data-day="${w.day}">
    <div class="o-rank">${pennant(r.level)}<div><b>${r.title} · ${r.points} ${renown()}</b>
      ${r.target ? `<progress value="${r.points}" max="${r.target}"></progress>
      <small>${titles()[r.level + 1]} · ${r.points}/${r.target}</small>` : ''}</div></div>
    <small>${t('Svaki novi talas na karti donosi +1 ugleda, čak i u porazu.', 'Each new wave cleared on a map earns +1 renown, even in defeat.')}</small>
    <section><strong>${t('Patrola', 'Patrol')} · ${r.patrol}/2 <em>${reward(r.patrol === 2, patrolBonus)}</em></strong>
      <span>${t('Odbij dva različita talasa u pohodu danas.', 'Clear two different campaign waves today.')}</span></section>
    <section><strong>${mapName(w.map)} <em>${reward(w.done, watchBonus)}</em></strong>
      <span>${t('Pobijedi i ispuni zadatak.', 'Win the battle and meet this goal.')} ${w.description}</span>
      <div class="o-insignia">${marks}<small>${t('Znak junaka', 'Hero insignia')} · ${t('Straže', 'Watches')} ${w.count}</small></div>
      ${button('sortie:' + w.day, pic('play', sortie(w.day) ? t('Nastavi', 'Continue') : w.done ? t('Ponovi bitku', 'Replay battle') : t('Na stražu', 'Start watch')), 'primary')}
      <small>${t('Zaseban snimak do ponoći po UTC.', 'Separate save until midnight UTC.')}</small></section>
    <small>${t('Sjutra', 'Tomorrow')} · ${mapName(next.map)} · 00:00 UTC</small></div>`;
}
