import '../../pc/core/entry.ts';
import '../../pc/katun/main.ts';
import { notify, t } from '../../pc/core/desk.ts';
import { canSave } from './session.ts';

if (__PHONE3D__) {
  const game = document.getElementById('game-license');
  const engine = document.getElementById('three-license');
  if (game && engine) game.textContent += '\n\nThree.js\n' + engine.textContent;
}
let persistent = __PHONE3D__ || canSave();
const showStatus = () => {
  if (persistent) return;
  const label = document.querySelector('.p-homefoot small');
  if (label) label.textContent = t('Samo ova sesija', 'Session only');
};
showStatus();
new MutationObserver(showStatus).observe(document.getElementById('k-home')!, { childList: true });
window.addEventListener('mountain-storage-error', () => {
  persistent = false;
  showStatus();
  notify(
    t(
      'Čuvanje je blokirano. Imanje traje dok je stranica otvorena.',
      'Saving is blocked. This farm lasts until you leave the page.',
    ),
  );
});
window.addEventListener(
  'click',
  (event) => {
    if (persistent || !(event.target instanceof Element) || !event.target.closest('[data-pc="language"]'))
      return;
    event.stopImmediatePropagation();
    notify(
      t(
        'Otvori igru u svom pregledaču i dozvoli čuvanje za promjenu jezika.',
        'Open the game in your browser and allow storage to change language.',
      ),
    );
  },
  true,
);
