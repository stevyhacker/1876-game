import { get, text, icon, tool, time } from '../../shared/stage.ts';
import { clamp } from '../../src/math.ts';
import { avatars } from '../core/portraits.ts';
import { english, t, word } from '../core/platform.ts';
import { button } from '../core/shell.ts';
import { need, duration, type Gift } from '../../v5/src/abilities.ts';
import { abilityHint } from '../../v5/src/controls.ts';
import { medal } from '../../v5/src/medals.ts';
import { people, evolutions } from './legacy.ts';
import { counterWindow, type Journey } from './adventure.ts';
import { chapters, roman } from './chronicle.ts';
import * as lang from './language.ts';

const skill = (key: 'call' | 'dash', title: string, letter: string) =>
  button(
    key,
    `<span>${icon(key === 'call' ? 'flag' : 'dash')}<b></b></span><small>${title} <kbd>${letter}</kbd></small>`,
    'ability ' + key,
    false,
    title,
  );
export const arena = `<canvas class="world"></canvas><div id="arena"></div><div class="veil"></div>
 <div class="status">${button('stats', '<img alt="">', 'portrait-inset', false, t('Moći junaka', 'Hero powers'))}<div class="gauges"><b><span></span><strong></strong></b>
 <span class="health"><i></i><small></small></span><span class="experience"><i></i></span></div></div>
 ${button('goals', '<b></b><span></span>', 'run-watch')}
 <div class="right-tools">${button('stats', icon('attack') + '<b></b>', 'tally', false, t('Poraženi', 'Defeated'))}${tool('pause', t('Pauza', 'Pause'), 'pause')}</div>
 <div class="combo"></div><div class="perks"></div><div class="run-tip"></div><div class="stick"><i></i></div>
 ${button('objective', icon('map') + '<span></span>', 'task')}
 <div class="skills">${skill('call', t('Poklič', 'Rally'), 'E')}${skill('dash', t('Juriš', 'Dash'), '␣')}</div>`;
const fmt = (el: HTMLElement, value: number) => {
  const x = Math.round(clamp(value) * 1000) / 1000;
  if (el.dataset.g !== String(x)) {
    el.style.transform = 'scaleX(' + x + ')';
    el.dataset.g = String(x);
  }
};
function ability(el: HTMLElement, amount: number, remaining: number) {
  const fraction = Math.round(clamp(amount) * 360) + 'deg';
  if (el.style.getPropertyValue('--filled') !== fraction) el.style.setProperty('--filled', fraction);
  const value = String(amount < 1);
  if (el.getAttribute('aria-disabled') !== value) el.setAttribute('aria-disabled', value);
  text(get('b', el), remaining > 0 ? Math.ceil(remaining) : '');
}
export function hud(root: HTMLElement) {
  const task = get('.task'),
    instruction = get('.task span'),
    status = get('.status'),
    life = get('.health i'),
    hp = get('.health small'),
    xp = get('.experience i'),
    clock = get('.run-watch b'),
    stage = get('.run-watch span'),
    total = get('.tally b'),
    level = get('.gauges strong'),
    dash = get('.ability.dash'),
    call = get('.ability.call'),
    combo = get('.combo'),
    tip = get('.run-tip'),
    perks = get('.perks');
  const tokens = (s: Journey) => {
    perks.innerHTML = (Object.keys(s.rank) as Gift[])
      .filter((k) => k !== 'bread')
      .map((k) => {
        const fusion = s.learned.some((ok, i) => ok && evolutions[i].mark === k);
        return `<span class="perk${fusion ? ' linked' : ''}">${medal(k)}<i>${s.rank[k]}</i></span>`;
      })
      .join('');
  };
  const setup = (s: Journey) => {
    root.classList.toggle('on-route', !!s.quest);
    task.hidden = !s.quest;
    get<HTMLImageElement>('.portrait-inset img').src = avatars[s.kit.hero];
    text(get('.gauges b span'), people[s.kit.hero].name);
    tokens(s);
  };
  const refresh = (s: Journey, used: boolean) => {
    fmt(life, s.hp / s.spec.health);
    fmt(xp, s.xp / need(s.level));
    status.classList.toggle('hurt', s.hp < s.spec.health * 0.31);
    text(level, lang.level + ' ' + s.level);
    text(hp, Math.ceil(s.hp) + ' / ' + s.spec.health);
    if (total.textContent !== String(s.kills)) {
      text(total, s.kills);
      total.parentElement!.setAttribute('aria-label', t('Poraženi', 'Defeated') + ' · ' + s.kills);
    }
    const q = s.quest,
      now = s.now;
    let msg = now < 8 && !used ? lang.hint(s) : abilityHint(s, used, english);
    if (q) {
      const l = chapters[q.id];
      text(clock, now < 8 && l.place.length < 14 ? l.place : time(now));
      text(
        stage,
        l.mission === 'defend'
          ? lang.wave + ' ' + Math.max(1, q.wave) + '/4'
          : roman[q.id] + (s.elite ? ' ✦' : '') + ' · ★ ' + time(l.par),
      );
      text(instruction, lang.objective(s));
      if (q.until > now) msg = lang.translate(q.flash);
      else if (s.slowed) msg = t('Blato · Usporen korak', 'Mud · Slowed');
      else if (s.haste > 0)
        msg = t('Žar · Brzi zamasi', 'Embers · Quick swings') + ' · ' + Math.ceil(s.haste) + 's';
    } else {
      text(clock, time(s.mode === 'endless' ? now : Math.ceil(Math.max(0, duration - now))));
      text(
        stage,
        now >= duration && s.mode !== 'endless'
          ? t('Paša ', 'Chief ') + s.chiefs + '/2'
          : lang.wave + ' ' + s.step + (s.mode === 'endless' ? '' : ' / 6'),
      );
      if (now > 10.9 && now < 13) msg = t('Izbjegni odron!', 'Dodge the rockfall!');
      else if (now > 30 && now % 30 < 2 && now < duration)
        msg = s.step % 3 === 0 ? t('Stiže paša!', 'A chief approaches!') : lang.wave + ' ' + s.step;
      else if (s.power === 100 && !s.shoutDelay && now < 31) msg = t('Poklič je spreman!', 'Rally is ready!');
    }
    const ready = counterWindow(s);
    dash.classList.toggle('counter', ready);
    if (ready) msg = t('Juriš za protivudar!', 'Dash to counter!');
    else if ((s.counterUntil ?? 0) > now) msg = t('Protivudar!', 'Counter!');
    text(tip, msg);
    text(
      combo,
      q?.seal ? '✦ ' + lang.seal : s.combo >= 6 && s.chain > 0 ? s.combo + t(' u nizu', ' combo') : '',
    );
    ability(call, Math.min(s.power / 100, 1 - s.shoutDelay / 10), s.shoutDelay);
    ability(dash, 1 - s.nextDash / s.spec.cooldown, s.nextDash);
  };
  return { setup, refresh, tokens, discover: (s: Journey) => word(evolutions[s.herald - 1].name) };
}
