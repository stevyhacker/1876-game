import { stage } from './stage.ts';
import { JumpReplay } from './replay.ts';
import { Race, jumpCue, type Cue } from '../../v3/src/race.ts';
import { Records, type RecordRun } from '../../v3/src/records.ts';
import { STEP, stable, tracks, formatTime } from '../../v3/src/courses.ts';
import { Sound } from '../../v3/src/sound.ts';
import score from '../../assets/music/galop.mp3?inline';
import { icon } from '../../src/art/icons.ts';
import { breed, championship, profile, scoreRound, crosses, foals, importRun } from './career.ts';

const main = document.querySelector('main')!,
  canvas = document.querySelector('canvas')!;
const records = new Records('galop-3d:1');
const audio = new Sound(records.data.sound, score);
const read = (key: string) => {
  try {
    return localStorage.getItem('galop-3d:' + key);
  } catch {
    return null;
  }
};
const career = profile(read('stable'));
let english = !/^(sr|bs|hr|cnr|me)/.test(read('language') || navigator.language);
const t = (me: string, en: string) => (english ? en : me);
function save() {
  records.save();
  try {
    localStorage.setItem('galop-3d:language', english ? 'en' : 'me');
    localStorage.setItem('galop-3d:stable', JSON.stringify(career));
  } catch {
    records.persistent = false;
  }
}
const init = () => {
  try {
    return stage(canvas);
  } catch (e) {
    main.innerHTML =
      '<section class="sheet"><h2>Galop 3D</h2><p>' +
      t(
        'Uključi WebGL 2 ili otvori igru u drugom pregledaču.',
        'Enable WebGL 2 or open the game in another browser.',
      ) +
      '</p></section>';
    throw e;
  }
};
const scene = init();
let course = records.next;
const horse = () => (career.chosen ? breed(career.foal) : stable[records.data.mount]);
let game = new Race(course),
  state: 'home' | 'race' | 'pause' | 'help' | 'stable' | 'cup' | 'end' | 'replay' = 'home';
let jump = new JumpReplay(),
  replayTime = 0;
let raceCup = false,
  trial: RecordRun | undefined,
  personal = false,
  imported = false;
let last = 0,
  acc = 0,
  notice = '',
  until = 0,
  curtain = 0;
const held = new Map<number | string, string>();
const gestures = new Map<number, { x: number; y: number; time: number; action?: string }>();
const button = (action: string, text: string, cls = '', label = '') =>
  `<button data-go="${action}" class="${cls}" ${label ? 'aria-label="' + label + '"' : ''}>${text}</button>`;
const choose = (i: number) =>
  button(
    'track' + i,
    `<small>0${i + 1}</small> ${i > records.stage ? icon('lock') : records.data.scores[i].place === 1 ? icon('star') : ''}<b>${tracks[i].name}</b>`,
    i === course ? 'selected' : '',
  );
const speaker = () => button('audio', icon(audio.enabled ? 'sound' : 'mute'), 'round', t('Zvuk', 'Sound'));
const close = () => button('home', icon('close'), 'round close', t('Nazad', 'Back'));
const row = (text: string) => '<div class="row">' + text + '</div>';
const name = () => t('Crna Gora', 'Montenegro');
const emblem =
  '<svg class="mark" viewBox="0 0 120 54" fill="none" stroke="currentColor"><path d="M2 37h30l10 4M118 37H88l-10 4M15 31h15l8 3M105 31H90l-8 3"/><path d="M47 8C22 64 98 64 73 8l-8 4c17 39-27 39-10 0z" stroke-width="3"/><path d="m60 16 2 6 6 1-5 4 1 6-4-3-5 3 1-6-4-4 6-1Z" fill="currentColor"/></svg>';
const sheet = (title: string, content: string, back = true) =>
  `<div class="veil"><section class="sheet">${back ? close() : ''}<small>${name()} · 1876</small><h2>${title}</h2>${content}</section></div>`;
function load(run?: RecordRun) {
  game = new Race(course, records.data.mount, run);
  if (career.chosen) {
    game.player.horse = horse();
    game.player.coat = horse().coat;
  }
  if (run && !imported && career.coats[course] >= 0) game.pack[1].coat = career.coats[course];
  scene.set(game);
  scene.draw(game, !run && state === 'home', 0);
}
function home() {
  document.getElementById('g-race')!.hidden = true;
  state = 'home';
  clear();
  raceCup = false;
  trial = undefined;
  imported = false;
  audio.suspended = false;
  audio.set('menu');
  document.documentElement.lang = english ? 'en' : 'cnr';
  load();
  const h = horse(),
    s = records.data.scores[course];
  const trait = career.chosen
    ? crosses[career.foal].map((i) => stable[i].name).join(' × ')
    : english
      ? ['Endurance', 'Speed', 'Agility'][h.coat]
      : h.trait;
  main.innerHTML = `<div class="cover">
    <nav>${button('language', english ? 'ME' : 'EN', 'round')}${button('help', '?', 'round', t('Uputstvo', 'How to play'))}${speaker()}</nav>
    <section class="intro">
      <div class="brand">${emblem}<small>${name()} &nbsp; ✦ &nbsp; 1876</small><h1>Galop</h1><div class="edition">3D</div></div>
      <div class="select">
        ${button('stable', '<span class="swatch c' + h.coat + '"></span><b>' + h.name + '</b><span>' + trait + '</span>' + icon('next'), 'mount')}
        ${button('race', icon('play') + t('Trkaj se', 'Race now'), 'primary')}
        ${row(button('cup', icon('flag') + t('Kup', 'Cup')) + button('ghost', icon('clock') + t('Duh', 'Ghost')))}
        <div class="hint">${!records.persistent ? t('Samo ova sesija', 'Session only') : s.best ? t('Rekord ', 'Best ') + formatTime(s.best.time) : t('Među prva tri za novu stazu', 'Finish top three to unlock the next course')}</div>
      </div>
    </section>
    <footer>${tracks.map((_, i) => choose(i)).join('')}</footer></div>`;
}
function stableView() {
  state = 'stable';
  const labels = english ? ['Endurance', 'Speed', 'Agility'] : stable.map((h) => h.trait);
  main.innerHTML = sheet(
    t('Štala', 'Stables'),
    stable
      .map((h, i) =>
        button(
          'ride' + i,
          `<span class="swatch c${i}"></span><b>${h.name}</b><span>${labels[i]}</span>${icon('next')}`,
          'mount ' + (horse().coat === i ? 'selected' : ''),
        ),
      )
      .join('') +
      '<h3>' +
      t('Uzgoj', 'Breeding') +
      '</h3>' +
      (records.stage === 0
        ? '<p>' +
          t(
            'Završi među prva tri na Grahovu za uzgoj.',
            'Place in the top three in Grahovo to breed a new mount.',
          ) +
          '</p>'
        : '<p>' +
          t(
            'Ždrijebe nasljeđuje pola svake osobine od oba roditelja.',
            'Each foal inherits the average of its parents’ traits.',
          ) +
          '</p>' +
          crosses
            .map(([a, b], i) =>
              button(
                'foal' + i,
                `<span class="swatch c${i + 3}"></span><b>${foals[i]}</b><span>${stable[a].name} × ${stable[b].name}</span>${icon('next')}`,
                'mount ' + (horse().coat === i + 3 ? 'selected' : ''),
              ),
            )
            .join('')),
  );
}
function cupBoard() {
  const c = career.cup!;
  return (
    '<div class="table">' +
    game.pack
      .slice()
      .sort((a, b) => c.table[b.id] - c.table[a.id])
      .map((r) => '<div>' + r.name + '<b>' + c.table[r.id] + '</b></div>')
      .join('') +
    '</div>'
  );
}
function showCup() {
  state = 'cup';
  main.innerHTML = sheet(
    t('Kup Crne Gore', 'Montenegro Cup'),
    '<p>' +
      t('Četiri trke. Svako mjesto donosi bodove.', 'Four races. Every finish scores points.') +
      '<br>10 · 7 · 5 · 3 · 2 · 1</p>' +
      (career.cup ? cupBoard() : '') +
      button(
        'champ',
        icon('flag') + tracks[career.cup?.round ?? 0].name + ' · ' + ((career.cup?.round ?? 0) + 1) + '/4',
        'primary',
      ) +
      '<p>' +
      t('Osvojeno kupova', 'Cups won') +
      ' · ' +
      career.wins +
      '</p>',
  );
}
function ghostView() {
  state = 'help';
  const best = records.data.scores[course].best;
  main.innerHTML = sheet(
    t('Trka s duhom', 'Ghost race'),
    '<h3>' +
      tracks[course].name +
      '</h3>' +
      (best
        ? button('best', icon('clock') + formatTime(best.time), 'primary') +
          button('export', t('Sačuvaj snimak', 'Export best ride'))
        : '<p>' +
          t('Završi trku i pokušaj da nadmašiš svoj rekord.', 'Finish a race to challenge your best ride.') +
          '</p>') +
      '<p>' +
      t(
        'Pošalji snimak prijatelju ili učitaj njegovu trku.',
        'Send a saved ride to a friend or race against their file.',
      ) +
      '</p>' +
      button('import', t('Učitaj snimak', 'Load a ride')) +
      '<input type="file" hidden accept=".json"><p role="alert"></p>',
  );
  const input = main.querySelector('input')!;
  input.onchange = async () => {
    try {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 112000) throw Error();
      const data = importRun(await file.text());
      if (!input.isConnected) return;
      course = data.course;
      imported = true;
      start(data.run);
    } catch {
      if (input.isConnected)
        main.querySelector('[role=alert]')!.textContent = t('Neispravan snimak', 'Invalid ride file');
    }
  };
}
function help() {
  state = 'help';
  main.innerHTML = sheet(
    t('Komande', 'How to ride'),
    `<p>${t('Konj kreće sam. Drži galop i pusti da odmori. Potkovice vraćaju snagu.', 'Your horse starts automatically. Hold sprint and release to recover. Collect golden shoes to refill stamina.')}</p>
    <p>${t('Strelice ili A i D za skretanje. Shift za galop. Razmak za skok kad dugme zasija.', 'Steer with arrows or A and D. Hold Shift to sprint. Press Space to jump when the button lights up.')}</p>
    <p>${t('Na telefonu koristi dugmad ili prevuci prst lijevo, desno ili nagore za skok.', 'Use the buttons on touchscreens, or swipe left, right or up to jump.')}</p>
    <p>${t('Prati drugog jahača da uštediš snagu pa ga obiđi.', 'Draft behind a rival to save energy, then change lanes to pass.')}</p>
    <small>Stevan Bogosavljević</small>`,
  );
}
const control = (cmd: string, glyph: 'next' | 'prev' | 'dash' | 'jump', text: string, key: string) =>
  `<button data-ride="${cmd}" aria-label="${text}">${icon(glyph)}${cmd === 'left' || cmd === 'right' ? '' : '<b>' + text + '</b>'}<kbd>${key}</kbd></button>`;
function hud() {
  document.getElementById('g-race')!.hidden = false;
  main.innerHTML = `<section class="hud">
  <header><div class="rank"><b id="place">1</b> / ${game.pack.length}</div>
  <div class="route"><div>${tracks[course].name}<span id="left"></span></div><div class="track"><i></i></div></div>
  ${button('pause', icon('pause'), 'round', t('Pauza', 'Pause'))}</header>
  <mark></mark><aside></aside>
  <div class="handles"><div>${control('left', 'prev', t('Lijevo', 'Left'), 'A')}${control('right', 'next', t('Desno', 'Right'), 'D')}</div>
  <div>${control('jump', 'jump', t('Skok', 'Jump'), 'Space')}${control('boost', 'dash', t('Galop', 'Sprint'), 'Shift')}</div></div>
  <div class="vitals"><div><span><b id="speed"></b> km/h</span><span id="status"></span><span class="shoes"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 3C-9 30 33 30 19 3l-4 2C24 23 0 23 9 5Z" fill="currentColor"/></svg><b id="shoes"></b></span></div><div class="energy"><i></i></div></div>
  </section>`;
  paint();
}
function start(run?: RecordRun, cup = false) {
  clear();
  jump = new JumpReplay();
  state = 'race';
  trial = run;
  raceCup = cup;
  personal = false;
  acc = until = curtain = 0;
  notice = '';
  audio.suspended = false;
  audio.unlock();
  load(run);
  hud();
  audio.start();
  last = performance.now();
}
function pause() {
  if (state !== 'race' || game.phase === 'finish') return;
  document.getElementById('g-race')!.hidden = true;
  state = 'pause';
  clear();
  audio.suspended = true;
  audio.level();
  main.innerHTML = sheet(
    t('Pauza', 'Paused'),
    button('resume', icon('play') + t('Nastavi', 'Resume'), 'primary') +
      row(
        button('retry', icon('restart') + t('Ponovi', 'Retry')) +
          button('home', icon('home') + t('Meni', 'Menu')),
      ) +
      row(
        speaker() +
          button(
            'music',
            icon('music') + (audio.score ? t('Uključena', 'Music on') : t('Isključena', 'Music off')),
          ),
      ),
    false,
  );
}
function finish() {
  document.getElementById('g-race')!.hidden = true;
  state = 'end';
  const p = game.player;
  let heading = game.rank === 1 ? t('Pobjeda!', 'Victory!') : t('Mjesto ', 'Place ') + game.rank;
  let extra = '',
    next = '';
  if (raceCup && career.cup) {
    const c = career.cup;
    extra = cupBoard();
    if (c.round === 4) {
      const won = c.table[0] === Math.max(...c.table);
      if (won) career.wins++;
      heading = won ? t('Kup je tvoj!', 'Cup champion!') : t('Kraj kupa', 'Cup complete');
      career.cup = null;
    } else next = button('champ', tracks[c.round].name + icon('next'), 'primary');
    save();
  } else {
    if (!game.trial && game.rank <= 3 && course < 3)
      next = button('next', tracks[course + 1].name + icon('next'), 'primary');
    if (!next) next = button('retry', icon('restart') + t('Ponovi', 'Ride again'), 'primary');
  }
  main.innerHTML = sheet(
    heading,
    '<h3>' +
      game.track.name +
      ' · ' +
      formatTime(p.finish) +
      '</h3><p>' +
      (personal ? t('Novi rekord!', 'Personal best!') + '<br>' : '') +
      t('Čisti skokovi', 'Clean jumps') +
      ' ' +
      p.clean +
      ' · ' +
      t('Potkovice', 'Shoes') +
      ' ' +
      p.collected +
      '</p>' +
      extra +
      next +
      (jump.ready ? button('replay', icon('play') + t('Pogledaj skok', 'Watch jump')) : '') +
      row(
        (!raceCup && game.rank <= 3 && course < 3 && !game.trial
          ? button('retry', t('Ponovi', 'Retry'))
          : '') + button('home', icon('home') + t('Meni', 'Menu')),
      ),
    false,
  );
}
function act(cmd: string) {
  audio.unlock();
  if (cmd === 'replay' && state === 'end' && jump.ready) {
    state = 'replay';
    replayTime = 0;
    // Restore the very same results afterwards. Scoring a cup twice would
    // advance its standings again and replace the final champion heading.
    main.querySelector<HTMLElement>('.veil')!.hidden = true;
    main.insertAdjacentHTML(
      'beforeend',
      '<header><div class="rank">' +
        t('Čist skok', 'Clean jump') +
        ' · ½×</div>' +
        button('results', icon('close'), 'round', t('Rezultati', 'Results')) +
        '</header>',
    );
  }
  if (cmd === 'results' && state === 'replay') showResults();
  if (cmd === 'home') {
    course = Math.min(records.stage, course);
    home();
  }
  if (cmd === 'language') {
    english = !english;
    save();
    home();
  }
  if (cmd === 'music') {
    audio.toggleScore();
    state = 'race';
    pause();
  }
  if (cmd === 'audio') {
    audio.enabled = records.data.sound = !audio.enabled;
    save();
    audio.unlock();
    audio.level();
    main.querySelector<HTMLButtonElement>('[data-go=audio]')!.blur();
    main.querySelector('[data-go=audio]')!.innerHTML = icon(audio.enabled ? 'sound' : 'mute');
  }
  if (cmd === 'help') help();
  if (cmd === 'stable') stableView();
  if (cmd === 'cup') showCup();
  if (cmd === 'ghost') ghostView();
  if (cmd === 'best') start(records.data.scores[course].best);
  if (cmd === 'import') main.querySelector('input')?.click();
  if (cmd === 'export') {
    const run = records.data.scores[course].best;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, course, run })], { type: 'application/json' }),
    );
    a.download = 'Galop-' + tracks[course].name + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  if (cmd === 'champ') {
    career.cup ??= championship();
    course = career.cup.round;
    start(undefined, true);
  }
  if (cmd === 'race') start();
  if (cmd === 'pause') pause();
  if (cmd === 'resume') {
    state = 'race';
    audio.suspended = false;
    audio.unlock();
    audio.level();
    last = performance.now();
    hud();
  }
  if (cmd === 'next') {
    course++;
    start();
  }
  if (cmd === 'retry') start(trial, raceCup);
  const n = Number(cmd.at(-1));
  if (cmd.startsWith('track')) {
    if (n <= records.stage) {
      course = n;
      home();
    } else
      main.querySelector('.hint')!.textContent =
        t('Među prva tri na stazi ', 'Finish top three in ') + tracks[n - 1].name;
  }
  if (cmd.startsWith('ride') || cmd.startsWith('foal')) {
    career.chosen = cmd.startsWith('foal');
    if (career.chosen) career.foal = n;
    records.data.mount = career.chosen ? crosses[n][0] : n;
    save();
    home();
  }
}
main.addEventListener('click', (e) => {
  const cmd = (e.target as Element).closest<HTMLButtonElement>('[data-go]')?.dataset.go;
  if (cmd) act(cmd);
});
const pressed = (a: string) => Array.from(held.values()).includes(a);
function buttons() {
  game.boost = pressed('boost');
  main
    .querySelectorAll<HTMLButtonElement>('[data-ride]')
    .forEach((b) => b.classList.toggle('down', pressed(b.dataset.ride!)));
}
let repeat = 0;
const direction = () => Number(pressed('right')) - Number(pressed('left'));
function press(id: number | string, cmd: string) {
  if (held.has(id)) return;
  held.set(id, cmd);
  if (cmd === 'jump') game.jump();
  if (cmd === 'left' || cmd === 'right') {
    game.steer(direction());
    repeat = game.elapsed + 0.39;
  }
  buttons();
}
function release(id: number | string) {
  if (held.delete(id)) buttons();
  gestures.delete(Number(id));
}
function clear() {
  held.clear();
  gestures.clear();
  game.boost = false;
}
const keys: Record<string, string> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyW: 'boost',
  ArrowUp: 'boost',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  Space: 'jump',
};
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const code = e.code;
  if (state === 'race' && keys[code]) press(code, keys[code]);
  else if (code === 'Escape' || code === 'KeyP')
    act(state === 'race' ? 'pause' : state === 'pause' ? 'resume' : state === 'replay' ? 'results' : 'home');
  else if (code === 'KeyM' && main.querySelector('[data-go=audio]')) act('audio');
  else if (code === 'Enter' && !(e.target instanceof HTMLButtonElement) && state === 'home') act('race');
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => release(e.code));
window.addEventListener('pointerdown', (e) => {
  if (state !== 'race' || e.button !== 0) return;
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-ride]');
  if (!b && e.target !== canvas) return;
  (b ?? canvas).setPointerCapture(e.pointerId);
  e.preventDefault();
  if (b) press(e.pointerId, b.dataset.ride!);
  else gestures.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp });
});
function swipe(e: PointerEvent) {
  const s = gestures.get(e.pointerId);
  if (!s || s.action === 'jump') return;
  const dx = e.clientX - s.x,
    dy = e.clientY - s.y;
  if (!s.action && -dy > Math.max(32, Math.abs(dx))) {
    game.jump();
    s.action = 'jump';
  } else if (Math.abs(dx) > Math.min(65, innerWidth * 0.088)) {
    game.steer(dx);
    s.x = e.clientX;
    s.action = 'steer';
  }
}
window.addEventListener('pointermove', swipe);
window.addEventListener('pointerup', (e) => {
  const s = gestures.get(e.pointerId);
  if (s && !s.action) {
    swipe(e);
    if (!s.action && e.timeStamp - s.time < 350 && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 26)
      game.jump();
  }
  release(e.pointerId);
});
for (const ev of ['pointercancel', 'lostpointercapture'] as const)
  window.addEventListener(ev, (e) => release(e.pointerId));
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
function event(cue: Cue) {
  audio.event(cue, game);
  if (cue === 'finish') {
    clear();
    personal = records.result(game, records.data.mount).personal;
    if (personal) career.coats[course] = horse().coat;
    if (raceCup && career.cup) scoreRound(career.cup, game);
    save();
  }
  const texts: Partial<Record<Cue, string>> = {
    hit: t('Prepreka!', 'Obstacle hit'),
    clean: t('Čist skok!', 'Clean jump!'),
    splash: t('Kroz vodu', 'Splash!'),
    last: t('Još 100 m', 'Final 100 m'),
    streak: t('Tri u nizu!', 'Triple boost!'),
    tired: t('Odmori konja', 'Rest your horse'),
    shoe: game.player.collected === 1 ? t('+13 snage', '+13 stamina') : '',
  };
  if (texts[cue]) {
    notice = texts[cue]!;
    until = game.elapsed + 1.08;
  }
}
function paint() {
  const p = game.player;
  const say = (q: string, text: string) => {
    const n = main.querySelector(q)!;
    if (n.textContent !== text) n.textContent = text;
  };
  say('#place', String(game.rank));
  say('#left', Math.ceil(game.remaining) + ' m');
  say('#speed', String(Math.round(p.speed * 3.6)));
  say('#shoes', String(p.collected));
  say(
    '#status',
    p.spent
      ? t('Odmor', 'Rest')
      : p.blocked
        ? t('Obiđi', 'Pass')
        : p.draft
          ? t('Zavjetrina', 'Draft')
          : t('Snaga', 'Stamina'),
  );
  const cue = jumpCue(p, game.next, game.track);
  main.querySelector('[data-ride=jump]')!.classList.toggle('ready', cue === 'ready');
  main.style.setProperty('--energy', String(p.energy / 100));
  main.style.setProperty('--distance', String(p.d / game.track.length));
  const running = game.phase === 'race';
  const text =
    game.phase === 'countdown'
      ? String(Math.ceil(-game.elapsed))
      : !running
        ? t('Cilj', 'Finish')
        : game.elapsed < 0.72
          ? t('Kreni!', 'Go!')
          : '';
  say('mark', text);
  say(
    'aside',
    cue === 'ready'
      ? t('Skoči!', 'Jump!')
      : cue === 'soon'
        ? t('Pripremi skok', 'Get ready')
        : game.elapsed < until
          ? notice
          : running && game.elapsed < 4 && !game.boost
            ? t('Drži Galop', 'Hold sprint')
            : '',
  );
  main.querySelector('aside')!.classList.toggle('ready', cue === 'ready');
  return cue === 'ready';
}
function showResults() {
  state = 'end';
  main.querySelector('header')?.remove();
  main.querySelector<HTMLElement>('.veil')!.hidden = false;
  main.querySelector<HTMLButtonElement>('[data-go=replay]')?.focus({ preventScroll: true });
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.14, Math.max(0, (now - last) / 1000));
  last = now;
  if (document.hidden) return;
  if (state === 'home') {
    scene.draw(game, true, dt);
    return;
  }
  if (state === 'replay') {
    const shot = jump.sample(replayTime);
    if (shot) scene.draw(game, false, dt * 0.5, shot);
    else showResults();
    replayTime += dt;
    return;
  }
  if (state !== 'race') return;
  if (game.player.finish) {
    curtain += dt;
    if (curtain > 0.64) finish();
    return;
  }
  acc += dt;
  while (acc >= STEP && !game.player.finish) {
    if (direction() && game.elapsed >= repeat) {
      game.steer(direction());
      repeat = game.elapsed + 0.31;
    }
    game.step();
    jump.record(game.player);
    acc -= STEP;
  }
  for (const cue of game.events) event(cue);
  game.events.length = 0;
  audio.gallop(game, paint(), dt);
  scene.draw(game, false, dt);
}
home();
requestAnimationFrame(frame);
