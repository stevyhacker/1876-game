import { manual } from './duel.ts';
import { touchControls } from './input.ts';
import { label as keycap } from '../core/keys.ts';
import { legend } from '../core/keys.ts';
import { t, icon, button, key, tool, pic, tip, quit, wishlist } from '../core/desk.ts';
import { time, withinPar } from '../../shared/clock.ts';
import { word } from '../../mobile/core/platform.ts';
import { markers } from '../core/atlas.ts';
import { chapters, books, roman, captions } from './catalog.ts';
import { medal } from '../../v5/src/medals.ts';
import { score } from '../../v5/src/field.ts';
import { type Mode, type Gift, gifts } from '../../v5/src/abilities.ts';
import { unlocked } from '../../v5/src/chapters.ts';
import {
  people,
  talents,
  relics,
  slots,
  freePoints,
  evolutions,
  sum,
  count,
  unlocked as known,
} from '../../mobile/junak/legacy.ts';
import { classes, weapons, choosePath, evolveAt, mastered, type Party } from './arms.ts';
import { allowed, type Roster } from './party.ts';
import { name, face, iron, two, one, stars } from './marks.ts';
import * as lang from '../../mobile/junak/language.ts';

export const atlasIndex = (page: number) => (__DEMO__ ? 3 : page + 1);
const title = (id: number) => word(captions[id].title);
export const tagline = (s: Party) =>
  s.quest ? chapters[s.quest.id].place + '  ·  ' + title(s.quest.id) : lang.modeName(s.mode);
export const team = t('Družina', 'Company');
export const guideTitle = t('Terenski vodič', 'Field guide');
const intro = (text: string) => `<p class="p-sub">${text}</p>`;
const small = (id: string, txt: string, active = false, disabled = false, info = '') =>
  button(id, txt, 'small' + (active ? ' brass' : ''), info, disabled);
const grid = (items: (string | number)[][]) =>
  `<div class="j-ledger">${items.map(([name, val]) => `<div><b>${val}</b><small>${name}</small></div>`).join('')}</div>`;
const tabs = (labels: string[], id: string, n: number) =>
  `<div class="j-tabs">${labels.map((s, j) => small(id + ':' + j, s, n === j)).join('')}</div>`;
const gallery = (l: Roster) =>
  `<div class="j-cameos">${face(l.hero)}${l.joined ? face(l.second) : ''}<b>${people[l.hero].name}${l.joined ? ' & ' + people[l.second].name : ''}<small>${l.joined ? two : one} · ${word(weapons[l.weapon].name)}</small></b></div>`;
const equal = t('Prikupi pečat', 'Recover seal');
const isDemo = __DEMO__;
function missionHint(id: number) {
  if (manual && chapters[id].mission === 'letters')
    return t(
      'Savladaj stražu, pokupi tri pisma i odnesi ih u kulu sa crvenim barjakom.',
      'Clear the guards, collect all three letters and take them to the red-flagged tower.',
    );
  if (manual && chapters[id].mission === 'fires')
    return t(
      'Savladaj stražu i ostani u svakom zlatnom krugu dok se vatra ne razgori.',
      'Clear the guards and stay in each gold circle until the fire catches.',
    );
  return word(captions[id].hint);
}
export function board(l: Roster, id: number, s: Party | null) {
  const page = Math.floor(id / 6),
    a = chapters[id],
    desc = captions[id],
    limit = unlocked(l);
  const locked = id > limit,
    done = l.stars[id] > 0;
  const current = markers(atlasIndex(page), isDemo)
    .map(([x, y], i) => {
      const j = i + page * 6,
        locked = j > limit;
      return `<button type="button" data-pc="pin:${j}" class="j-pin ${j === id ? 'selected' : ''} ${l.stars[j] ? 'won' : ''} ${locked ? 'locked' : ''}" style="left:${x}%;top:${y}%"${tip(title(j))}>
    <span>${locked ? icon('lock') : roman[j]}</span><b>${chapters[j].place}</b><small>${stars(l.stars[j])}</small></button>`;
    })
    .join('');
  const target = l.swift[id] || l.seals[id];
  const record = l.times[id] ? t('Najbolje', 'Best') + ' ' + time(l.times[id]) : '';
  const levels = locked
    ? intro(t('Prvo završi prethodno poglavlje.', 'Complete the previous chapter first.'))
    : `${s ? button('resume:campaign', pic('play', lang.resume + ' · ' + chapters[s.quest!.id].place), 'primary') : ''}
    ${button('play:' + id, pic('flag', done ? lang.again : t('Kreni', 'Start mission')), s ? '' : 'primary')}
    ${done ? small('heroic:' + id, icon('attack') + lang.elite + (l.elite[id] ? ' ✦' : ''), l.elite[id]) : ''}`;
  return `<div class="j-board">
    <div class="j-header">${button('home', pic('prev', t('Meni', 'Menu')), 'p-text small')}
      <strong>${isDemo ? word(books[0]) + ' · Demo' : lang.camp}</strong>
      <b>${icon('star')} ${sum(l.stars)}/${chapters.length * 3}</b>
      ${button('company:0', gallery(l), 'j-parade') + tool('settings', 'sound', t('Podešavanja', 'Settings'))}</div>
    ${isDemo ? '' : `<div class="j-books">${books.map((pair, i) => small('book:' + i, i + 1 + '  ·  ' + word(pair), page === i)).join('')}</div>`}
    <div class="j-paper"><canvas></canvas>${current}</div>
    <div class="j-summary">
      <span class="j-chapter">${roman[id]} · ${a.place}</span>
      <h2>${title(id)}</h2>
      <p>${word(desc.story)}</p>
      <p class="j-orders">${missionHint(id)}</p>
      <ul class="j-trophies">
        <li class="${done ? 'won' : ''}">${icon('star')}${t('Završi zadatak', 'Complete the mission')}</li>
        <li class="${l.swift[id] ? 'won' : ''}">${icon('clock')}${t('Vrijeme', 'Time')} ≤ ${time(a.par)} ${record ? ' · ' + record : ''}</li>
        <li class="${l.seals[id] ? 'won' : ''}">${icon('seal')}${equal}${relics
          .filter((q) => q.level === id)
          .map((r) => ' · ' + word(r.name))
          .join('')}</li>
      </ul><div class="j-go">${levels}</div>
    </div>
    <div class="j-bottom">${small('join', icon('gamepad') + (l.joined ? two : one), l.joined)}
      ${small('company:1', icon('attack') + t('Oružje', 'Weapons'))}
      ${small('company:2', icon('star') + lang.learn + ' · ' + freePoints(l))}
      ${small('company:3', icon('seal') + lang.gear + (target ? ' ✦' : ''))}
      ${small('records:0', icon('book') + lang.notes)}
      ${tool('help', 'gamepad', lang.help + ' · F1')}</div>
   </div>`;
}
const menu = [lang.roster, t('Oružje', 'Weapons'), lang.learn, lang.gear, t('Zavjeti', 'Vows')];
const who = (l: Roster, i: number) =>
  t('Igrač', 'Player') + ' ' + (i + 1) + ' · ' + people[i ? l.second : l.hero].name;
export function company(l: Roster, section: number, n: number) {
  const second = !!(n && l.joined),
    tab = tabs(menu, 'company', section);
  const picker = `<div class="j-bar">${small('join', icon('gamepad') + (l.joined ? two : one), l.joined)}${small('person:0', who(l, 0), !second)}
     ${l.joined ? small('person:1', who(l, 1), second) : ''}</div>`;
  if (section === 0)
    return (
      tab +
      picker +
      people
        .map((q, i) => {
          const active = i === (second ? l.second : l.hero);
          const avail = second ? allowed(l, i) && (i !== l.hero || known(l, l.second)) : known(l, i);
          return `<div class="j-item">${face(i)}<span><b>${q.name} · ${word(q.lore)}</b><small>${word(q.power)}</small></span>${medal(q.gift)}
      ${small('hero:' + i, avail ? (active ? icon('check') : t('Izaberi', 'Choose')) : icon('lock') + q.stars + ' ✦', active, !avail)}</div>`;
        })
        .join('') +
      intro(
        t(
          'Uz jednog kontrolera, on upravlja drugim junakom. Dva kontrolera zamjenjuju tastaturu.',
          'One connected controller runs player two in co-op. With two controllers each player gets one.',
        ),
      )
    );
  if (section === 1)
    return (
      tab +
      picker +
      weapons
        .map((v, i) => {
          const active = i === (second ? l.reserve : l.weapon);
          return `<div class="j-item arm">${iron(i)}
      <span><b>${word(v.name)} · ${word(v.title)}</b><small>${word(v.desc)}</small><small class="j-honey">${v.paths.map((p) => word(p.name)).join('  /  ')}</small></span>
      ${small('weapon:' + i, active ? icon('check') : t('Uzmi', 'Equip'), active, false, v.paths.map((p) => word(p.name) + ' · ' + word(p.desc)).join('\n'))}</div>`;
        })
        .join('') +
      intro(
        t(
          manual
            ? 'Savladaj 12 protivnika i pogodi protivudarom ili završnim udarcem da razviješ oružje. Svaki igrač izvodi svoj potez.'
            : 'Poslije 12 poraženih protivnika biraj jedan od dva razvoja oružja. Svaki igrač bira za sebe.',
          manual
            ? 'Defeat 12 foes and land a counter or finisher to evolve your weapon. In co-op, each player must perform the technique.'
            : 'Defeat ' +
                evolveAt +
                ' foes to choose one of two weapon evolutions. Each player chooses separately.',
        ),
      )
    );
  if (section === 2)
    return (
      tab +
      `<div class="j-bar"><b>${icon('star')} ${freePoints(l)} ${t('slobodno', 'available')}</b>${small('respec', t('Vrati bodove', 'Refund points'))}</div>
    <div class="j-talents">${talents
      .map((q, i) => {
        const rank = l.talents[i];
        return `<div class="j-item">${medal(q.mark)}<span><b>${word(q.name)}  ${rank}/3</b><small>${word(q.desc)}</small></span>${small('learn:' + i, rank >= 3 ? icon('check') : rank + 1 + ' ✦', false, rank >= 3 || freePoints(l) <= rank)}</div>`;
      })
      .join('')}</div>`
    );
  if (section === 3)
    return (
      tab +
      intro(lang.relicTip) +
      slots
        .map(
          (slot, n) =>
            `<h3>${word(slot)}</h3><div class="j-talents">${relics
              .map((r, i) => {
                if (Math.floor(i / 4) !== n || r.level >= chapters.length) return '';
                return `<div class="j-item">${medal(r.mark)}<span><b>${word(r.name)}</b><small>${l.found[i] ? word(r.desc) : roman[r.level] + '  ·  ' + chapters[r.level].place}</small></span>
      ${small('equip:' + i, l.found[i] ? (l.gear[n] === i ? icon('check') : '+') : icon('lock'), l.gear[n] === i, !l.found[i], word(r.desc))}</div>`;
              })
              .join('')}</div>`,
        )
        .join('')
    );
  return (
    tab +
    intro(
      t(
        'Na početku zadatka cijela družina ima isti zavjet.',
        'A vow applies to both players at the start of a mission.',
      ),
    ) +
    (['force', 'wind', 'heart'] as Gift[])
      .map(
        (k, i) =>
          `<div class="j-item">${medal(k)}<span><b>${lang.pledge(i)}</b><small>${lang.vowBody(i)}</small></span>${small('vow:' + i, l.vow === i ? icon('check') : t('Izaberi', 'Choose'), l.vow === i)}</div>`,
      )
      .join('')
  );
}
export const modes = ['story', 'endless', 'daily'] as const;
export function challenges(l: Roster, resume: (m: Mode) => Party | null) {
  const rules = [
    t('Preživi tri minuta i savladaj dvojicu paša.', 'Survive three minutes and defeat two chiefs.'),
    t(
      'Bez vremenskog ograničenja. Izdrži što više talasa.',
      'No time limit. Hold out for as many waves as you can.',
    ),
    t(
      'Isti junak i oprema za sve. Jedan igrač. Novi zadatak u ponoć po crnogorskom vremenu.',
      'A fixed hero and loadout for one player. Changes at midnight in Montenegro.',
    ),
  ];
  return (
    modes
      .map(
        (
          m,
          i,
        ) => `<div class="j-item"><span><b>${lang.modeName(m)} · ${lang.best} ${l[m]}</b><small>${rules[i]}</small></span>
    ${resume(m) ? small('resume:' + m, lang.resume, true) : ''}${button('mode:' + m, pic('play', t('Igraj', 'Play')), 'small primary')}</div>`,
      )
      .join('') +
    `<div class="j-bar">${small('company:0', team)}${small('join', l.joined ? two : one, l.joined)}${small('records:0', lang.notes)}</div>`
  );
}
export function records(l: Roster, n: number) {
  const menu = tabs([lang.notes, lang.links, t('Oružje', 'Weapons')], 'records', n);
  if (n === 1)
    return (
      menu +
      intro(
        t(
          'Za spoj su potrebna dva nivoa prvog dara i jedan drugog.',
          'Combine two ranks of the first gift with one of the second.',
        ),
      ) +
      evolutions
        .map(
          (v, i) =>
            `<div class="j-item">${medal(v.mark)}${medal(v.pair)}<span><b>${word(v.name)} · ${lang.label(v.mark)} + ${lang.label(v.pair)}</b><small>${word(v.desc)}</small></span>✦ ${l.bonds[i]}</div>`,
        )
        .join('')
    );
  if (n === 2)
    return (
      menu +
      weapons
        .map(
          (w, i) =>
            `<div class="j-item arm">${iron(i)}<span><b>${word(w.name)} · ${l.mastery[i]}</b>${w.paths.map((q, j) => `<small><strong>${word(q.name)} · ${l.uses[i * 2 + j]}</strong> ${word(q.desc)}</small>`).join('')}</span></div>`,
        )
        .join('')
    );
  return (
    menu +
    grid([
      [lang.camp, l.clears + '/' + chapters.length],
      [lang.elite, count(l.elite)],
      [lang.seal, count(l.seals)],
      [lang.best, l.best],
      [t('Pobjede', 'Wins'), l.wins],
      [t('Protivnici', 'Foes'), l.slain],
      [t('Niz', 'Streak'), l.longest],
      [two, l.coWins],
      [t('Spasavanja', 'Revives'), l.rescues],
    ]) +
    chapters
      .slice(0, Math.min(unlocked(l) + 1, chapters.length))
      .map(
        (q, i) =>
          `<div class="j-item"><span>${roman[i]} · ${q.place}</span><b>${l.times[i] ? time(l.times[i]) : '—'}</b><span>${stars(l.stars[i])}</span>${l.scores[i]}</div>`,
      )
      .join('')
  );
}
export function help(n: number) {
  const nav = tabs(
    [t('Komande', 'Controls'), t('Na terenu', 'In battle'), t('Protivnici', 'Enemies')],
    'manual',
    n,
  );
  if (n === 2)
    return (
      nav +
      Object.values(classes)
        .map(
          (q) =>
            `<div class="j-item"><b style="color:${q.color}">◆</b><span><b>${word(q.name)}</b><small>${word(manual && q.duel ? q.duel : q.desc)}</small></span></div>`,
        )
        .join('')
    );
  const rows =
    n === 1
      ? [
          [
            t('Pisma i vatre', 'Letters and fires'),
            t(
              'Prati zlatnu strelicu. Pokupi pisma ili stani u krug dok se vatra ne razgori. Traži skriveni pečat mimo puta.',
              'Follow the gold arrow. Collect letters or stand in a ring until the fire catches. Look off the road for the hidden seal.',
            ),
          ],
          [t('Bojište', 'Terrain'), lang.zones],
          [
            t('Straža', 'Guard duty'),
            t(
              'Uz kola ostani blizu. Oko barjaka kruži i izmiči se. Poklič obnavlja i kola i barjak.',
              'Stay close to the cart. Circle a flag and dodge incoming fire. Rally repairs a cart or flag.',
            ),
          ],
          [
            t('Tabor', 'Camp'),
            t(
              'Savladaj oba zapovjednika, zatim pašu. Zadrži se ispod barjaka za pobjedu.',
              'Take both commanders, then the chief. Hold the flag to finish.',
            ),
          ],
          [
            two,
            t(
              'Dijelite iskustvo i darove. Pomozi palom saborcu stojeći u krugu dvije sekunde.',
              'Share experience and gifts. Stay beside a fallen partner for two seconds to revive them.',
            ),
          ],
        ]
      : [
          [
            'WASD · Space · E',
            t(
              'Kretanje, juriš, poklič. Lijevi klik drži za nišanjenje. Bez njega napad je automatski.',
              'Move, dash and rally. Hold left click to aim. Release to attack automatically.',
            ),
          ],
          [
            t('Desni klik · M', 'Right click · M'),
            t(
              'Zadaj put. Otvori kartu i odaberi cilj. Točkić miša približava.',
              'Set a route. Open the map to choose a destination. Use the wheel to zoom.',
            ),
          ],
          [
            '↑ ← ↓ → · R Shift · Enter',
            t(
              'Drugi igrač na istoj tastaturi.',
              'Player two moves, dashes and rallies on the same keyboard.',
            ),
          ],
          [
            t('Kontroler', 'Controller'),
            t(
              'Lijeva palica za kretanje, desna za nišanjenje. A juriš, X poklič, Y karta. U meniju A bira, B vraća. LB i RB za promjenu.',
              'Left stick moves, right stick aims. A dashes, X rallies, Y opens the map. In menus A selects, B goes back, LB and RB cycle.',
            ),
          ],
          ['1 · 2 · 3  /  R', t('Izaberi dar ili zamijeni ponudu.', 'Pick a gift or redraw the offer.')],
          [
            'Esc · H · F11',
            t('Pauza, sakrij trake, cijeli ekran.', 'Pause, hide the interface, fullscreen.'),
          ],
        ];
  if (manual) {
    if (n === 1) {
      rows[0][1] = t(
        'Prvo raščisti krug oko pisma ili vatre. Dok se vatra razgorijeva, ostani u krugu. Potraži pečat izvan puta.',
        'Drive the guards out of the ring before taking a letter or lighting a fire. Hold your ground as the flame grows. Search off the road for the seal.',
      );
      rows.push([
        t('Darovi', 'Gifts'),
        t(
          'U pohodu biraš najviše dva dara po zadatku. Soko, grom i kolo reaguju na tvoje udarce. Da razviješ oružje, savladaj 12 protivnika i pogodi protivudarom ili završnim udarcem.',
          'Choose up to two gifts per mission. Strike to activate the falcon, lightning and orbiting stars. Defeat 12 foes and land a counter or a finisher to evolve your weapon.',
        ),
      ]);
    } else if (touchControls()) {
      rows.splice(
        0,
        rows.length,
        [
          t('Kretanje', 'Move'),
          t(
            'Pomjeri palicu ili povuci po terenu. Dok se krećeš jednim palcem, drugim dodirni dugme za napad.',
            'Use the stick or drag on the field. Keep moving with one thumb and tap actions with the other.',
          ),
        ],
        [
          t('Udarac · Pariraj', 'Strike · Parry'),
          t(
            'Usmjeri udarac pokretom ili zastani da se okreneš prema protivniku. Poveži tri udarca kad rombovi zasijaju. Pariraj na zlatni znak i odmah udari da uzvratiš.',
            'Move to aim or stand still to face a nearby foe. Time three strikes with the diamonds. Tap Parry when the warning turns gold, then Strike to counter.',
          ),
        ],
        [
          t('Zamah · Pucaj', 'Sweep · Fire'),
          t(
            'Dodirni sliku oružja za širok zamah jataganom ili pucanj. Zeleni mjerač pokazuje izdržljivost. Odmori između napada.',
            'Tap your weapon for a wide sweep or a shot. Rest between attacks to refill the green stamina bar.',
          ),
        ],
        [
          t('Juriš · Poklič', 'Dash · Rally'),
          t(
            'U pokretu dodirni Juriš. U mjestu povuci od dugmeta u željenom smjeru. Kad se poklič napuni, barjak odbija protivnike i liječi.',
            'Tap Dash while moving, or flick from Dash in any direction when still. Tap the full flag to push enemies back and heal.',
          ),
        ],
        [
          t('Karta i zadaci', 'Map and objectives'),
          t(
            'Dodirni mjesto na terenu ili karti da kreneš tamo. Strelica pored zadatka vodi te do cilja.',
            'Tap a destination on the field or map. The arrow beside the mission takes you to the objective.',
          ),
        ],
        [
          two,
          t(
            'Prvi igrač se kreće povlačenjem po lijevoj polovini terena, a drugi po desnoj. Drugi igrač koristi plava dugmad.',
            'Drag on the left half of the field for player one and the right half for player two. Player two uses the blue-rimmed buttons.',
          ),
        ],
      );
    } else {
      rows.splice(
        0,
        1,
        [
          'WASD · Space · E',
          t(
            'WASD i razmaknica usmjeravaju juriš nezavisno od nišana. E je poklič. Predah obnavlja izdržljivost na zelenom mjeraču.',
            'Hold a direction and press Space to dash independently of aim. E rallies. Rest to refill the green stamina bar.',
          ),
        ],
        [
          t('J · Lijevi klik', 'J · Left click'),
          t(
            'Jedan pritisak, jedan udarac. Miruj da se okreneš prema najbližem protivniku ili usmjeri udarac pokretom. Kad zasija sljedeći romb, udari ponovo. Treći udarac završava niz.',
            'Press once per strike. Stand still to face a nearby foe or move to direct the blade. Strike again when the next diamond lights up. The third hit is a finisher.',
          ),
        ],
        [
          'K · F',
          t(
            'Kad crveni znak iznad protivnika zasija zlatno, pariraj sprijeda. Odmah udari da uzvratiš. Možeš odbiti i metak.',
            'Parry a frontal attack when the red warning turns gold. Strike immediately for a counter. You can also deflect bullets.',
          ),
        ],
        [
          'L · Q',
          t(
            'Zamahni jataganom ili pucaj iz odabranog oružja. Drži lijevi taster miša da naciljaš sljedeći napad.',
            'Sweep with the yatagan or fire your equipped weapon. Hold the left mouse button to aim your next action.',
          ),
        ],
      );
      rows[5] = [
        '↑ ← ↓ → · R Shift · Enter',
        t(
          'Drugi igrač koristi strelice, desni Shift za juriš i Enter za poklič. Udarac, pariranje i oružje su na tasterima ',
          'Player two moves with the arrows, dashes with right Shift and rallies with Enter. Strike, parry and use your weapon with ',
        ) +
          ['Comma', 'Period', 'Slash'].map(keycap).join('  ·  ') +
          t(' ili na brojčanom dijelu 1, 2 i 3.', ' or numpad 1, 2 and 3.'),
      ];
      rows[6][1] = t(
        'Lijeva palica za kretanje, desna za nišanjenje. RT udarac, LT pariranje, RB oružje, A juriš, X poklič, Y karta. U meniju A bira, B vraća.',
        'Move with the left stick and aim with the right. RT strikes, LT parries, RB uses your weapon, A dashes, X rallies and Y opens the map. A selects and B goes back in menus.',
      );
      if (!__PHONE3D__)
        rows.push([
          keycap('KeyG'),
          t(
            'Prati cilj. Kreni u drugom smjeru da skreneš.',
            'Follow the objective. Move in any direction to take over.',
          ),
        ]);
    }
  }
  return (
    nav +
    rows
      .map(([a, b]) => `<div class="j-item"><span><b>${legend(a)}</b><small>${b}</small></span></div>`)
      .join('')
  );
}
export function pause(s: Party) {
  return `<div class="j-pause"><span class="j-chapter">${tagline(s)}</span>
   ${button('closeDesk', pic('play', lang.resume), 'primary')}
   ${button('orders', pic('map', t('Karta i darovi', 'Map and gifts')))}
   ${button('settings', pic('sound', t('Podešavanja', 'Settings')))}
   ${button('help', pic('book', lang.help))}
   ${button('home', pic('home', t('Sačuvaj i izađi', 'Save and return to menu')))}${quit()}</div>`;
}
export function orders(s: Party) {
  const q = s.quest;
  const list = (Object.keys(s.rank) as Gift[]).map(
    (k) => `<div ${tip(lang.detail(k, false))}>${medal(k)}<small>${s.rank[k]}</small>${lang.label(k)}</div>`,
  );
  const lesson = manual
    ? [s, s.ally]
        .map((p) =>
          !p || p.path
            ? ''
            : `<p class="j-lesson">${s.ally ? people[p.kit.hero].name + ' · ' : ''}${t('Razvoj oružja', 'Weapon upgrade')} · ${Math.min(evolveAt, s.kills)}/${evolveAt} · ${mastered(p) ? '✓' : '◇'} ${t('Protivudar ili završni udarac', 'Land a counter or finisher')}</p>`,
        )
        .join('')
    : '';
  return `<div class="j-scout"><div><canvas id="j-route"></canvas>
    <p>${q ? t('Izaberi mjesto na karti za kretanje.', 'Choose a point on the map to move there.') : lang.modeName(s.mode)}</p></div>
    <section><h3>${q ? lang.objective(s) : lang.wave + ' ' + s.step}</h3><p>${q ? missionHint(q.id) : lang.zones}</p>
      ${small('closeDesk', lang.resume, true)}${q ? small('navigate', t('Prati cilj', 'Travel to objective')) : ''}
    </section></div>
    <div class="j-bar">${face(s.kit.hero)}<b>${name(s)}</b>${s.ally ? face(s.ally.kit.hero) + name(s.ally) : ''} · ${score(s)} ${lang.points}</div><div class="j-gifts">${list.join('')}</div>${lesson}`;
}
export function offer(s: Party) {
  const p = choosePath(s);
  const head = p
    ? word(weapons[p.weapon].name) + ' · ' + people[p.kit.hero].name
    : lang.level + ' ' + s.level;
  const options = p
    ? weapons[p.weapon].paths
        .map(
          (
            branch,
            i,
          ) => `<button data-pc="card:${i}" class="j-pick" ${i === 0 ? 'data-first' : ''}>${key(String(i + 1))}${iron(p.weapon)}
    <strong>${word(branch.name)}</strong><span>${word(branch.desc)}</span></button>`,
        )
        .join('')
    : s.draft
        .map((k, i) => {
          const rank = s.rank[k] ?? 0;
          const fusion = evolutions.find(
            (e, j) =>
              !s.learned[j] &&
              ((e.mark === k && (s.rank[e.pair] ?? 0) > 0) || (e.pair === k && (s.rank[e.mark] ?? 0) >= 2)),
          );
          return `<button data-pc="card:${i}" class="j-pick" ${i === 0 ? 'data-first' : ''}>${key(String(i + 1))}${medal(k)}<strong>${lang.label(k)}</strong>
        <small>${k === 'bread' ? '✦' : rank + 1 + ' / ' + gifts[k][3]}</small>
        <span>${lang.detail(k, rank > 0)}</span>${fusion ? `<em>✦ ${word(fusion.name)}</em>` : ''}</button>`;
        })
        .join('');
  return `${tool('giftPause', 'pause', t('Predah', 'Pause') + ' · Esc', 'j-pause')}<div class="j-gain"><span class="j-chapter">${head}</span><h2>${p ? t('Razvij oružje', 'Evolve your weapon') : t('Izaberi dar', 'Choose a gift')}</h2>
    <div class="j-picks">${options}</div>
    ${p ? '' : button('shuffle', pic('restart', t('Zamijeni', 'Redraw') + ' · ' + s.offers) + key('R'), '', '', !s.offers)}</div>`;
}
export function result(s: Party, l: Roster, found: string[]) {
  const q = s.quest,
    win = s.end === 'won';
  const following = q && q.id < chapters.length - 1;
  // Only the first solo victory gets a direct start. Campaign still opens
  // the map for players who want to train or change equipment first.
  const quickNext = __JUNAK_HOSTED__ && s.tutorial && q?.id === 0 && win;
  const demoEnd = __DEMO__ && q && !following && win;
  const cap = demoEnd
    ? t('Glasnik je stigao', 'The courier has arrived')
    : win
      ? q && q.id === chapters.length - 1
        ? t('Povratak kući', 'Homecoming')
        : t('Pobjeda', 'Victory')
      : s.mode === 'endless'
        ? t('Kraj straže', 'Watch ended')
        : t('Poraz', 'Defeat');
  const n = q && win ? 1 + Number(q.seal) + Number(withinPar(s.now, chapters[q.id].par)) : 0;
  const cause =
    !win && s.mode !== 'endless'
      ? q && !q.protect
        ? t(
            'Odbrana je pala. Poklič obnavlja kola ili barjak.',
            'Your defence fell. Rally restores a cart or flag.',
          )
        : s.ally
          ? t(
              'Oba junaka su pala. Priđi saborcu da ga spaseš.',
              'Both heroes fell. Stand near your partner to revive them.',
            )
          : s.duel && !s.duel.parries
            ? t(
                'Pariraj kad crveni znak zasija zlatno. Odmah uzvrati udarcem.',
                'Parry as the red warning turns gold. Strike back immediately.',
              )
            : t('Koristi juriš da izbjegneš udarac.', 'Dash to evade a hit.')
      : '';
  return `<section class="j-recap">
    <div class="j-chapter">${tagline(s)}</div>
    <h2>${cap}</h2>
    ${q && win ? `<div class="j-prizes">${stars(n)}</div>` : ''}
    ${grid([
      [t('Vrijeme', 'Time'), time(s.now)],
      [t('Protivnici', 'Foes'), s.kills],
      [lang.points, score(s)],
    ])}
    ${s.duel ? '<p class="j-technique">' + t('Pariranja', 'Parries') + ' ' + (s.duel.parries + (s.ally?.duel?.parries ?? 0)) + '  ·  ' + t('Protivudari', 'Counters') + ' ' + (s.duel.counters + (s.ally?.duel?.counters ?? 0)) + '  ·  ' + t('Završni udarci', 'Finishers') + ' ' + (s.duel.finishers + (s.ally?.duel?.finishers ?? 0)) + '</p>' : ''}
    ${demoEnd ? intro(t('Tri zadatka su završena. U punoj igri te čekaju četiri knjige i 24 nova poglavlja.', 'All three missions complete. The full game has four books with 24 different missions.')) : ''}
    ${cause ? intro(cause) : ''}
    ${q && win ? `<p class="j-honey">${found.length ? lang.gear + ' · ' + found.join(', ') + '   ' : ''}✦ ${freePoints(l)} · ${lang.learn}</p>` : ''}
    <div class="j-bar">
     ${demoEnd ? wishlist() : ''}
     ${quickNext ? button('play:1', pic('next', lang.translate('Zapali vatre')), 'primary') :
       following && win ? button('continue', pic('next', lang.next), 'primary') : ''}
     ${button('retry', pic('restart', lang.again), win ? '' : 'primary')}
     ${q ? button('campaign', pic('map', lang.camp)) : ''}${button('home', pic('home', t('Meni', 'Menu')))}</div>
  </section>`;
}
