import { manual, imminent, onBeat, reserve, recoverTime, targetXP } from './duel.ts';
import { label, legend } from '../core/keys.ts';
import { touchControls } from './input.ts';
import { el, icon, t, tool, tip } from '../core/desk.ts';
import { time } from '../../shared/clock.ts';
import { touchPress } from '../../shared/touch-press.ts';
import { fit } from '../../src/art/cover.ts';
import { oval, type Pen } from '../../src/art/land.ts';
import { ink, stroke } from '../../v2/src/stone.ts';
import { clamp } from '../../src/math.ts';
import { type Gunner, type Party, rate, evolveAt, mastered } from './arms.ts';
import { name, iron, face } from './marks.ts';
import { aidSeconds } from './party.ts';
import { people } from '../../mobile/junak/legacy.ts';
import { need, duration } from '../../v5/src/abilities.ts';
import { markers, current, contested } from '../../v5/src/mission.ts';
import { dist2, terrain, edge, type Point } from '../../v5/src/field.ts';
import { chapters, roman } from './catalog.ts';
import * as lang from '../../mobile/junak/language.ts';

export const projected = (u: number, v: number) => ({ x: (u - 0.5) * 2 * edge.x, y: (v - 0.5) * 2 * edge.y });
export function radar(c: Pen, s: Party, w: number, h: number, wide = false) {
  c.clearRect(0, 0, w, h);
  const sx = w / (edge.x * 2),
    sy = h / (edge.y * 2),
    u = wide ? 1.63 : 1;
  const at = (p: Point) => [w / 2 + p.x * sx, h / 2 + p.y * sy] as const;
  const dot = (p: Point, r: number, tint: string) => {
    const [x, y] = at(p);
    oval(c, tint, x, y, u * r, u * r);
  };
  const pin = (p: Point, r: number, tint: string) => {
    dot(p, r + 1, ink);
    dot(p, r, tint);
  };
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const q = s.quest,
    level = q ? chapters[q.id] : null;
  if (level)
    for (const path of level.roads)
      stroke(
        c,
        '#dcc88c80',
        wide ? 4 : 1.6,
        path.flatMap((p) => [...at(p)]),
      );
  if (wide) {
    for (const stone of terrain(s))
      dot(stone, Math.max(3, (stone.r * sx) / u), stone.kind === 'pine' ? '#466a51' : '#7c7964');
    for (const z of s.zones)
      dot(
        z,
        (z.r * sx) / u,
        z.kind === 'spring' ? '#65def58c' : z.kind === 'bog' ? '#ac82c691' : '#e391607d',
      );
  }
  if (q?.path.length)
    stroke(c, '#bfefffad', wide ? 2 : 1, [...at(s.hero), ...q.path.flatMap((p) => [...at(p)])]);
  for (const m of s.enemies)
    dot(m, m.type === 'chief' ? 3.8 : wide ? 1.85 : 1.3, m.sentry ? '#c67a47' : '#f36542');
  if (q) {
    const focus = current(s);
    for (const spot of markers(s)) {
      if (spot.lit || spot.kind === 'seal') continue;
      const [x, y] = at(spot),
        is = spot.index === focus?.index;
      pin(spot, wide ? 8 : 3.7, is ? '#ffdd6d' : '#e2b85d');
      if (is) {
        c.beginPath();
        c.arc(x, y, (wide ? 11 : 6.4) * u, 0, Math.PI * 2);
        c.strokeStyle = '#ffe5ae';
        c.lineWidth = 1.6;
        c.stroke();
      }
      if (wide) {
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.font = 'bold 15px sans-serif';
        c.fillText(String(spot.index + 1), x, y + 5);
      }
    }
  }
  for (const p of [s, s.ally])
    if (p) pin(p.hero, wide ? 6 : 3.3, !p.hp ? '#f46126' : p === s ? '#ffffed' : '#7fe7ff');
  c.restore();
}
function player(p: Gunner) {
  return `<section class="j-player j-player${p.number}">${face(p.kit.hero)}<div class="j-vitals">
   <div class="j-id"><b>${people[p.kit.hero].name}</b><span class="j-life"></span></div>
   <div class="j-meter"><i></i></div><div class="j-meter j-energy"><i></i></div></div>
   <div class="j-kit"${tip(name(p))}>${iron(p.weapon)}<i></i></div></section>`;
}
const key = (a: string) => `<kbd>${a}</kbd>`;
const parryIcon =
  '<svg class="icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M16 3 28 8Q28 23 16 29 4 23 4 8ZM16 7V24M9 12L16 9 23 12"/></svg>';
const weaponAction = (p: Gunner) => (p.weapon ? t('Pucaj', 'Fire') : t('Zamah', 'Sweep'));
function combatBar(p: Gunner) {
  const pl = p.number;
  const actions = [
    [
      'cut',
      t('Udarac', 'Strike'),
      icon('attack'),
      t('Tri povezana udarca završavaju snažnim zamahom.', 'Time three hits for a finishing blow.'),
    ],
    [
      'guard',
      t('Pariraj', 'Parry'),
      parryIcon,
      t(
        'Pariraj kad zasija znak iznad napadača. Zatim uzvrati udarcem.',
        'Parry when the mark above a foe flashes, then strike to counter.',
      ),
    ],
    ['unleash', weaponAction(p), iron(p.weapon), name(p)],
  ];
  return (
    '<div class="j-stamina" role="meter" aria-label="' +
    t('Izdržljivost', 'Stamina') +
    '" aria-valuemin="0" aria-valuemax="100"><i></i></div>' +
    actions
      .map(
        ([cmd, title, symbol, hint]) =>
          '<button class="j-ability" data-pc="' +
          cmd +
          ':' +
          pl +
          '" data-move="' +
          cmd +
          '"' +
          tip(hint) +
          '><i></i><b>' +
          symbol +
          '</b><small></small><strong>' +
          title +
          '</strong></button>',
      )
      .join('')
  );
}
const skills = (p: Gunner, pl = p.number) =>
  `<div class="j-skills j-skills${pl}">${manual ? combatBar(p) : ''}${[0, 1].map((i) => `<button data-pc="${i ? 'call' : 'dash'}:${pl}" data-action-key="${i}" class="j-ability"><i></i><b>${icon(i ? 'flag' : 'dash')}</b><small></small><strong>${i ? t('Poklič', 'Rally') : t('Juriš', 'Dash')}</strong></button>`).join('')}</div>`;
export function create(s: Party, touch = touchControls()) {
  const brief = `<button id="j-brief" data-pc="orders"${touch ? '' : tip(t('Karta i zadaci', 'Map and objectives') + ' · M')}><small></small><b></b><i></i></button>`;
  const shortcut = manual && !__PHONE3D__ && !s.ally && s.quest;
  const destination = t('Prati cilj', 'Travel to objective');
  const travel =
    (touch || shortcut) && s.quest
      ? `<button class="d-next" data-pc="navigate" aria-label="${destination}"${touch ? '' : tip(destination)}>
        <svg viewBox="0 0 30 30" aria-hidden="true"><path d="m4 14 22-10-10 22-2-10z" fill="currentColor"/></svg>
        ${touch ? '' : `<kbd data-legend="G">${label('KeyG')}</kbd>`}
      </button>`
      : '';
  return `<div class="j-sky"></div>${player(s)}${s.ally ? player(s.ally) : ''}
   ${touch || shortcut ? `<div class="d-mission">${brief}${travel}</div>` : brief}
   <button id="j-time" data-pc="orders">${icon('clock')}<span></span> <b></b></button>
   ${tool('pause', 'pause', t('Predah', 'Pause') + (touch ? '' : ' · Esc'), 'j-pause')}
   <div id="j-growth"><b></b><div class="j-meter"><i></i></div><small></small></div>
   <div id="j-message"></div><div id="j-score"></div>
   <button id="j-radar" data-pc="orders"${touch ? '' : tip(t('Pregled', 'Overview') + ' · M')} aria-label="${t('Karta', 'Map')}"><canvas></canvas>${touch ? '' : `<kbd data-legend="M">${legend('M')}</kbd>`}</button>
   ${touch && !s.ally ? '<div class="d-stick d-rest" aria-hidden="true"><i></i></div>' : ''}
   ${skills(s)}${s.ally ? skills(s.ally) : ''}`;
}
const put = (node: HTMLElement, value: string) => {
  if (node.textContent !== value) node.textContent = value;
};
const width = (node: HTMLElement, val: number) => {
  const k = String(Math.round(clamp(val) * 1000) / 10) + '%';
  if (node.style.width !== k) node.style.width = k;
};
function bind(p: Gunner, field: Party, touch: boolean) {
  const root = el('.j-player' + p.number);
  const hp = el('.j-life', root),
    life = el('.j-meter i', root),
    energy = el('.j-energy i', root),
    kit = el('.j-kit', root),
    reload = el('.j-kit i', root);
  const btn = [0, 1].map((i) => {
    const b = el('.j-skills' + p.number + ' [data-action-key="' + i + '"]');
    return { b, m: el('i', b), clock: el('small', b) };
  });
  const bar = el('.j-skills' + p.number);
  const meter = manual ? el('.j-stamina', bar) : null;
  const moves = manual
    ? [...bar.querySelectorAll<HTMLElement>('[data-move]')].map((b) => ({
        b,
        key: el('small', b),
        fill: el('i', b),
      }))
    : [];
  const actionKeys = p.number === 1 ? ['KeyJ', 'KeyK', 'KeyL'] : ['Comma', 'Period', 'Slash'];
  const keys = p.number === 1 ? ['Space', 'E'] : ['R Shift', 'Enter'];
  return (pad: boolean) => {
    root.classList.toggle('fallen', !p.hp);
    put(
      hp,
      p.hp || !field.ally
        ? Math.ceil(p.hp) + ' / ' + p.spec.health
        : t('Pomoć', 'Help') + ' ' + Math.floor((100 * p.aid) / aidSeconds) + '%',
    );
    width(life, p.hp ? p.hp / p.spec.health : p.aid / aidSeconds);
    width(energy, p.power / 100);
    if (typeof __DIORAMA__ !== 'undefined' && __DIORAMA__) {
      const label = String(Math.floor(p.power));
      if (energy.parentElement!.dataset.power !== label) energy.parentElement!.dataset.power = label;
    }
    width(reload, 1 - p.reload / rate(p));
    const d = p.duel;
    if (meter && d) {
      width(meter.firstElementChild as HTMLElement, d.stamina / 100);
      meter.classList.toggle('low', d.tired > 0 || d.stamina < reserve.cut);
      const value = String(Math.round(d.stamina));
      if (meter.getAttribute('aria-valuenow') !== value) meter.setAttribute('aria-valuenow', value);
      for (const [i, node] of moves.entries()) {
        const cap = touch ? '' : pad ? ['RT', 'LT', 'RB'][i] : label(actionKeys[i]);
        if (cap && node.key.dataset.label !== cap) {
          node.key.innerHTML = key(cap);
          node.key.dataset.label = cap;
        }
        const time =
          i === 0
            ? d.cooldown / Math.max(0.05, d.duration)
            : i === 1
              ? d.guardWait / recoverTime
              : p.reload / rate(p);
        const cost = [d.counter ? 0 : reserve.cut, reserve.guard, reserve.weapon][i];
        const ready =
          time <= 0 && d.stamina >= cost && !p.dash && !d.contact && (!d.cooldown || (i === 1 && !!d.surge));
        node.fill.style.height = Math.round(100 * clamp(1 - time)) + '%';
        node.b.classList.toggle('ready', ready);
        node.b.classList.toggle('sweet', (i === 0 && (d.counter > 0 || onBeat(d))) || (i === 1 && !!d.guard));
        if (i === 1) node.b.classList.toggle('danger', ready && field.enemies.some((m) => imminent(m, p)));
        node.b.classList.toggle('spent', d.stamina < cost);
        if (i === 2 && node.b.dataset.tip !== name(p)) node.b.dataset.tip = name(p);
      }
    }
    if (kit.dataset.tip !== name(p)) kit.dataset.tip = name(p);
    kit.classList.toggle('evolved', p.path > 0);
    for (const [i, q] of btn.entries()) {
      const amount = i ? Math.min(p.power / 100, 1 - p.shoutDelay / 10) : 1 - p.nextDash / p.spec.cooldown;
      const cooldown = i ? p.shoutDelay : p.nextDash;
      q.m.style.height = Math.round(clamp(amount) * 100) + '%';
      q.b.classList.toggle('ready', amount >= 1 && (!d || i === 1 || d.stamina >= reserve.dash));
      const label =
        cooldown > 0
          ? Math.ceil(cooldown) + 's'
          : i && amount < 1
            ? Math.floor(amount * 100) + '%'
            : touch
              ? ''
              : key(pad ? (i ? 'X' : 'A') : legend(keys[i]));
      if (q.clock.dataset.label !== label) {
        q.clock.dataset.label = label;
        q.clock.innerHTML = label;
      }
    }
  };
}
export function display(s: Party) {
  const hud = el('#j-hud');
  const touch = touchControls();
  delete hud.dataset.cue;
  hud.innerHTML = create(s, touch);
  if (touch) touchPress(el('.j-pause', hud), 'secondary');
  hud.classList.toggle('touch', touch);
  hud.classList.toggle('duo', !!s.ally);
  const p1 = bind(s, s, touch),
    p2 = s.ally ? bind(s.ally, s, touch) : null;
  const timer = el('#j-time span'),
    tally = el('#j-time b'),
    brief = el('#j-brief b'),
    where = el('#j-brief small'),
    bar = el('#j-brief i');
  const xp = el('#j-growth i'),
    rank = el('#j-growth b'),
    count = el('#j-growth small'),
    points = el('#j-score');
  const note = el('#j-message'),
    map = el<HTMLCanvasElement>('#j-radar canvas');
  const ctx = fit(map, 178, 118, 2);
  let last = -1;
  return (pads: number) => {
    if (!s.end && last >= 0 && s.now - last < 0.042) return;
    last = s.now;
    const q = s.quest,
      here = q ? chapters[q.id] : null;
    p1(pads >= 1 && (!s.ally || pads > 1));
    p2?.(pads > 0);
    put(timer, time(s.now));
    put(tally, '✦ ' + s.kills);
    const threshold = manual ? targetXP(s) : need(s.level);
    const full = !Number.isFinite(threshold);
    put(rank, lang.level + ' ' + s.level);
    put(count, full ? t('Puno', 'Full') : s.xp + ' / ' + threshold);
    width(xp, full ? 1 : s.xp / threshold);
    put(
      points,
      q?.seal ? '✦ ' + lang.seal : s.combo >= 5 && s.chain > 0 ? s.combo + t(' u nizu', ' combo') : '',
    );
    if (q && here) {
      const target =
        here.mission === 'defend'
          ? lang.wave + ' ' + Math.max(1, q.wave) + '/4'
          : (__JUNAK_HOSTED__ ? '★ ' : '') + time(here.par);
      put(
        where,
        roman[q.id] +
          '  ·  ' +
          here.place +
          (s.elite ? '  ✦  ' + lang.elite : '') +
          '  ·  ' +
          (touch ? time(s.now) + (here.mission === 'defend' || __JUNAK_HOSTED__ ? ' · ' : ' / ') : '') +
          target,
      );
      put(brief, lang.objective(s));
      if (['defend', 'caravan'].includes(here.mission)) width(bar, q.protect / 100);
      else width(bar, q.done / 3);
    } else {
      put(
        where,
        lang.modeName(s.mode) +
          (s.mode === 'endless'
            ? touch
              ? ' · ' + time(s.now)
              : ''
            : ' · ' + time(Math.max(0, duration - s.now))),
      );
      put(
        brief,
        s.now >= duration && s.mode !== 'endless'
          ? t('Savladaj paše', 'Defeat the chiefs') + ' ' + s.chiefs + '/2'
          : lang.wave + ' ' + s.step + (s.mode === 'endless' ? '' : '/6'),
      );
      width(bar, s.mode === 'endless' ? (s.now % 30) / 30 : s.now / duration);
    }
    const hurt = s.ally && (!s.hp || !s.ally.hp);
    let msg =
      !s.ally && s.now < 5
        ? pads
          ? t(
              'Lijeva palica · Kretanje     A · Juriš     X · Poklič',
              'Left stick · Move     A · Dash     X · Rally',
            )
          : legend(
              t(
                'WASD · Kretanje     Razmak · Juriš     E · Poklič',
                'WASD · Move     Space · Dash     E · Rally',
              ),
            )
        : '';
    if (touch && !s.ally && s.now < 6.6) {
      msg = q
        ? t('Povuci za kretanje · Dodirni cilj', 'Drag to move · Tap a destination')
        : t('Povuci za kretanje · Dodirni za udarac', 'Drag to move · Tap Strike to attack');
    } else if (manual && !s.ally && s.now < 6.6) {
      msg = pads
        ? t('RT · Udarac     LT · Pariraj     RB · ', 'RT · Strike     LT · Parry     RB · ') +
          weaponAction(s)
        : legend(
            t(
              'WASD · Kretanje     J · Udarac     K · Pariraj     L · ',
              'WASD · Move     J · Strike     K · Parry     L · ',
            ) + weaponAction(s),
          );
    }
    if (manual && s.duel && !s.ally && s.now >= 6.6) {
      const d = s.duel,
        strike = pads ? 'RT' : label('KeyJ'),
        parry = pads ? 'LT' : label('KeyK');
      if (s.now < 11 && !d.parries)
        msg = touch
          ? t('Pariraj na zlatni znak, pa udari', 'Tap Parry on gold, then Strike')
          : parry +
            t(' · Pariraj na zlatni znak', ' · Parry on gold') +
            '   ' +
            strike +
            t(' · Uzvrati', ' · Counter');
      else if (s.now < 15 && !d.finishers)
        msg = touch
          ? t('Udari kad zasija romb · Poveži tri udarca', 'Tap Strike on each diamond · Chain three hits')
          : strike +
            t(
              ' · Udari kad zasija romb. Treći udarac je završni.',
              ' · Strike as each diamond lights up. The third hit finishes the chain.',
            );
      else if (!s.path && s.kills >= evolveAt && !mastered(s) && s.kills < evolveAt + 7) {
        msg = t(
          'Razvoj oružja · Pogodi protivudarom ili završnim udarcem',
          'Weapon upgrade · Land a counter or finisher',
        );
      }
    }
    if (manual && q) {
      const goal = current(s);
      if (
        goal &&
        ['letter', 'fire'].includes(goal.kind) &&
        contested(s, goal) &&
        [s, s.ally].some((p) => p && p.hp && dist2(p.hero, goal) < 99 ** 2)
      )
        msg = t('Raščisti krug oko cilja', 'Clear the guards from the objective');
      if (__JUNAK_HOSTED__ && s.tutorial && q.id === 0 && s.duel) {
        const d = s.duel;
        const route = touch
          ? t('Dodirni strelicu', 'Tap the arrow')
          : pads
            ? t('Pomjeri lijevu palicu', 'Move the left stick')
            : legend(t('WASD ili G', 'WASD or G'));
        const strike = touch ? t('Udarac', 'Strike') : pads ? 'RT' : label('KeyJ');
        const parry = touch ? t('Pariraj', 'Parry') : pads ? 'LT' : label('KeyK');
        const near = s.enemies.some((m) => m.hp > 0 && dist2(m, s.hero) <= (s.spec.radius + 6) ** 2);
        let cue = '';
        if (!near) {
          cue = q.path.length ? '' : 'route';
          msg = q.path.length
            ? touch
              ? t('Dodirni Udarac kad priđu', 'Tap Strike when the guards close in')
              : strike + t(' · Udari kad priđu', ' · Strike when the guards close in')
            : route +
              (q.done === 3
                ? t(' · Do kule sa barjakom', ' · Deliver to the tower')
                : q.done
                  ? t(' · Do sljedećeg pisma', ' · Find the next letter')
                  : t(' · Priđi pismu', ' · Reach the letter'));
        } else if (!q.done || !s.kills) {
          cue = 'strike';
          msg = strike + t(' · Jedan pritisak, jedan zamah', ' · One tap per swing');
          if (d.attacks && !d.finishers)
            msg = strike + t(' · Ponovi na zlatni znak', ' · Swing again on gold');
          if (s.hp < s.spec.health && !d.parries && s.enemies.some((m) => imminent(m, s))) {
            cue = 'guard';
            msg = parry + t(' · Na zlatni znak, pa ', ' · On gold, then ') + strike;
          }
        } else if (!s.weapon && !s.reload) {
          msg =
            (touch ? weaponAction(s) : pads ? 'RB' : label('KeyL')) +
            t(' · Odbij stražu', ' · Push the guards back');
        }
        if (d.counter > 0) cue = 'strike';
        if (hud.dataset.cue !== cue) hud.dataset.cue = cue;
      }
    }
    if (q && q.until > s.now) msg = lang.translate(q.flash);
    if (s.slowed) msg = t('Blato usporava korak', 'Slowed by mud');
    if (hurt) msg = t('Pomozi saborcu. Ostani u krugu.', 'Revive your partner. Stay in the circle.');
    if (manual && s.duel && !s.ally) {
      if (s.duel.tired > 0)
        msg = t('Udahni · Izdržljivost se obnavlja', 'Catch your breath · Stamina is recovering');
      if (s.duel.counter > 0)
        msg = touch
          ? t('Udari za protivudar!', 'Tap Strike to counter!')
          : (pads ? 'RT' : label('KeyJ')) + t(' · Uzvrati!', ' · Counter!');
    }
    put(note, msg);
    radar(ctx, s, 178, 118);
  };
}
