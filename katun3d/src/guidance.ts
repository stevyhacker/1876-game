import { el, t } from '../../pc/core/desk.ts';
import { goals } from '../../v6/src/year.ts';
import { canLeave } from '../../pc/katun/estate.ts';
import type { HighlandEstate } from './search.ts';
import { milestone } from './metrics.ts';

const visits = new WeakMap<HighlandEstate, number>();

export const firstSpring = (s: HighlandEstate) => !s.creative && s.year === 1876 && s.season === 0;

// Start with the objectives on the save, so opening a half-finished farm
// never counts as completing a goal. The controller keeps the same estate
// across seasons, but creates a new view on arrival.
export class Guidance {
  private done: boolean[];
  private prompt: HTMLButtonElement;
  private label: HTMLElement;
  private s: HighlandEstate;
  private rail: HTMLElement;

  constructor(main: HTMLElement, s: HighlandEstate, enterFarm: () => void, signal: AbortSignal) {
    this.s = s;
    this.prompt = el<HTMLButtonElement>('.k-onward', main);
    this.label = el('span', this.prompt);
    this.done = goals(s).map((g) => g.done);
    const previous = visits.get(s);
    if (previous !== undefined && previous !== s.season && !s.creative) {
      // The player can advance between two paint updates. A campaign
      // cannot reach its first summer without all three spring goals.
      if (previous === 0 && s.season === 1 && s.year === 1876) milestone('spring_complete');
      milestone('season_advanced', { season: s.season });
    }
    visits.set(s, s.season);
    const world = main.parentElement!;
    this.rail = document.createElement('small');
    this.rail.className = 'k-step';
    el('.k-dock [data-pc="tasks"]', world).append(this.rail);
    // The flock will eventually graze by itself. Keep deliberate goal
    // selections separate from objectives fulfilled by the simulation.
    world.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>('.k-goal');
        if (!button || s.creative) return;
        const index = Number(button.dataset.pc?.split(':')[1]);
        const goal = goals(s)[index];
        if (goal && !goal.done) milestone('goal_selected', { goal: goal.action, season: s.season });
      },
      { capture: true, signal },
    );
    this.prompt.onclick = () => {
      enterFarm();
      el<HTMLButtonElement>('.k-dock [data-pc="tasks"]', world).click();
      const next = world.querySelector<HTMLButtonElement>(
        '.k-goal:not(.complete), .k-footer [data-pc=next]:enabled',
      );
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: 'nearest' });
    };
    world.classList.toggle('k-spring', firstSpring(s));
  }

  update(walking: boolean, compact: boolean) {
    const s = this.s;
    if (s.creative) return;
    const list = goals(s);
    for (const [i, goal] of list.entries()) {
      if (goal.done && !this.done[i]) {
        milestone('first_goal', { goal: goal.action, season: s.season, view: walking ? 'walk' : 'farm' });
        if (firstSpring(s) && canLeave(s)) milestone('spring_complete');
      }
      this.done[i] = goal.done;
    }

    // The desktop estate already displays the current goal. On phones
    // the same action opens the otherwise collapsed Estate drawer.
    this.prompt.hidden = !firstSpring(s) || (walking ? !s.strays?.returned : !compact);
    if (this.prompt.hidden) return;
    const step = list.find((g) => !g.done)?.action;
    const action =
      step === 'herd'
        ? t('Napasi stado', 'Graze the flock')
        : step === 'make-haystack'
          ? t('Podigni sjenik', 'Build a hay shed')
          : step === 'grass'
            ? t('Sakupi sijeno', 'Gather hay')
            : t('Izdig', 'Ascent');
    if (this.rail.textContent !== action) this.rail.textContent = action;
    const text = walking ? t('Ciljevi imanja', 'Farm goals') : t('Imanje', 'Estate') + ' · ' + action;
    if (this.label.textContent !== text) this.label.textContent = text;
  }
}
