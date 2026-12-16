import soundtrack from '../../assets/music/posljednji-junak.mp3?inline';
import * as clips from '../../src/game/clips.ts';
import { fieldPaper } from '../../shared/grain.ts';
import { withinPar } from '../../shared/clock.ts';
import { Stage, primary, icon, tool, link, get, read, store, text, time } from '../../shared/stage.ts';
import { stars, chart } from '../../shared/journey.ts';
import { chapters, unlocked, reward, emptyBook, badges as missionStars, roman } from './chapters.ts';
import { startMission, markers, current, goalText } from './mission.ts';
import { overview } from './overview.ts';
import { send } from './navigation.ts';
import { menu, Dusk } from './cover.ts';
import { type Mode, type Gift, vows, gifts, rank, need, names, today, duration } from './abilities.ts';
import { begin, score, type Run, type Point } from './field.ts';
import { update, choose, redraw } from './run.ts';
import { Basin } from './basin.ts';
import { paint } from './paint.ts';
import { medal } from './medals.ts';
import { clamp } from '../../src/math.ts';
import warrior from '../../src/art/warrior.svg?raw';

const key = 'posljednji-junak-1876:5';
const logbook = read(key + ':chapters', emptyBook());
const diary = read(key, { vow: 0, story: 0, daily: 0, day: 0, endless: 0, wins: 0, best: 0 });
function calendar() {
  const day = today();
  if (day !== diary.day) {
    diary.day = day;
    diary.daily = 0;
  }
  return day;
}
// Keep the old survival slot under its original name. The main button
// always starts or resumes the campaign, even after upgrading from V5.
const missionKey = key + ':mission',
  challengeKey = key + ':run';
let warned = false;
const onLoad = calendar();
function valid(run: Run | null) {
  if (!run || run.end || !run.hero || !Array.isArray(run.enemies) || !Array.isArray(run.draft)) return null;
  if (run.mode === 'campaign') return run.quest && chapters[run.quest.id] ? run : null;
  if (run.mode === 'daily' && run.day !== onLoad) return null;
  return ['daily', 'endless', 'story'].includes(run.mode) ? run : null;
}
let challenge = valid(read<Run | null>(challengeKey, null));
let saved = valid(read<Run | null>(missionKey, null));
if (saved?.mode !== 'campaign') saved = null;
if (challenge?.mode === 'campaign') {
  saved ??= challenge;
  if (store(missionKey, saved)) store(challengeKey, null);
  challenge = null;
}
const face = warrior.replace('0 0 820 920', '143 3 436 436');
function skill(id: string, mark: string, name: string, button: string) {
  return (
    '<button class="ability ' +
    id +
    '" data-action="' +
    id +
    '" aria-label="' +
    name +
    '"><span>' +
    mark +
    '<b></b></span><small>' +
    name +
    ' <kbd>' +
    button +
    '</kbd></small></button>'
  );
}
const fight =
  '<canvas class="world"></canvas><div id="arena"></div><div class="veil"></div>' +
  '<div class="status"><div class="portrait-inset">' +
  face +
  '</div><div class="gauges"><b>Vuk <strong></strong></b><span class="health"><i></i><small></small></span><span class="experience"><i></i></span></div></div>' +
  '<button data-action="goals" class="run-watch"><b></b><span></span></button><div class="right-tools"><button data-action="stats" aria-label="Bodovi" class="tally">' +
  icon('star') +
  '<b></b></button>' +
  tool('pause', 'Pauza', 'pause') +
  '</div>' +
  '<div class="combo"></div><div class="perks"></div><div class="run-tip"></div><div class="stick"><i></i></div>' +
  '<button class="task" data-action="objective" hidden>' +
  icon('map') +
  '<span></span></button>' +
  '<div class="skills">' +
  skill('call', icon('flag'), 'Poklič', 'E') +
  skill('dash', icon('dash'), 'Juriš', '␣') +
  '</div>';
const ui = new Stage(5, menu, fight, soundtrack, Dusk);
const task = get('.task'),
  instruction = get('.task span'),
  arena = get('#arena'),
  stick = get('.stick'),
  knob = get('.stick i'),
  status = get('.status'),
  life = get('.health i'),
  lifeNum = get('.health small'),
  xp = get('.experience i'),
  timer = get('.run-watch b'),
  stageLabel = get('.run-watch span'),
  total = get('.tally b'),
  lvl = get('.gauges strong'),
  dash = get('.ability.dash'),
  call = get('.ability.call'),
  combo = get('.combo'),
  tip = get('.run-tip'),
  perks = get('.perks');
let b: Basin,
  s: Run,
  press: { id: number; at: Point; move: Point; tap: boolean } | null = null;
const down = new Set<string>();
let rush = false,
  shout = false,
  used = false;
const stepChoice = (m: Mode) => (m === 'daily' ? calendar() : crypto.getRandomValues(new Uint32Array(1))[0]);
const badges = () =>
  Object.keys(s.rank)
    .filter((n) => n !== 'bread')
    .map((k) => medal(k as Gift))
    .join('');
function start(run: Run) {
  s = run;
  used = false;
  press = null;
  rush = shout = false;
  down.clear();
  perks.innerHTML = badges();
  ui.game.classList.toggle('on-route', !!s.quest);
  task.hidden = !s.quest;
  ui.enter();
  if (s.draft.length) offer();
  ui.save();
}
function chapter(id: number) {
  if (id < 0 || id > unlocked(logbook) || !chapters[id]) return;
  start(startMission(id, diary.vow));
}
function newRun(mode: Mode) {
  if (mode === 'campaign') {
    chapter(s?.quest?.id ?? unlocked(logbook));
    return;
  }
  const run = begin(mode, stepChoice(mode), diary.vow);
  start(run);
}
function clear() {
  press = null;
  down.clear();
  rush = shout = false;
  stick.classList.remove('active');
  stick.style.left = stick.style.top = '';
  knob.style.transform = '';
}
function vector() {
  if (press) return press.move;
  const any = (a: string, b: string) => Number(down.has(a) || down.has(b));
  return {
    x: any('KeyD', 'ArrowRight') - any('KeyA', 'ArrowLeft'),
    y: any('KeyS', 'ArrowDown') - any('KeyW', 'ArrowUp'),
  };
}
function drag(e: PointerEvent) {
  if (!press || press.id !== e.pointerId) return;
  const center = press.at;
  const dx = e.clientX - center.x,
    dy = e.clientY - center.y;
  const length = Math.hypot(dx, dy);
  const mag = clamp((length - 4) / Math.max(25, stick.clientWidth * 0.29));
  const ratio = (mag * stick.clientWidth * 0.31) / (length || 1);
  knob.style.transform = 'translate(' + dx * ratio + 'px,' + dy * ratio + 'px)';
  // Inverse-project the stick around Vuk, not around the touch origin.
  const foot = b.locate(s.hero),
    a = b.pick(foot.x + dx * ratio, foot.y + dy * ratio);
  const x = a.x - s.hero.x,
    y = a.y - s.hero.y,
    d = Math.hypot(x, y) || 1;
  press.move = { x: (x * mag) / d, y: (y * mag) / d };
  if (mag > 0.05) {
    used = true;
    press.tap = false;
  }
}
arena.onpointerdown = (e) => {
  if (press || e.button !== 0) return;
  const home = stick.getBoundingClientRect();
  const cx = home.x + home.width * 0.5,
    cy = home.y + home.height * 0.5;
  const snap = Math.hypot(e.clientX - cx, e.clientY - cy) < home.width * 0.57;
  press = {
    id: e.pointerId,
    tap: !snap,
    at: snap ? { x: cx, y: cy } : { x: e.clientX, y: e.clientY },
    move: { x: 0, y: 0 },
  };
  stick.style.left = press.at.x - home.width * 0.5 + 'px';
  stick.style.top = press.at.y - home.height * 0.5 + 'px';
  stick.classList.add('active');
  arena.setPointerCapture(e.pointerId);
  drag(e);
};
arena.onpointermove = drag;
arena.onpointerup = arena.onpointercancel = (e) => {
  if (press?.id !== e.pointerId) return;
  if (press.tap && e.type === 'pointerup' && s.quest) {
    const hit = markers(s).find((pin) => {
      const p = b.locate(pin);
      return Math.abs(p.x - e.clientX) < 46 && p.y - e.clientY < 125 && p.y - e.clientY > -21;
    });
    if (hit && !hit.lit) s.quest.selected = hit.index;
    send(s, hit ?? b.pick(e.clientX, e.clientY));
    used = true;
  }
  clear();
};
ui.layout = () => {
  clear();
  b = new Basin(get<HTMLCanvasElement>('canvas.world'), ui.w, ui.h, s);
};
const set = (el: HTMLElement, v: number) => {
  el.style.transform = 'scaleX(' + clamp(v) + ')';
};
function ability(el: HTMLElement, amount: number, remaining: number) {
  el.style.setProperty('--filled', Math.round(clamp(amount) * 360) + 'deg');
  const value = String(amount < 1);
  if (el.getAttribute('aria-disabled') !== value) el.setAttribute('aria-disabled', value);
  text(get('b', el), remaining > 0 ? Math.ceil(remaining) : '');
}
function refresh() {
  const { now } = s;
  set(life, s.hp / s.spec.health);
  set(xp, s.xp / need(s.level));
  status.classList.toggle('hurt', s.hp < s.spec.health * 0.31);
  text(lvl, 'Nivo ' + s.level);
  text(lifeNum, Math.ceil(s.hp) + ' / ' + s.spec.health);
  text(total, s.kills);
  if (s.quest) {
    const q = s.quest,
      l = chapters[q.id];
    text(timer, l.place);
    text(
      stageLabel,
      l.mission === 'defend' ? 'Četa ' + Math.max(1, q.wave) + '/4' : roman[q.id] + ' · ' + time(now),
    );
    text(instruction, goalText(s));
    text(
      tip,
      q.until > s.now
        ? q.flash
        : !used && now < 8
          ? q.id === 0
            ? 'Dodirni put ili povuci prstom'
            : l.mission === 'fires'
              ? 'Stani u krug da zapališ vatru'
              : l.mission === 'defend'
                ? 'Ostani uz barjak'
                : l.mission === 'caravan'
                  ? 'Kreći se uz karavan'
                  : 'Prati zlatnu strelicu'
          : '',
    );
    text(combo, q.seal ? '✦ Pečat' : s.combo >= 6 && s.chain > 0 ? s.combo + ' u nizu' : '');
  } else {
    text(timer, time(s.mode === 'endless' ? now : Math.ceil(Math.max(0, duration - now))));
    text(
      stageLabel,
      now >= duration && s.mode !== 'endless'
        ? 'Paša ' + s.chiefs + '/2'
        : 'Talas ' + s.step + (s.mode === 'endless' ? '' : ' / 6'),
    );
    text(combo, s.combo >= 6 && s.chain > 0 ? s.combo + ' u nizu' : '');
    const waveTip = s.step % 3 === 0 ? 'Stiže paša!' : 'Talas ' + s.step;
    text(
      tip,
      now < 8 && !used
        ? 'Povuci za kretanje · Vuk napada sam'
        : now > 10.9 && now < 13
          ? 'Izbjegni odron!'
          : now > 30 && now % 30 < 2 && now < duration
            ? waveTip
            : s.power === 100 && !s.shoutDelay && now < 31
              ? 'Poklič je spreman!'
              : '',
    );
  }
  ability(call, Math.min(s.power / 100, 1 - s.shoutDelay / 10), s.shoutDelay);
  ability(dash, 1 - s.nextDash / s.spec.cooldown, s.nextDash);
}
function offer() {
  clear();
  const choices = s.draft
    .map((k, i) => {
      const n = rank(s.rank, k);
      return (
        '<button data-action="pick-' +
        k +
        '">' +
        medal(k) +
        '<span><b>' +
        gifts[k][0] +
        '</b><small>' +
        gifts[k][n ? 2 : 1] +
        '</small></span><em>' +
        (n ? '+' + (n + 1) : 'Novo') +
        '</em><kbd>' +
        (i + 1) +
        '</kbd></button>'
      );
    })
    .join('');
  ui.sheet(
    'Nivo ' + s.level + ' · ' + time(s.now),
    'Izaberi moć',
    '<div class="rows options">' +
      choices +
      '</div>' +
      (s.offers
        ? link('shuffle', 'Novi izbor · 1', 'restart')
        : '<p class="minor">Vrijeme miruje dok biraš.</p>'),
    null,
    'power-sheet',
  );
  ui.save();
}
function pick(k: Gift) {
  if (choose(s, k)) {
    perks.innerHTML = badges();
    ui.close();
    ui.sound.flourish();
    ui.save();
  }
}
function help() {
  ui.sheet(
    'Posljednji junak',
    'Kako igrati',
    '<div class="tips"><p><b>Pohod.</b> Prođi šest različitih zadataka od Grahova do Vučjeg dola. Dodirni opis zadatka za kartu i izaberi cilj do kojeg će Vuk poći.</p><p><b>Zvjezdice.</b> Završi poglavlje, pronađi pečat i stigni na vrijeme. Otključana poglavlja možeš ponovo igrati.</p><p><b>Kretanje.</b> Povuci prstom ili mišem po polju. U pohodu možeš i dodirnuti put ili cilj. Vuk napada sam. Bježi iz crvenih krugova prije odrona.</p><p><b>Moći.</b> Skupi zlatne zvijezde i izaberi dar. Jabuke vraćaju zdravlje, a velika zvijezda privlači sve ostale.</p><p><b>Juriš</b> prolazi kroz obruč. Napuni <b>poklič</b> pobjedama, pa odbij četu od sebe i vrati dio zdravlja.</p><p><b>Tastatura.</b> WASD ili strelice za korak, razmak za juriš, E za poklič, 1–3 za izbor moći, M za kartu, Esc za pauzu.</p></div><p class="minor">Izmišljena priča nadahnuta Vučjim dolom i narodnim predanjima.</p>' +
      primary('close', 'Razumijem', 'check'),
    () => (ui.running ? ui.pause() : ui.close()),
  );
}
function quests() {
  const today = calendar();
  if (challenge?.mode === 'daily' && challenge.day !== today) challenge = null;
  const modes: Exclude<Mode, 'campaign'>[] = ['story', 'daily', 'endless'];
  ui.sheet(
    'Vučji do · 1876',
    'Izazovi',
    (challenge
      ? '<div class="links">' +
        link('resume', 'Nastavi · ' + names[challenge.mode] + ' · ' + time(challenge.now), 'play') +
        '</div>'
      : '') +
      '<div class="rows">' +
      modes
        .map(
          (m, i) =>
            '<button data-action="mode-' +
            m +
            '">' +
            icon(i === 0 ? 'flag' : i === 1 ? 'clock' : 'star') +
            '<span><b>' +
            names[m] +
            '</b><small>' +
            [
              'Šest talasa, dvojica paša i tri minuta.',
              'Isti izazov za sve do ponoći u Crnoj Gori.',
              'Sve veće čete, sve do posljednjeg daha.',
            ][i] +
            '</small></span><strong>' +
            diary[m] +
            '</strong></button>',
        )
        .join('') +
      '</div><p class="minor">Pohod i izazov se čuvaju odvojeno. Prikazani su tvoji najbolji rezultati.</p>' +
      link('vows', 'Zavjeti', 'seal'),
  );
}
function vowsMenu() {
  ui.sheet(
    'Prije boja',
    'Zavjeti',
    '<div class="rows">' +
      vows
        .map(
          (v, i) =>
            '<button data-action="vow-' +
            i +
            '">' +
            icon(v.icon) +
            '<span><b>' +
            v.name +
            '</b><small>' +
            v.text +
            '</small></span>' +
            (diary.vow === i ? icon('check') : '') +
            '</button>',
        )
        .join('') +
      '</div><p class="minor">Zavjet važi od naredne igre. U izazovu dana svi počinju sa zavjetom Gorski vuk.</p>',
  );
}
function campaign() {
  if (ui.running) ui.home(!!saved);
  const i = unlocked(logbook);
  const current = saved?.quest?.id ?? i;
  ui.sheet(
    'Crna Gora · 1876',
    'Pohod',
    chart(
      chapters.map((a) => a.place),
      logbook.stars,
      i,
      current,
    ) +
      '<div class="links">' +
      link('vows', vows[diary.vow].name, 'seal') +
      link('help', 'Uputstvo', 'gamepad') +
      '</div>',
    () => ui.close(),
    'atlas',
  );
}
function brief(id: number) {
  const a = chapters[id];
  if (!a || id > unlocked(logbook)) return;
  const same = saved?.quest?.id === id;
  const before = logbook.times[id]
    ? '<p class="minor">Najbrže · ' + time(logbook.times[id]) + ' · ' + logbook.scores[id] + ' bodova</p>'
    : '';
  ui.sheet(
    roman[id] + ' · ' + a.place,
    a.title,
    stars(logbook.stars[id]) +
      '<p class="lead">' +
      a.story +
      '</p>' +
      '<p class="minor">' +
      a.hint +
      '</p>' +
      before +
      '<div class="targets">' +
      icon('seal') +
      ' Pronađi pečat ' +
      icon('clock') +
      ' ' +
      time(a.par) +
      '</div>' +
      (saved ? '<p class="minor">Novi početak zamijeniće nezavršeno poglavlje.</p>' : '') +
      primary(same ? 'play' : 'start-' + id, same ? 'Nastavi' : 'Kreni') +
      '<div class="links">' +
      link('campaign', 'Karta', 'map') +
      (same
        ? link('start-' + id, 'Ispočetka', 'restart')
        : saved
          ? link('play', 'Nastavi staru igru', 'prev')
          : '') +
      '</div>',
    campaign,
  );
}
function objective() {
  if (!s.quest) return;
  clear();
  const q = s.quest,
    l = chapters[q.id],
    pin = current(s);
  ui.sheet(
    roman[q.id] + ' · ' + l.place,
    goalText(s),
    '<p class="minor">' +
      l.hint +
      '</p>' +
      overview(s) +
      '<div class="targets">' +
      icon('seal') +
      (q.seal ? ' Pečat je tvoj' : ' Pronađi pečat') +
      icon('clock') +
      time(s.now) +
      ' / ' +
      time(l.par) +
      '</div>' +
      '<div class="links">' +
      (pin ? link('walk-' + pin.index, 'Idi do cilja', 'next') : '') +
      link('close', 'Nazad', 'prev') +
      '</div>',
    () => ui.close(),
    'mission-chart',
  );
}
function finishMission() {
  const q = s.quest!,
    a = chapters[q.id],
    won = s.end === 'won',
    final = q.id === chapters.length - 1;
  const n = won ? missionStars(q, s.now) : 0;
  if (won) {
    reward(logbook, q, s.now, score(s));
    store(key + ':chapters', logbook);
    diary.wins++;
  }
  diary.best = Math.max(diary.best, s.longest);
  store(key, diary);
  store(missionKey, null);
  saved = null;
  ui.sound.finish(won);
  const failure =
    s.hp <= 0 ? 'Vuk je pao' : a.mission === 'defend' ? 'Barjak je pao' : 'Karavan je izgubljen';
  ui.sheet(
    roman[q.id] + ' · ' + a.place,
    won ? (final ? 'Pohod je završen!' : 'Pobjeda!') : failure,
    (won ? stars(n) : '') +
      '<div class="stats"><div><b>' +
      time(s.now) +
      '</b>Vrijeme</div><div><b>' +
      s.kills +
      '</b>Pobjede</div><div><b>' +
      score(s) +
      '</b>Bodovi</div></div>' +
      (won
        ? '<div class="targets">' +
          icon(q.seal ? 'check' : 'seal') +
          (q.seal ? ' Pečat pronađen' : ' Bez pečata') +
          icon(withinPar(s.now, a.par) ? 'check' : 'clock') +
          ' Cilj · ' +
          time(a.par) +
          '</div>'
        : '<p class="minor">' + a.hint + '</p>') +
      (won && !final ? '<p class="minor">Slijedi · ' + chapters[q.id + 1].place + '</p>' : '') +
      primary(
        won ? (final ? 'campaign' : 'next') : 'again',
        won ? (final ? 'Pohod' : 'Dalje') : 'Ponovi',
        won ? (final ? 'map' : 'next') : 'restart',
      ) +
      '<div class="links">' +
      (won ? link('again', 'Ponovi', 'restart') : '') +
      (!won || !final ? link('campaign', 'Karta', 'map') : '') +
      link('home', 'Meni', 'home') +
      '</div>',
    null,
  );
}
function stats() {
  return (
    '<div class="stats"><div><b>' +
    s.kills +
    '</b>Pobjede</div><div><b>' +
    s.longest +
    '</b>Najduži niz</div><div><b>' +
    score(s) +
    '</b>Bodovi</div></div>'
  );
}
function summary() {
  clear();
  ui.sheet(
    names[s.mode] + ' · Nivo ' + s.level,
    vows[s.vow].name,
    stats() +
      '<p class="lead">' +
      (s.quest
        ? goalText(s)
        : s.mode === 'endless'
          ? 'Izdrži što duže.'
          : 'Dočekaj zoru i savladaj obojicu paša. Savladano · ' + s.chiefs + '/2') +
      '</p><div class="inventory">' +
      Object.entries(s.rank)
        .map(([k, n]) => '<span>' + medal(k as Gift) + gifts[k as Gift][0] + ' · ' + n + '</span>')
        .join('') +
      '</div>' +
      primary('close', 'Nastavi'),
  );
}
function end() {
  clear();
  if (s.mode === 'campaign') {
    finishMission();
    return;
  }
  const counts = s.mode !== 'daily' || s.day === calendar();
  const won = s.end === 'won',
    best = counts ? diary[s.mode] : 0,
    points = score(s);
  if (counts) diary[s.mode] = Math.max(best, points);
  if (won) diary.wins++;
  diary.best = Math.max(diary.best, s.longest);
  store(key, diary);
  store(challengeKey, null);
  challenge = null;
  ui.sound.finish(won);
  ui.sheet(
    'Talas ' + s.step + ' · ' + time(s.now),
    won ? 'Svanulo je!' : 'Vuk je pao',
    stats() +
      '<p class="lead">' +
      (!counts ? 'Završen je jučerašnji izazov.' : points > best ? 'Novi rekord!' : 'Rekord · ' + best) +
      '</p>' +
      primary('again', 'Ponovi', 'restart') +
      '<div>' +
      link('home', 'Glavni meni', 'home') +
      '</div>',
    null,
  );
}
ui.pause = () => {
  clear();
  ui.save();
  ui.sheet(
    names[s.mode] + ' · ' + time(s.now),
    'Pauza',
    ui.settings() +
      primary('close', 'Nastavi') +
      '<div class="links">' +
      link('help', 'Uputstvo', 'gamepad') +
      link('restart', 'Ispočetka', 'restart') +
      link('home', 'Meni', 'home') +
      '</div>',
  );
};
ui.action = (a) => {
  if (a === 'play') {
    if (saved) start(saved);
    else if (logbook.stars.every(Boolean)) campaign();
    else chapter(unlocked(logbook));
  } else if (a === 'campaign') campaign();
  else if (a.startsWith('chapter-')) brief(Number(a.slice(8)));
  else if (a.startsWith('start-')) chapter(Number(a.slice(6)));
  else if (a === 'next') chapter(s.quest!.id + 1);
  else if (a === 'objective' || (a === 'goals' && s.quest)) objective();
  else if (a.startsWith('walk-')) {
    const p = markers(s).find((p) => p.index === Number(a.slice(5)));
    if (p && s.quest) {
      s.quest.selected = p.index;
      send(s, p);
      used = true;
      ui.close();
    }
  } else if (a === 'home') {
    ui.home(!!saved);
  } else if (a === 'pause') ui.pause();
  else if (a === 'help') help();
  else if (a === 'vows') vowsMenu();
  else if (a.startsWith('vow-')) {
    diary.vow = +a.slice(4);
    store(key, diary);
    ui.close();
    ui.notice(vows[diary.vow].name);
  } else if (a === 'modes') quests();
  else if (a === 'resume' && challenge) {
    if (challenge.mode === 'daily' && challenge.day !== calendar()) quests();
    else start(challenge);
  } else if (a.startsWith('mode-')) {
    const m = a.slice(5) as Mode;
    if (challenge)
      ui.sheet(
        names[m],
        'Nova igra?',
        '<p>Nova igra će zamijeniti sačuvani izazov.</p>' +
          primary('new-' + m, 'Započni') +
          '<div>' +
          link('resume', 'Nastavi izazov', 'prev') +
          '</div>',
        quests,
      );
    else newRun(m);
  } else if (a.startsWith('new-')) newRun(a.slice(4) as Mode);
  else if (a === 'stats' || a === 'goals') summary();
  else if (a === 'dash') rush = true;
  else if (a === 'call') shout = true;
  else if (a === 'shuffle' && redraw(s)) offer();
  else if (a.startsWith('pick-')) pick(a.slice(5) as Gift);
  else if (a === 'restart')
    ui.sheet(
      names[s.mode],
      'Ispočetka?',
      '<p>Trenutna partija će biti izgubljena.</p>' + primary('again', 'Ponovi', 'restart'),
      ui.pause,
    );
  else if (a === 'again') newRun(s.mode);
};
ui.key = (e) => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Space') rush = true;
  if (e.code === 'KeyE') shout = true;
  if (e.code === 'KeyM' && s.quest) {
    objective();
    return;
  }
  down.add(e.code);
  if (e.code.startsWith('Arrow') || ['KeyA', 'KeyS', 'KeyD', 'KeyW'].includes(e.code)) used = true;
};
window.addEventListener('keyup', (e) => down.delete(e.code));
window.addEventListener('keydown', (e) => {
  if (!e.repeat && ui.running && ui.dialog.open && s.draft.length && s.draft[+e.key - 1])
    pick(s.draft[+e.key - 1]);
});
const steps = [clips.step3, clips.step1, clips.step4, clips.step2];
const strikes = [clips.iron1, clips.iron2, clips.iron3];
ui.step = (dt) => {
  const travel = s.hero.travel;
  update(s, { ...vector(), dash: rush, call: shout }, dt);
  rush = shout = false;
  const a = ui.sound;
  // Two contacts for each 95-unit run cycle used by the character animation.
  if (!s.dash && Math.floor(s.hero.travel / 47.5) > Math.floor(travel / 47.5))
    a.sample(steps, 0.126, { gap: 0.115, jitter: 0.095, rate: 1.12 });
  for (const cue of new Set(s.events)) {
    switch (cue) {
      case 'goal':
        a.accent();
        a.chime(1.5, 0.3);
        a.chime(2, 0.25, 0.116);
        break;
      case 'seal':
        a.sample(clips.coin, 0.23);
        a.flourish();
        break;
      case 'cut':
        a.sample(clips.swing, 0.191, { pan: s.hero.face * 0.18, jitter: 0.12, gap: 0.092 });
        a.sample(strikes, 0.147, { pan: s.hero.face * 0.18, wait: 0.061, jitter: 0.151, gap: 0.136 });
        break;
      case 'hit':
        a.accent();
        a.sample(clips.thump, 0.326, { rate: 0.82, jitter: 0.07, gap: 0.168 });
        break;
      case 'dash':
        a.sample(clips.cloth, 0.35, { rate: 1.05, pan: 0.32 * Math.cos(s.dashAngle) });
        break;
      case 'wave':
        a.sample(clips.skin, 0.34, { gap: 0.48 });
        break;
      case 'call':
        a.accent();
        a.sample(clips.roll, 0.37, { rate: 1.29 });
        a.chime(1.5, 0.21, 0.21);
        break;
      case 'boss':
        a.accent();
        a.sample(clips.bell, 0.43, { rate: 0.68, gap: 0.55 });
        break;
      case 'loot':
        a.sample(clips.silver, 0.102, { rate: [1, 1.12, 1.334, 1.498][s.xp % 4], gap: 0.132 });
        break;
      case 'heart':
        a.chime(1.333, 0.167);
        a.chime(2, 0.145, 0.09);
        break;
      case 'hawk':
        a.sample(clips.hawk, 0.137, { pan: 0.3, jitter: 0.117, gap: 0.8 });
        break;
      case 'thunder':
        a.sample(clips.rumble, 0.36, { jitter: 0.093, gap: 0.32 });
        break;
    }
  }
  s.events.length = 0;
  if (s.end) end();
  else if (s.draft.length) {
    offer();
    ui.sound.sample(clips.silver, 0.245, { rate: 1.336 });
  }
};
ui.paint = (dt) => {
  paint(b, s, dt, ui.low);
  refresh();
};
ui.save = () => {
  if (s?.end) return;
  if (s.quest) saved = s;
  else challenge = s;
  if (!store(s.quest ? missionKey : challengeKey, { ...s, fx: [], events: [] }) && !warned) {
    warned = true;
    ui.notice('Pregledač ne dozvoljava trajno čuvanje.');
  }
};
if (saved) get('.start').innerHTML = primary('play', 'Nastavi');
fieldPaper(ui.app);
ui.start();
