import { icon, primary, link } from '../../shared/stage.ts';
import { familyWork, proceeds, workSite } from './moba.ts';
import { action, button } from '../core/shell.ts';
import { word, t, full, english } from '../core/platform.ts';
import {
  supplies,
  board,
  plans,
  plotList,
  goals,
  capacity,
  has,
  canRemove,
  trades,
  feedCost,
  heatCost,
  wild,
  ready,
  wilds,
  type Item,
  type Kind,
} from '../../v6/src/year.ts';
import { token, mark, weather } from '../../v6/src/produce.ts';
import {
  regions,
  type Farm,
  type Stock,
  type Bill,
  type Words,
  benefits,
  age,
  chief,
  eligible,
  affordable,
  available,
  contents,
  foods,
  breeds,
  cropNames,
  vocations,
  weatherText,
  favour,
  neighbours,
  expeditions,
  traveller,
  recipes,
  craftable,
  offers,
  milestones,
  gatherings,
  letters,
  letterId,
  field,
} from './household.ts';
import { face, colors, sign } from './graphics.ts';
const text: Record<Stock, Words> = {
  milk: ['Mlijeko', 'Milk'],
  hay: ['Sijeno', 'Hay'],
  cheese: ['Sir', 'Cheese'],
  wood: ['Drvo', 'Wood'],
  stone: ['Kamen', 'Stone'],
  wool: ['Vuna', 'Wool'],
  rye: cropNames[0],
  flax: cropNames[1],
  cabbage: cropNames[2],
  cream: ['Skorup', 'Clotted cream'],
  aged: ['Zreli sir', 'Aged cheese'],
  cloth: ['Platno', 'Cloth'],
  rug: ['Ćilim', 'Rug'],
  bread: ['Hljeb', 'Bread'],
  coins: ['Novac', 'Coins'],
};
export const resource = (k: Stock) => word(text[k]);
// Prices are drawn with icons. Use the same quantities for the spoken offer,
// including disabled offers and the sheep that live outside the stock ledger.
const tradeUnits: Record<Stock, [one: string, few: string, many: string]> = {
  cheese: ['kolut sira', 'koluta sira', 'kolutova sira'],
  wood: ['komad drveta', 'komada drveta', 'komada drveta'],
  stone: ['kamen', 'kamena', 'kamenova'],
  hay: ['snop sijena', 'snopa sijena', 'snopova sijena'],
  coins: ['novčić', 'novčića', 'novčića'],
  milk: ['mjeru mlijeka', 'mjere mlijeka', 'mjera mlijeka'],
  wool: ['runo vune', 'runa vune', 'runa vune'],
  rye: ['mjeru raži', 'mjere raži', 'mjera raži'],
  bread: ['hljeb', 'hljeba', 'hljebova'],
  cabbage: ['glavicu kupusa', 'glavice kupusa', 'glavica kupusa'],
  cream: ['porciju skorupa', 'porcije skorupa', 'porcija skorupa'],
  aged: ['kolut zrelog sira', 'koluta zrelog sira', 'kolutova zrelog sira'],
  rug: ['ćilim', 'ćilima', 'ćilima'],
  cloth: ['komad platna', 'komada platna', 'komada platna'],
  flax: ['snop lana', 'snopa lana', 'snopova lana'],
};
export function tradeGoods(items: Bill) {
  return Object.entries(items)
    .map(([key, count]) => {
      const k = key as Stock;
      if (english) {
        if (k === 'coins' && count === 1) return '1 coin';
        if (k === 'cabbage' && count !== 1) return count + ' cabbages';
        return count + ' ' + resource(k).toLowerCase();
      }
      const digit = count % 10;
      const teens = count % 100 >= 11 && count % 100 <= 14;
      const form = teens ? 2 : digit === 1 ? 0 : digit >= 2 && digit <= 4 ? 1 : 2;
      return count + ' ' + tradeUnits[k][form];
    })
    .join(t(' i ', ' and '));
}
function exchangeButton(s: Farm, id: string, cost: Bill, goods: Bill, sheep = false) {
  const give = tradeGoods(cost);
  const receive = sheep ? t('2 ovce', '2 sheep') : tradeGoods(goods);
  return button(
    id,
    bill(cost, s) + icon('next') + (sheep ? token('sheep') + '2' : bill(goods)),
    'contract',
    !affordable(s, cost) || (sheep && s.sheep.length + 2 > capacity(s)),
    t(`Zamijeni ${give} za ${receive}`, `Trade ${give} for ${receive}`),
  );
}
const names: Record<Item, string> = {
  home: 'Home',
  hut: 'Summer hut',
  dairy: 'Dairy',
  pen: 'Fold',
  barn: 'Barn',
  haystack: 'Hay shed',
  sawmill: 'Woodshed',
  quarry: 'Quarry',
  spring: 'Fountain',
  orchard: 'Orchard',
  pine: 'Firs',
  garden: 'Field',
  wall: 'Stone wall',
  fire: 'Campfire',
  pasture: 'Pasture',
  grass: 'Meadow',
  stone: 'Rocks',
  forest: 'Forest',
};
export const landName = (k: Item) =>
  t(k === 'garden' ? 'Njiva' : wild(k) ? wilds[k].title : plans[k].title, names[k]);
const descriptions: Record<Kind, string> = {
  home: 'Light the fire here in winter. An extra house makes room for a larger family.',
  hut: 'Mountain shelter for the summer move.',
  dairy: 'Turns two milk into one cheese every five seconds.',
  pen: 'Shelters six more sheep.',
  barn: 'Feed the flock here in winter.',
  haystack: 'Two hay every 12 seconds outside winter.',
  sawmill: 'Two wood every 12 seconds.',
  quarry: 'Two stone every 14 seconds.',
  spring: 'Refills pastures twice as fast and waters your fields.',
  orchard: 'Trades autumn fruit for a cheese every 16 seconds.',
  pine: 'Plant three firs.',
  garden: 'Plant rye, flax or cabbage. Water your field for an extra harvest bonus.',
  wall: 'A low dry-stone wall.',
  fire: 'A campfire with benches.',
};
export const description = (kind: Kind) =>
  t(
    (
      {
        garden: 'Sij raž, lan ili kupus. Zalivena njiva daje bogatiji rod.',
        home: 'Zimi naloži vatru. Još jedna kuća ostavlja mjesta za veću porodicu.',
        spring: 'Zaliva njive. Pašnjaci se oporavljaju dvostruko brže.',
      } as Partial<Record<Kind, string>>
    )[kind] ?? plans[kind].desc,
    descriptions[kind],
  );
export const seasons = [
  t('Proljeće', 'Spring'),
  t('Ljeto', 'Summer'),
  t('Jesen', 'Autumn'),
  t('Zima', 'Winter'),
];
export const journey = [t('Izdig', 'Ascent'), t('Povratak', 'Return'), seasons[3], seasons[0]];
export const place = (s: Farm) => (s.season === 1 ? regions[s.region].summit : regions[s.region].name);
export const year = (s: Farm) => seasons[s.season] + ' · ' + s.year;
export const weatherName = (s: Farm) => word(weatherText[s.climate][0]);
export const lead = (msg: string) => `<p class="farm-intro">${msg}</p>`;
export const note = (msg: string) => `<p class="fine">${msg}</p>`;
export const row = (
  id: string,
  title: string,
  desc: string,
  left = '',
  right = '',
  disable = false,
  chosen = false,
) =>
  button(
    id,
    `${left}<span><b>${title}</b><small>${desc}</small></span>${right || (chosen ? icon('check') : icon('next'))}`,
    'farm-row' + (chosen ? ' selected' : ''),
    disable,
  );
export const tiles = (pairs: [string, string | number][]) =>
  `<div class="farm-stats">${pairs.map(([label, n]) => `<div><strong>${n}</strong>${label}</div>`).join('')}</div>`;
const bill = (price: Bill, s?: Farm) =>
  `<span class="bill">${Object.entries(price)
    .map(([key, n]) => {
      const k = key as Stock;
      return `<span class="${s && s.stock[k] < n && !s.creative ? 'lacks' : ''}" title="${resource(k)}">${sign(k)}${n}</span>`;
    })
    .join('')}</span>`;
export const tasks = (s: Farm) =>
  goals(s).map((g, i) => {
    const [label, qty] = g.label.split(' · ');
    const en = [
      ['Graze the flock', 'Hay shed', 'Bundles of hay'],
      ['Summer hut', 'Dairy', 'Make cheese'],
      ['Trade', 'Barn', 'Winter feed', 'Firewood'],
      ['Feed the flock in the barn', 'Light the fire at home'],
    ][s.season][i];
    return { ...g, label: t(label, en) + (qty ? ' · ' + qty : '') };
  });
export function routes(slots: (Farm | null)[]) {
  return (
    regions
      .map((r, i) => {
        const saved = slots[i];
        const locked = i > 0 && !full('valley');
        return row(
          locked ? 'unlock' : 'region:' + i,
          r.name + (saved ? ' · ' + year(saved) : ''),
          word(r.info),
          `<span class="place-art district${i}">${icon(['leaf', 'map', 'flag'][i] as 'map')}</span>`,
          icon(locked ? 'lock' : 'play'),
        );
      })
      .join('') +
    note(
      t(
        'Svaki kraj ima svoju porodicu i zasebnu sačuvanu igru.',
        'Each region has its own household and save.',
      ),
    )
  );
}
export function inventory(s: Farm) {
  return (
    `<div class="storeroom">${[...supplies, ...contents].map((key) => `<div>${sign(key)}${resource(key)} <b>${s.stock[key]}</b></div>`).join('')}</div>` +
    note(t('Za zimu', 'Winter stores') + ' ' + bill({ wood: heatCost(s), hay: feedCost(s) }, s)) +
    action('make', t('Radionica', 'Workshop'), 'seal') +
    action('pazar', t('Pazar', 'Market'), 'next')
  );
}
// The family roster alternates names by ID, starting with Stana. Keep the
// local forms in step with the portraits, including children born later.
function heirLabels(id: number) {
  return id % 2 === 0
    ? { role: 'Nasljednica', chosen: 'Izabrana nasljednica', choose: 'Izaberi za nasljednicu' }
    : { role: 'Nasljednik', chosen: 'Izabrani nasljednik', choose: 'Izaberi za nasljednika' };
}
function moba(s: Farm) {
  const offer = familyWork(s);
  if (!offer) return '';
  const { member, bond, request, tasks, done } = offer;
  const options = tasks.map((task) => {
    const site = workSite(s, task);
    const label = site < 0 ? t('Obnavlja se', 'Resting') : tradeGoods(proceeds(task));
    return button('moba:' + site, word(task.title) + '<small>' + label + '</small>', 'ink-action', site < 0);
  });
  return '<section class="moba"><strong>' + t('Moba', 'Family work') + ' · ' + member.name +
    ' ' + icon('heart') + ' ' + bond + '/5</strong>' + lead(word(done?.thanks ?? request)) +
    (done ? icon('check') + ' ' + tradeGoods(proceeds(done)) : '<div>' + options.join('') + '</div>') +
    '</section>';
}
export function family(s: Farm, tab: number) {
  const head = chief(s),
    m = milestones[s.goal];
  const controls = `<div class="switch">${[t('Ukućani', 'Family'), t('Ljetopis', 'Album'), t('Ukrasi', 'Decor')].map((name, i) => button('family:' + i, name, i === tab ? 'on' : '')).join('')}</div>`;
  const summary = tiles([
    [t('Koljeno', 'Generation'), s.house],
    [t('Ugled', 'Renown'), s.reputation],
    [resource('coins'), s.stock.coins],
  ]);
  if (tab === 1)
    return (
      controls +
      summary +
      (m
        ? row(
            m.check(s) >= m.total ? 'claim' : 'pursue',
            word(m.name),
            t('Nagrada', 'Reward') + ' ' + bill({ coins: s.goal + 3 }),
            icon('star'),
            `<b>${Math.min(m.check(s), m.total)}/${m.total}</b>`,
            false,
            m.check(s) >= m.total,
          )
        : lead(t('Svi porodični ciljevi su ispunjeni!', 'All family goals completed!'))) +
      note(t('Ispunjeni ciljevi', 'Completed goals') + ' · ' + s.goal + '/' + milestones.length) +
      s.lineage
        .slice()
        .reverse()
        .map(
          ({ name, year }, i) =>
            `<div class="record-entry"><b>${year}</b> · ${name} · ${s.house - i}. ${t('koljeno', 'generation')}</div>`,
        )
        .join('') +
      note(t('Prikupljena pisma', 'Letters collected') + ' · ' + s.letters.length + '/8') +
      s.letters.map((i) => `<div class="record-entry">${word(letters[i].name)}</div>`).join('')
    );
  if (tab === 2)
    return (
      controls +
      lead(t('Izaberi tkanje za barjak kraj kuće i kolibe.', 'Choose a banner for your house and hut.')) +
      [
        t('Bez ukrasa', 'Unadorned'),
        t('Zeleni list', 'Green leaf'),
        t('Noćni vez', 'Night sky'),
        t('Zlatni konac', 'Gold thread'),
        'Durmitor',
        'Bjelasica',
      ]
        .map((name, i) => {
          const locked = i > 3 && !full('valley'),
            ok = s.unlocked.includes(i) || (s.creative && i < 4) || (i > 3 && full('valley'));
          return row(
            locked ? 'unlock' : 'theme:' + i,
            name,
            ok
              ? ''
              : i > 3
                ? t('Dodatni kraj', 'Extra region')
                : neighbours[i - 1].name + ' · ' + s.friendship[i - 1] + '/3',
            `<i class="dye" style="background:${colors[i]}"></i>`,
            ok ? '' : icon('lock'),
            !ok && !locked,
            s.theme === i,
          );
        })
        .join('')
    );
  const sorted = [head, ...s.kin.filter((p) => p.id !== head.id).reverse()];
  return (
    controls +
    summary +
    moba(s) +
    lead(
      t(
        'Djeca uče zanat od desete godine. Izaberi nasljednika koji će preuzeti imanje.',
        'Children learn a trade from age ten. Choose an heir to inherit the farm.',
      ),
    ) +
    sorted
      .map((p) =>
        row(
          'person:' + p.id,
          p.name + ' · ' + age(s, p),
          [
            p.id === head.id ? t('Starješina', 'Head') : s.heir === p.id ? t(heirLabels(p.id).role, 'Heir') : '',
            age(s, p) >= 68
              ? t('Odmor', 'Retired')
              : age(s, p) < 10
                ? t('Dijete', 'Child')
                : word(vocations[p.job]),
          ]
            .filter(Boolean)
            .join(' · '),
          face(s, p),
        ),
      )
      .join('') +
    (eligible(s) ? action('handover', t('Predaj imanje', 'Pass on the farm'), 'flag') : '')
  );
}
export function relative(s: Farm, id: number) {
  const p = s.kin.find((x) => x.id === id)!;
  const jobs =
    age(s, p) >= 10 && age(s, p) < 68
      ? vocations
          .map((j, i) =>
            row(
              'job:' + i,
              word(j),
              word(benefits[i]),
              sign((['milk', 'cheese', 'rug', 'rye'] as Stock[])[i]),
              String(available(s, i)) + ' ◆',
              p.job === i,
              p.job === i,
            ),
          )
          .join('')
      : lead(
          age(s, p) >= 68
            ? t('Odavno čuva priče o prvim izdigima.', 'Remembers the earliest summers in the mountains.')
            : t('Sa deset godina počeće da uči zanat.', 'Will begin learning a trade at ten.'),
        );
  return (
    `<div class="person">${face(s, p)}<b>${p.name} · ${age(s, p)}</b></div>` +
    (p.parent === s.leader
      ? button(
          'heir',
          p.id === s.heir
            ? t(heirLabels(p.id).chosen, 'Chosen heir')
            : t(heirLabels(p.id).choose, 'Choose as heir'),
          'ink-action',
          p.id === s.heir,
        )
      : '') +
    note(
      t('Iskustvo u zanatu', 'Years in trade') +
        ' · ' +
        p.years +
        ' · ' +
        t('Novi zanat počinje od nule.', 'Changing trade resets experience.'),
    ) +
    jobs
  );
}
export function animals(s: Farm, index: number, ram: number) {
  const current = s.breeding[index],
    pair = s.pair;
  const n = s.sheep.length;
  return (
    '<div class="flock-panel"><div class="flock-care">' +
    tiles([
      [t('Ovce', 'Sheep'), n + '/' + capacity(s)],
      [resource('wool'), s.stock.wool],
      [t('Jaganjci', 'Lambs'), s.lambs],
    ]) +
    action('herd', t('Na pašnjak', 'Graze'), 'leaf', s.season === 3) +
    action(
      'shear',
      s.sheared ? t('Ošišano', 'Shorn') : t('Ošišaj stado', 'Shear flock'),
      'seal',
      s.sheared || s.season > 1,
    ) +
    (pair ? '' : note(t('Izaberi ovna. Mladunče nasljeđuje osobinu jednog roditelja. Otporni ovan može dati dva jagnjeta.', 'Choose a ram. A lamb inherits a trait from either parent. A hardy ram can bring twins.'))) +
    `</div><div class="flock-pair"><h3>${t('Priplod', 'Breeding')}</h3>` +
    (pair
      ? lead(s.breeding[pair[0]].name + ' · ' + t('Jagnjenje na proljeće ', 'Lambs due in spring ') + (s.year + 1) + '.')
      : `<div class="choose-ewe">
 ${button('ewe:-1', icon('prev'), 'dial', false, t('Prethodna ovca', 'Previous ewe'))}<div>${token('sheep')}<b>${current.name}</b> · ${word(breeds[current.trait])} <small>${s.year - current.born} ${t('god.', 'yr')}</small></div>
 ${button('ewe:1', icon('next'), 'dial', false, t('Sljedeća ovca', 'Next ewe'))}</div>
 <div class="switch">${[t('Mlijeko', 'Milk'), t('Vuna', 'Wool'), t('Otpornost', 'Hardy')].map((q, i) => button('ram:' + i, q, ram === i ? 'on' : '')).join('')}</div>
 ${button('mate', t('Upari', 'Pair') + ' ' + bill({ hay: 2 }, s), 'ink-action', current.born === s.year || n >= capacity(s) || s.season === 3 || !affordable(s, { hay: 2 }))}
 ${note(n >= capacity(s) ? t('Za više ovaca podigni još jedan tor.', 'Build another fold for more sheep.') : s.season === 3 ? t('Priplod nastavljaš na proljeće.', 'Breeding resumes in spring.') : current.born === s.year ? t('Ovo jagnje treba još da poraste.', 'Choose a grown ewe.') : '')}`) +
    '</div></div>'
  );
}

export function workshop(s: Farm) {
  return (
    note(
      t(
        'Naruči do tri proizvoda. Posao teče kad se vratiš na imanje.',
        'Queue up to three items. Work continues back on the farm.',
      ),
    ) +
    `<div class="crafts">${s.work.map((j, i) => button('undo:' + i, sign(recipes[j.recipe].key) + Math.ceil(j.left) + 's' + icon('close'), 'queued', false, t('Odustani', 'Cancel') + ' ' + resource(recipes[j.recipe].key))).join('')}</div>` +
    recipes
      .map((r, i) => {
        const station = r.station && !has(s, r.station);
        return row(
          'craft:' + i,
          resource(r.key),
          station ? t('Sagradi mljekar', 'Build a dairy') : r.seconds + ' s · ' + word(vocations[r.job]),
          sign(r.key),
          bill(r.cost, s),
          !craftable(s, i),
        );
      })
      .join('')
  );
}
export function tradePanel(s: Farm, tab: number) {
  const balance = (k: 'coins' | 'wool') =>
    `<span>${sign(k)}${resource(k)} <b data-stock="${k}">${s.stock[k]}</b></span>`;
  // Barter uses the five staples. Show the actual quantities on both
  // sides of a trade, even while the dialog covers the farm's pantry.
  const pantry = (k: (typeof supplies)[number]) =>
    `<span role="img" aria-label="${resource(k)} ${s.stock[k]}">${sign(k)}<em>${resource(k)}</em><b data-stock="${k}">${s.stock[k]}</b></span>`;
  const tabs = [t('Susjedi', 'Friends'), t('Trampa', 'Barter'), t('Pijaca', 'Stalls'), t('Putevi', 'Trips')];
  return `<div class="switch">${tabs.map((n, i) => button('pazar:' + i, n, tab === i ? 'on' : '')).join('')}</div>
    <div class="market-stock${tab === 1 ? ' barter-stock' : ''}" role="status">${tab === 1 ? supplies.map(pantry).join('') : balance('coins') + balance('wool')}</div>
    <div class="market-list">${marketOffers(s, tab)}</div>`;
}
function marketOffers(s: Farm, tab: number) {
  if (tab === 3) {
    const person = s.trip ? s.kin.find((p) => p.id === s.trip?.member) : traveller(s);
    return (
      lead(
        (person?.name ?? '') +
          ' · ' +
          (s.trip
            ? t('Na putu', 'Travelling') + ' · ' + Math.ceil(s.trip.left) + ' s'
            : t('Izaberi putovanje', 'Choose a trip')),
      ) +
      note(
        t(
          'Dok traje put, ukućanin ne radi na imanju. Usporen je povratak po snijegu.',
          'A traveller pauses farm work until returning. Snow slows travel.',
        ),
      ) +
      expeditions
        .map((q, i) =>
          row(
            'trip:' + i,
            neighbours[i].place + ' · ' + q.duration + 's',
            bill(q.load, s),
            icon('map'),
            bill(q.gifts),
            !!s.trip || !person || !affordable(s, q.load),
            s.trip?.i === i,
          ),
        )
        .join('')
    );
  }
  if (tab === 0)
    return (
      note(
        t('Tri usluge istom susjedu otvaraju novi vez.', 'Three favours for one neighbour unlock a banner.'),
      ) +
      neighbours
        .map((p, i) => {
          const { wanted, gift } = favour(s, i),
            done = s.favours[i];
          return `<article class="neighbor">${row('deliver:' + i, p.name + ' · ' + p.place, word(p.greeting), face(s, { id: 4 + i, job: (i + 1) as 1, name: p.name, born: 1838, parent: -1, partner: -1, years: 0 }), icon(done ? 'check' : 'heart') + s.friendship[i], true)}
  ${done ? button('deliver:' + i, icon('check') + t('Do sljedećeg doba', 'Until next season'), 'contract', true) : exchangeButton(s, 'deliver:' + i, wanted, gift)}</article>`;
        })
        .join('')
    );
  if (tab === 1) return trades.map((q, i) => exchangeButton(s, 'exchange:' + i, q.cost, q.get, i === 5)).join('');
  return offers.map(({ lose, get }, i) => exchangeButton(s, 'sell:' + i, lose, get)).join('');
}
export function plansPanel(s: Farm, page: number) {
  const tabs = [t('Gradnja', 'Buildings'), t('Njive i ukrasi', 'Fields & decor')];
  const keys = plotList
    .filter((k) => !!page === (k === 'garden' || !!plans[k].decor))
    .sort((a, b) => +(b === 'garden') - +(a === 'garden'));
  return (
    `<div class="switch">${tabs.map((name, i) => button('buildtab:' + i, name, page === i ? 'on' : '')).join('')}</div>` +
    keys
      .map((k) =>
        row(
          'build:' + k,
          landName(k),
          description(k),
          token(mark[k]),
          bill(plans[k].cost, s),
          !affordable(s, plans[k].cost),
        ),
      )
      .join('')
  );
}
export function inspect(s: Farm, i: number) {
  const plot = board(s)[i]!;
  const kind = plot.kind;
  if (wild(kind)) return '';
  const def = plans[kind],
    crop = field(s, i);
  return (
    lead(description(kind)) +
    (kind === 'garden'
      ? s.season === 3
        ? note(t('Njiva miruje do proljeća.', 'The field rests until spring.'))
        : crop
          ? action(
              'tend',
              resource(foods[crop.seed]) +
                ' · ' +
                (crop.age >= 1
                  ? t('Uberi', 'Harvest')
                  : crop.watered
                    ? Math.round(crop.age * 100) + '%'
                    : t('Zalij', 'Water')),
              'leaf',
              crop.age < 1 && crop.watered,
            )
          : cropNames
              .map((q, j) =>
                row(
                  'plant:' + j,
                  word(q),
                  [t('Za hljeb', 'For bread'), t('Za platno', 'For cloth'), t('Za pazar', 'For sale')][j],
                  sign(foods[j]),
                  bill({ hay: 1 }, s),
                  !affordable(s, { hay: 1 }),
                ),
              )
              .join('')
      : '') +
    (kind === 'home'
      ? action('family', t('Porodica', 'Family'), 'heart')
      : kind === 'pen'
        ? action('flock', t('Stado', 'Flock'), 'heart')
        : kind === 'dairy'
          ? action('make', t('Radionica', 'Workshop'), 'seal')
          : '') +
    (def.goods && plot.level < 3
      ? row(
          'improve',
          t('Poboljšaj', 'Improve') + ' · ' + (plot.level + 1),
          t('Brža proizvodnja', 'Faster production'),
          icon('jump'),
          bill(def.cost, s),
          !affordable(s, def.cost),
        )
      : '') +
    (def.goods ? note(t('Nivo', 'Level') + ' ' + plot.level + ' · ' + Math.ceil(plot.wait) + ' s') : '') +
    `<div class="links">${action('move', t('Premjesti', 'Move'), 'map', !board(s).includes(null))}${action('remove', t('Ukloni', 'Remove'), 'close', !canRemove(s, i))}</div>`
  );
}
export function calendar(s: Farm) {
  const event = letters[letterId(s)];
  const end = ready(s);
  const choose = s.creative
    ? seasons
        .map((q, i) => button('travel:' + i, token(weather[i]) + q, 'ink-action', s.season === i))
        .join('')
    : tasks(s)
        .map((g) =>
          row(
            'task:' + g.action,
            g.label,
            '',
            icon(g.done ? 'check' : 'flag'),
            g.done ? icon('check') : icon('next'),
            g.done,
            g.done,
          ),
        )
        .join('');
  return (
    lead(weatherName(s) + ' · ' + word(weatherText[s.climate][1])) +
    choose +
    (!s.creative && end ? primary('travel', journey[s.season]) : '') +
    (s.season === 3 && s.heat
      ? row(
          'feasts',
          t('Zimsko ognjište', 'Winter hearth'),
          s.feast < 0
            ? t('Priredi veče po izboru', 'Host a winter gathering')
            : word(gatherings[s.feast].title),
          token('fire'),
          '',
          false,
          s.feast >= 0,
        )
      : '') +
    row(
      'letter',
      word(event.name),
      s.choice < 0 ? t('Pismo iz sela', 'A village letter') : t('Odgovoreno', 'Answered'),
      icon('book'),
      '',
      false,
      s.choice >= 0,
    )
  );
}
export function letter(s: Farm) {
  const q = letters[letterId(s)];
  return (
    lead(word(q.note)) +
    (s.choice < 0
      ? row(
          'answer:1',
          t('Pomozi', 'Help'),
          bill(q.ask, s),
          icon('heart'),
          bill(q.reward),
          !affordable(s, q.ask),
        ) +
        row(
          'answer:0',
          t('Drugi izbor', 'Other choice'),
          t('Bez troška', 'No cost'),
          icon('leaf'),
          bill(q.other),
        )
      : lead(t('Primljeno', 'Received') + ' ' + bill(s.choice ? q.reward : q.other)))
  );
}
export const help = () =>
  lead(
    t(
      'Pas sam vodi stado između pašnjaka. Dodirni ovcu da odabereš pašnjak. Dodirni oznake za drva, kamen i sijeno da prikupiš zalihe.',
      'The dog moves your flock between pastures. Tap a sheep badge to choose a pasture. Tap the wood, rock and hay badges to collect supplies.',
    ),
  ) +
  row(
    'guide:1',
    t('Godišnja doba', 'Seasons'),
    t(
      'Cilj je iznad dugmadi. Dodirni ga za pomoć. Kad zacrveni dugme za put, kreni.',
      'Tap the objective above the controls for help. Travel when the season button turns red.',
    ),
    token('sun'),
    ' ',
    true,
  ) +
  row(
    'guide:2',
    t('Njive i zanati', 'Fields and crafts'),
    t(
      'Otvori Gradnja pa Njive. Sij, zalivaj i žanji. U radionici od mlijeka nastaje sir, a od vune ćilim.',
      'Open Buildings, then Fields. Plant, water and harvest. Make milk into cheese and wool into rugs in the workshop.',
    ),
    sign('rye'),
    ' ',
    true,
  ) +
  row(
    'guide:3',
    t('Porodica', 'Family'),
    t(
      'U kući biraš zanate, nasljednika i vidiš ljetopis. Poslije 12 godina možeš predati imanje punoljetnom nasljedniku.',
      'Choose trades, an heir and album goals at home. After 12 years you can pass the farm to an adult heir.',
    ),
    sign('rug'),
    ' ',
    true,
  ) +
  note(
    t(
      'Izdig je ljetnji odlazak na planinske pašnjake. Događaji i likovi su izmišljeni.',
      'A katun is a summer settlement high in the mountains. Moving the flock up to pasture is called izdig. The characters and events are fictional.',
    ),
  ) +
  link('close', t('U redu', 'Got it'), 'check');

export function hearth(s: Farm) {
  return gatherings
    .map(({ title, fee, reward, detail }, i) =>
      row(
        'feast:' + i,
        word(title),
        word(detail) +
          ' ' +
          [
            t('+12 ugleda', '+12 renown'),
            t('+1 odnos sa svima', '+1 with each neighbour'),
            t('+2 godine iskustva', '+2 years of experience'),
          ][i] +
          ' ' +
          bill(reward),
        token('fire'),
        bill(fee, s),
        s.feast >= 0 || !affordable(s, fee),
        s.feast === i,
      ),
    )
    .join('');
}
