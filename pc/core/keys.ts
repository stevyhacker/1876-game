import { read, write, t } from '../../mobile/core/platform.ts';

type Binding = [string, string, string];
const move: Binding[] = [
  ['KeyW', 'Gore', 'Up'],
  ['KeyA', 'Lijevo', 'Left'],
  ['KeyS', 'Dolje', 'Down'],
  ['KeyD', 'Desno', 'Right'],
];
const hide: Binding = ['KeyH', 'Sakrij trake', 'Hide interface'];
const speed: Binding = ['KeyF', 'Brzina', 'Game speed'];
export const actions: Binding[] =
  __GAME__ === 'odbrana'
    ? [
        ['Space', 'Pozovi talas', 'Call wave'],
        ['KeyP', 'Taktička pauza', 'Tactical pause'],
        speed,
        ['KeyH', 'Premjesti junaka', 'Move hero'],
        ['KeyQ', 'Moć junaka', 'Hero ability'],
        ['KeyW', 'Pojačanje', 'Recruits'],
        ['KeyE', 'Odron', 'Rockfall'],
        ['KeyU', 'Unaprijedi', 'Upgrade'],
        ['KeyT', 'Izaberi cilj', 'Target priority'],
        ['KeyR', 'Zborno mjesto', 'Rally point'],
        ['KeyX', 'Prodaj', 'Sell'],
      ]
    : __GAME__ === 'katun'
      ? [
          ...move,
          ['KeyB', 'Gradnja', 'Build'],
          ['KeyM', 'Premjesti', 'Relocate'],
          ['KeyI', 'Zalihe', 'Pantry'],
          ['Space', 'Zaustavi vrijeme', 'Pause time'],
          speed,
          hide,
        ]
      : [
          ...move.map(([key, me, en]): Binding => [key, '1 · ' + me, '1 · ' + en]),
          ['Space', '1 · Juriš', '1 · Dash'],
          ['KeyE', '1 · Poklič', '1 · Rally'],
          ['ArrowUp', '2 · Gore', '2 · Up'],
          ['ArrowLeft', '2 · Lijevo', '2 · Left'],
          ['ArrowDown', '2 · Dolje', '2 · Down'],
          ['ArrowRight', '2 · Desno', '2 · Right'],
          ['ShiftRight', '2 · Juriš', '2 · Dash'],
          ['Enter', '2 · Poklič', '2 · Rally'],
          ['KeyM', 'Karta', 'Map'],
          ['KeyP', 'Predah', 'Pause'],
          ['KeyR', 'Zamijeni darove', 'Redraw gifts'],
          hide,
        ];
const blade = typeof __DIORAMA__ !== 'undefined' && __DIORAMA__ && __GAME__ === 'junak';
if (blade) {
  if (__JUNAK_HOSTED__) actions.push(['KeyG', 'Prati cilj', 'Travel to objective']);
  for (const [i, keys] of [
    ['KeyJ', 'KeyK', 'KeyL'],
    ['Comma', 'Period', 'Slash'],
  ].entries()) {
    const n = i + 1 + ' · ';
    actions.push(
      [keys[0], n + 'Udarac', n + 'Strike'],
      [keys[1], n + 'Pariranje', n + 'Parry'],
      [keys[2], n + 'Oružje', n + 'Weapon'],
    );
  }
}
const codes = actions.map(([code]) => code);
const base = Object.fromEntries(codes.map((k) => [k, k])) as Record<string, string>;
const extras: Record<string, string> = {
  Space: 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  ShiftRight: 'R Shift',
  Enter: 'Enter',
  Comma: ',',
  Period: '.',
  Slash: '/',
};
export const usable = (code: string) => /^(Key[A-Z]|Space)$/.test(code) || codes.includes(code);
const initial = () => ({ ...base });
const storage = 'pc.shortcuts';
function loaded() {
  const old = read<Record<string, string>>(storage, {});
  if (blade) {
    // Fill newly introduced actions without discarding existing key swaps.
    const used = new Set(Object.values(old));
    for (const code of codes.slice(__JUNAK_HOSTED__ ? -7 : -6))
      if (!(code in old)) {
        const free = [code, ...'UIOTYGBNZXCV'.split('').map((k) => 'Key' + k)].find((k) => !used.has(k));
        if (free) {
          old[code] = free;
          used.add(free);
        }
      }
  }
  const entries = codes.map((k) => old[k]);
  if (entries.some((c) => typeof c !== 'string' || !usable(c)) || new Set(entries).size !== codes.length)
    return initial();
  return Object.fromEntries(codes.map((k) => [k, old[k]])) as Record<string, string>;
}
let assigned = loaded();
const reverse = () => new Map(Object.entries(assigned).map(([action, code]) => [code, action]));
let active = reverse();
export const logical = (code: string) => active.get(code) ?? (codes.includes(code) ? '' : code);
export const label = (code: string) =>
  extras[assigned[code] ?? code] ?? (assigned[code] ?? code).replace(/^Key/, '');
export const legend = (description: string) =>
  description.replace(/\b(WASD|Space|Razmak|R Shift|Enter|[A-Z])\b|[↑←↓→]/gu, (token) => {
    if (token === 'WASD') {
      const cluster = [...token].map((k) => label('Key' + k));
      return cluster.join(cluster.some((v) => v.length > 1) ? ' ' : '');
    }
    const action =
      token === 'Razmak' ? 'Space' : (Object.keys(extras).find((k) => extras[k] === token) ?? 'Key' + token);
    return codes.includes(action) && assigned[action] !== action ? label(action) : token;
  });
export const bindings = () =>
  actions.map(([code, local, en]) => ({
    code,
    name: t(local, en),
    cap: label(code),
    changed: assigned[code] !== code,
  }));
function save() {
  active = reverse();
  write(storage, assigned);
  for (const el of document.querySelectorAll<HTMLElement>('kbd[data-legend]'))
    el.textContent = legend(el.dataset.legend!);
}
export function rebind(action: string, code: string) {
  if (!codes.includes(action) || !usable(code)) return false;
  const other = active.get(code);
  if (other === action) return true;
  if (other) assigned[other] = assigned[action];
  assigned[action] = code;
  save();
  return true;
}
export function defaults() {
  assigned = initial();
  save();
}
