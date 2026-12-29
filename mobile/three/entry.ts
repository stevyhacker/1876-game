import { mirror } from './prepare.ts';
import { bootstrap, background } from '../core/platform.ts';

export const steam: PCBoot = { connected: false, cloud: false, workshop: false, store: false, mirror };

bootstrap(__GAME__, () => window.dispatchEvent(new Event('resize')));
window.addEventListener('mountain-back', () => {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.matches('input, textarea, select')) {
    active.blur();
    return;
  }
  const home = document.querySelector('.o-play, #k-home, #j-home, .d-gpu');
  if (!document.querySelector('dialog[open]') && home?.getClientRects().length) {
    background();
    return;
  }
  // Route Back through each game's normal pause / cancel command.
  document.body.dispatchEvent(new KeyboardEvent('keydown', {
    code: 'Escape', key: 'Escape', bubbles: true, cancelable: true,
  }));
});
