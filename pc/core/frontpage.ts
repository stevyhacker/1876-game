import {
  button,
  tool,
  t,
  icon,
  tip,
  locale,
  pic,
  quit,
  badgeCount,
  wishlist,
  status,
  clean,
} from './desk.ts';
import { brush } from '../../src/art/icons.ts';
import eagle from '../../src/art/eagle.svg?raw';

const gear =
  '<svg viewBox="0 0 32 32" class="icon" stroke="currentColor" fill="none" stroke-width="2.5"><circle cx="16" cy="16" r="5"/><circle cx="16" cy="16" r="11"/><path d="M16 1V6M16 26V31M1 16H6M26 16H31M5 5L9 9M23 23L27 27M5 27L9 23M23 9L27 5" stroke-width="4"/></svg>';
export const frame = (portrait: string) =>
  `<canvas class="panorama"></canvas><div class="portrait">${portrait}</div><canvas class="wind"></canvas>`;
export function titles(data: {
  brand: string;
  logo: string;
  demo: string;
  cta: string;
  menu: string;
  subtitle?: string;
}) {
  return `<div class="p-tint"></div>
    <div class="p-imprint"><div class="p-emblem">${eagle}</div>
    <h1 aria-label="${clean(data.brand)}">${data.logo}</h1>
    <div class="p-year">${t('Crna Gora', 'Montenegro')} <em>✦</em> 1876</div>
    ${__DEMO__ ? `<div class="p-trial">${data.demo} · Demo</div>` : ''}</div>
    <div class="p-launch">
      <button class="primary" data-pc="begin">${brush()}<span>${icon('play')} ${data.cta}</span></button>
      ${data.subtitle ? `<div class="p-byline">${data.subtitle}</div>` : ''}
      <div class="p-deck">${data.menu}${button('help', pic('book', t('Vodič', 'Guide')), 'p-text', 'F1')}</div>
    </div>
    <div class="p-utils">${locale()}${tool('screen', 'fullscreen', t('Cijeli ekran', 'Fullscreen') + ' · F11')}
      <button class="p-tool" data-pc="settings" aria-label="${t('Podešavanja', 'Settings')}"${tip(t('Podešavanja', 'Settings'))}>${gear}</button></div>
    <div class="p-homefoot"><div class="p-strip">${__DEMO__ ? wishlist() : button('achievements', pic('seal', t('Odlikovanja', 'Achievements') + '  ' + badgeCount()), 'p-text small')}${quit()}</div><small>${status()}   ·   v${__BUILD__}</small></div>`;
}
