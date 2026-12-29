export * from '../../pc/katun/panel.ts';
import { tasksPage as goals, bill } from '../../pc/katun/panel.ts';
import type { Estate } from '../../pc/katun/estate.ts';
import { clean, icon, t } from '../../pc/core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { face } from '../../mobile/katun/graphics.ts';
import { familyWork, proceeds, workSite } from './moba.ts';

export function tasksPage(s: Estate) {
  const page = goals(s);
  const offer = familyWork(s);
  if (!offer) return page;
  const { member, bond, request, tasks, done } = offer;
  const options = tasks.map((task) => {
    const i = workSite(s, task);
    return `<button class="p-btn small" type="button" data-moba="${i}" ${i < 0 ? 'disabled' : ''}>
      ${word(task.title)}${i < 0 ? `<small>${t('Obnavlja se', 'Resting')}</small>` : bill(proceeds(task))}
    </button>`;
  });
  return (
    page +
    `<section class="k-moba${done ? ' complete' : ''}">
    <div>${face(s, member)}<b>${clean(member.name)}<small>${t('Moba', 'Family work')}</small></b>
    <span aria-label="${t('Bliskost', 'Bond')} ${bond}/5">${icon('heart')} ${bond}/5</span></div>
    <p>${word(done?.thanks ?? request)}</p>
    ${
      done
        ? `<div class="k-payoff">${icon('check')} ${word(done.title)} ${bill(proceeds(done))}</div>`
        : `<div class="k-chores">${options.join('')}</div>`
    }
  </section>`
  );
}
