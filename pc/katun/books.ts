import { button, t, pic, icon, clean, key } from '../core/desk.ts';
import { face, sign, colors } from '../../mobile/katun/graphics.ts';
import { resource, seasons, landName, year, place } from '../../mobile/katun/panels.ts';
import { word } from '../../mobile/core/platform.ts';
import { capacity, has, trades } from '../../v6/src/year.ts';
import { token } from '../../v6/src/produce.ts';
import {
  chief,
  age,
  affordable,
  expeditions,
  vocations,
  benefits,
  neighbours,
  traveller,
  favour,
  letterId,
  letters,
  breeds,
  gatherings,
  milestones,
  regions,
  weatherText,
  type Person,
} from '../../mobile/katun/household.ts';
import { availableDeal, goods, price, roadCost, housing, reserve } from './market.ts';
import { mayWed, heir, visited, courtFee, canSucceed, wedding, giftCost } from './family.ts';
import { danger, milestone, fee as plansCost, type Estate } from './estate.ts';
import { bill, tiny, short } from './panel.ts';
import { glyph } from './icons.ts';

export type Book = 'market' | 'family' | 'flock' | 'journal' | 'letter' | 'weather' | 'theme' | 'pantry';
export const heading: Record<Book, string> = {
  market: t('Pazar', 'Market'),
  family: t('Porodica', 'Household'),
  flock: t('Stado', 'Flock'),
  journal: t('Ljetopis', 'Chronicle'),
  letter: t('Pismo', 'Letter'),
  weather: t('Vrijeme', 'Weather'),
  theme: t('Barjak', 'House colours'),
  pantry: t('Zalihe', 'Pantry'),
};
const tabs = (links: string[], page: number) =>
  `<div class="k-tabs">${links.map((name, i) => tiny('tab:' + i, name, false, i === page)).join('')}</div>`;
const intro = (note: string) => `<p class="p-sub">${note}</p>`;
export function market(s: Estate, page: number) {
  const top = tabs(
    [t('Trampa', 'Barter'), ...neighbours.map((q) => q.place), t('Karavani', 'Caravans')],
    page,
  );
  if (page === 0)
    return (
      top +
      `<p>${t('Lokalna trampa. Za trgovinu novcem odaberi susjedno mjesto.', 'Trade goods here, or visit a neighbouring market to buy and sell for coins.')}</p>
     <div class="k-pairs">${trades.map(({ cost, get }, i) => button('trade:' + i, bill(cost, s) + glyph('arrow') + (i === 5 ? token('sheep') + ' 2' : bill(get)), 'k-trade', '', !affordable(s, cost) || (i === 5 && capacity(s) < s.sheep.length + 2))).join('')}</div>
     <div class="k-statline">${short(resource('cheese'), String(s.stock.cheese))}${short(resource('milk'), String(s.stock.milk))}${short(resource('coins'), String(s.stock.coins))}${short(t('Razmjene', 'Trades'), String(s.trades))}</div>`
    );
  if (page === 4)
    return (
      top +
      `${intro(t('Putnik ne pomaže na imanju dok je na putu.', 'A traveller is away from farm work for the duration of a journey.'))}
   ${expeditions.map((route, i) => `<div class="k-bookrow"><span><b>${neighbours[i].place}</b><small>${s.trip?.i === i ? Math.ceil(s.trip.left) : route.duration}s</small></span>${bill(route.load, s)}${glyph('arrow')}${bill(route.gifts)}${tiny('depart:' + i, s.trip?.i === i ? t('Na putu', 'Travelling') : t('Pošalji', 'Send'), !!s.trip || !traveller(s) || !affordable(s, route.load))}</div>`).join('')}`
    );
  const n = page - 1,
    v = neighbours[n],
    town = s.towns[n],
    request = favour(s, n),
    cost = roadCost(s, n);
  return (
    top +
    `<div class="k-merchant">
    <div><h3>${v.name}  ·  ${v.place}</h3><span class="p-sub">${word(v.greeting)}</span></div>
    <b>${icon('heart')} ${s.friendship[n]}  ${glyph('people')} ${town.people}</b>
    </div>
    <div class="k-bookrow">${bill(request.wanted, s)}${glyph('arrow')}${bill(request.gift)}${tiny('deliver:' + n, s.favours[n] ? t('Dostavljeno', 'Delivered') : t('Izvrši narudžbu', 'Fill order'), s.favours[n] || !affordable(s, request.wanted))}</div>
    <div class="k-market-key">${t('Traži', 'In demand')} · ${sign(town.demand)} ${resource(town.demand)} <span>${t('U ponudi', 'Surplus')} · ${sign(town.export)} ${resource(town.export)}</span></div>
    <div class="k-quotes">
      <div class="k-quote head"><b>${sign('coins')} ${s.stock.coins} / ${town.cash}</b><span>${t('Tvoje', 'Yours')}</span><span>${t('Pazar', 'Market')}</span><b>${t('Kupi', 'Buy')}</b><b>${t('Prodaj', 'Sell')}</b></div>
      ${goods
        .map(
          (
            k,
            j,
          ) => `<div class="k-quote"><b>${sign(k)}${resource(k)}</b><span>${s.stock[k]}</span><span>${town.stock[k]}</span>
        ${tiny('buy:' + j, bill({ coins: price(s, n, k, true) }), !availableDeal(s, n, k, true))}${tiny('sell:' + j, bill({ coins: price(s, n, k, false) }), !availableDeal(s, n, k, false))}</div>`,
        )
        .join('')}
    </div>
    <div class="k-bookrow"><span><b>${t('Trgovački put', 'Trade route')} ${town.road}/2</b><small>${t('Bolje cijene i brža obnova robe. Potrebno prijateljstvo', 'Better prices and restocking. Friendship needed')} ${town.road + 2}</small></span>
      ${town.road < 2 ? tiny('route:' + n, t('Proširi', 'Expand') + bill(cost, s), !affordable(s, cost) || s.friendship[n] < 2 + town.road) : icon('check')}</div>`
  );
}
function relative(s: Estate, p: Person) {
  const spouse = s.kin.find((q) => q.id === p.partner);
  const relation =
    p.id === s.leader
      ? t('Starješina', 'Head of house')
      : p.id === s.heir
        ? t('Nasljednik', 'Chosen heir')
        : p.parent === s.leader
          ? t('Potomak', 'Child')
          : p.partner === s.leader
            ? t('Supružnik', 'Spouse')
            : '';
  return `<div class="k-person">${face(s, p)}<span><strong>${clean(p.name)} · ${age(s, p)}</strong><small>${relation} ${spouse ? '  ♥  ' + clean(spouse.name) : ''}</small>
      <small>${t('Bliskost', 'Bond')} ${s.ties[p.id] ?? 0}/5 · ${p.years} ${t('god. iskustva', 'years of experience')}</small></span>
      ${p.id !== s.leader ? tiny('gift:' + p.id, icon('heart') + bill(giftCost, s), s.seen.includes(p.id) || !affordable(s, giftCost) || s.ties[p.id] >= 5 || s.trip?.member === p.id) : icon('seal')}
      ${p.parent === s.leader ? tiny('heir:' + p.id, t('Nasljednik', 'Heir'), s.heir === p.id, s.heir === p.id) : ''}
      ${age(s, p) >= 10 && age(s, p) < 68 ? `<div class="k-roles">${vocations.map((w, i) => tiny('job:' + p.id + ':' + i, word(w), false, p.job === i, word(benefits[i]))).join('')}</div>` : ''}</div>`;
}
export function family(s: Estate, page: number) {
  const p = heir(s),
    top = tabs(
      [t('Ukućani', 'Family'), t('Posjete', 'Visits'), t('Selo', 'Village'), t('Nasljeđe', 'Legacy')],
      page,
    );
  if (page === 0)
    return (
      top +
      intro(
        t(
          'Svaki zanat daje drugu korist. Promjenom posla iskustvo kreće od početka. Daruj vunu za jače veze i iskustvo na petom srcu.',
          'Specialists boost their trade. Changing jobs resets experience. Give wool to grow a bond and gain experience at five hearts.',
        ),
      ) +
      s.kin.map((q) => relative(s, q)).join('') +
      button('theme', pic('flag', t('Barjak', 'House colours')), 'small')
    );
  if (page === 1)
    return (
      top +
      `<h3>${clean(p?.name ?? '—')} · ${p ? age(s, p) : ''}</h3>
    ${intro(t('Tri posjete kroz tri godišnja doba. Punoljetni nasljednik poslije toga može sklopiti brak.', 'Make three visits in different seasons. An unmarried heir aged 18 or older can then hold a wedding.'))}
    ${s.visitors
      .map(
        (
          v,
          i,
        ) => `<div class="k-bookrow"><span><b>${v.name} · ${s.year - v.born} · ${neighbours[i].place}</b><small>${word(vocations[v.job])}   ${'♥'.repeat(v.familiarity)}${'♡'.repeat(3 - v.familiarity)}</small></span>
     ${
       v.familiarity === 3
         ? button('wedding:' + i, t('Svadba', 'Wedding') + bill(wedding, s), 'primary', '', !mayWed(s, i))
         : tiny(
             'visit:' + i,
             (visited(s, v) ? t('Posjeta obavljena', 'Visited') : t('Posjeti', 'Visit')) +
               bill(courtFee(v), s),
             visited(s, v) || !affordable(s, courtFee(v)),
           )
     }</div>`,
      )
      .join('')}`
    );
  if (page === 2)
    return (
      top +
      `<div class="k-statline">${short(t('Doseljene porodice', 'Settled families'), s.families + '/' + housing(s))}${short(t('Obroci', 'Meals'), String(reserve(s)))}${short(t('Prihod', 'Revenue'), String(s.paid))}${short(t('Gladni', 'Hungry'), String(s.hunger))}</div>
    <p>${t('Podigni još jednu kuću u donjem selu za svaku porodicu. Svaka daje drvo i sijeno, a pri smjeni doba plaća tri novčića za obrok od hljeba, kupusa, raži ili sira.', 'Build an extra home in the lower village for each arriving family. They gather wood and hay, then pay three coins each season for a meal of bread, cabbage, rye or cheese.')}</p>
    ${s.hunger ? tiny('provision', t('Nahrani porodicu', 'Serve a meal'), !reserve(s)) : ''}
    ${button('settle', t('Pozovi porodicu', 'Invite settlers') + bill({ coins: 6, hay: 3 }, s), 'primary', '', s.creative || s.families >= housing(s) || !affordable(s, { coins: 6, hay: 3 }))}
    ${intro(t('Proizvedeno drvo', 'Wood gathered') + ' · ' + s.milled)}`
    );
  return (
    top +
    `<div class="k-lineage">${s.lineage.map((row, i) => `<span>${icon('seal')}<strong>${clean(row.name)}</strong><small>${row.year} · ${i + 1}</small></span>`).join('')}</div>
    <p>${t('Za predaju imanja nasljednik mora biti punoljetan, a starješina voditi kuću četiri godine. Ako nema potomaka, novi starješina prima dijete u porodicu.', 'After four years the household can pass to an adult heir. If there are no children, the new head welcomes an adopted child.')}</p>
    <div class="k-bookrow">${face(s, chief(s))}<span>${clean(chief(s).name)} · ${s.founded}</span>${glyph('arrow')}<b>${clean(p?.name ?? '—')}</b>
    ${button('succession', t('Predaj imanje', 'Pass on the farm'), 'primary', '', !canSucceed(s) || s.creative)}</div>`
  );
}
export function flock(s: Estate, index: number, ram: number) {
  const q = s.breeding[index];
  const facts = [
    t('Daje više mlijeka.', 'Increases milk yield.'),
    t('Daje više vune.', 'Gives extra wool.'),
    t('Može dobiti dva jagnjeta.', 'Can give birth to twins.'),
  ];
  return `<div class="k-statline">${short(t('Grla', 'Sheep'), s.sheep.length + '/' + capacity(s))}${short(t('Jagnjad', 'Lambs'), String(s.lambs))}${short(resource('wool'), String(s.stock.wool))}
    ${button('shear', t('Ošišaj', 'Shear'), 'primary', '', s.sheared || s.season > 1)}</div>
    <div class="k-ewes">${s.breeding.map((e, i) => tiny('ewe:' + i, token('sheep') + clean(e.name), false, index === i)).join('')}</div>
    <h3>${clean(q.name)} · ${word(breeds[q.trait])}</h3>${intro(facts[q.trait])}
    ${
      s.pair
        ? `<p>${t('Na proljeće čekamo jagnje', 'Lamb expected in spring')} · ${clean(s.breeding[s.pair[0]].name)}</p>`
        : `<p>${t('Odaberi ovna za naredno proljeće. Potreban je slobodan prostor u toru.', 'Choose a ram for spring. The fold must have room for a lamb.')}</p>
      <div class="p-strip">${breeds.map((b, i) => tiny('ram:' + i, word(b), false, i === ram, facts[i])).join('')}
      ${button('mate', t('Upari', 'Pair') + bill({ hay: 2 }, s), 'primary', '', s.season === 3 || capacity(s) <= s.sheep.length || s.year <= q.born || !affordable(s, { hay: 2 }))}</div>`
    }`;
}
export function weather(s: Estate) {
  const event = danger(s),
    sky = weatherText[s.climate];
  return `<h3>${word(sky[0])}</h3><p>${word(sky[1])}</p>${
    event
      ? `<h3>${word(event.label)} · ${Math.ceil(s.threat!.left)}s</h3>
      <p>${word(event.summary)}</p>${intro(t('Mogući gubitak', 'At risk') + ' ' + bill(event.loss))}
      <div class="p-strip">${button('protect', has(s, event.protection) ? t('Zaštiti', 'Protect') : t('Popravi', 'Repair') + bill(event.payment, s), 'primary', '', !has(s, event.protection) && !affordable(s, event.payment))}
      ${tiny('bunker', t('Izgradi', 'Build') + ' ' + landName(event.protection), has(s, event.protection) || !affordable(s, plansCost(event.protection)))}
      ${tiny('endure', t('Prihvati gubitak', 'Accept loss'), has(s, event.protection))}</div>`
      : __DEMO__
        ? ''
        : intro(
            t('Nepogode mogu stići od prve jeseni.', 'Seasonal hazards can arrive from the first autumn.'),
          )
  }`;
}
export function letter(s: Estate) {
  const l = letters[letterId(s)];
  return `<div class="k-note"><small>${place(s)}  ·  ${year(s)}</small><h3>${word(l.name)}</h3><p>${word(l.note)}</p></div>
    ${
      s.choice < 0
        ? `<div class="k-bookrow">${bill(l.ask, s)}${glyph('arrow')}${bill(l.reward)}${tiny('answer:1', t('Pomozi', 'Help'), !affordable(s, l.ask))}</div>
      <div class="k-bookrow">${bill(l.other)}${tiny('answer:0', t('Pozdravi', 'Send regards'))}</div>`
        : intro(t('Odgovor poslat.', 'Letter answered.'))
    }`;
}
export function journal(s: Estate, page: number) {
  const top = tabs([regions[s.region].name, t('Ciljevi', 'Milestones'), t('Sijelo', 'Gatherings')], page);
  if (page === 0)
    return (
      top +
      `<div class="k-statline">${short(t('Godina', 'Year'), String(s.year))}${short(t('Zaštite', 'Storms averted'), String(s.protected))}${short(t('Putovanja', 'Journeys'), String(s.trips))}${short(t('Pisma', 'Letters'), String(s.letters.length))}</div>
    ${
      __DEMO__
        ? `<div class="k-lineage">${seasons
            .slice(0, 3)
            .map((season, i) => `<span>${icon(i < s.tour ? 'check' : 'leaf')}${season}</span>`)
            .join('')}</div>`
        : `<h3>${t('Nasljeđe kraja', 'A regional legacy')}</h3>${milestone(s)
            .map(
              (m) =>
                `<div class="k-bookrow"><span>${word(m.words)}</span><progress max="${m.total}" value="${m.n}"></progress><b>${m.n}/${m.total}</b></div>`,
            )
            .join('')}`
    }
    <p>${t('Novac na početku doba', 'Opening balance by season')}</p><div class="k-history">${s.accounts.map((n) => `<b style="height:${Math.max(7, (n / Math.max(1, ...s.accounts)) * 100)}%"><small>${n}</small></b>`).join('')}</div>`
    );
  if (page === 1)
    return (
      top +
      milestones
        .map(
          (m, i) =>
            `<div class="k-bookrow"><span>${word(m.name)}</span><b>${i < s.goal ? '✓' : m.check(s) + ' / ' + m.total}</b>${i === s.goal ? tiny('claim', t('Preuzmi', 'Claim'), m.check(s) < m.total) : ''}</div>`,
        )
        .join('')
    );
  return (
    top +
    intro(t('Zimi uz vatru odaberi jedno sijelo.', 'After lighting the winter fire, host a gathering.')) +
    gatherings
      .map(
        (
          g,
          i,
        ) => `<div class="k-bookrow"><span><b>${word(g.title)}</b><small>${word(g.detail)}</small></span>${bill(g.fee, s)}${glyph('arrow')}${bill(g.reward)}
    ${tiny('gather:' + i, t('Počni', 'Host'), s.season !== 3 || !s.heat || s.feast >= 0 || !affordable(s, g.fee))}</div>`,
      )
      .join('')
  );
}
export function theme(s: Estate) {
  return (
    intro(
      t('Treći put pomozi susjedu za novu boju.', 'Fill three orders for a neighbour to earn their colours.'),
    ) +
    `<div class="p-strip">${colors.map((v, i) => tiny('colour:' + i, `<b style="color:${v}">${icon('flag')}</b>` + (i > 3 ? regions[i - 3].name : i ? neighbours[i - 1].place : t('Bez barjaka', 'None')), !s.unlocked.includes(i), s.theme === i)).join('')}</div>`
  );
}
export function help() {
  return `<h3>${t('Prva ispaša', 'Your first pasture')}</h3>
    <p>${t('Klikni pašnjak da povedeš stado. Za drvo, kamen i sijeno klikni na šumu, krš ili livadu. Na desnoj strani klikni zadatak da ga pokreneš.', 'Click a pasture to lead the flock. Click a forest, rock or meadow for wood, stone or hay. Select a task on the right to get started.')}</p>
    <p>${t('U gradnji izaberi objekat i klikni gdje je otisak zelen. Povuci gotovu zgradu da je premjestiš.', 'Pick a building, then click where its footprint turns green. Drag a finished building to relocate it.')}</p>
    ${[
      [t('Strane', 'Panels'), '1–7 · I'],
      [t('Vrijeme i brzina', 'Pause time and speed'), 'Space · F'],
      [t('Godišnje doba', 'Change season'), 'Enter'],
      [t('Uvećaj i pomjeri', 'Zoom and pan'), '+ − · WASD'],
      [t('Sakrij trake', 'Hide interface'), 'H'],
      [t('Otkaži ili pauziraj', 'Cancel or pause'), 'Esc'],
    ]
      .map(([a, b]) => `<div class="k-bookrow"><span>${a}</span>${key(b)}</div>`)
      .join('')}
    ${intro(t('Napredak se čuva na računaru. Vrijeme staje dok čitaš knjige.', 'Progress saves locally. Time stops while a book is open.'))}`;
}
