import { policyBody } from '../../mobile/core/privacy.ts';
import { cameraLabel, cameraValue, toggleCameraSpace, pulse } from '../../mobile/core/platform.ts';
import { steam } from './entry.ts';
import { awards } from './medals.ts';
import { badge } from './engraving.ts';
import { legend, bindings, rebind, defaults, usable, logical } from './keys.ts';
import { t, english, read, write, clean, switchLanguage } from '../../mobile/core/platform.ts';
import { icon, type SymbolName } from '../../src/art/icons.ts';
import type { Music } from '../../src/game/music.ts';
export { t, english, clean, read, write, icon, steam };
export const el = <T extends HTMLElement = HTMLElement>(selector: string, parent: ParentNode = document) =>
  parent.querySelector<T>(selector)!;
export const fmt = (n: number) => String(n).padStart(2, '0');
export const time = (s: number) => Math.floor(s / 60) + ':' + fmt(Math.floor(s % 60));
export const key = (s: string) => `<kbd data-legend="${clean(s)}">${clean(legend(s))}</kbd>`;
export const tip = (s: string) => (s ? ` data-tip="${clean(s)}"` : '');
export function button(cmd: string, label: string, theme = '', hint = '', disabled = false) {
  return `<button type="button" data-pc="${clean(cmd)}" class="p-btn ${theme.replace('primary', 'p-primary')}"${tip(hint)}${disabled ? ' disabled' : ''}>${label}</button>`;
}
export function tool(cmd: string, which: SymbolName, label: string, theme = '') {
  return `<button type="button" data-pc="${cmd}" class="p-tool ${theme}" aria-label="${clean(label)}"${tip(label)}>${icon(which)}</button>`;
}
export const pic = (name: SymbolName, label: string) => icon(name) + '<span>' + label + '</span>';
export const locale = () =>
  button(
    'language',
    english ? 'Crnogorski' : 'English',
    'small p-text',
    t('Promijeni jezik', 'Change language'),
  );
export const gold = (n: number | string) => `<span class="p-money"><i></i>${n}</span>`;
export const status = () =>
  __DEMO__
    ? t('Besplatni demo', 'Free demo')
    : steam.connected
      ? steam.cloud
        ? 'Steam Cloud'
        : 'Steam'
      : t(__PHONE3D__ ? 'Na uređaju' : 'Na računaru', 'Local save');
const catalog = awards[__GAME__];
const earned = read<Record<string, number>>('pc.medals', {});
const preferences = {
  music: 70,
  effects: 85,
  motion: !matchMedia('(prefers-reduced-motion:reduce)').matches,
  ...read<Partial<{ music: number; effects: number; motion: boolean }>>('pc.prefs', {}),
};
export const reduced = () => !preferences.motion;
const persist = () => write('pc.prefs', preferences);
export const badgeCount = () => catalog.filter((a) => earned[a[0]]).length + '/' + catalog.length;
let alerting = 0;
let help: HTMLElement | undefined;
let panel: HTMLDialogElement;
let song: Music;
let previous: HTMLElement | null = null;
let listening = '';
let afterClose: () => void = () => {};
let pausePage: { title: string; body: string; resume: () => void; child: boolean } | undefined;
let onSuspend: () => void = () => {};
let changeLocale: () => void = () => switchLanguage('menu');
let openHelp = () => {};
const queue: string[] = [];
function flashNext() {
  if (!queue.length) {
    alerting = 0;
    return;
  }
  const node = el('#p-notice');
  node.textContent = queue.shift()!;
  node.classList.add('alive');
  alerting = window.setTimeout(() => {
    node.classList.remove('alive');
    alerting = window.setTimeout(flashNext, 200);
  }, 2450);
}
export function notify(label: string) {
  if (!label || queue.at(-1) === label) return;
  if (queue.length < 5) queue.push(label);
  if (!alerting) flashNext();
}
export function earn(id: string) {
  if (__DEMO__ || earned[id]) return;
  const award = catalog.find((row) => row[0] === id);
  if (!award) throw Error('Unknown medal ' + id);
  earned[id] = Date.now();
  write('pc.medals', earned);
  window.highlands?.unlock(id);
  notify('✦ ' + t('Odlikovanje', 'Achievement') + '  ·  ' + award[english ? 2 : 1]);
}
export const openDesk = () => !!panel?.open;
export function closeDesk() {
  if (!panel.open) return;
  pausePage = undefined;
  listening = '';
  if (help) {
    help.hidden = true;
    document.body.append(help);
  }
  document.body.append(el('#p-notice'));
  panel.close();
  panel.innerHTML = '';
  const cb = afterClose;
  afterClose = () => {};
  cb();
  previous?.focus({ preventScroll: true });
  previous = null;
}
// Keep the dialog open when backing out of settings or help during a game.
// Programmatic closeDesk() calls (restart, leave game) still exit the whole menu.
export function pauseMenu(title: string, body: string, resume: () => void) {
  modal(title, body, true, resume);
  pausePage = { title, body, resume, child: false };
}
export function dismissDesk() {
  if (!pausePage?.child) return closeDesk();
  const { title, body, resume } = pausePage;
  pauseMenu(title, body, resume);
  panel.querySelector<HTMLElement>('.p-primary')?.focus({ preventScroll: true });
}
export function modal(title: string, body: string, small = false, done?: () => void) {
  if (pausePage) pausePage.child = true;
  if (!panel.open) previous = document.activeElement as HTMLElement | null;
  listening = '';
  if (done) afterClose = done;
  panel.className = 'p-pane' + (small ? ' compact' : '');
  const notice = el('#p-notice');
  if (help) help.hidden = true;
  panel.innerHTML = `<header class="p-title"><h2 id="p-heading">${title}</h2>${tool('closeDesk', 'close', t('Zatvori', 'Close') + ' · Esc')}</header><div class="p-inside">${body}</div>`;
  panel.append(notice);
  if (help) panel.append(help);
  if (!panel.open) panel.showModal();
  if (help) help.hidden = true;
  panel.scrollTop = 0;
}
function apply() {
  song.effectsVolume = preferences.effects / 100;
  song.musicVolume = preferences.music / 100;
  song.level();
  document.documentElement.classList.toggle('p-still', !preferences.motion);
}
function achievements() {
  modal(
    t('Odlikovanja', 'Achievements') + '   ·   ' + badgeCount(),
    `<div class="p-medals">${catalog
      .map(([id, m, e, a, b]) => {
        const unlocked = earned[id];
        return `<article class="p-medal ${unlocked ? 'won' : ''}">${badge(id, Boolean(unlocked))}<div><b>${t(m, e)}</b><span>${t(a, b)}</span></div></article>`;
      })
      .join('')}</div>`,
  );
}
function volume(type: 'effects' | 'music', label: string) {
  return `<label class="p-slider"><b>${label}</b><input aria-label="${label}" type="range" min="0" max="100" step="5" value="${preferences[type]}" data-level="${type}"><output>${preferences[type]}%</output></label>`;
}
function shortcuts(wait = '', restore = '') {
  const scroll = panel.querySelector('.p-bindings')?.parentElement?.scrollTop ?? 0;
  const listen = t('Pritisni taster', 'Press a key');
  const rule = t(
    'Izaberi komandu i pritisni slovo ili razmak. Zauzeti tasteri mijenjaju mjesta. Esc prekida izmjenu.',
    'Select an action, then press a letter or Space. Assigned keys swap places. Esc cancels an edit.',
  );
  const rows = bindings()
    .map(
      ({ code, name, cap, changed }) =>
        `<div><span>${name}</span>${button('remap:' + code, code === wait ? listen : cap, 'small ' + (code === wait ? 'brass' : changed ? 'chosen' : ''))}</div>`,
    )
    .join('');
  modal(
    t('Tastatura', 'Keyboard controls'),
    `<p class="p-sub">${rule}</p><section class="p-bindings">${rows}</section>
  <div class="p-strip p-bindnav">${button('defaults', t('Početne komande', 'Restore defaults'), 'small')}${button('settings', t('Nazad', 'Back'), 'primary small')}</div>`,
  );
  listening = wait;
  const target = restore || wait;
  const body = el('.p-inside', panel);
  body.scrollTop = scroll;
  if (target)
    panel.querySelector<HTMLElement>('[data-pc="remap:' + target + '"]')?.focus({ preventScroll: true });
}
function options() {
  const row = (s: string, b: string) => `<div class="p-choice"><b>${s}</b>${b}</div>`;
  modal(
    t('Podešavanja', 'Settings'),
    row(t('Jezik', 'Language'), locale()) +
      (__PHONE3D__ ? row(cameraLabel(), button('camera', cameraValue(), 'small')) :
        row(t('Tastatura', 'Keyboard'), button('bindings', t('Podesi', 'Remap keys'), 'small'))) +
      volume('music', t('Muzika', 'Music')) +
      volume('effects', t('Zvučni efekti', 'Sound effects')) +
      (__PHONE3D__ ? row(t('Privatnost', 'Privacy'), button('privacy', t('Otvori', 'Open'), 'small')) :
        row(t('Cijeli ekran', 'Fullscreen'), button('screen', icon('fullscreen') + ' F11', 'small'))) +
      row(
        t('Animacije menija', 'Menu animations'),
        button('motion', preferences.motion ? t('Da', 'On') : t('Ne', 'Off'), 'small'),
      ) +
      row(
        t('Zasluge i licence', 'Credits and licenses'),
        button('legal', icon('book') + ' ' + t('Otvori', 'Open'), 'small'),
      ) +
      `<p class="p-sub">${status()}  ·  ${t('Napredak se čuva automatski.', 'Progress saves automatically.')}  ·  v${__BUILD__}</p>`,
    true,
  );
}
function legal() {
  modal(
    t('Zasluge', 'Credits'),
    `<p class="p-gold">Crna Gora · Montenegro 1876</p>
    <p>© 2026 Stevan Bogosavljević</p>
    <p>${t('Izmišljene priče i junaci nadahnuti istorijom Crne Gore. Muzika i efekti su nastali uz pomoć alata Google Lyria.', 'Fictional stories and characters inspired by Montenegrin history. Music and sound effects created with Google Lyria.')}</p>
    <p>${__PHONE3D__ ? t('Igra radi bez mreže. Napredak se čuva na uređaju.', 'Play offline. Your progress stays on this device.') : t('Igra radi bez mreže. Sačuvane igre ostaju na računaru. Kada je Steam povezan i sinhronizacija dozvoljena, sačuvane igre koristi i Steam Cloud.', 'Play is available offline. Saves stay on your PC. When Steam is connected and syncing is enabled, Steam Cloud also stores saves.')}</p>
    <details><summary>${t('Licence', 'Licenses')}</summary><pre>${clean(el('#game-license').textContent + '\n' + el('#font-licenses').textContent)}</pre></details>
    ${button('settings', t('Nazad', 'Back'), 'small')}`,
  );
}
function display() {
  const host = window.highlands;
  if (host) host.setWindow('toggle');
  else if (document.fullscreenElement) void document.exitFullscreen();
  else
    void document.documentElement
      .requestFullscreen()
      .catch(() => notify(t('Cijeli ekran nije dostupan.', 'Fullscreen unavailable.')));
}
export function desktopAction(id: string) {
  switch (id) {
    case 'language':
      changeLocale();
      break;
    case 'settings':
      options();
      break;
    case 'privacy':
      if (!__PHONE3D__) return false;
      modal(t('Politika privatnosti', 'Privacy policy'), policyBody(english) + button('settings', t('Nazad', 'Back'), 'small'));
      break;
    case 'camera':
      if (!__PHONE3D__) return false;
      toggleCameraSpace();
      options();
      window.dispatchEvent(new Event('resize'));
      break;
    case 'bindings':
      shortcuts();
      break;
    case 'defaults':
      defaults();
      shortcuts();
      break;
    case 'motion':
      preferences.motion = !preferences.motion;
      persist();
      apply();
      options();
      break;
    case 'screen':
      display();
      break;
    case 'legal':
      legal();
      break;
    case 'achievements':
      if (!__DEMO__) achievements();
      break;
    case 'closeDesk':
      dismissDesk();
      break;
    case 'wishlist':
      if (steam.store) window.highlands?.setWindow('store');
      break;
    case 'quit':
      if (window.highlands) {
        onSuspend();
        window.highlands.setWindow('quit');
      }
      break;
    default:
      if (id.startsWith('remap:')) {
        shortcuts(id.slice(6));
        break;
      }
      return false;
  }
  return true;
}
export const quit = () =>
  window.highlands ? button('quit', pic('exit', t('Izađi', 'Quit')), 'p-text small') : '';
export const wishlist = () =>
  steam.store
    ? button('wishlist', pic('star', t('Dodaj na Steam listu želja', 'Wishlist on Steam')), 'primary')
    : '';
function installHints() {
  const h = (help = document.createElement('div'));
  h.id = 'p-hint';
  h.hidden = true;
  document.body.append(h);
  let target: HTMLElement | null = null;
  function place(x: number, y: number) {
    if (h.hidden) return;
    const side = target?.closest('[data-hints-left]');
    const left = side ? side.getBoundingClientRect().left - h.offsetWidth - 14 : x + 15;
    h.style.left = Math.max(8, Math.min(innerWidth - h.offsetWidth - 12, left)) + 'px';
    h.style.top =
      Math.max(8, y + h.offsetHeight + 28 > innerHeight ? y - h.offsetHeight - 13 : y + 21) + 'px';
  }
  function hint(e: Event) {
    target = (e.target as Element)?.closest?.('[data-tip]') as HTMLElement | null;
    if (!target || (panel.open && !panel.contains(target)) || !target.dataset.tip) {
      h.hidden = true;
      return;
    }
    h.textContent = target.dataset.tip.replace(/(^| · )([FM])(?= · |$)/, (_, space, k) => space + legend(k));
    h.hidden = false;
    const r = target.getBoundingClientRect();
    if (e instanceof MouseEvent) place(e.clientX, e.clientY);
    else place(r.left, r.bottom);
  }
  document.addEventListener('pointerover', hint);
  document.addEventListener('focusin', hint);
  document.addEventListener('pointermove', (e) => {
    if (!h.hidden) place(e.clientX, e.clientY);
  });
  const hide = () => {
    h.hidden = true;
  };
  for (const event of ['pointerdown', 'pointerleave', 'wheel', 'keydown', 'focusout'])
    document.addEventListener(event, hide, true);
  new MutationObserver(() => {
    if (!h.hidden && !target?.isConnected) hide();
  }).observe(document.body, { childList: true, subtree: true });
}
export function setup(
  music: Music,
  hooks: {
    suspend: () => void;
    language?: () => void;
    help?: () => void;
    command: (id: string, b: HTMLButtonElement) => void;
  },
) {
  song = music;
  onSuspend = hooks.suspend;
  if (__PHONE3D__) {
    window.addEventListener('mountain-suspend', () => {
      onSuspend();
      window.dispatchEvent(new Event('blur'));
      song.suspended = true;
      song.level();
    });
    window.addEventListener('mountain-resume', () => { song.suspended = document.hidden; song.level(); });
  }
  if (hooks.language) changeLocale = hooks.language;
  if (hooks.help) openHelp = hooks.help;
  document.body.insertAdjacentHTML(
    'beforeend',
    '<dialog id="p-modal" aria-labelledby="p-heading"></dialog><div id="p-notice" role="status"></div>',
  );
  panel = el<HTMLDialogElement>('#p-modal');
  apply();
  if (!__DEMO__ && steam.connected)
    for (const [name] of catalog) if (earned[name]) window.highlands?.unlock(name);
  panel.oncancel = (e) => {
    e.preventDefault();
    dismissDesk();
  };
  panel.addEventListener('input', (e) => {
    const node = e.target as HTMLInputElement;
    const k = node.dataset.level;
    if (k === 'music' || k === 'effects') {
      preferences[k] = node.valueAsNumber;
      node.nextElementSibling!.textContent = node.value + '%';
      apply();
      persist();
    }
  });
  panel.addEventListener('change', () => song.tap());
  document.addEventListener('click', (e) => {
    const b = (e.target as Element)?.closest<HTMLButtonElement>('button[data-pc]');
    if (!b || b.disabled) return;
    const id = b.dataset.pc!;
    song.unlock();
    song.tap();
    if (__PHONE3D__ && ['send', 'build:0', 'play:0', 'begin', 'camera'].includes(id)) pulse();
    if (!desktopAction(id)) hooks.command(id, b);
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (panel.open && listening) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        const action = listening;
        if (e.code === 'Escape') {
          shortcuts('', action);
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey || !usable(e.code)) {
          notify(t('Upotrijebi slovo ili razmak.', 'Use a letter or Space.'));
          return;
        }
        if (rebind(action, e.code)) {
          shortcuts('', action);
          song.tap();
        }
        return;
      }
      if (e.code === 'F11' || (e.altKey && e.code === 'Enter')) {
        e.preventDefault();
        if (!e.repeat) display();
        return;
      }
      if (panel.open) {
        const toggle =
          __GAME__ === 'junak' && pausePage && !pausePage.child && !e.ctrlKey && !e.metaKey &&
          !e.altKey && logical(e.code) === 'KeyP';
        if (e.key === 'Escape' || toggle) {
          e.preventDefault();
          if (!e.repeat) dismissDesk();
        }
        e.stopImmediatePropagation();
        return;
      }
      if (e.code === 'F1') {
        e.preventDefault();
        if (!e.repeat) openHelp();
      }
    },
    true,
  );
  window.addEventListener('pointerdown', () => song.unlock(), { passive: true });
  window.addEventListener('beforeunload', onSuspend);
  window.addEventListener('pc-alert', (e) => {
    const { detail } = e as CustomEvent;
    if (detail === 'overlay')
      return notify(t('Steam prikaz nije dostupan.', 'The Steam overlay is unavailable.'));
    notify(
      detail === 'cloud'
        ? t('Napredak je sačuvan samo na ovom računaru.', 'Progress was saved on this computer only.')
        : t('Provjeri slobodan prostor za čuvanje.', 'Could not save. Check available disk space.'),
    );
  });
  if (steam.recovery) notify(t('Obnovljena je rezervna kopija.', 'Recovered a backup save.'));
  installHints();
}
