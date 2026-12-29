import soundtrack from '../../assets/music/katun.mp3?inline';
import * as clips from '../../src/game/clips.ts';
import { get, icon, primary, tool, text, link } from '../../shared/stage.ts';
import { MobileStage, button, action } from '../core/shell.ts';
import { t, word, full, record, pulse, purchase, read, write, translatedView } from '../core/platform.ts';
import { Pasture, menu } from '../../v6/src/cover.ts';
import { token, weather } from '../../v6/src/produce.ts';
import {
  supplies,
  board,
  wild,
  wilds,
  build,
  improve,
  plans,
  collect,
  pasture,
  find,
  winter,
  heatCost,
  feedCost,
  type Kind,
  type Season,
} from '../../v6/src/year.ts';
import { sign, Valley, village } from './graphics.ts';
import { workTogether } from './moba.ts';
import * as h from './household.ts';
import * as p from './panels.ts';
import type { Farm } from './household.ts';

const prefix = 'katun:mobile:1:';
const slot = (i: number) => prefix + (i === 3 ? 'creative' : i);
function saved(i: number) {
  const s = read<Farm | null>(slot(i), null);
  return h.valid(s) && s.creative === (i === 3) && s.region === (i === 3 ? 0 : i) ? s : null;
}
const current = () => {
  const id = read<number>(prefix + 'recent', 0);
  return full('valley') && [1, 2].includes(id) ? id : 0;
};
const label = {
  build: t('Gradnja', 'Build'),
  pazar: t('Pazar', 'Market'),
  make: t('Zanati', 'Crafts'),
  flock: t('Stado', 'Flock'),
  family: t('Porodica', 'Family'),
  season: t('Doba', 'Season'),
};
const scene = `<canvas class="world"></canvas><div class="lots" aria-label="${t('Imanje', 'Farm')}"></div>
 <div class="village-top">
 ${button('inventory', supplies.map((k) => `<span title="${p.resource(k)}">${token(k)}<b></b></span>`).join(''), 'larder brass', false, t('Zalihe', 'Stores'))}
 ${button('season', '<strong></strong><span></span>', 'season')}
 <div class="season-tools">${button('speed', '1×', 'tool', false, t('Brzina', 'Speed'))}${tool('pause', t('Pauza', 'Pause'), 'pause')}</div></div>
 <div class="harvests"></div>
 <div class="village-bottom">${button('task', icon('flag') + '<span></span>' + icon('next'), 'mission')}
 <div class="rural">${(['build', 'flock', 'family', 'make', 'pazar', 'season'] as const)
   .map((k, i) =>
     button(
       k,
       [token('house'), token('sheep'), icon('heart'), sign('rug'), sign('coins'), token('sun')][i] +
         '<span>' +
         label[k] +
         '</span>',
       'brass',
     ),
   )
   .join('')}</div>
 <div class="place-order" hidden><div><b></b><small></small></div>${link('cancel', t('Odustani', 'Cancel'), 'close')}</div></div>
 <div class="mailbox">${button('letter', icon('book') + '<i>1</i>', 'brass', false, t('Pismo', 'Letter'))}${button('progress', '', 'brass')}</div>
 <div class="curtain" hidden><b></b><span></span></div>`;
const ui = new MobileStage('katun', menu, scene, soundtrack, Pasture);
const coverMenu = get('#cover nav');
coverMenu.innerHTML = (
  [
    ['routes', 'map', t('Krajevi', 'Regions')],
    ['creative', 'leaf', t('Po volji', 'Creative')],
    ['options', 'settings', t('Opcije', 'Settings')],
  ] as const
)
  .map(([id, s, name]) => button(id, icon(s) + '<span>' + name + '</span>'))
  .join('<i></i>');
const top = get('.village-top'),
  foot = get('.village-bottom'),
  lots = get('.lots'),
  quest = get('.mission'),
  rural = get('.rural'),
  choose = get('.place-order'),
  speed = get('[data-action=speed]'),
  curtain = get('.curtain');
const season = get('[data-action=season]', rural),
  letter = get('[data-action=letter]', ui.game),
  work = get('[data-action=progress]', ui.game);
const pantry = Array.from(top.querySelectorAll<HTMLElement>('.larder b'));
let s: Farm,
  f: Valley,
  glow = -1,
  plot = -1,
  person = 0,
  ram: h.Trait = 0,
  ewe = 0,
  photo = false;
let placing: { kind: Kind; from: number } | null = null;
let lastTime = 0,
  minute = 0;
const group = get('.harvests');
const cells = Array.from({ length: 24 }, (_, i) => {
  const node = document.createElement('button');
  node.dataset.action = 'plot:' + i;
  node.className = 'lot';
  lots.append(node);
  return node;
});
const sound = {
  wood: clips.knock,
  stone: clips.stone,
  hay: clips.straw,
  milk: clips.pour,
  cheese: clips.pluck,
  sheep: clips.flock,
  done: clips.silver,
  fire: clips.ember,
};
function float(i: number, html: string) {
  const pt = f.sites[i] ?? f.sites[s.last];
  const el = document.createElement('strong');
  el.innerHTML = html;
  el.style.left = Math.max(34, Math.min(ui.w - 36, pt.x)) + 'px';
  el.style.top = pt.y + 'px';
  group.append(el);
  setTimeout(() => el.remove(), 1360);
}
function harvest(manual: boolean) {
  for (const e of s.events) {
    const symbol = e.good === 'done' ? icon('check') : token(e.good);
    float(e.i, (e.value ? '+' + e.value : '') + symbol);
    ui.sound.sample(sound[e.good], manual ? 0.3 : 0.15, {
      pan: ((f.sites[e.i]?.x ?? ui.w / 2) / ui.w - 0.5) * 0.8,
      gap: manual ? 0.04 : 0.66,
    });
  }
  s.events.length = 0;
}
function showSeason() {
  text(get('.season strong'), p.year(s));
  text(get('.season span'), p.place(s) + ' · ' + p.weatherName(s));
  season.innerHTML =
    token(weather[(s.season + 1) % 4]) +
    '<span>' +
    (s.creative ? label.season : p.journey[s.season]) +
    '</span>';
}
function labelCells() {
  for (const [i, node] of cells.entries()) {
    const cell = board(s)[i],
      k = cell?.kind;
    const marked = !!placing && !cell;
    const onGrass = k === 'pasture' && s.destination === i;
    const crop = h.field(s, i);
    const highlight =
      glow === i || (s.year === 1876 && !s.creative && !s.since && !s.season && k === 'pasture');
    const prize =
      k && wild(k) && !cell?.wait && !(s.season === 3 && (k === 'grass' || k === 'pasture'))
        ? k === 'pasture'
          ? token('sheep')
          : token(wilds[k].good)
        : cell && !cell.build && s.season === 3 && ((k === 'home' && !s.heat) || (k === 'barn' && !s.food))
          ? token(k === 'home' ? 'fire' : 'hay')
          : crop && crop.age >= 1
            ? sign(h.foods[crop.seed])
            : '';
    const html = marked ? '<span>+</span>' : prize ? '<i>' + prize + '</i>' : '';
    const state = [k, html, highlight, photo, onGrass, !!placing].join('-');
    if (node.dataset.state === state) continue;
    node.disabled = photo || (!!placing && !marked);
    node.dataset.state = state;
    node.dataset.kind = k || 'empty';
    node.setAttribute('aria-label', k ? p.landName(k) : t('Parcela', 'Plot') + ' ' + (i + 1));
    node.className =
      'lot' +
      (marked ? ' build-here' : '') +
      (k ? ' occupied' : '') +
      (highlight ? ' glow' : '') +
      (onGrass ? ' grazing' : '');
    node.innerHTML = html;
  }
}
function refresh() {
  // Several four-character totals can push Pause outside the safe area.
  top.classList.toggle('large-stocks', supplies.some((k) => s.stock[k] >= 1000));
  for (const [i, node] of pantry.entries()) {
    const x = s.stock[supplies[i]];
    text(node, x >= 1000 ? Math.floor(x / 100) / 10 + 'k' : x);
  }
  text(speed, ui.speed + '×');
  const task = p.tasks(s).find((x) => !x.done);
  const doing =
    task &&
    task.action.startsWith('make-') &&
    board(s).some((x) => x?.kind === task.action.slice(5) && x.build);
  text(
    get('span', quest),
    s.creative
      ? t('Slobodno imanje', 'Free build')
      : task
        ? (doing ? t('Gradnja', 'Building') + ' · ' : '') + task.label
        : t('Spremno', 'Ready') + ' · ' + p.journey[s.season],
  );
  season.classList.toggle('next-season', !s.creative && !task);
  letter.hidden = !!placing || s.creative || s.choice >= 0;
  work.hidden = !!placing || !s.work.length;
  if (!work.hidden) {
    const j = s.work[0],
      r = h.recipes[j.recipe],
      key = j.recipe + '.' + Math.ceil(j.left);
    if (key !== work.dataset.key) {
      work.innerHTML = sign(r.key) + Math.ceil(j.left) + 's';
      work.dataset.key = key;
    }
  }
  labelCells();
}
ui.layout = () => {
  const rect = ui.app.getBoundingClientRect(),
    padding = getComputedStyle(top);
  f = new Valley(get<HTMLCanvasElement>('canvas.world'), ui.w, ui.h, s, {
    top: top.getBoundingClientRect().bottom - rect.top,
    bottom: rect.bottom - foot.getBoundingClientRect().top,
    left: parseFloat(padding.paddingLeft),
    right: parseFloat(padding.paddingRight),
  });
  lots.style.setProperty('--u', String(f.scale));
  for (const [i, pt] of f.sites.entries())
    Object.assign(cells[i].style, { left: pt.x + 'px', top: pt.y + 'px' });
};
ui.paint = (dt) => {
  if (!dt || ui.clock - lastTime > 0.12) {
    refresh();
    lastTime = ui.clock;
  }
  village(f, s, glow, ui.low);
  if (s.since > 1.7) curtain.hidden = true;
  if (ui.clock - minute >= 60) {
    minute = ui.clock;
    record('minutes');
  }
};
ui.step = (dt) => {
  const old = s.climate,
    before = s.recipes,
    trips = s.trips;
  h.step(s, dt);
  if (glow >= 0 && board(s)[glow]?.kind === 'pasture' && board(s)[glow]!.wait > 0) glow = -1;
  if (s.trips !== trips) {
    ui.sound.sample(clips.coin, 0.25);
    ui.notice(t('Ukućani se vraćaju sa pazara!', 'Your traveller returned from market!'));
  }
  if (s.climate !== old) showSeason();
  if (s.recipes !== before) {
    ui.sound.sample(clips.silver, 0.21);
    float(s.last, icon('check'));
  }
  harvest(false);
};
ui.save = () => {
  if (s && ui.running) write(slot(s.creative ? 3 : s.region), s);
};
function updateThemes() {
  if (full('valley')) {
    for (const v of [4, 5]) if (!s.unlocked.includes(v)) s.unlocked.push(v);
  } else {
    s.unlocked = s.unlocked.filter((i) => i < 4);
    if (s.theme >= 4) s.theme = 0;
  }
}
function start(i: number, restoringLanguage = false) {
  if (i !== 0 && i !== 3 && !full('valley')) return purchase('valley');
  const old = saved(i);
  s = old ?? h.createFarm(i === 3 ? 0 : i, i === 3);
  if (!s.creative) write(prefix + 'recent', i);
  s.trip ??= null;
  s.trips ??= 0;
  updateThemes();
  if (s.creative) for (const v of [1, 2, 3]) if (!s.unlocked.includes(v)) s.unlocked.push(v);
  person = s.leader;
  ewe = 0;
  ram = 0;
  photo = false;
  ui.game.classList.remove('photo');
  plot = -1;
  glow = !old && !s.creative ? find(s, 'pasture') : -1;
  letter.hidden = s.choice >= 0;
  curtain.hidden = true;
  group.replaceChildren();
  choose.hidden = true;
  quest.hidden = rural.hidden = false;
  placing = null;
  showSeason();
  minute = ui.clock;
  ui.enter();
  ui.save();
  if (!restoringLanguage) record(old ? 'again' : 'play');
}
function setOrder(order: typeof placing) {
  placing = order;
  glow = -1;
  plot = -1;
  if (order) {
    text(get('b', choose), p.landName(order.kind) + ' · ' + t('Dodirni +', 'Tap +'));
    const charge = order.from < 0 && !s.creative;
    text(get('small', choose), charge ? p.tradeGoods(plans[order.kind].cost) : '');
  }
  choose.hidden = !order;
  rural.hidden = quest.hidden = !!order;
  ui.close();
  refresh();
}
function order(kind: Kind) {
  if (!h.affordable(s, plans[kind].cost)) return;
  if (!board(s).includes(null))
    return ui.notice(
      t('Oslobodi parcelu premještanjem ili uklanjanjem.', 'Free a plot by removing a building.'),
    );
  if (plot >= 0 && !board(s)[plot]) {
    if (build(s, kind, plot)) done();
  } else setOrder({ kind, from: -1 });
}
function done() {
  ui.sound.sample(clips.knock, 0.28);
  setOrder(null);
  pulse('firm');
}
function graze() {
  const current = pasture(s);
  if (current < 0 || s.season === 3) return ui.notice(t('Pašnjak se odmara.', 'Pastures are resting.'));
  collect(s, current);
  glow = current;
  ui.close();
  ui.notice(t('Stado ide na pašnjak. Sačekaj mlijeko.', 'Flock sent to pasture. Wait for milk.'));
  ui.sound.sample(clips.flock, 0.26);
}
function use(i: number) {
  const a = board(s)[i];
  if (placing) {
    if (placing.from >= 0 ? h.move(s, placing.from, i) : build(s, placing.kind, i)) done();
    return;
  }
  glow = -1;
  if (!a) {
    plot = i;
    return panel('buildtab');
  }
  if (a.build) return ui.notice(p.landName(a.kind) + ' · ' + Math.ceil(a.build) + 's');
  if (wild(a.kind)) {
    if (!collect(s, i))
      return ui.notice(
        s.season === 3 && ['pasture', 'grass'].includes(a.kind)
          ? t('Do proljeća.', 'Wait for spring.')
          : p.landName(a.kind) + ' · ' + Math.ceil(a.wait) + 's',
      );
    if (a.kind === 'pasture') {
      glow = i;
      ui.sound.sample(clips.flock, 0.25);
    }
    return;
  }
  if (s.season === 3 && ((a.kind === 'home' && !s.heat) || (a.kind === 'barn' && !s.food))) {
    if (!winter(s, i)) {
      if (a.kind === 'barn' && s.stock.hay < feedCost(s)) return panel('pazar', 1);
      ui.notice(
        a.kind === 'home' ? t('Drva', 'Wood') + ' · ' + heatCost(s) : t('Sijeno', 'Hay') + ' · ' + feedCost(s),
      );
    } else pulse('firm');
    return;
  }
  plot = i;
  panel('inspect');
}

function task(key: string) {
  ui.close();
  plot = -1;
  if (s.creative || key === 'season') return panel('season');
  if (key === 'herd') return graze();
  if (key === 'market') return panel('pazar', 1);
  if (key.startsWith('make-')) {
    const k = key.slice(5) as Kind;
    if (board(s).some((x) => x?.kind === k && x.build))
      return ui.notice(t('Majstori već rade.', 'Construction in progress.'));
    if (h.affordable(s, plans[k].cost)) return order(k);
    key = s.stock.wood < (plans[k].cost.wood ?? 0) ? 'forest' : 'stone';
  }
  if (key === 'dairy') return s.stock.milk < 2 ? graze() : panel('make');
  const k = key === 'feed' ? 'barn' : key === 'heat' ? 'home' : key;
  const i = board(s).findIndex((x) => x?.kind === k && !x.wait);
  const target = i < 0 ? find(s, k as Kind) : i;
  if (target < 0) return panel('buildtab');
  glow = target;
  ui.notice(t('Dodirni oznaku', 'Tap the marker') + ' · ' + p.landName(board(s)[target]!.kind));
}
function travel(n?: Season) {
  const yr = s.year,
    lambs = s.lambs,
    generation = s.house;
  if (!h.nextSeason(s, n)) return panel('season');
  s.events = [];
  plot = -1;
  glow = -1;
  group.replaceChildren();
  setOrder(null);
  showSeason();
  ui.resize();
  ui.save();
  ui.sound.sample(clips.cloth, 0.22);
  ui.sound.sample(clips.flock, 0.19, { wait: 0.22 });
  record('win');
  pulse('win');
  if (s.year > yr) {
    const title =
      generation !== s.house
        ? t('Novo koljeno', 'A new generation')
        : t('Stiglo je proljeće', 'Spring returns');
    ui.sheet(
      p.year(s),
      title,
      p.tiles([
        [t('Porodica', 'Family'), s.kin.length],
        [t('Jaganjci', 'Lambs'), s.lambs - lambs],
        [t('Ugled', 'Renown'), s.reputation],
      ]) +
        p.lead(h.chief(s).name + ' · ' + t('Koljeno', 'Generation') + ' ' + s.house) +
        primary('close', t('Dalje', 'Continue')) +
        link('family:1', t('Ljetopis', 'Album'), 'book'),
      undefined,
      'fold',
    );
    ui.sound.flourish();
  } else {
    text(get('b', curtain), p.place(s));
    text(get('span', curtain), p.year(s));
    curtain.hidden = false;
  }
}
function photograph() {
  photo = !photo;
  ui.game.classList.toggle('photo', photo);
  ui.close();
  if (photo) ui.notice(t('Dodirni za povratak.', 'Tap to return.'));
  refresh();
}
ui.game.addEventListener(
  'click',
  (e) => {
    if (photo) {
      e.stopPropagation();
      photograph();
    }
  },
  true,
);
function options() {
  ui.sheet(
    ui.running ? p.year(s) : 'Katun · 1876',
    ui.running ? t('Predah', 'Pause') : t('Opcije', 'Settings'),
    ui.settings() +
      (ui.running ? primary('close', t('Nastavi', 'Resume')) : '') +
      `<div class="links">${action('help', t('Vodič', 'Guide'), 'book')}${ui.running ? action('photo', t('Predio', 'View'), 'leaf') + action('home', t('Sačuvaj i izađi', 'Save and exit'), 'home') : ''}</div>`,
    undefined,
    'fold',
  );
}
ui.pause = () => {
  if (photo) photograph();
  if (placing) setOrder(null);
  ui.save();
  options();
};
ui.settingsChanged = options;
ui.activeSave = () => String(s.creative ? 3 : s.region);
ui.entitlementChanged = () => {
  if (ui.running) {
    if (s.region > 0 && !full('valley')) {
      ui.save();
      ui.home(!!saved(0));
      panel('routes');
    } else {
      updateThemes();
      if (ui.dialog.open && ui.dialog.querySelector('[data-action="family:2"].on')) panel('family', 2, true);
    }
  } else {
    ui.playLabel(!!saved(current()));
    if (ui.dialog.open && ui.dialog.querySelector('[data-action="region:0"]')) panel('routes');
  }
};

function panel(id: string, n = 0, keep = false) {
  const where = ui.running ? p.place(s) + ' · ' + s.year : 'Katun · 1876';
  const scrollArea = id === 'pazar' ? '.market-list' : '.sheet';
  const old = keep ? ui.dialog.querySelector(scrollArea)?.scrollTop : 0;
  function sheet(name: string, body: string, back?: () => void) {
    ui.sheet(where, name, body, back, id === 'pazar' ? 'fold market' : 'fold');
    get(scrollArea, ui.dialog).scrollTop = old ?? 0;
  }
  switch (id) {
    case 'routes':
      sheet(t('Krajevi', 'Regions'), p.routes([saved(0), saved(1), saved(2)]));
      break;
    case 'help':
      sheet(t('Kako igrati', 'Field guide'), p.help(), options);
      break;
    case 'inventory':
      sheet(t('Zalihe', 'Stores'), p.inventory(s));
      break;
    case 'family':
      sheet(label.family, p.family(s, n));
      break;
    case 'person':
      person = n;
      sheet(t('Ukućani', 'Household'), p.relative(s, n), () => panel('family'));
      break;
    case 'flock':
      sheet(label.flock, p.animals(s, ewe, ram));
      break;
    case 'pazar':
      // Opening the market stops the simulation and its periodic save.
      // Keep any produce collected since the last tick if the app is closed.
      if (!ui.dialog.open) ui.save();
      sheet(label.pazar, p.tradePanel(s, n));
      break;
    case 'make':
      sheet(t('Radionica', 'Workshop'), p.workshop(s));
      break;
    case 'season':
      sheet(p.year(s), p.calendar(s));
      break;
    case 'buildtab':
      sheet(label.build, p.plansPanel(s, n));
      break;
    case 'inspect':
      sheet(p.landName(board(s)[plot]!.kind), p.inspect(s, plot));
      break;
    case 'letter':
      sheet(word(h.letters[h.letterId(s)].name), p.letter(s));
      break;
    case 'feasts':
      sheet(t('Zimsko ognjište', 'Winter hearth'), p.hearth(s), () => panel('season'));
      break;
    case 'remove':
      sheet(
        t('Ukloni?', 'Remove?'),
        p.lead(
          p.landName(board(s)[plot]!.kind) +
            ' · ' +
            t('Dio materijala vraća se u zalihe.', 'Some materials return to storage.'),
        ) + action('salvage', t('Ukloni', 'Remove'), 'check'),
        () => panel('inspect'),
      );
      break;
    case 'handover': {
      const who = h.eligible(s);
      if (!who) break;
      sheet(
        t('Predaja imanja', 'Succession'),
        p.lead(h.chief(s).name + ' → ' + who.name) +
          p.note(
            t(
              'Sljedeće koljeno preuzima kuću, stado i sjećanja.',
              'The next generation inherits the house, flock and album.',
            ),
          ) +
          action('confirm', t('Predaj imanje', 'Pass on the farm'), 'check'),
        () => panel('family'),
      );
      break;
    }
  }
}
function pursue() {
  const key = h.milestones[s.goal]?.act;
  if (!key) return;
  if (key === 'herd') graze();
  else if (key === 'field') {
    plot = -1;
    panel('buildtab', 1);
  } else panel(key);
}
function act(id: string, arg: string) {
  const n = Number(arg) || 0;
  switch (id) {
    case 'options':
      options();
      return;
    case 'play':
      start(current());
      return;
    case 'creative':
      start(3);
      return;
    case 'region':
      start(n);
      return;
    case 'unlock':
      purchase('valley');
      return;
    case 'pause':
      ui.pause();
      return;
    case 'home':
      ui.save();
      ui.home(!!saved(current()));
      return;
    case 'photo':
      photograph();
      return;
    case 'speed':
      ui.speed = ui.speed === 4 ? 1 : ui.speed * 2;
      return;
    case 'cancel':
      setOrder(null);
      return;
    case 'task':
      task(arg || p.tasks(s).find((x) => !x.done)?.action || 'season');
      return;
    case 'build':
      if (!arg) {
        plot = -1;
        panel('buildtab');
      } else order(arg as Kind);
      break;
    case 'plot':
      use(n);
      break;
    case 'move':
      setOrder({ kind: board(s)[plot]!.kind as Kind, from: plot });
      break;
    case 'salvage':
      if (h.remove(s, plot)) done();
      break;
    case 'improve':
      if (improve(s, plot)) done();
      break;
    case 'plant':
      if (h.plant(s, plot, n as h.Trait)) {
        ui.close();
        ui.sound.sample(clips.straw, 0.24);
      }
      break;
    case 'tend':
      if (h.tend(s, plot)) {
        ui.close();
        ui.sound.sample(clips.water, 0.3);
      }
      break;
    case 'travel':
      travel(s.creative ? (n as Season) : undefined);
      break;
    case 'herd':
      graze();
      break;
    case 'ewe':
      ewe = (ewe + n + s.sheep.length) % s.sheep.length;
      panel('flock', 0, true);
      return;
    case 'ram':
      ram = n as h.Trait;
      panel('flock', 0, true);
      return;
    case 'mate':
      if (h.mate(s, ewe, ram)) panel('flock', 0, true);
      break;
    case 'shear':
      if (h.shear(s)) {
        ui.sound.sample(clips.flock, 0.34);
        panel('flock', 0, true);
      }
      break;
    case 'moba':
      if (workTogether(s, n)) {
        ui.sound.flourish();
        pulse('win');
      }
      panel('family', 0, true);
      break;
    case 'job':
      if (h.setJob(s, person, n as h.Work)) panel('person', person, true);
      break;
    case 'heir':
      if (h.chooseHeir(s, person)) panel('person', person);
      break;
    case 'confirm':
      if (h.handOver(s)) {
        panel('family', 1);
        ui.sound.flourish();
      }
      break;
    case 'theme':
      if (h.decorate(s, n)) {
        panel('family', 2, true);
        ui.paint(0);
      }
      break;
    case 'pursue':
      pursue();
      break;
    case 'claim':
      if (h.claim(s)) {
        ui.sound.flourish();
        pulse('win');
        panel('family', 1);
        if (s.goal === h.milestones.length) record('finish');
      }
      break;
    case 'undo':
      if (h.undo(s, n)) panel('make', 0, true);
      break;
    case 'craft':
      if (h.make(s, n)) {
        ui.sound.sample(clips.knock, 0.2);
        panel('make', 0, true);
      }
      break;
    case 'exchange':
    case 'sell':
    case 'deliver': {
      const index = ['deliver', 'exchange', 'sell'].indexOf(id);
      if ([h.deliver, h.trade, h.sell][index](s, n)) {
        ui.sound.sample(clips.coin, 0.25);
        panel('pazar', index, true);
      }
      break;
    }
    case 'trip':
      if (h.depart(s, n)) panel('pazar', 3);
      break;
    case 'answer':
      if (h.answer(s, !!n)) {
        ui.sound.sample(clips.silver, 0.18);
        panel('letter');
      }
      break;
    case 'feast':
      if (h.gather(s, n)) {
        ui.sound.flourish();
        panel('season');
      }
      break;
    case 'progress':
      panel('make');
      return;
    default:
      panel(id, n);
      return;
  }
  if (ui.running) {
    harvest(true);
    refresh();
    ui.save();
  }
}
ui.action = (a) => {
  const [key, arg = ''] = a.split(':');
  act(key, arg);
};
ui.playLabel(!!saved(current()));
ui.start();
if (translatedView === 'settings') options();
if (/^[0-3]$/.test(translatedView)) {
  const region = Number(translatedView);
  if (saved(region) && (region === 0 || region === 3 || full('valley'))) {
    start(region, true);
    ui.pause();
  }
}
