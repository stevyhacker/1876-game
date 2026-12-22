import { policy, policyBody } from './privacy.ts';
import { Stage, get, icon, primary } from '../../shared/stage.ts';
import type { Cover } from '../../src/art/cover.ts';
import type { SymbolName } from '../../src/art/icons.ts';
import {
  analyticsButton,
  background,
  bootstrap,
  cameraLabel,
  cameraValue,
  toggleCameraSpace,
  languageButton,
  english,
  online,
  pulse,
  read,
  write,
  restore,
  shop,
  switchLanguage,
  t,
  tactile,
  toggleMetrics,
  vibration,
} from './platform.ts';

export const button = (id: string, html: string, cls = '', disabled = false, label = '') =>
  `<button data-action="${id}" class="${cls}" ${disabled ? 'disabled' : ''} ${label ? 'aria-label="' + label + '"' : ''}>${html}</button>`;
export const action = (id: string, label: string, glyph: SymbolName = 'next', disabled = false) =>
  button(id, icon(glyph) + label, 'ink-action', disabled);
export class MobileStage extends Stage {
  settingsChanged: () => void = () => {};
  activeSave: () => string = () => '';
  entitlementChanged: () => void = () => {};
  constructor(app: 'katun' | 'junak', html: string, game: string, song: string, frame: typeof Cover) {
    super(app === 'katun' ? 6 : 5, html, game, song, frame);
    // File origins may change between native installations. Keep mixer choices
    // alongside the profile, even if the WebView evicts its own storage.
    this.sound.enabled = read('1876.effects', this.sound.enabled);
    this.sound.score = read('1876.music', this.sound.score);
    this.app.classList.add('handheld');
    this.app.addEventListener('click', (e) => {
      const key = (e.target as Element).closest<HTMLButtonElement>('button[data-action]')?.dataset.action;
      if (key === 'sound') write('1876.effects', this.sound.enabled);
      if (key === 'score') write('1876.music', this.sound.score);
    });
    this.cover.el
      .querySelector<HTMLCanvasElement>('canvas.panorama')
      ?.getContext('2d', { willReadFrequently: true });
    get('nav', this.cover.el).setAttribute('aria-label', t('Glavni meni', 'Main menu'));
    if (english) {
      const date = this.cover.el.querySelector('.date');
      if (date) date.innerHTML = 'MONTENEGRO <b>✦</b> 1876';
      const h1 = this.cover.el.querySelector('h1');
      if (h1)
        h1.setAttribute(
          'aria-label',
          (h1.getAttribute('aria-label') ?? '').replace('Crna Gora', 'Montenegro'),
        );
    }
    this.app.addEventListener(
      'click',
      (e) => {
        const node = (e.target as Element).closest<HTMLButtonElement>('button[data-action]');
        if (!node || node.disabled) return;
        pulse();
        switch (node.dataset.action) {
          case 'screen':
          case 'language':
            switchLanguage(this.running ? this.activeSave() : this.dialog.open ? 'settings' : 'menu');
            break;
          case 'tactile':
            vibration();
            this.sync();
            break;
          case 'camera-space':
            toggleCameraSpace();
            this.sync();
            this.resize();
            break;
          case 'consent':
            toggleMetrics();
            this.sync();
            break;
          case 'restore':
            restore();
            break;
          case 'privacy':
            this.sheet('1876', t(policy.cnr.title, policy.en.title), policyBody(english), () => this.settingsChanged());
            break;
          case 'licences':
            this.licences();
            break;
          default:
            return;
        }
        e.stopImmediatePropagation();
      },
      true,
    );
    window.addEventListener('mountain-back', () => {
      if (this.dialog.open) this.dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      else if (this.running) this.pause();
      else background();
    });
    window.addEventListener('mountain-suspend', () => {
      if (this.running) this.save();
      this.suspend();
      this.sound.suspended = true;
      this.sound.level();
    });
    window.addEventListener('mountain-resume', () => {
      this.sound.suspended = false;
      this.sound.level();
      this.last = 0;
    });
    window.addEventListener('mountain-owned', () => this.entitlementChanged());
    window.addEventListener('mountain-store-error', () =>
      this.notice(t('Prodavnica nije dostupna.', 'Store unavailable.')),
    );
    window.addEventListener('mountain-storage-error', () =>
      this.notice(t('Nema prostora za čuvanje.', 'Unable to save progress.')),
    );
    bootstrap(app, () => this.resize());
  }
  sync() {
    super.sync();
    for (const node of this.app.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
      const key = node.dataset.action;
      if (key === 'screen') {
        node.hidden = false;
        languageButton(node);
      }
      // Only the icon needs a name. Text buttons which dismiss a sheet may
      // mean Resume, Continue or Back and already have a localized label.
      if ((key === 'close' && node.classList.contains('tool')) || key === 'sound') {
        const label = key === 'sound' ? t('Zvuk', 'Sound') : t('Zatvori', 'Close');
        node.setAttribute('aria-label', label);
        node.title = label;
      }
      if (key === 'score')
        node.textContent = t('Muzika', 'Music') + ' · ' + (this.sound.score ? t('da', 'on') : t('ne', 'off'));
      if (key === 'tactile')
        node.textContent = t('Vibracija', 'Haptics') + ' · ' + (tactile() ? t('da', 'on') : t('ne', 'off'));
      if (key === 'camera-space') node.textContent = cameraLabel() + ' · ' + cameraValue();
      if (key === 'consent') node.textContent = analyticsButton();
    }
  }
  override close() {
    const menu = this.dialog.open && !this.running;
    super.close();
    if (menu) this.sound.set('menu');
  }
  playLabel(again: boolean) {
    get('.start', this.cover.el).innerHTML = primary(
      'play',
      again ? t('Nastavi', 'Resume') : t('Igraj', 'Play'),
    );
  }
  home(again = false) {
    super.home(again);
    this.playLabel(again);
    this.sync();
  }
  settings() {
    return (
      super.settings() +
      `<div class="mix device-options">${button('tactile', '') + button('licences', t('Licence', 'Licences'))}
  ${button('camera-space', cameraLabel() + ' · ' + cameraValue())}
  ${!online && !shop ? button('privacy', t(policy.cnr.title, policy.en.title)) : ''}
  ${shop ? button('restore', t('Obnovi kupovine', 'Restore purchases')) : ''}
  ${online ? button('consent', analyticsButton()) : ''}</div>` +
      (online
        ? `<p class="fine">${t('Samo zbir pokretanja, povrataka, minuta i ishoda, bez imena i oznaka uređaja.', 'Only session, return, minute and result counts. No names or device IDs.')}</p>`
        : '')
    );
  }
  licences() {
    this.sheet('1876', t('Licence', 'Licences'), '<pre class="permissions"></pre>', () =>
      this.settingsChanged(),
    );
    get('pre.permissions').textContent =
      get('#game-license').textContent + '\n' + get('#font-licenses').textContent;
  }
}
