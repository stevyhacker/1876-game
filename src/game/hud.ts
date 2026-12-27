import { icon, tool } from '../art/icons.ts';
import { symbols, verbs } from './chapters.ts';
import type { Move } from './chapters.ts';
import { LIFE } from './simulation.ts';
import type { Run } from './simulation.ts';
import { clamp } from '../math.ts';
import { touchPress } from '../../shared/touch-press.ts';

const moves: Move[] = ['jump', 'dash', 'attack'];
export const keyNames = { jump: 'Space', dash: 'Shift', attack: 'J' };
export const actionKeys: Record<string, Move> = {
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyS: 'dash',
  ArrowDown: 'dash',
  KeyK: 'dash',
  KeyJ: 'attack',
  KeyX: 'attack',
  Enter: 'attack',
  ArrowRight: 'attack',
};

export const format = (v: number) => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');

const prompts = { wall: 'Preskoči suvozid', guard: 'Odbij napad', volley: 'Izmakni se', duel: 'Dvoboj' };
const messages = { jump: 'Preskoči', attack: 'Udari', dash: 'Izmakni se' };

export const hudHTML = `
  <div class="topline">
    <div class="vitals"><div class="hearts">${icon('heart').repeat(LIFE)}</div>
      <div class="tokens">${icon('seal')}<b id="count">0 / 3</b><span id="chain" hidden></span></div>
    </div>
    <div class="route"><strong id="location"></strong><div class="route-line"><i></i><b></b>${icon('flag')}</div></div>
    <div class="top-end"><div class="points"><small>Bodovi</small><b id="score">0</b></div>${tool('pause', 'Pauza', 'pause')}</div>
  </div>
  <div id="mission" class="announcement"></div>
  <div id="prompt" role="status" hidden></div>
  <div id="duel" hidden><span id="duel-title"></span><div class="stages"></div><div id="command"></div></div>
  <div class="controls">
    ${moves.map((move) => `<button class="move ${move}" data-move="${move}" aria-label="${verbs[move]}"><span class="pad">${icon(move)}</span><span class="label">${verbs[move]} <kbd>${keyNames[move]}</kbd></span></button>`).join('')}
  </div>
`;

function setText(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value;
}
export class Hud {
  el: HTMLElement;
  root: HTMLElement;
  hearts: SVGElement[];
  count: HTMLElement;
  chain: HTMLElement;
  score: HTMLElement;
  route: HTMLElement;
  mission: HTMLElement;
  clue: HTMLElement;
  duel: HTMLElement;
  prompt: HTMLElement;
  pads: HTMLButtonElement[];
  lastTip = '';
  lastDuel = '';

  constructor(el: HTMLElement) {
    this.el = el;
    this.el.innerHTML = hudHTML;
    const get = (selector: string) => this.el.querySelector<HTMLElement>(selector)!;
    touchPress(get('[data-action="pause"]'), 'secondary');
    this.root = get('.hearts');
    this.hearts = [...this.root.querySelectorAll('svg')];
    this.count = get('#count');
    this.chain = get('#chain');
    this.score = get('#score');
    this.route = get('.route-line');
    this.mission = get('#mission');
    this.clue = get('#prompt');
    this.duel = get('#duel');
    this.prompt = get('#command');
    this.pads = [...el.querySelectorAll<HTMLButtonElement>('.move')];
  }
  begin(run: Run) {
    const ch = run.chapter;
    this.hearts.forEach((h, i) => h.classList.toggle('unused', i >= run.maxLife));
    this.el.querySelector('#location')!.textContent = ch.numeral + ' · ' + ch.name;
    const title = run.heroic ? 'Junački pohod' : ch.when;
    this.mission.innerHTML = `<small>${title}</small><strong>${ch.mission}</strong>`;
    this.mission.hidden = false;
    this.lastTip = this.lastDuel = '';
    this.update(run);
  }
  update(run: Run) {
    const inPlay = run.state === 'playing';
    const ch = run.chapter;
    this.hearts.forEach((h, i) => h.classList.toggle('empty', run.hp <= i));
    const health = `Zdravlje ${run.hp} od ${run.maxLife}`;
    if (this.root.getAttribute('aria-label') !== health) this.root.setAttribute('aria-label', health);
    setText(this.count, run.seals + ' / 3');
    this.chain.hidden = run.chain < 2;
    if (run.chain >= 2) setText(this.chain, `Niz ${run.chain}${run.multiplier > 1 ? '  ×' + run.multiplier : ''}`);
    setText(this.score, format(run.score));
    this.route.style.setProperty('--progress', (run.progress * 100).toFixed(2) + '%');
    const e = run.target;
    const timing = e ? run.approach(e) : Infinity;
    const first = !run.heroic && e && !run.seen.has(e.kind) && e.kind !== 'duel';
    const cue = e && run.cue(e, timing);
    // Resuming a later chapter can introduce a tutorial on a shorter approach.
    if (!this.mission.hidden) {
      const remaining = Math.min(2.52 - run.clock, timing - (first ? 1.05 : 0.61));
      this.mission.style.opacity = clamp(remaining * 2.8).toString();
      this.mission.hidden = remaining <= 0;
    }
    const d = run.duel;
    const canAct = cue === 'ready';
    let ready: Move | null = canAct && e ? symbols[e.kind] : null;
    const hint = first && cue && timing <= 1.04;
    this.clue.hidden = !hint;
    if (e && hint) {
      const move = symbols[e.kind];
      const tip = canAct ? prompts[e.kind] : 'Sačekaj zlatni znak';
      if (this.lastTip !== tip) {
        this.lastTip = tip;
        this.clue.innerHTML = canAct
          ? `${icon(move)}<span>${tip}</span><kbd>${keyNames[move]}</kbd>`
          : `<span>${tip}</span>`;
        this.clue.classList.toggle('ready', canAct);
      }
    }
    this.duel.hidden = !d || !inPlay;
    if (d && inPlay) {
      const state = d.phase + d.index + d.good + d.points;
      const cmd = run.signal!;
      if (d.phase === 'signal') ready = cmd;
      if (this.lastDuel !== state) {
        this.lastDuel = state;
        const title = ch.name === 'Vučji do' && d.enemy.x / ch.length > 0.9 ? 'Posljednji dvoboj' : 'Dvoboj';
        this.duel.querySelector('#duel-title')!.textContent = title;
        const done = d.index + Number(d.phase === 'break' && d.good);
        this.duel.querySelector('.stages')!.innerHTML = d.enemy
          .sequence!.map((_, i) => `<i class="${i < done ? 'full' : i === done ? 'next' : ''}"></i>`)
          .join('');
        this.prompt.className = d.phase;
        if (d.phase === 'signal')
          this.prompt.innerHTML = `${icon(cmd)}${messages[cmd]}!<kbd>${keyNames[cmd]}</kbd>`;
        else if (d.phase === 'break')
          this.prompt.textContent = d.points
            ? 'Odlično!  +' + format(d.points)
            : d.good
              ? 'Odlično!'
              : 'Pokušaj opet';
        else this.prompt.textContent = 'Spremi se…';
      }
      this.prompt.style.setProperty('--time', 100 * clamp(1 - d.clock / d.duration) + '%');
      this.duel.classList.toggle('aloft', run.airborne > 18);
    }
    this.el.classList.toggle('finished', !inPlay);
    for (const pad of this.pads) {
      const move = pad.dataset.move as Move;
      const active = move === 'jump' ? !run.grounded : move === 'attack' ? run.strike > 0 : run.dodge > 0;
      pad.classList.toggle('pressed', active);
      pad.classList.toggle('primed', ready === move && !active);
      pad.classList.toggle('cooldown', move === 'dash' && !d && run.recovery > 0 && run.dodge === 0);
    }
  }
}
