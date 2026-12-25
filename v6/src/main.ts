import soundtrack from '../../assets/music/katun.mp3?inline';
import * as clips from '../../src/game/clips.ts';
import { Stage, get, read, store, tool, text, link, icon, primary } from '../../shared/stage.ts';
import { Pasture, menu } from './cover.ts';
import { Meadow } from './land.ts';
import { drawVillage } from './models.ts';
import { cost, weather, token, mark, type Token } from './produce.ts';
import {
  begin,
  board,
  supplies,
  landscape,
  plans,
  names,
  plotList,
  seasons,
  wild,
  wilds,
  tick,
  collect,
  capacity,
  advance,
  exchange,
  trades,
  winter,
  feedCost,
  heatCost,
  reposition,
  build,
  find,
  goals,
  ready,
  affordable,
  canRemove,
  salvage,
  improve,
  pasture,
  type Year,
  type Kind,
  type Season,
  type Wild,
  type Good,
} from './year.ts';

const key = 'katun-1876:6';
const slot = (creative: boolean) => key + (creative ? ':creative' : ':year');
const saved = (creative: boolean) => {
  const state = read<Year | null>(slot(creative), null);
  return state?.creative === creative &&
    state?.maps?.length === 2 &&
    Array.isArray(state.sheep) &&
    state.sheep.length > 0 &&
    Array.isArray(state.maps) &&
    state.maps.every((m) => Array.isArray(m) && m.length === 24)
    ? state
    : null;
};
function command(id: string, name: string, k: Token) {
  return '<button data-action="' + id + '" class="brass">' + token(k) + '<span>' + name + '</span></button>';
}
const scene =
  '<canvas class="world"></canvas><div class="lots" aria-label="Imanje"></div>' +
  '<div class="village-top"><button class="larder brass" data-action="inventory" aria-label="Zalihe">' +
  supplies.map((k) => '<span title="' + names[k] + '">' + token(k) + '<b></b></span>').join('') +
  '</button>' +
  '<button class="season" data-action="almanac"><strong></strong><span></span></button>' +
  '<div class="season-tools"><button class="tool" data-action="speed" aria-label="Brzina vremena">1×</button>' +
  tool('pause', 'Pauza', 'pause') +
  '</div></div>' +
  '<div class="harvests"></div><div class="village-bottom"><button class="mission" data-action="task">' +
  icon('flag') +
  '<span></span>' +
  icon('next') +
  '</button>' +
  '<div class="rural">' +
  command('build', 'Gradnja', 'house') +
  command('herd', 'Stado', 'sheep') +
  command('market', 'Trampa', 'cheese') +
  command('season', 'Izdig', 'sun') +
  '</div>' +
  '<div class="place-order" hidden><b></b>' +
  link('cancel', 'Odustani', 'close') +
  '</div></div><div class="curtain" hidden><b></b><span></span></div>';
const ui = new Stage(6, menu, scene, soundtrack, Pasture);
const top = get('.village-top'),
  foot = get('.village-bottom'),
  lots = get('.lots'),
  bag = get('.larder'),
  quest = get('.mission'),
  choose = get('.place-order'),
  rural = get('.rural'),
  speed = get('[data-action=speed]'),
  curtain = get('.curtain');
const items = Array.from(bag.querySelectorAll('b'));
const seasonButton = get('.rural [data-action=season]'),
  herdButton = get('.rural [data-action=herd]');
const journey = ['Izdig', 'Povratak', 'Zima', 'Proljeće'];
type Order = { kind: Kind; from: number };
let s: Year,
  land: Meadow,
  order: Order | null = null,
  plot = -1,
  hint = -1,
  soft = 0,
  lastMessage = '',
  photograph = false;
const entries: HTMLButtonElement[] = [];
const floaters = new Map<HTMLElement, number>();
function resetLabels() {
  get('.harvests').replaceChildren();
  floaters.clear();
}
let quietNotice = false;
const banner = (info: string, body: string) =>
  '<div class="line"><strong>' + info + '</strong><span>' + body + '</span></div>';
const info = (stock: Partial<Record<Good, number>>) => '<span class="bill">' + cost(stock) + '</span>';
const title = () => seasons[s.season] + ' · ' + s.year + '.';
const count = () => s.sheep.length + ' / ' + capacity(s);
const harvestLabel = (k: Kind | Wild) => (wild(k) ? wilds[k].title : plans[k].title);
const placeName = (i: number) => (board(s)[i] ? harvestLabel(board(s)[i]!.kind) : 'Parcela ' + (i + 1));
ui.layout = () => {
  const outer = ui.app.getBoundingClientRect(),
    upper = top.getBoundingClientRect(),
    lower = foot.getBoundingClientRect(),
    css = getComputedStyle(top);
  land = new Meadow(get<HTMLCanvasElement>('canvas.world'), ui.w, ui.h, s, {
    top: upper.bottom - outer.top,
    bottom: outer.bottom - lower.top,
    left: parseFloat(css.paddingLeft),
    right: parseFloat(css.paddingRight),
  });
  lots.style.setProperty('--u', String(land.scale));
  for (const [i, p] of land.sites.entries()) {
    const el = entries[i];
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
  }
};
function labels() {
  text(get('.season strong'), title());
  text(get('.season span'), landscape[s.season]);
  seasonButton.innerHTML = s.creative
    ? token(weather[s.season]) + '<span>Godišnja doba</span>'
    : token(weather[(s.season + 1) % 4]) + '<span>' + journey[s.season] + '</span>';
}
function start(farm: Year) {
  ui.game.classList.remove('photo');
  photograph = false;
  s = farm;
  resetLabels();
  entries.length = 0;
  lots.innerHTML = '';
  order = null;
  plot = hint = -1;
  lastMessage = '';
  rural.hidden = false;
  choose.hidden = true;
  quest.hidden = false;
  curtain.hidden = true;
  board(s).forEach((_, i) => {
    const b = document.createElement('button');
    b.dataset.plot = String(i);
    b.dataset.action = 'plot-' + i;
    b.className = 'lot';
    entries.push(b);
    lots.append(b);
  });
  labels();
  ui.enter();
  ui.save();
}
function travel(next?: Season) {
  const year = s.year,
    first = s.season;
  if (!advance(s, next)) return;
  order = null;
  plot = -1;
  hint = -1;
  choose.hidden = true;
  quest.hidden = false;
  rural.hidden = false;
  resetLabels();
  ui.close();
  labels();
  for (const e of entries) e.dataset.state = '';
  ui.resize();
  ui.save();
  if (s.year > year) {
    const welcome =
      s.sheep.length === 28
        ? 'Selo je prezimilo. Svih 28 ovaca je na sigurnom.'
        : s.sheep.length >= capacity(s)
          ? 'Stado je na sigurnom. Sagradi još jedan tor za nove jaganjce.'
          : 'Selo je prezimilo. Na proljeće se stado ponovo okuplja.';
    ui.sheet(
      'Proljeće · ' + s.year + '.',
      'Dočekali smo proljeće!',
      stats() +
        '<p class="lead">' +
        welcome +
        '</p>' +
        primary('close', 'Dalje') +
        '<div>' +
        link('home', 'Glavni meni', 'home') +
        '</div>',
    );
    ui.sound.flourish();
  } else if (s.season !== first) {
    ui.sound.sample(clips.cloth, 0.16, { rate: 0.72 });
    ui.sound.sample(clips.flock, 0.22, { wait: 0.136, rate: s.season === 1 ? 1.18 : 0.89 });
    ui.sound.chime([2, 1.5, 1.12, 0.75][s.season], 0.25, 0.284);
    text(get('b', curtain), title());
    text(
      get('span', curtain),
      s.creative
        ? landscape[s.season]
        : ['Povratak suncu', 'Izdig na Kučku planinu', 'Povratak u selo', 'Prvi snijeg'][s.season],
    );
    curtain.hidden = false;
  }
}
function updateLabels() {
  const m = board(s);
  for (const [i, b] of entries.entries()) {
    const q = m[i],
      k = q?.kind;
    const supply = k && wild(k) && !q?.wait && !(s.season === 3 && (k === 'grass' || k === 'pasture'));
    const special = k && s.season === 3 && ((k === 'home' && !s.heat) || (k === 'barn' && !s.food));
    const vacant = order && !q;
    const grazing = k === 'pasture' && s.destination === i;
    const state = [k || 'empty', !!supply, special, !!vacant, !!order, grazing, hint === i, !!q?.build].join(
      ' ',
    );
    if (state === b.dataset.state) continue;
    b.dataset.state = state;
    b.disabled = (!!order && !vacant) || photograph;
    b.dataset.kind = k ?? 'empty';
    b.setAttribute('aria-label', vacant ? 'Gradi · parcela ' + (i + 1) : placeName(i));
    const badge: Token | undefined =
      k && supply && wild(k)
        ? k === 'pasture'
          ? 'sheep'
          : wilds[k].good
        : special
          ? k === 'home'
            ? 'fire'
            : 'hay'
          : undefined;
    const pulse =
      i === hint || (s.season === 0 && !s.milked && s.since < 12 && k === 'pasture' && s.destination === -1);
    b.className =
      'lot' +
      (vacant ? ' build-here' : '') +
      (q ? ' occupied' : '') +
      (pulse ? ' glow' : '') +
      (grazing ? ' grazing' : '');
    b.innerHTML = vacant ? '<span>+</span>' : badge ? '<i>' + token(badge) + '</i>' : '';
  }
}
function refresh() {
  items.forEach((b, i) => {
    const n = s.stock[supplies[i]];
    text(b, n > 999 ? Math.floor(n / 100) / 10 + 'k' : n);
  });
  text(speed, ui.speed + '×');
  text(get('span', herdButton), 'Stado · ' + s.sheep.length);
  if (order) {
    text(get('b', choose), (order.from === -1 ? 'Postavi · ' : 'Premjesti · ') + plans[order.kind].title);
  } else {
    const task = goals(s).find((g) => !g.done);
    const action = task?.action;
    const doing = action?.startsWith('make-') && board(s).some((p) => p?.kind === action.slice(5) && p.build);
    const msg = s.creative
      ? 'Slobodna gradnja · ' + s.built
      : !task
        ? ['Vrijeme je za izdig', 'Povedi stado kući', 'Pripremi se za zimu', 'Dočekaj proljeće'][s.season]
        : doing
          ? 'Gradnja je u toku'
          : action === 'herd'
            ? s.destination >= 0
              ? 'Stado ide na ispašu'
              : 'Dodirni pašnjak sa ovcom'
            : action?.startsWith('make-')
              ? 'Gradnja · ' + task.label
              : task.label;
    if (msg !== lastMessage) {
      text(get('span', quest), msg);
      lastMessage = msg;
    }
    seasonButton.classList.toggle('next-season', ready(s) && !s.creative);
  }
  updateLabels();
}
function feedback(i: number, msg: string) {
  const q = land.sites[i] ?? land.sites[8],
    el = document.createElement('strong');
  el.innerHTML = msg;
  el.style.left = Math.max(38, Math.min(ui.w - 38, q.x)) + 'px';
  el.style.top = q.y + 'px';
  get('.harvests').append(el);
  floaters.set(el, ui.clock + 1.38);
}
const goods = {
  wood: clips.knock,
  stone: clips.stone,
  hay: clips.straw,
  milk: clips.pour,
  cheese: clips.pluck,
  sheep: clips.flock,
};
function handleEvents(manual = false) {
  for (const e of s.events) {
    const pan = ((land.sites[e.i]?.x ?? ui.w * 0.5) / Math.max(1, ui.w) - 0.5) * 0.78;
    if (e.good === 'done') {
      feedback(e.i, icon('check'));
      ui.sound.sample(clips.peg, 0.224, { pan, gap: 0.12 });
      ui.sound.sample(clips.silver, 0.193, { pan, wait: 0.071, gap: 0.15 });
    } else if (e.good === 'fire') {
      feedback(e.i, token('fire'));
      ui.sound.sample(clips.ember, 0.286, { pan });
    } else {
      feedback(e.i, (e.value ? '+' + e.value : '') + token(e.good));
      // At 4× a whole hillside can produce at once. Keep the automatic
      // harvest in the distance and let manual work be heard immediately.
      const dairy = e.good === 'milk' || e.good === 'cheese';
      const volume = manual ? (e.good === 'hay' ? 0.203 : 0.297) : dairy ? 0.138 : 0.096;
      ui.sound.sample(goods[e.good], volume, {
        pan,
        rate: e.good === 'cheese' ? 1.5 : 1,
        jitter: e.good === 'cheese' ? 0 : 0.095,
        gap: manual ? 0 : 1.18,
      });
    }
  }
  s.events.length = 0;
}
function place(o: Order | null) {
  order = o;
  plot = hint = -1;
  ui.close();
  choose.hidden = !o;
  quest.hidden = !!o;
  rural.hidden = !!o;
  refresh();
}
function selectBuild(k: Kind) {
  if (!affordable(s, plans[k].cost)) {
    ui.notice('Nema dovoljno zaliha.');
    return;
  }
  if (!board(s).includes(null)) {
    ui.notice('Nema slobodnih parcela. Ukloni jednu građevinu.');
    return;
  }
  if (plot >= 0 && !board(s)[plot]) {
    build(s, k, plot);
    place(null);
    ui.sound.sample(clips.knock, 0.3, { rate: 0.87, jitter: 0.051 });
  } else place({ kind: k, from: -1 });
}
function usePlot(i: number) {
  if (photograph) return;
  const q = board(s)[i];
  if (order) {
    if (order.from < 0 ? build(s, order.kind, i) : reposition(s, order.from, i)) {
      ui.sound.sample(clips.knock, 0.3, { rate: 0.87, jitter: 0.051 });
      place(null);
    }
    return;
  }
  if (!q) {
    catalog(i);
    return;
  }
  hint = -1;
  if (wild(q.kind)) {
    if (!collect(s, i)) {
      const wait = Math.ceil(q.wait);
      ui.notice(wait ? wilds[q.kind].title + ' · još ' + wait + ' s' : 'Zimi nema paše. Stado je u selu.');
    } else if (q.kind === 'pasture') {
      ui.sound.sample(clips.flock, 0.234, { rate: 1.08, jitter: 0.073 });
      ui.sound.sample(clips.flock, 0.146, { wait: 0.23, rate: 0.87 });
    }
  } else if (q.build) {
    ui.notice('Gradnja · još ' + Math.ceil(q.build) + ' s');
  } else if (!winter(s, i)) detail(i);
}
function inventory() {
  ui.sheet(
    'Domaćinstvo',
    'Zalihe',
    '<div class="ledger">' +
      supplies.map((k) => banner(token(k) + names[k], String(s.stock[k]))).join('') +
      banner(token('sheep') + 'Stado', count()) +
      '</div><p class="minor">Šuma daje drvo, krš kamen, a livada sijeno. Povedi ovce na pašnjak za mlijeko. Mljekar pravi sir.</p>' +
      primary('close', 'Nazad', 'prev'),
  );
}
function catalog(i = -1, decor = false) {
  plot = i;
  const required = goals(s).find((g) => !g.done)?.action;
  const list = plotList.filter(
    (k) => !!plans[k].decor === decor && (k !== 'home' || s.season !== 1) && (k !== 'hut' || s.season === 1),
  );
  list.sort((a, b) => Number(required === 'make-' + b) - Number(required === 'make-' + a));
  const content = list
    .map((k) => {
      const plan = plans[k];
      return (
        '<button data-action="make-' +
        k +
        '" ' +
        (!affordable(s, plan.cost) ? 'disabled' : '') +
        '>' +
        token(mark[k]) +
        '<span><b>' +
        plan.title +
        '</b>' +
        (required === 'make-' + k ? '<em>Cilj</em>' : '') +
        '<small>' +
        plan.desc +
        '</small></span>' +
        (s.creative ? '' : info(plan.cost)) +
        '</button>'
      );
    })
    .join('');
  ui.sheet(
    i < 0 ? landscape[s.season] : 'Parcela ' + (i + 1),
    'Gradnja',
    '<div class="switch"><button data-action="structures" aria-pressed="' +
      !decor +
      '">Građevine</button><button data-action="decor" aria-pressed="' +
      decor +
      '">Ukrasi</button></div><div class="rows catalogue">' +
      content +
      '</div>',
    () => {
      plot = -1;
      ui.close();
    },
    'wide',
  );
}
function detail(i: number) {
  const p = board(s)[i]!;
  if (wild(p.kind)) return;
  const spec = plans[p.kind];
  const improvable = !!spec.goods && p.level < 3;
  const production =
    p.kind === 'dairy' && s.stock.milk < 2
      ? 'Čeka mlijeko'
      : p.kind === 'orchard' && s.season !== 2
        ? 'Rod u jesen'
        : p.kind === 'haystack' && s.season === 3
          ? 'U mirovanju'
          : spec.goods
            ? 'Naredni prinos za ' + Math.ceil(p.wait) + ' s'
            : '';
  const body =
    '<p class="lead">' +
    spec.desc +
    '</p>' +
    (production ? '<p class="minor">' + production + '</p>' : '') +
    (improvable
      ? '<button class="upgrade" data-action="upgrade-' +
        i +
        '" ' +
        (!affordable(s, spec.cost) ? 'disabled' : '') +
        '>' +
        icon('star') +
        ' Brži rad ' +
        info(spec.cost) +
        '</button>'
      : '') +
    '<div class="links">' +
    (board(s).includes(null) ? link('move-' + i, 'Premjesti', 'map') : '') +
    (canRemove(s, i) ? link('remove-' + i, 'Ukloni', 'close') : '') +
    '</div>';
  ui.sheet('Parcela ' + (i + 1) + (spec.goods ? ' · Nivo ' + p.level : ''), spec.title, body);
}
function trampa() {
  ui.sheet(
    'Na pazaru',
    'Trampa',
    '<div class="rows catalogue">' +
      trades
        .map((t, i) => {
          const ok = affordable(s, t.cost) && (i !== 5 || s.sheep.length + 2 <= capacity(s));
          return (
            '<button data-action="exchange-' +
            i +
            '" ' +
            (ok ? '' : 'disabled') +
            '>' +
            token(i === 5 ? 'sheep' : (Object.keys(t.get)[0] as Good)) +
            '<span><b>' +
            t.title +
            '</b></span>' +
            info(t.cost) +
            '</button>'
          );
        })
        .join('') +
      '</div><p class="minor">Desno je cijena razmjene. Za još ovaca treba dovoljno mjesta u toru.</p>',
  );
}
function herd() {
  const p = pasture(s);
  ui.sheet(
    'Ovce · ' + count(),
    'Stado',
    '<p class="lead">' +
      (s.season === 3
        ? s.food
          ? 'Ovce su site i na toplom.'
          : find(s, 'barn') < 0
            ? 'Sagradi staju za ovce.'
            : 'Dodirni staju da nahraniš stado.'
        : s.destination >= 0
          ? 'Stado je na ispaši. Pas i planinka vode ga između pašnjaka.'
          : 'Izaberi jedan od dva pašnjaka na karti. Pas i planinka potom vode stado na svježu travu.') +
      '</p><div class="stats"><div><b>' +
      s.stock.milk +
      '</b>Mlijeko</div><div><b>' +
      s.stock.hay +
      '</b>Sijeno</div><div><b>' +
      s.stock.cheese +
      '</b>Sir</div></div>' +
      (p >= 0 && s.season !== 3 ? primary('graze', 'Na pašu', 'leaf') : '') +
      '<div>' +
      link('market', 'Trampa', 'next') +
      '</div>',
  );
}
function stats() {
  return (
    '<div class="stats"><div><b>' +
    s.sheep.length +
    '</b>Ovce</div><div><b>' +
    s.earned +
    '</b>Sir</div><div><b>' +
    s.built +
    '</b>Gradnje</div></div>'
  );
}
function seasonsMenu() {
  ui.sheet(
    'Po volji',
    'Godišnja doba',
    '<div class="rows">' +
      seasons
        .map(
          (label, i) =>
            '<button data-action="go-' +
            i +
            '">' +
            token(weather[i]) +
            '<span><b>' +
            label +
            '</b><small>' +
            landscape[i] +
            '</small></span>' +
            (s.season === i ? icon('check') : icon('next')) +
            '</button>',
        )
        .join('') +
      '</div>',
  );
}
function almanac() {
  if (order) place(null);
  if (s.creative) {
    seasonsMenu();
    return;
  }
  const story = [
    'Na proljeće spremi sijeno u selu i povedi stado na prvu ispašu.',
    'Na katunu podigni kolibu i mljekar. Napravi sir od mlijeka. Sir iz trampe se ne računa.',
    'U selu razmijeni sir za drvo ili kamen. Pripremi staju i zalihe za snijeg.',
    'Dodirni staju i kuću. Potrebne su ti ove zalihe za zimu.',
  ][s.season];
  const list = goals(s)
    .map(
      (g) =>
        '<button data-action="goal-' +
        g.action +
        '" ' +
        (g.done ? 'disabled' : '') +
        '>' +
        icon(g.done ? 'check' : 'flag') +
        '<span>' +
        g.label +
        '</span>' +
        (g.done ? '' : icon('next')) +
        '</button>',
    )
    .join('');
  ui.sheet(
    title(),
    landscape[s.season],
    '<p class="lead">' +
      story +
      '</p>' +
      (s.season === 3
        ? '<div class="winter-cost">' +
          info({ wood: s.heat ? 0 : heatCost(s), hay: s.food ? 0 : feedCost(s) }) +
          '</div>'
        : '') +
      '<div class="rows todo">' +
      list +
      '</div>' +
      (ready(s) ? primary('travel', journey[s.season], 'next') : link('close', 'Nastavi', 'prev')),
  );
}
function actionGoal(a?: string) {
  if (!a) {
    almanac();
    return;
  }
  ui.close();
  if (a.startsWith('make-')) {
    catalog();
    return;
  }
  if (a === 'market') {
    trampa();
    return;
  }
  if (a === 'herd') {
    herd();
    return;
  }
  if (a === 'feed' || a === 'heat') {
    const i = find(s, a === 'feed' ? 'barn' : 'home');
    if (i < 0) catalog();
    else if (!winter(s, i)) ui.notice('Dopuni zalihe na pazaru.');
    return;
  }
  if (a === 'dairy') {
    const n = find(s, 'dairy');
    if (n >= 0) detail(n);
    else catalog();
    return;
  }
  const i = board(s).findIndex((q) => q?.kind === a && !q.wait);
  if (i >= 0) {
    hint = i;
    ui.notice('Dodirni označeno mjesto.');
  } else ui.notice('Sačekaj da se zalihe obnove.');
}

function help() {
  ui.sheet(
    'Katun · 1876',
    'Kako igrati',
    '<div class="tips"><p><b>Stado.</b> Pas sam vodi stado između pašnjaka. Dodirni pašnjak označen ovcom da usmjeriš stado.</p><p><b>Zalihe.</b> Dodirni drvo, kamen ili sijeno na imanju. Zalihe se obnavljaju. Zgrade rade samo u naselju u kom si.</p><p><b>Gradnja.</b> Izaberi građevinu i dodirni slobodno mjesto. Možeš i prvo izabrati parcelu. Dodirni građevinu za brži rad ili premještanje.</p><p><b>Godina.</b> Dodirni godišnje doba za zadatke. Vrijeme za put biraš sam. Imanje u planini čeka te i sljedećeg ljeta.</p><p><b>Tastatura.</b> G otvara gradnju, S prikazuje stado, T otvara trampu, P prikazuje predio, a Esc pauzu.</p></div>' +
      primary('close', 'Razumijem', 'check'),
    () => (ui.running ? ui.pause() : ui.close()),
  );
}
function journal() {
  ui.sheet(
    'Kučka planina',
    'Zapisi sa katuna',
    '<div class="tips"><p><b>Izdig.</b> Ljeti su porodice sa stokom odlazile na planinu. Pred zimu vraćale su se u selo.</p><p><b>Kolibe.</b> Na Kučkoj planini u drugoj polovini XIX vijeka gradile su se i kolibe sa kamenim zidovima i krovom od dasaka.</p><p><b>Planinke.</b> U mljekarima su prerađivale mlijeko, pravile sir, maslo i kajmak.</p></div><p class="minor">Imanje je zamišljeno. Trajanje poslova i vrijednost robe prilagođeni su igri.</p><p class="minor">Izvori · Kapetanović i sar., Graditeljska baština katuna na Kučkoj planini · Parkovi Dinarida · Katunski putevi.</p>' +
      primary('close', 'Nazad', 'prev'),
  );
}
function photo() {
  photograph = !photograph;
  ui.game.classList.toggle('photo', photograph);
  ui.close();
  for (const e of entries) e.dataset.state = '';
  if (photograph) ui.notice('Dodirni predio za povratak.');
}
ui.game.addEventListener(
  'click',
  (e) => {
    if (photograph) {
      e.stopPropagation();
      photo();
    }
  },
  true,
);
ui.pause = () => {
  if (photograph) {
    photo();
    if (!document.hidden && document.hasFocus()) return;
  }
  if (order) {
    place(null);
    if (!document.hidden && document.hasFocus()) return;
  }
  ui.save();
  ui.sheet(
    title(),
    'Pauza',
    ui.settings() +
      primary('close', 'Nastavi') +
      '<div class="links">' +
      link('photo', 'Predio', 'leaf') +
      link('help', 'Uputstvo', 'book') +
      link('home', 'Meni', 'home') +
      '</div>' +
      link('restart', 'Novo imanje', 'restart'),
  );
};
ui.action = (a) => {
  const n = Number(a.split('-').at(-1));
  if (a === 'play') start(saved(false) ?? begin());
  else if (a === 'creative') {
    const farm = saved(true);
    if (farm) start(farm);
    else
      ui.sheet(
        'Katun',
        'Po volji',
        '<p class="lead">Gradi bez troškova i mijenjaj godišnja doba kad poželiš. Ovo imanje čuva se odvojeno.</p>' +
          primary('sandbox', 'Počni', 'leaf'),
      );
  } else if (a === 'sandbox') start(begin(true));
  else if (a === 'pause') ui.pause();
  else if (a === 'restart')
    ui.sheet(
      'Novo imanje',
      'Ispočetka?',
      '<p class="lead">Izgubićeš trenutno imanje. Drugi način igre ima svoj zapis.</p>' +
        primary('reset', 'Počni', 'restart'),
      ui.pause,
    );
  else if (a === 'reset') start(begin(s.creative));
  else if (a === 'photo') photo();
  else if (a === 'home') {
    ui.save();
    ui.home(!!saved(false));
  } else if (a === 'journal') journal();
  else if (a === 'help') help();
  else if (a === 'almanac' || a === 'season') almanac();
  else if (a === 'speed') ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 4 : 1;
  else if (a === 'market') trampa();
  else if (a === 'inventory') inventory();
  else if (a === 'herd') herd();
  else if (a === 'graze') {
    const p = pasture(s);
    ui.close();
    if (p >= 0) usePlot(p);
  } else if (a === 'task') actionGoal(s.creative ? undefined : goals(s).find((g) => !g.done)?.action);
  else if (a.startsWith('goal-')) actionGoal(a.slice(5));
  else if (a === 'travel') travel();
  else if (a.startsWith('go-')) travel(n as Season);
  else if (a === 'build') catalog();
  else if (a === 'decor' || a === 'structures') catalog(plot, a === 'decor');
  else if (a.startsWith('make-')) selectBuild(a.slice(5) as Kind);
  else if (a.startsWith('plot-')) usePlot(n);
  else if (a.startsWith('move-')) {
    const p = board(s)[n];
    if (p && !wild(p.kind)) place({ kind: p.kind, from: n });
  } else if (a.startsWith('remove-'))
    ui.sheet(
      placeName(n),
      'Ukloniti građevinu?',
      '<p class="lead">Dio građe vraća se u zalihe.</p>' + primary('salvage-' + n, 'Ukloni', 'close'),
      () => detail(n),
    );
  else if (a.startsWith('salvage-') && salvage(s, n)) ui.close();
  else if (a.startsWith('upgrade-') && improve(s, n)) ui.close();
  else if (a.startsWith('exchange-') && exchange(s, n)) {
    ui.sound.sample(clips.coin, 0.216, { rate: 0.863 });
    ui.close();
  } else if (a === 'cancel') place(null);
  if (ui.running) {
    handleEvents(true);
    refresh();
    ui.save();
  }
};
ui.key = (e) => {
  if (e.repeat) return;
  if (photograph) {
    photo();
    return;
  }
  if (order) return;
  const a = ({ KeyG: 'build', KeyT: 'market', KeyS: 'herd', KeyP: 'photo' } as Record<string, string>)[
    e.code
  ];
  if (a) ui.action(a);
};
ui.step = (dt) => {
  tick(s, dt);
  handleEvents();
};
ui.paint = (dt) => {
  for (const [label, until] of floaters)
    if (ui.clock >= until) {
      label.remove();
      floaters.delete(label);
    }
  soft -= dt;
  if (soft <= 0 || !dt) {
    refresh();
    soft = 0.1;
  }
  drawVillage(land, s, hint, ui.low);
  if (!curtain.hidden && s.since > 1.7) curtain.hidden = true;
};
ui.save = () => {
  if (!s) return;
  if (!store(slot(s.creative), s) && !quietNotice) {
    quietNotice = true;
    ui.notice('Pregledač ne dozvoljava trajno čuvanje.');
  }
};
if (saved(false)) get('.start').innerHTML = primary('play', 'Nastavi');
ui.start();
