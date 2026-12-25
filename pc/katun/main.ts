import { keepCover } from '../core/cover.ts';
import { logical } from '../core/keys.ts';
import '../core/entry.ts';
import {
  button,
  pic,
  t,
  el,
  icon,
  modal,
  pauseMenu,
  closeDesk,
  openDesk,
  read,
  write,
  setup,
  earn,
  notify,
  quit,
  wishlist,
  reduced,
  english,
  clean,
} from '../core/desk.ts';
import { titles, frame } from '../core/frontpage.ts';
import { paper } from '../../src/art/cover.ts';
import { Music } from '../../src/game/music.ts';
import * as clips from '../../src/game/clips.ts';
import { Pasture } from '../../v6/src/cover.ts';
import lady from '../../v6/src/planinka.svg?raw';
import brand from '../../v6/src/title.svg?raw';
import music from '../../assets/music/katun.mp3?inline';
import { word, switchLanguage } from '../../mobile/core/platform.ts';
import {
  board,
  capacity,
  collect,
  find,
  improve,
  wild,
  plans,
  plotList,
  type Kind,
  type Season,
  type Point,
} from '../../v6/src/year.ts';
import { place as town, tasks, year, landName } from '../../mobile/katun/panels.ts';
import * as home from '../../mobile/katun/household.ts';
import { HomesteadView } from './view.ts';
import { sketches } from './icons.ts';
import * as pages from './panel.ts';
import * as book from './books.ts';
import { visit, gift, succeed, marry } from './family.ts';
import { goods, contract, recruit, deal, provision, improveRoad } from './market.ts';
import {
  type Estate,
  safe,
  canLeave,
  place,
  clear,
  simulate,
  start,
  badges,
  travel,
  openWinter,
  danger,
  protect,
} from './estate.ts';

const app = el('#app');
paper();
app.innerHTML = `<section id="cover">${frame(lady)}</section><div id="k-home"></div><section id="k-game" hidden></section><div class="grain"></div>`;
const cover = el('#cover'),
  front = el('#k-home'),
  world = el('#k-game');
const poster = keepCover(cover, new Pasture(cover));
const song = new Music(true, music);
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
const keyFor = (id: number) => 'katun.pc.2.' + id;
const recent = () => (__DEMO__ ? 0 : read<number>('katun.recent', 0));
const saved = (id: number) => {
  const s = read<Estate | null>(keyFor(id), null);
  return safe(s) && s.creative === (id === 3) && s.region === (id === 3 ? 0 : id) ? s : null;
};
document.documentElement.lang = english ? 'en' : 'cnr-Latn';
let s: Estate,
  view: HomesteadView | null = null;
let profile = recent(),
  side: pages.Side = 'tasks',
  item = -1,
  ledger: book.Book = 'pantry',
  page = 0,
  ewe = 0,
  ram: home.Trait = 0;
let stop = false,
  rate = 1,
  hide = false,
  stamp = performance.now(),
  angle = 0,
  lastSaved = 0,
  lastDraw = 0;
let content = '',
  weather = '',
  foot = '',
  prevEvents = '',
  lastFrame = 0;
function save() {
  if (!view) return;
  write(keyFor(profile), s);
  lastSaved = s.time;
}
function title() {
  save();
  view = null;
  closeDesk();
  world.replaceChildren();
  world.hidden = true;
  cover.hidden = front.hidden = false;
  app.dataset.page = 'home';
  poster.resize(innerWidth, innerHeight);
  poster.paint(angle);
  const data = saved(profile);
  front.innerHTML = titles({
    brand: 'Katun 1876',
    logo: brand,
    demo: t('Prvo ljeto', 'First Summer'),
    cta:
      data && !data.finished
        ? t('Nastavi', 'Continue')
        : __DEMO__
          ? t('Igraj demo', 'Play demo')
          : t('Novo imanje', 'Start farm'),
    subtitle: data && !data.finished ? town(data) + ' · ' + year(data) : undefined,
    menu: __DEMO__
      ? ''
      : button('regions', pic('map', t('Imanja', 'Farms')), 'p-text') +
        button('slot:3', pic('leaf', t('Po volji', 'Creative')), 'p-text'),
  });
  song.set('menu');
}
function farms() {
  if (__DEMO__) return;
  modal(
    t('Moja imanja', 'My farms'),
    `<div class="k-estates">${[...home.regions.map((x) => x.name), t('Po volji', 'Creative')]
      .map((v, i) => {
        const old = saved(i);
        const info = old
          ? year(old) + ' · ' + old.sheep.length + ' ' + t('ovaca', 'sheep')
          : i === 3
            ? t('Gradi bez troškova.', 'Build without costs.')
            : word(home.regions[i].info);
        return `<div class="k-bookrow"><span><h3>${v}</h3><small>${info}</small></span>${old ? pages.tiny('ask:' + i, icon('restart'), false, false, t('Počni iznova', 'Start over')) : ''}${button('slot:' + i, pic('play', old ? t('Nastavi', 'Continue') : t('Počni', 'Start')), profile === i ? 'primary' : '')}</div>`;
      })
      .join('')}</div>`,
  );
}
function reset(i: number) {
  modal(
    t('Počni iznova?', 'Start over?'),
    `<p>${t('Staro imanje će biti zamijenjeno.', 'This will replace the current farm in this valley.')}</p><div class="p-strip">${button('closeDesk', t('Odustani', 'Cancel'))}${button('new:' + i, t('Novo imanje', 'Start over'), 'primary')}</div>`,
    true,
  );
}
function open(id: number, fresh = false) {
  if (!Number.isInteger(id) || id < 0 || id > 3 || (__DEMO__ && id !== 0)) return;
  const restore = !fresh ? saved(id) : null;
  s = restore && !restore.finished ? restore : start(id === 3 ? 0 : id, id === 3);
  profile = id;
  write('katun.recent', id);
  cover.hidden = front.hidden = true;
  world.hidden = false;
  front.replaceChildren();
  app.dataset.page = 'farm';
  closeDesk();
  stop = false;
  rate = 1;
  hide = false;
  ewe = ram = 0;
  prevEvents = '';
  stamp = performance.now();
  paintFarm();
  save();
  song.set('run');
}
function paintFarm() {
  side = 'tasks';
  item = -1;
  content = weather = foot = '';
  lastDraw = -1;
  world.className = '';
  world.innerHTML = pages.screen(s);
  view = new HomesteadView(el('.k-view', world), s, { pick, empty: () => setSide('build'), drop, cancel });
  refresh();
  save();
}
function harvest() {
  for (const e of s.events) {
    view!.float(e);
    song.sample(sound[e.good], 0.26, { gap: 0.24 });
  }
  if (s.events.some((e) => e.good === 'done')) view!.resize();
  s.events.length = 0;
}
function gain(ok: boolean, sample = clips.silver) {
  if (!ok) return false;
  song.sample(sample, 0.23, { gap: 0.18 });
  harvest();
  refresh();
  save();
  return true;
}
function refresh() {
  if (!view) return;
  const body = el('.k-contents'),
    bar = el('.k-sky'),
    end = el('.k-footer');
  const vals = pages.resources(s);
  for (const [i, out] of world.querySelectorAll('[data-stock]').entries())
    if (out.textContent !== String(vals[i])) out.textContent = String(vals[i]);
  el('.k-stock small').textContent = '/' + capacity(s);
  const placement = view.placing;
  const html = placement
    ? pages.placement(s, placement.k, placement.from)
    : side === 'build'
      ? pages.catalogue(s)
      : side === 'craft'
        ? pages.craft(s)
        : side === 'inspect'
          ? pages.inspect(s, item)
          : pages.tasksPage(s);
  if (html !== content) {
    const top = body.scrollTop;
    body.innerHTML = content = html;
    sketches(body);
    body.scrollTop = top;
  }
  const sky = pages.sky(s);
  if (sky !== weather) bar.innerHTML = weather = sky;
  if (danger(s)) el('#k-storm').textContent = Math.ceil(s.threat!.left) + 's';
  const bottom = pages.footer(s);
  if (foot !== bottom) {
    end.innerHTML = foot = bottom;
    const estate = el('.k-dock [data-pc="tasks"]', world);
    const cue = pages.travelCue(s);
    estate.classList.toggle('can-travel', !!cue);
    if (cue) estate.setAttribute('aria-description', cue);
    else estate.removeAttribute('aria-description');
  }
  const tab = placement ? 'build' : side === 'inspect' ? 'tasks' : side;
  for (const b of world.querySelectorAll<HTMLElement>('.k-dock button'))
    b.classList.toggle('chosen', b.dataset.pc === tab);
  for (const b of world.querySelectorAll<HTMLElement>('.k-speeds button'))
    b.classList.toggle('chosen', b.dataset.pc === (stop ? 'clock' : 'pace:' + rate));
  const checks = String([
    s.activities > 0,
    s.tour,
    s.house,
    s.built,
    s.deliveries,
    s.weddings,
    s.protected,
    s.earned > 0,
    s.friendship,
  ]);
  if (checks !== prevEvents) {
    prevEvents = checks;
    for (const name of badges(s)) earn(name);
  }
  lastDraw = s.time;
}
function setSide(id: pages.Side, index = -1) {
  if (!view) return;
  view.order(null);
  view.select = item = index;
  side = id;
  el('.k-contents').scrollTop = 0;
  refresh();
}
function cancel() {
  if (!view) return;
  if (hide) {
    hideInterface();
    return;
  }
  if (view.placing || side !== 'tasks') setSide(view.placing ? 'build' : 'tasks');
  else pause();
}
function plan(k: Kind, from = -1) {
  if (
    !plotList.includes(k) ||
    (from >= 0 && board(s)[from]?.build) ||
    (from < 0 && !home.affordable(s, plans[k].cost))
  )
    return;
  closeDesk();
  view!.order({ k, from });
  refresh();
}
function drop(k: Kind, p: Point, from: number) {
  if (place(s, k, p, from)) {
    view!.order(null);
    view!.resize();
    setSide('tasks');
    gain(true, clips.board);
  } else notify(t('Izaberi čistinu dalje od zgrada i puta.', 'Choose a clearing away from occupied ground.'));
}
function pick(i: number) {
  const cell = board(s)[i];
  if (!cell) return;
  if (wild(cell.kind)) {
    if (collect(s, i)) {
      if (cell.kind === 'pasture') {
        song.sample(clips.flock, 0.27, { gap: 0.8 });
        notify(t('Stado je na putu.', 'The flock is on its way.'));
      }
      setSide('tasks', i);
      harvest();
      refresh();
      save();
    } else setSide('inspect', i);
    return;
  }
  setSide('inspect', i);
}
function goal(index: number) {
  const g = tasks(s)[index];
  if (!g) return;
  const action = g.action;
  if (action.startsWith('make-')) {
    const k = action.slice(5) as Kind;
    const existing = board(s).findIndex((p) => p?.kind === k);
    if (existing >= 0) {
      view!.locate(existing);
      setSide('inspect', existing);
      return;
    }
    if (home.affordable(s, plans[k].cost)) plan(k);
    else {
      setSide('build');
      notify(
        t(
          'Prikupi drvo i kamen klikom na šumu ili krš.',
          'Click forests and rocks to gather wood and stone.',
        ),
      );
    }
  } else if (action === 'market') openBook('market');
  else if (action === 'heat' || action === 'feed') {
    if (!gain(openWinter(s, action), action === 'heat' ? clips.ember : clips.flock)) {
      const target = find(s, action === 'heat' ? 'home' : 'barn');
      if (target >= 0) {
        view!.locate(target);
        setSide('inspect', target);
      }
    }
  } else {
    const kind = action === 'herd' || action === 'dairy' ? 'pasture' : action;
    const id = board(s).findIndex((p) => p?.kind === kind && !p.wait);
    if (id >= 0) {
      view!.locate(id);
      pick(id);
    } else notify(t('Pričekaj obnovu zaliha.', 'Let this resource recover.'));
  }
}
function next(season?: Season) {
  if (!canLeave(s)) return;
  const was = s.achieved;
  if (!travel(s, season)) return;
  save();
  song.sample(clips.bell, 0.38);
  if (s.finished) {
    modal(
      t('Prvo ljeto je završeno', 'First Summer complete'),
      `<div class="k-won">${icon('seal')}
      <p>${t('Tri poglavlja su iza tebe. Stado ima dovoljno sijena za zimu. Nastavi porodičnu priču u tri kraja u punoj igri.', 'Three chapters complete. The flock has enough hay for winter. The full game continues the family story across three regions.')}</p>
      <div class="p-strip">${wishlist()}${button('home', t('Meni', 'Menu'), 'primary')}${button('new:0', t('Ponovo', 'Replay'))}</div></div>`,
      true,
      () =>
        queueMicrotask(() => {
          if (view && s.finished) title();
        }),
    );
    return;
  }
  hide = false;
  paintFarm();
  const overlay = document.createElement('div');
  overlay.className = 'k-changing';
  overlay.innerHTML = pages.seasonMessage(s);
  world.append(overlay);
  window.setTimeout(() => overlay.remove(), 1950);
  if (!was && s.achieved)
    modal(
      t('Nasljeđe kraja', 'A regional legacy'),
      `<p>${clean(town(s))} · ${t('Ostvareni su svi ciljevi. Imanje ostaje tvoje kroz naredna pokoljenja.', 'You reached every goal. Your family can keep farming for generations.')}</p>${button('closeDesk', t('Nastavi', 'Continue'), 'primary')}`,
      true,
    );
}
function openBook(name: book.Book, n = 0, keep = false) {
  if (!view) return;
  const quotes = keep ? (document.querySelector('.k-quotes')?.scrollTop ?? 0) : 0;
  ledger = name;
  page = n;
  const scroll = keep ? (document.querySelector('.p-inside')?.scrollTop ?? 0) : 0;
  const body =
    ledger === 'market'
      ? book.market(s, page)
      : ledger === 'family'
        ? book.family(s, page)
        : ledger === 'flock'
          ? book.flock(s, ewe, ram)
          : ledger === 'journal'
            ? book.journal(s, page)
            : ledger === 'pantry'
              ? pages.pantry(s)
              : book[ledger](s);
  modal(
    book.heading[name],
    `<div class="k-book">${body}</div>`,
    ['weather', 'letter', 'theme'].includes(name),
    () => {
      stamp = performance.now();
      refresh();
    },
  );
  el('.p-inside').scrollTop = scroll;
  const list = document.querySelector('.k-quotes');
  if (list) list.scrollTop = quotes;
}
function redo(ok: boolean, audio = clips.silver) {
  if (gain(ok, audio)) openBook(ledger, page, true);
}
function help() {
  modal(t('Vodič kroz katun', 'Mountain farm guide'), book.help());
}
function pause() {
  if (!view || openDesk()) return;
  save();
  pauseMenu(
    t('Predah', 'Paused'),
    `<div class="k-pause"><p>${town(s)} · ${year(s)}</p>
   ${button('closeDesk', pic('play', t('Nastavi', 'Resume')), 'primary')}
   ${button('settings', pic('sound', t('Podešavanja', 'Settings')))}
   ${button('help', pic('book', t('Vodič', 'Guide')))}
   ${button('home', pic('home', t('Sačuvaj i izađi', 'Save and return to menu')))}${quit()}</div>`,
    () => {
      stamp = performance.now();
    },
  );
}
function hideInterface() {
  hide = !hide;
  world.classList.toggle('quiet', hide);
  view!.hide(hide);
}
function command(cmd: string) {
  const [id, arg, b] = cmd.split(':'),
    n = Number(arg),
    j = Number(b);
  switch (id) {
    case 'begin':
      open(__DEMO__ ? 0 : profile);
      return;
    case 'regions':
      farms();
      return;
    case 'slot':
      open(n);
      return;
    case 'ask':
      reset(n);
      return;
    case 'new':
      open(n, true);
      return;
    case 'home':
      title();
      return;
    case 'help':
      help();
      return;
  }
  if (!view || s.finished) return;
  switch (id) {
    case 'pause':
      pause();
      break;
    case 'clock':
      stop = !stop;
      refresh();
      break;
    case 'pace':
      rate = n;
      stop = false;
      refresh();
      break;
    case 'hide':
      hideInterface();
      break;
    case 'fit':
      view.zoom(0);
      break;
    case 'in':
      view.zoom(1.24);
      break;
    case 'out':
      view.zoom(1 / 1.24);
      break;
    case 'tasks':
    case 'craft':
    case 'build':
      setSide(id);
      break;
    case 'market':
    case 'flock':
    case 'family':
    case 'weather':
    case 'letter':
    case 'journal':
    case 'pantry':
    case 'theme':
      openBook(id);
      break;
    case 'goal':
      goal(n);
      break;
    case 'next':
      next();
      break;
    case 'season':
      if (s.creative) next(n as Season);
      break;
    case 'plan':
      plan(arg as Kind);
      break;
    case 'suggest':
      if (view.placing) {
        const { k, from } = view.placing,
          p = view.nearest(k, from);
        if (p) drop(k, p, from);
        else notify(t('Nema slobodnog mjesta.', 'No free space.'));
      }
      break;
    case 'cancel':
      cancel();
      break;
    case 'work':
      pick(n);
      break;
    case 'improve':
      gain(improve(s, item), clips.knock);
      break;
    case 'plant':
      gain(home.plant(s, item, n as home.Trait), clips.straw);
      break;
    case 'tend':
      gain(home.tend(s, item), clips.water);
      break;
    case 'feed':
    case 'heat':
      gain(openWinter(s, id), id === 'feed' ? clips.flock : clips.ember);
      break;
    case 'move':
      if (item >= 0 && side === 'inspect' && board(s)[item]) plan(board(s)[item]!.kind as Kind, item);
      break;
    case 'remove':
      modal(
        t('Ukloni objekat?', 'Dismantle structure?'),
        `<p>${landName(board(s)[item]!.kind)}</p><div class="p-strip">${button('closeDesk', t('Odustani', 'Cancel'))}${button('confirm', t('Ukloni', 'Remove'), 'primary')}</div>`,
        true,
      );
      break;
    case 'confirm':
      closeDesk();
      if (clear(s, item)) {
        view.resize();
        setSide('tasks');
        gain(true, clips.knock);
      }
      break;
    case 'make':
      gain(home.make(s, n), clips.cloth);
      break;
    case 'undo':
      gain(home.undo(s, n));
      break;
    case 'tab':
      openBook(ledger, n);
      break;
    case 'trade':
      redo(home.trade(s, n), clips.coin);
      break;
    case 'depart':
      redo(home.depart(s, n), clips.flock);
      break;
    case 'deliver':
      redo(contract(s, n), clips.coin);
      break;
    case 'buy':
    case 'sell':
      redo(deal(s, page - 1, goods[n], id === 'buy'), clips.coin);
      break;
    case 'route':
      redo(improveRoad(s, n), clips.knock);
      break;
    case 'job':
      redo(home.setJob(s, n, j as home.Work));
      break;
    case 'heir':
      redo(home.chooseHeir(s, n));
      break;
    case 'wedding':
      redo(marry(s, n), clips.bell);
      break;
    case 'gift':
      redo(gift(s, n));
      break;
    case 'visit':
      redo(visit(s, n));
      break;
    case 'settle':
      redo(recruit(s));
      break;
    case 'provision':
      redo(provision(s));
      break;
    case 'succession':
      modal(
        t('Predaj imanje?', 'Hand over the farm?'),
        `<div class="p-strip">${button('family', t('Nazad', 'Back'))}${button('pass', t('Potvrdi', 'Confirm'), 'primary')}</div>`,
        true,
      );
      break;
    case 'pass':
      redo(succeed(s), clips.bell);
      break;
    case 'shear':
      redo(home.shear(s), clips.cloth);
      break;
    case 'mate':
      redo(home.mate(s, ewe, ram), clips.flock);
      break;
    case 'ram':
      ram = n as home.Trait;
      openBook('flock', 0, true);
      break;
    case 'ewe':
      ewe = n;
      openBook('flock', 0, true);
      break;
    case 'bunker':
      if (danger(s)) plan(danger(s)!.protection);
      break;
    case 'protect':
    case 'endure':
      if (gain(protect(s, id === 'protect'), clips.wind)) closeDesk();
      break;
    case 'answer':
      if (gain(home.answer(s, n === 1))) closeDesk();
      break;
    case 'claim':
      redo(home.claim(s));
      break;
    case 'gather':
      redo(home.gather(s, n));
      break;
    case 'colour':
      if (gain(home.decorate(s, n))) closeDesk();
      break;
  }
}
setup(song, {
  suspend: save,
  command,
  help,
  language: () => {
    save();
    if (view) sessionStorage.setItem('farm-load', '1');
    switchLanguage();
  },
});
window.addEventListener('keydown', (e) => {
  if (openDesk() || e.altKey || e.metaKey || e.ctrlKey) return;
  if (!view) {
    if (e.code === 'Enter' && !(e.target as Element).closest('button')) command('begin');
    if (e.code === 'Escape' && window.highlands)
      modal(t('Izađi iz igre?', 'Quit game?'), button('closeDesk', t('Nazad', 'Back')) + quit(), true);
    return;
  }
  if (e.code === 'Escape') {
    cancel();
    return;
  }
  const code = logical(e.code);
  if (code === 'KeyH') {
    hideInterface();
    return;
  }
  if (hide) return;
  const movement = (
    { KeyW: [0, 44], KeyA: [44, 0], KeyD: [-44, 0], KeyS: [0, -44] } as Record<string, [number, number]>
  )[code];
  if (movement) {
    view.pan(...movement);
    e.preventDefault();
    return;
  }
  const cmd = /^Digit[1-7]$/.test(code)
    ? pages.tabKeys()[Number(code.at(-1)) - 1]
    : (
        {
          KeyI: 'pantry',
          KeyB: 'build',
          KeyM: 'move',
          KeyF: 'pace:' + (rate === 4 ? 1 : rate * 2),
          Digit0: 'fit',
          Equal: 'in',
          Minus: 'out',
          Space: 'clock',
          Enter: view.placing ? 'suggest' : 'next',
        } as Record<string, string>
      )[code];
  if (!cmd) return;
  if (code === 'Enter' && !view.placing && (e.target as Element).closest('button:focus-visible')) return;
  e.preventDefault();
  if (!e.repeat) command(cmd);
});
window.addEventListener('blur', () => {
  if (!document.hidden) pause();
});
window.addEventListener('resize', () => {
  if (view) view.resize();
  else poster.resize(innerWidth, innerHeight);
});
document.addEventListener('visibilitychange', () => {
  song.suspended = document.hidden;
  song.level();
  if (document.hidden) {
    save();
    pause();
  }
  stamp = performance.now();
});
function tick(time: number) {
  const dt = Math.min(0.1, (time - stamp) / 1000);
  stamp = time;
  if (!document.hidden && !openDesk()) {
    if (!view) {
      if (!reduced() && time - lastFrame > 28) {
        poster.paint((angle += Math.max(dt, 0) * 1.8));
        lastFrame = time;
      }
    } else {
      if (!stop && !s.finished) {
        const before = s.threat?.result;
        let left = dt * rate;
        while (left > 1e-6) {
          const step = Math.min(1 / 30, left);
          simulate(s, step);
          left -= step;
        }
        if (s.events.length) harvest();
        if (s.threat?.result && s.threat.result !== before) {
          notify(
            s.threat.result === 'loss'
              ? t('Nevrijeme je odnijelo dio zaliha.', 'The storm damaged some stores.')
              : t('Selo je zaštićeno.', 'The village is safe.'),
          );
        }
        if (s.time - lastDraw > 0.45) refresh();
        if (s.time - lastSaved >= 7) save();
      }
      view.paint();
    }
  }
  requestAnimationFrame(tick);
}
title();
if (sessionStorage.getItem('farm-load')) {
  sessionStorage.removeItem('farm-load');
  open(profile);
}
requestAnimationFrame(tick);
