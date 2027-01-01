import { remember, standings } from './exchange.ts';
import { ValleyFront, modern } from './highlands.ts';
import { armory, loadCompany, awardService, medal, today } from './company.ts';
import { dayNumber } from './daily.ts';
import { watchBonus } from './watch.ts';
import { dailyName, journal, rank, ribbon as watchRibbon, saveSortie, sortie, watchLink } from './watchbook.ts';
import { board, stone } from '../../src/game/clips.ts';
import { keepCover } from '../core/cover.ts';
import { logical } from '../core/keys.ts';
import '../core/entry.ts';
import { paper } from '../../src/art/cover.ts';
import { Frontispiece } from '../../v2/src/cover.ts';
import { DefenseSound } from '../../v2/src/sound.ts';
import { blank } from '../../v2/src/records.ts';
import soundtrack from '../../assets/music/odbrana.mp3?inline';
import { Front, trial, type Tape, type Position } from '../../mobile/odbrana/front.ts';
import { chapters, maps, titleOf, weekAt, type Stage } from '../../mobile/odbrana/campaign.ts';
import { iconsWithin } from '../../mobile/odbrana/art.ts';
import { talents, doctrines } from '../../mobile/odbrana/arsenal.ts';
import type { Sink } from '../../v2/src/battle.ts';
import {
  button,
  t,
  clean,
  el,
  icon,
  openDesk,
  closeDesk,
  modal,
  pauseMenu,
  notify,
  setup,
  english,
  pic,
  quit,
  time,
  reduced,
} from '../core/desk.ts';
import { switchLanguage } from '../../mobile/core/platform.ts';
import { Battlefield } from './battle.ts';
import {
  allowed,
  free,
  group,
  heroOpen,
  mark,
  modeName,
  modes,
  next,
  rows,
  save,
  sessions,
  settings,
  settle,
  team,
  total,
  unlocked,
  type Mode,
} from './profile.ts';
import * as sheets from './sheets.ts';

type View = 'home' | 'campaign' | 'company' | 'battle' | 'editor';
interface Maker {
  show(): void;
  key(code: string, e: KeyboardEvent): boolean;
  command(id: string, n: number, b: HTMLButtonElement): void;
  won(): void;
  save(): void;
}
const threeD = typeof __DIORAMA__ !== 'undefined' && __DIORAMA__;
const resumeKey = threeD ? (__DEMO__ ? 'odbrana-3d-demo-return' : 'odbrana-3d-return') : 'o-return';
const app = el('#app');
paper();
app.innerHTML = `<section id="cover"><canvas class="panorama"></canvas><canvas class="wind"></canvas><div class="motes"></div></section><section id="o-pages"></section><section id="o-battle" hidden></section><div class="grain"></div>`;
const cover = el('#cover'),
  pages = el('#o-pages'),
  field = el('#o-battle');
const music = new DefenseSound(true, soundtrack);
const poster = keepCover(cover, new Frontispiece(cover));
document.documentElement.lang = english ? 'en' : 'cnr-Latn';
let view: View = 'home',
  from: 'home' | 'campaign' = 'home';
let chosen = next(),
  ch = maps[chosen].chapter;
let maker: Maker | null = null,
  battle: Battlefield | null = null,
  angle = 0,
  stamp = performance.now(),
  resized = 0;
const artist = (kind: string) => kind === 'editor' || kind === 'campaign' || kind === 'company';
const terrainName = (n: number) => clean(titleOf(n, english));
const custom = () => battle && battle.b.field.id >= total;
const signal: Sink = (id, p, v) => {
  if (!battle || id === 'end') return;
  const { art, b } = battle;
  if (id === 'start' && b.wave === 1) art.effects = [];
  art.event(id, p, v, b.time);
  const pan = (art.a.screen(p).x / art.a.width - 0.5) * 0.9;
  music.signal(id, pan, v);
  if (b instanceof ValleyFront && id === 'boom' && v === 89 && b.blocked) {
    music.sample(b.blocked.bridge ? board : stone, 0.42, { pan, rate: 0.72, jitter: 0.09 });
    music.sample(stone, 0.24, { pan, wait: 0.21, rate: 0.93 });
  }
};
function show(page: View) {
  closeDesk();
  if (battle && page !== 'battle') {
    battle.save();
    battle = null;
    field.replaceChildren();
    field.className = '';
    maps.length = total;
  }
  view = page;
  app.dataset.page = view;
  pages.hidden = page === 'battle';
  field.hidden = !pages.hidden;
  cover.hidden = page === 'battle' || page === 'editor';
  if (!pages.hidden) music.set('menu');
  pages.classList.toggle('o-shade', artist(page));
  if (page === 'editor') {
    maker?.show();
    return;
  }
  pages.innerHTML =
    page === 'home'
      ? sheets.home()
      : page === 'campaign'
        ? sheets.atlas(ch, chosen)
        : page === 'company'
          ? sheets.company(from)
          : '';
  if (page === 'campaign') sheets.engrave(pages, ch);
  if (!cover.hidden && (poster.w !== innerWidth || poster.h !== innerHeight))
    poster.resize(innerWidth, innerHeight);
}
async function edit() {
  if (__DEMO__) return;
  if (!__DEMO__ && !maker) {
    const { Editor } = await import('./editor.ts');
    maker = new Editor(pages, (m: Stage) => {
      maps[total] = m;
      launch('story', undefined, m);
    });
  }
  if (maker) show('editor');
}
function choose(n: number) {
  if (n >= 0 && n < total) {
    chosen = n;
    ch = maps[n].chapter;
    show('campaign');
  }
}
function chooseChapter(c: number) {
  const p = chapters[c];
  if (!p) return;
  const missing = rows.findIndex((a, i) => i >= p.start && i <= p.end && !a.stars);
  choose(missing === -1 ? p.start : missing);
}
function launch(mode: Mode, old?: Tape | Position, special?: Stage, watchDay?: number) {
  if (watchDay !== undefined && dayNumber() !== watchDay) {
    show('home');
    return modal(dailyName(), journal(), true);
  }
  const id = watchDay !== undefined
    ? today().map
    : special ? total : old ? old.config.id : mode === 'weekly' ? trial(weekAt()).id : chosen;
  if (!special && !allowed(id, mode)) return;
  let b: Front;
  try {
    const Engine = threeD && (!old || modern(old.config)) ? ValleyFront : Front;
    const config = settings(id, mode);
    b = old ? Engine.resume(old, signal) : new Engine(threeD ? loadCompany(config) : config, signal);
    if (b.over) throw Error('completed');
  } catch {
    if (watchDay !== undefined) saveSortie(watchDay, null);
    else if (old) mark(mode, null);
    closeDesk();
    // Rebuild Resume now that its unreadable slot has been retired.
    if (old && view === 'home') show('home');
    return notify(t('Snimak se ne može otvoriti.', 'That save could not be restored.'));
  }
  if (!special && watchDay === undefined) {
    chosen = id;
    ch = maps[id].chapter;
  }
  battle = null;
  show('battle');
  field.className = '';
  battle = new Battlefield(field, b, watchDay);
  battle.save();
  music.set('run');
  stamp = performance.now();
}
function request(mode: Mode) {
  if (!modes.includes(mode)) return;
  const record = sessions().find((s) => s.save.config.mode === mode);
  if (!record) return launch(mode);
  modal(
    t('Sačuvana bitka', 'Battle in progress'),
    `<p>${terrainName(record.save.config.id)} · ${modeName(mode)}</p><p>${t('Novi pokušaj će zamijeniti snimak.', 'Starting over replaces this save.')}</p><div class="p-strip">${button('resume:' + mode, t('Nastavi', 'Continue'), 'primary')}${button('fresh:' + mode, t('Nova bitka', 'New battle'))}</div>`,
    true,
  );
}
function resume(mode: Mode) {
  const data = sessions().find((s) => s.save.config.mode === mode);
  if (data) launch(mode, data.save);
  else {
    closeDesk();
    show('home');
    notify(t('Izazov je istekao.', 'This challenge expired.'));
  }
}
function continueList() {
  modal(
    t('Sačuvane bitke', 'Saved battles'),
    `<div class="o-column">${sessions()
      .map(({ save: s }) =>
        button(
          'resume:' + s.config.mode,
          pic('play', modeName(s.config.mode) + ' · ' + terrainName(s.config.id)),
        ),
      )
      .join('')}</div>`,
    true,
  );
}
function help() {
  modal(t('Priručnik', 'Field guide'), sheets.help());
  iconsWithin(el('#p-modal'));
}
function pause() {
  if (!battle || battle.b.over || openDesk()) return;
  battle.save();
  pauseMenu(
    t('Pauza', 'Paused'),
    `<div class="o-column"><p>${terrainName(battle.b.field.id)} · ${time(battle.b.time)}</p>
  ${battle.watchDay === dayNumber() ? `<p class="p-gold">${dailyName()} · ${today().description}</p>` : ''}
  ${button('closeDesk', pic('play', t('Nastavi', 'Resume')), 'primary')}
  ${button('retry', pic('restart', t('Ponovi', 'Restart')))}
  ${button('help', pic('book', t('Priručnik', 'Field guide')))}
  ${button('settings', pic('sound', t('Podešavanja', 'Settings')))}
  ${custom() ? button('editor', pic('map', t('Nazad na kartu', 'Back to editor'))) : button('home', pic('home', t('Sačuvaj i izađi', 'Save and return to menu')))}
  ${quit()}</div>`,
    () => {
      stamp = performance.now();
    },
  );
}
function finish() {
  const b = battle!.b,
    won = b.mode === 'won',
    id = b.field.id;
  const watchDay = battle!.watchDay;
  const rewards = settle(b, watchDay !== undefined);
  if (watchDay !== undefined) saveSortie(watchDay, null);
  if (b instanceof ValleyFront && !custom()) {
    if (!__DEMO__ && b.config.mode === 'weekly') remember(b);
    const item = awardService(b);
    if (item) rewards.push(item);
    const watch = !__DEMO__ && (watchDay === undefined || watchDay === dayNumber()) && medal(b);
    if (watch) rewards.push(watch);
    const earned = battle!.renown + (watch ? watchBonus : 0);
    if (earned) rewards.push(rank().title + ' · +' + earned + t(' ugleda', ' renown'));
    if (watchDay !== undefined && watchDay !== dayNumber())
      rewards.push(t('Dnevna straža je istekla.', 'The daily watch expired.'));
    else if (watchDay !== undefined && !today().done)
      rewards.push(dailyName() + ' · ' + today().description);
    if (b.report.blocks) rewards.push(t('Prepreke', 'Roadblocks') + ' × ' + b.report.blocks);
    if (b.report.interrupts)
      rewards.push(t('Prekinute naredbe', 'Orders interrupted') + ' × ' + b.report.interrupts);
  }
  if (custom() && won) maker?.won();
  music.finish(won);
  const screen = custom() ? 'editor' : 'campaign';
  const dest = b.config.mode === 'weekly' || watchDay !== undefined ? 'home' : screen;
  const last = __DEMO__ && id === 2 && won;
  modal(
    last
      ? t('Tri straže završene', 'Three watches complete')
      : won
        ? t('Pobjeda', 'Victory')
        : b.endless
          ? t('Kraj straže', 'Watch ended')
          : t('Put je izgubljen', 'The road fell'),
    `<div class="o-result">${won ? sheets.medalsBar(b.stars) : icon('flag')}
    <h3>${terrainName(id)}</h3>
    <div class="o-resultstats"><div>${t('Bodovi', 'Score')}<b>${b.score}</b></div><div>${t('Talasi', 'Waves')}<b>${b.cleared}</b></div><div>${t('Vrijeme', 'Time')}<b>${time(b.time)}</b></div></div>
    ${rewards.map((r) => `<p class="p-gold">${r}</p>`).join('')}
    ${won && !custom() && watchDay === undefined && b.config.mode === 'story' ? sheets.afterWin(id) : ''}
    ${!__DEMO__ && b instanceof ValleyFront && b.config.mode === 'weekly' ? button('scores', pic('star', t('Poredak', 'Standings')), 'small') : ''}
    <div class="p-strip">${button('retry', pic('restart', t('Ponovi', 'Retry')), won ? '' : 'primary')}
    ${button(dest, pic(dest === 'home' ? 'home' : 'map', custom() ? t('Kartograf', 'Map editor') : dest === 'home' ? t('Meni', 'Menu') : t('Karta', 'Atlas')))}</div>
    ${!__DEMO__ && won && !custom() && b instanceof ValleyFront && b.config.mode === 'story' ? watchLink() : ''}</div>`,
    true,
    () => {
      if (view === 'battle' && battle?.b.over)
        queueMicrotask(() => {
          if (view === 'battle' && battle?.b === b) show(dest as View);
        });
    },
  );
}
function back() {
  if (view === 'battle') {
    if (!battle?.cancel()) pause();
  } else if (view === 'company') show(from);
  else if (view === 'editor') {
    maker?.save();
    show('home');
  } else if (view !== 'home') show('home');
  else if (window.highlands)
    modal(
      t('Izađi iz igre?', 'Quit game?'),
      `<div class="p-strip">${button('closeDesk', t('Nastavi', 'Continue'), 'primary')}${quit()}</div>`,
      true,
    );
}
function command(cmd: string, b: HTMLButtonElement) {
  const [id, arg] = cmd.split(':'),
    n = Number(arg ?? 0);
  if (id.startsWith('edit-')) return maker?.command(id, n, b);
  switch (id) {
    case 'home':
      if (view === 'editor') maker?.save();
      show('home');
      break;
    case 'mill':
      if (threeD && !__DEMO__) {
        chosen = 0;
        request('story');
      }
      break;
    case 'watch':
      if (threeD && !__DEMO__) {
        if (battle?.b.over) show('home');
        modal(dailyName(), journal(), true);
      }
      break;
    case 'sortie':
      if (threeD && !__DEMO__) launch('story', sortie(n), undefined, n);
      break;
    case 'campaign':
      if (chosen >= total || !unlocked(chosen)) chosen = next();
      choose(chosen);
      break;
    case 'editor':
      void edit();
      break;
    case 'region':
      chooseChapter(n);
      break;
    case 'pick':
      choose(n);
      break;
    case 'launch':
      request(arg as Mode);
      break;
    case 'fresh':
      launch(arg as Mode);
      break;
    case 'resume':
      resume(arg as Mode);
      break;
    case 'following':
      choose(next(chosen));
      break;
    case 'armory':
    case 'equip':
      if (threeD && view === 'company') armory(team.hero, id === 'equip' ? n : undefined);
      break;
    case 'company':
      from = view === 'campaign' ? 'campaign' : 'home';
      show('company');
      break;
    case 'lead':
      if (heroOpen(n)) {
        team.hero = n;
        save();
        show('company');
      }
      break;
    case 'guild':
      if (doctrines[n]) {
        team.school = n;
        save();
        show('company');
      }
      break;
    case 'reset':
      team.perks = blank();
      save();
      show('company');
      break;
    case 'assign':
      if (free() > 0 && talents[n] && team.perks[talents[n].id] < 3) {
        team.perks[talents[n].id]++;
        save();
        show('company');
      }
      break;
    case 'crest':
      if (chapters[n] && group(n).sealed) {
        team.seal = team.seal === n ? -1 : n;
        save();
        show('company');
      }
      break;
    case 'saves':
      continueList();
      break;
    case 'daily':
      if (!__DEMO__ && threeD) choose(today().map);
      break;
    case 'scores':
      if (threeD && !__DEMO__) standings();
      break;
    case 'weekly':
      if (!__DEMO__) {
        modal(t('Sedmični izazov', 'Weekly challenge'), sheets.challenge(), true);
        sheets.engrave(el('#p-modal'), ch);
      }
      break;
    case 'help':
      help();
      break;
    case 'pause':
      pause();
      break;
    case 'retry':
      if (battle) launch(battle.b.config.mode, undefined, custom() ? battle.b.field : undefined, battle.watchDay);
      break;
    default:
      battle?.command(id, n);
  }
}
function suspend() {
  battle?.save();
  if (view === 'editor') maker?.save();
}
// The return address is optional. Embedded browsers can deny access to
// sessionStorage itself, even when the game can keep a save in memory.
function takeReturnAddress() {
  try {
    const target = sessionStorage.getItem(resumeKey);
    sessionStorage.removeItem(resumeKey);
    return target;
  } catch {
    return null;
  }
}
window.addEventListener('mountain-storage-error', () => {
  notify(t('Napredak važi dok je igra otvorena.', 'Progress lasts only while this game is open.'));
});
setup(music, {
  suspend,
  command,
  help,
  language: () => {
    suspend();
    const target =
      battle && !battle.b.over && !custom()
        ? battle.watchDay !== undefined ? 'watch:' + battle.watchDay : battle.b.config.mode
        : view === 'campaign'
          ? String(chosen)
          : 'menu';
    try {
      sessionStorage.setItem(resumeKey, target);
    } catch {
      // Language can still persist when only session storage is unavailable.
    }
    switchLanguage('menu');
  },
});
window.addEventListener('keydown', (e) => {
  if (openDesk() || e.altKey || e.metaKey) return;
  if (view === 'editor' && maker?.key(e.code, e)) {
    e.preventDefault();
    return;
  }
  if ((e.target as HTMLElement).matches('input,textarea,select')) return;
  if (e.code === 'Escape') {
    e.preventDefault();
    back();
    return;
  }
  if (e.repeat) return;
  if (view === 'battle' && battle?.input(logical(e.code))) {
    e.preventDefault();
    return;
  }
  if (view === 'campaign' && ['ArrowRight', 'ArrowLeft'].includes(e.code)) {
    choose(chosen + (e.code === 'ArrowRight' ? 1 : -1));
    return;
  }
  if (e.code === 'Enter' && !(e.target as Element).closest('button')) {
    if (view === 'home') el<HTMLButtonElement>('.o-play button').click();
    else if (view === 'campaign' && unlocked(chosen)) request('story');
  }
});
if (threeD) window.addEventListener('diorama-lost', pause);
window.addEventListener('blur', () => {
  if (!document.hidden && !openDesk()) pause();
});
document.addEventListener('visibilitychange', () => {
  music.suspended = document.hidden;
  music.level();
  if (document.hidden) {
    suspend();
    pause();
  }
  stamp = performance.now();
});
window.addEventListener('resize', () => {
  cancelAnimationFrame(resized);
  resized = requestAnimationFrame(() => {
    if (battle) {
      battle.resize();
      if (threeD) battle.draw();
    } else if (!cover.hidden) poster.resize(innerWidth, innerHeight);
  });
});
function frame(now: number) {
  const dt = Math.min(0.095, Math.max(0, (now - stamp) / 1000));
  stamp = now;
  if (!document.hidden && !openDesk()) {
    if (view === 'home' && !reduced()) {
      angle += dt;
      poster.paint(angle);
    }
    if (battle && !battle.b.over) {
      battle.advance(dt);
      if (battle.b.over) finish();
    }
  }
  requestAnimationFrame(frame);
}
show('home');
if (threeD && !__DEMO__) {
  // Update the open journal on a new UTC day, including after backgrounding.
  const refreshDay = () => {
    if (view !== 'home' || document.hidden) return;
    const day = String(dayNumber());
    if (openDesk()) {
      const panel = document.querySelector<HTMLElement>('.o-journal');
      if (panel && panel.dataset.day !== day) modal(dailyName(), journal(), true);
    }
    const ribbon = pages.querySelector<HTMLElement>('.o-watch');
    if (ribbon && ribbon.dataset.day !== day) ribbon.outerHTML = watchRibbon();
  };
  window.setInterval(refreshDay, 30000);
  document.addEventListener('visibilitychange', refreshDay);
}
const restore = takeReturnAddress();
const day = dayNumber();
const savedWatch = threeD && !__DEMO__ && restore === 'watch:' + day ? sortie(day) : undefined;
if (savedWatch) {
  launch('story', savedWatch, undefined, day);
  pause();
} else if (restore && modes.includes(restore as Mode)) {
  resume(restore as Mode);
  pause();
} else if (restore && /^\d+$/.test(restore)) choose(+restore);
requestAnimationFrame(frame);
