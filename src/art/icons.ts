import { random } from '../math.ts';

const paths = {
  sound: '<path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/><path d="M21 11q5 5 0 10M25 7q9 9 0 18"/>',
  music: '<path d="M11 24V8l15-4v16M11 12l15-4"/><g fill="currentColor"><ellipse cx="7.5" cy="24.2" rx="3.8" ry="3.1"/><ellipse cx="22.5" cy="20.2" rx="3.8" ry="3.1"/></g>',
  mute: '<path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/><path d="m22 12 7 8m0-8-7 8"/>',
  fullscreen: '<path d="M5 12V5h7m8 0h7v7m0 8v7h-7m-8 0H5v-7"/>',
  collapse: '<path d="M12 5v7H5m22 0h-7V5m0 22v-7h7M5 20h7v7"/>',
  map: '<path d="m3 8 9-4 9 4 8-4v20l-8 4-9-4-9 4ZM12 4v20m9-16v20"/><path stroke-dasharray="1 3" d="M6 20q9-10 11-5t8-2"/><path d="m23 10 3 3m0-3-3 3"/>',
  book: '<path d="M16 9Q11 5 3 6v19q8-1 13 2 5-3 13-2V6q-8-1-13 3v18Z"/><path d="M7 11q3-.2 5 1m-5 3q3-.2 5 1m-5 3q3-.2 5 1m8-8q2-1 5-1m-5 5q2-1 5-1m-5 5q2-1 5-1" stroke-width="1.4"/>',
  gamepad:
    '<path d="M9 7h14q4 0 5 7l2 9q0 5-4 4l-6-6h-8l-6 6q-4 1-4-4l2-9q1-7 5-7Z"/><path d="M7 14h6m-3-3v6"/><circle cx="21" cy="16" r="1.2" fill="currentColor"/><circle cx="24" cy="12" r="1.2" fill="currentColor"/>',
  play: '<path fill="currentColor" stroke-width="1" d="M7 4Q7 2 10 3l19 12q2 1 0 2L10 29q-3 2-3-1Z"/>',
  check: '<path d="m5 16 7 7L27 8" stroke-width="3.5"/>',
  lock: '<rect x="7" y="14" width="18" height="14" rx="2"/><path d="M10 14V9a6 6 0 0 1 12 0v5m-6 5v3"/>',
  close: '<path d="m7 7 18 18M25 7 7 25" stroke-width="2.6"/>',
  restart: '<path d="M6 9a11.8 11.8 0 1 1-1.5 11M5 3v8h8" stroke-width="2.8"/>',
  home: '<path d="M3 15 16 4l13 11m-23-2v15h7v-9h6v9h7V13"/>',
  pause: '<path fill="currentColor" stroke="none" d="M7 5h6v22H7zM19 5h6v22h-6z"/>',
  next: '<path d="M4 16h23m-9-9 9 9-9 9" stroke-width="2.8"/>',
  prev: '<path d="M28 16H5m9-9-9 9 9 9" stroke-width="2.8"/>',
  heart: '<path stroke-width="1.5" d="M16 28 4 16C-4 5 10 0 16 10 22 0 36 5 28 16Z" fill="currentColor"/>',
  star: '<path fill="currentColor" stroke-width="1" d="m16 1 4 10 11 1-8.5 7.3L25.2 30 16 24l-9.2 6 2.7-10.7L1 12l11-1z"/>',
  seal: '<circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="10" stroke-width="1.2"/><path fill="currentColor" stroke="none" d="M12 9h8l-2 5 5-2v8l-5-2 2 5h-8l2-5-5 2v-8l5 2z"/>',
  flag: '<path d="M6 29V4m0 2c7-6 12 5 21-1v15c-9 6-14-5-21 1"/><path d="M16 10v7m-3-4 6 1"/>',
  attack:
    '<path d="M10 20 24 5l6-2-2 6-15 14z" fill="currentColor" stroke-width="1.4"/><path d="M6 17l10 10M5 28l6-6m-8 4 4 4" stroke-width="2.7"/><path d="M16 4C10 4 4 9 3 15" stroke-width="1.4"/>',
  jump: '<path fill="currentColor" stroke-width="1" d="M2 18 16 3l14 15-11-5v11h-6V13Z"/><path d="M10 28h12" stroke-width="2.8"/>',
  dash: '<path fill="currentColor" stroke-width="1" d="m3 5 14 11L3 27l6-11zm13 0 14 11-14 11 6-11z"/>',
  target:
    '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="7"/><circle cx="16" cy="16" r="2" fill="currentColor"/>',
  clock: '<circle cx="16" cy="16" r="12"/><path d="M16 9v8l5 3"/>',
  settings:
    '<path d="M13 3h6l.8 3.6 2.4 1.1 3.2-1.8 3.1 5-2.8 2.6v5l2.8 2.6-3.1 5-3.2-1.8-2.4 1.1L19 29h-6l-.8-3.6-2.4-1.1-3.2 1.8-3.1-5 2.8-2.6v-5l-2.8-2.6 3.1-5 3.2 1.8 2.4-1.1Z"/><circle cx="16" cy="16" r="4.6"/>',
  leaf: '<path fill="currentColor" d="M5 25Q-1 8 27 3q2 24-19 24l13-17Z" stroke="none"/>',
  exit: '<path d="M14 5H5v22h9m-3-11h17m-7-7 7 7-7 7"/>',
};
export type SymbolName = keyof typeof paths;

export function icon(name: SymbolName) {
  return `<svg class="icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">${paths[name]}</svg>`;
}

// A single ink stroke with split bristles. Regenerated from the same seed on every load.
export function brush() {
  const rand = random(1876);
  const n = (base: number, amount: number) => Math.round(base + rand() * amount);
  let streaks = '';
  for (let i = 0; i < 37; i++) {
    const y = n(8, 78);
    const thickness = n(1, 9);
    const l = n(4, 46),
      r = n(321, 47);
    streaks += `M${l} ${y}l${n(3, 25)} ${-thickness / 2}L${r} ${y - 3}l-${n(6, 35)} ${thickness}L${l + 8} ${y + thickness / 2}Z`;
  }
  return `<svg viewBox="0 0 370 100" preserveAspectRatio="none" class="ink" aria-hidden="true">
    <path d="M21 8L307 4L350 12L330 38L352 48L319 85L35 90L14 82L34 53L20 44L39 22Z${streaks}" fill="currentColor" fill-rule="nonzero"/>
    <path d="M13 10L132 5L263 6L315 2L337 6L144 7ZM8 89L122 91L327 86L293 91L77 95ZM48 97L202 94L159 97Z" fill="currentColor"/>
    <path d="M48 14L327 11M31 83L296 79L327 80" fill="none" stroke="#ffcc79" opacity=".5" stroke-width="1.1"/>
    <path d="M38 47l6-4 5 4-5 4ZM316 46l6-4 5 4-5 4Z" fill="#fada97"/>
  </svg>`;
}

export function primary(id: string, label: string, glyph: SymbolName = 'play') {
  return `<button class="primary" data-action="${id}">${brush()}<span>${icon(glyph)}${label}</span></button>`;
}

export function tool(id: string, label: string, glyph: SymbolName) {
  return `<button class="tool" data-action="${id}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
}
