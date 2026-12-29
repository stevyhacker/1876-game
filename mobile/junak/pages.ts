import { primary, icon, time } from '../../shared/stage.ts';
import { withinPar } from '../../shared/clock.ts';
import { button, action } from '../core/shell.ts';
import { full, word, t } from '../core/platform.ts';
import { cameo } from '../core/portraits.ts';
import { vows, today, rank, type Gift, type Mode } from '../../v5/src/abilities.ts';
import { score } from '../../v5/src/field.ts';
import { medal } from '../../v5/src/medals.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import { current } from '../../v5/src/mission.ts';
import { overview } from '../../v5/src/overview.ts';
import { books, captions, chapters, roman } from './chronicle.ts';
import { type Journey, dayHero } from './adventure.ts';
import {
  people,
  talents,
  freePoints,
  value,
  evolutions,
  relics,
  slots,
  unlocked as playable,
  count,
  type Legend,
} from './legacy.ts';
import { rating, atlas } from './map.ts';
import * as lang from './language.ts';

export const lead = (html: string) => `<p class="tale">${html}</p>`;
export const note = (html: string) => `<p class="fine">${html}</p>`;
export const line = (...arr: string[]) => `<div class="j-line">${arr.join('')}</div>`;
export const tabs = (part: string, options: string[], index: number) =>
  `<div class="j-tabs">${options.map((name, i) => button(part + ':' + i, name, index === i ? 'on' : '')).join('')}</div>`;
export const stat = (items: [string, number | string][]) =>
  `<div class="j-stats">${items.map(([name, n]) => `<div><b>${n}</b><span>${name}</span></div>`).join('')}</div>`;
const row = (
  id: string,
  left: string,
  title: string,
  desc: string,
  tag: string,
  disabled = false,
  chosen = false,
) =>
  button(
    id,
    left + '<span class="row-body"><b>' + title + '</b><small>' + desc + '</small></span><em>' + tag + '</em>',
    'j-row ' + (chosen ? 'on' : ''),
    disabled,
  );
const again = t('Ispočetka', 'Restart');
const timeGoal = (seconds: number) => t('Cilj', 'Target') + ' ' + time(seconds);
const chapterName = (i: number) => roman[i] + ' · ' + chapters[i].place;
export const teamName = (index: number) => [lang.roster, lang.gear, lang.learn, t('Zavjeti', 'Vows')][index];
const face = (i: number) => cameo(i, people[i].trim);
export const who = (l: Legend) =>
  button('heroes:0', face(l.hero) + '<b>' + people[l.hero].name + '</b>' + icon('next'), 'j-who');
export function map(l: Legend, book: number, pending: number) {
  const locked = book > 0 && !full('adventure'),
    i = book * 6,
    last = unlocked(l);
  const tabsRow = tabs(
    'book',
    books.map((_, i) => t('Knjiga', 'Book') + ' ' + roman[i]),
    book,
  );
  const body = locked
    ? lead(
        t('Dvanaest novih poglavlja, od Meduna do Lovćena.', 'Twelve more chapters, from Medun to Lovćen.'),
      ) + primary('unlock', t('Otvori knjige', 'Unlock books'), 'lock')
    : (last < i ? note(t('Završi prethodnu knjigu.', 'Complete the previous book.')) : '') +
      line(who(l), action('heroes:2', lang.learn + ' · ' + freePoints(l), 'star'));
  return tabsRow + atlas(l, book, pending, locked) + body;
}
export function brief(l: Legend, id: number, s: Journey | null) {
  const a = chapters[id],
    info = captions[id],
    same = s?.quest?.id === id;
  const r = relics.find((e) => e.level === id);
  const prize = r ? ' · ' + word(r.name) : '';
  const previous = l.stars[id]
    ? note(lang.best + ' · ' + time(l.times[id]) + ' · ' + l.scores[id] + ' ' + lang.points.toLowerCase())
    : '';
  return (
    rating(l.stars[id]) +
    lead(word(info.story)) +
    note(word(info.hint)) +
    (id === 6 || id === 12 ? note(lang.zones) : '') +
    `<div class="targets">${icon(l.seals[id] ? 'check' : 'seal')} ${lang.seal + prize} ${icon(l.swift[id] ? 'check' : 'clock')} ${timeGoal(a.par)}</div>` +
    previous +
    primary(same ? 'resume:campaign' : 'begin:' + id, same ? lang.resume : t('Kreni', 'Start')) +
    line(
      who(l),
      ...(same ? [action('begin:' + id, again, 'restart')] : []),
      ...(l.stars[id] ? [action('hard:' + id, lang.elite, l.elite[id] ? 'check' : 'flag')] : []),
    )
  );
}
export const missionCaption = (id: number) => chapterName(id);
export const missionTitle = (id: number) => word(captions[id].title);
export function goals(s: Journey) {
  const q = s.quest!,
    a = chapters[q.id],
    pin = current(s);
  return (
    note(word(captions[q.id].hint)) +
    overview(s, lang.locations) +
    `<div class="targets">${icon(q.seal ? 'check' : 'seal')} ${lang.seal} ${icon('clock')} ${time(s.now)} · ${timeGoal(a.par)}</div>` +
    line(
      pin ? action('walk-' + pin.index, t('Idi do cilja', 'Go to goal'), 'target') : '',
      action('close', t('Nazad', 'Back'), 'prev'),
    ) +
    (q.id >= 6 ? note(lang.zones) : '')
  );
}
export function bio(l: Legend, index: number, slot = 0) {
  let result = tabs('heroes', [0, 1, 2, 3].map(teamName), index);
  if (index === 0) {
    result += note(
      t(
        'Zvijezde otključavaju junake. Izaberi junaka za narednu igru.',
        'Stars unlock heroes. Choose who to play on your next run.',
      ),
    );
    result += people
      .map((p, i) =>
        row(
          'hero:' + i,
          face(i),
          p.name + ' · ' + lang.label(p.gift),
          word(p.power),
          !playable(l, i) ? icon('lock') + p.stars + icon('star') : i === l.hero ? icon('check') : icon('next'),
          !playable(l, i),
          l.hero === i,
        ),
      )
      .join('');
  } else if (index === 1) {
    result +=
      note(lang.relicTip + ' ' + t('Po jedan predmet iz svake grupe.', 'Equip one item per group.')) +
      tabs('slot', slots.map(word), slot) +
      relics
        .map((r, i) =>
          slot !== Math.floor(i / 4)
            ? ''
            : row(
                'equip:' + i,
                medal(r.mark),
                word(r.name),
                word(r.desc) + '<br>' + chapterName(r.level),
                !l.found[i] ? icon('lock') : l.gear[slot] === i ? icon('check') : icon('next'),
                !l.found[i],
                l.gear[slot] === i,
              ),
        )
        .join('');
  } else if (index === 2) {
    result +=
      line(
        icon('star') + ' ' + freePoints(l) + ' / ' + value(l),
        action('reset', t('Vrati zvijezde', 'Refund stars'), 'restart'),
      ) +
      note(
        t(
          'Uloži po jednu, dvije ili tri zvijezde za svaki naredni stepen. Junaci ostaju otključani.',
          'Each successive rank costs one, two or three stars. Heroes stay unlocked.',
        ),
      ) +
      talents
        .map((a, i) => {
          const n = l.talents[i];
          return row(
            'learn:' + i,
            medal(a.mark),
            word(a.name) + ' · ' + n + '/3',
            word(a.desc),
            n === 3 ? icon('check') : icon('star') + (n + 1),
            n === 3 || n + 1 > freePoints(l),
            n === 3,
          );
        })
        .join('');
  } else {
    result +=
      note(
        t(
          'Zavjet važi od naredne igre. U izazovu dana svi počinju jednako.',
          'Your vow takes effect next run. Everyone starts equal in the daily challenge.',
        ),
      ) +
      vows
        .map((v, i) =>
          row(
            'vow:' + i,
            icon(v.icon),
            lang.pledge(i),
            lang.vowBody(i),
            l.vow === i ? icon('check') : icon('next'),
            false,
            i === l.vow,
          ),
        )
        .join('');
  }
  return result + line(action('bonds', lang.links, 'book'), action('records', lang.notes, 'star'));
}
export function codex(l: Legend, s?: Journey) {
  return (
    lead(
      t(
        'Dvaput izaberi prvu moć i jednom drugu. Spoj se budi odmah i traje do kraja igre.',
        'Take two ranks of the first gift and one of the second. Their fusion lasts for the rest of the run.',
      ),
    ) +
    evolutions
      .map((e, i) => {
        const first = s ? rank(s.rank, e.mark) : 0,
          second = s ? rank(s.rank, e.pair) : 0;
        const learned = s ? s.learned[i] : l.bonds[i] > 0;
        return `<div class="j-bond${learned ? ' on' : ''}"><div>${medal(e.mark)}${medal(e.pair)}</div><span><b>${word(e.name)} ${learned ? '✦' : ''}</b><small>${lang.label(e.mark)} ${s ? first + '/' : ''}2 + ${lang.label(e.pair)} ${s ? second + '/' : ''}1</small><small>${word(e.desc)}</small></span></div>`;
      })
      .join('')
  );
}
export function challenge(l: Legend, slot: (m: Mode) => Journey | null) {
  const day = today(),
    d = String(day);
  const body = (
    [
      [
        'daily',
        t('Isti junak i isti darovi za sve', 'Same hero and gifts for all') + ' · ' + people[dayHero(day)].name,
        l.day === day ? l.daily : 0,
        'clock',
      ],
      ['story', t('Tri minuta i dva zapovjednika', 'Three minutes and two commanders'), l.story, 'flag'],
      [
        'endless',
        t('Koliko dugo možeš opstati?', 'How long can you survive?') + ' · ' + time(l.seconds),
        l.endless,
        'heart',
      ],
    ] as const
  )
    .map(([id, text, points, mark]) => {
      const active = slot(id);
      return row(
        'mode:' + id,
        icon(mark),
        lang.modeName(id),
        text + '<br>' + lang.best + ' · ' + points,
        active ? lang.resume + '<br>' + time(active.now) : icon('play'),
      );
    })
    .join('');
  return (
    note(
      d.slice(6) +
        '. ' +
        d.slice(4, 6) +
        '. ' +
        d.slice(0, 4) +
        ' · ' +
        t('Svaki izazov ima svoj zapis.', 'Each mode has its own save.'),
    ) +
    body +
    line(who(l), action('records', lang.notes, 'book'))
  );
}
export function library(l: Legend) {
  return (
    stat([
      [t('Poglavlja', 'Chapters'), l.clears + '/18'],
      [lang.seal, count(l.seals) + '/18'],
      [lang.elite, count(l.elite) + '/18'],
    ]) +
    stat([
      [t('Uspjesi', 'Wins'), l.wins],
      [t('Najduži niz', 'Best combo'), l.longest],
      [lang.best, l.best],
    ]) +
    stat([
      [lang.gear, count(l.found) + '/12'],
      [lang.links, l.bonds.filter(Boolean).length + '/6'],
      [t('Partije', 'Runs'), l.finished],
    ]) +
    people
      .map((person, i) => `<div class="j-record">${face(i)} ${person.name} <b>${l.heroes[i]}</b></div>`)
      .join('')
  );
}
function pathTo(s: Journey, k: Gift) {
  const link = evolutions.find((p, i) => !s.learned[i] && (p.mark === k || p.pair === k));
  if (!link) return '';
  const n = rank(s.rank, link.mark) + (link.mark === k ? 1 : 0),
    m = rank(s.rank, link.pair) + (link.pair === k ? 1 : 0);
  const ready = n >= 2 && m >= 1;
  const missing = n < 2 ? lang.label(link.mark) + ' ' + n + '/2' : lang.label(link.pair) + ' 0/1';
  return `<span class="synergy ${ready ? 'ignite' : ''}">${ready ? '✦ ' : missing + ' → '}${word(link.name)}${ready ? ' · ' + word(link.desc) : ''}</span>`;
}
export function options(s: Journey) {
  return (
    '<div class="j-gifts">' +
    s.draft
      .map((k) => {
        const n = rank(s.rank, k);
        return row(
          'pick:' + k,
          medal(k),
          lang.label(k),
          lang.detail(k, !!n) + pathTo(s, k),
          n ? '+' + (n + 1) : t('Novo', 'New'),
        );
      })
      .join('') +
    '</div>' +
    line(
      s.offers ? action('shuffle', t('Zamijeni', 'Redraw') + ' · ' + s.offers, 'restart') : '',
      action('bonds', lang.links, 'book'),
      note(t('Vrijeme miruje dok biraš.', 'Time is paused while you choose.')),
    )
  );
}
export function stats(s: Journey) {
  return stat([
    [t('Poraženi', 'Defeated'), s.kills],
    [t('Najduži niz', 'Best combo'), s.longest],
    [lang.points, score(s)],
  ]);
}
export function gearRun(s: Journey) {
  return (
    lead(people[s.kit.hero].name + ' · ' + lang.pledge(s.vow)) +
    note(
      s.kit.gear
        .filter((k) => k >= 0)
        .map((k) => word(relics[k].name))
        .join(' · '),
    ) +
    stats(s) +
    `<div class="tokens">${(Object.keys(s.rank) as Gift[])
      .filter((k) => k !== 'bread')
      .map((k) => `<span>${medal(k)}${lang.label(k)} · ${s.rank[k]}</span>`)
      .join('')}</div>` +
    line(action('bonds', lang.links, 'book'), action('close', lang.resume, 'play'))
  );
}
export function result(s: Journey, l: Legend, newItems: string[]) {
  const q = s.quest,
    ok = s.end === 'won';
  if (!q)
    return (
      stats(s) +
      lead(lang.best + ' · ' + l[s.mode as Exclude<Mode, 'campaign'>]) +
      primary('repeat', lang.again, 'restart') +
      line(action('modes', lang.trials, 'flag'), action('home', t('Meni', 'Menu'), 'home'))
    );
  const a = chapters[q.id],
    fast = withinPar(s.now, a.par);
  // Stars can be earned in any order. Mark each goal for this run independently.
  const mark = (label: string, earned: boolean) =>
    `<span><i class="${earned ? 'earned' : ''}" aria-label="${earned ? t('Osvojeno', 'Earned') : t('Neosvojeno', 'Not earned')}" role="img">${icon('star')}</i>${label}</span>`;
  const marks =
    '<div class="chapter-stars j-awards">' +
    mark(t('Pobjeda', 'Victory'), ok) +
    mark(lang.seal, ok && q.seal) +
    mark(timeGoal(a.par), ok && fast) +
    '</div>';
  const last = q.id === chapters.length - 1;
  const message = !ok
    ? note(
        !q.protect
          ? t(
              'Poklič vraća dio snage barjaku i karavanu.',
              'Rally restores some strength to the flag and cart.',
            )
          : word(captions[q.id].hint),
      )
    : newItems.map((x) => `<div class="j-discovery">✦ ${x}</div>`).join('') +
      note(lang.best + ' · ' + time(l.times[q.id]) + ' · ' + l.scores[q.id]);
  return (
    '<div class="j-outcome"><div>' +
    marks +
    stats(s) +
    '</div><div class="j-rewards">' +
    message +
    (ok && !last
      ? primary('forward', lang.next)
      : ok
        ? primary('campaign', lang.camp, 'map')
        : primary('repeat', lang.again, 'restart')) +
    '</div></div>' +
    line(
      ok ? action('repeat', lang.again, 'restart') : '',
      action('campaign', t('Karta', 'Map'), 'map'),
      action('heroes:0', lang.roster, 'seal'),
      action('home', t('Meni', 'Menu'), 'home'),
    )
  );
}
export function guide() {
  return `<div class="j-tips">${[
    [
      lang.camp,
      t(
        'Prati zlatnu strelicu. Dodirni zadatak za kartu pa oznaku do koje želiš da pođeš. Za svako poglavlje osvoji po zvijezdu za pobjedu, pečat i vrijeme.',
        'Follow the gold arrow. Tap the objective to open the map, then tap a destination to walk there. Earn stars for winning, finding the seal and beating the time.',
      ),
    ],
    [
      t('Kretanje', 'Movement'),
      t(
        'Dodirni stazu ili povuci prstom za kretanje. Napad je automatski. Izmakni se crvenim krugovima.',
        'Tap a path in a chapter or drag to move. Attacks are automatic. Get out of the red circles.',
      ),
    ],
    [
      t('Juriš i poklič', 'Dash and rally'),
      t(
        'Juriš te štiti dok se krećeš. Poklič se puni u boju i podiže zdravlje junaka i snagu kola ili barjaka.',
        'Dash keeps you safe as you move. Rally charges in play and restores some health to you and the cart or flag.',
      ),
    ],
    [
      t('Protivudar', 'Counter'),
      t(
        'Kad Juriš zasija zlatno, upotrijebi ga prije udarca ili odrona da odbaciš obližnje neprijatelje.',
        'When Dash glows gold, use it just before a hit or rockfall to strike back at nearby enemies.',
      ),
    ],
    [
      t('Darovi', 'Gifts'),
      t(
        'Zvijezde donose nove moći. Jabuke vraćaju zdravlje, a velika zvijezda privlači sve ostale.',
        'Gather stars to earn gifts. Apples restore health and a large star draws in the others.',
      ),
    ],
    [t('Predjeli', 'Terrain'), lang.zones],
    [
      lang.elite,
      t(
        'Ponovi završeno poglavlje sa jačim protivnicima i odronima za četvrtu zvijezdu.',
        'Replay a cleared chapter with stronger opponents and rockfalls for a fourth star.',
      ),
    ],
    [
      t('O priči', 'About'),
      t(
        'Izmišljeni događaji inspirisani Crnom Gorom 1876. godine.',
        'A fictional adventure inspired by Montenegro in 1876.',
      ),
    ],
  ]
    .map(([a, b]) => `<p><b>${a}</b> ${b}</p>`)
    .join('')}</div>`;
}
