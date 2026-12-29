import { weekAt } from '../../mobile/odbrana/campaign.ts';
import { trial, type Move } from '../../mobile/odbrana/front.ts';
import { ValleyFront, equip, rules } from './highlands.ts';

export type Entry = { name: string; score: number; won: boolean; at: number };
export type Proof = { rules: string; week: number; at: number; moves: Move[] };
export const callsign = (value: unknown): value is string =>
  typeof value === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,17}$/u.test(value);

export function proofOf(b: ValleyFront): Proof {
  if (!b.over || b.config.mode !== 'weekly' || !b.score) throw Error('Finish a challenge first');
  const { at, moves } = b.snapshot();
  return { week: b.config.week, rules, at, moves };
}

// The verifier never accepts a client score, a custom field, equipment or a save position.
export function verify(name: string, proof: Proof, week = weekAt()): Entry {
  if (
    !callsign(name) ||
    proof?.rules !== rules ||
    proof.week !== week ||
    Object.keys(proof).length !== 4 ||
    !Array.isArray(proof.moves) ||
    proof.moves.some((m) => !Array.isArray(m) || typeof m[1] !== 'string')
  )
    throw Error('Invalid challenge');
  const b = ValleyFront.replay({ version: 1, config: equip(trial(week)), at: proof.at, moves: proof.moves });
  if (!b.over || !b.score) throw Error('Unfinished challenge');
  return { name, score: b.score, won: b.mode === 'won', at: b.clock };
}
export function rank(a: Entry, b: Entry) {
  return Number(b.won) - Number(a.won) || b.score - a.score || a.at - b.at || a.name.localeCompare(b.name);
}
export function encode(kind: 'map' | 'run', data: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let s = '';
  for (const n of bytes) s += String.fromCharCode(n);
  return '1876-' + kind + '-' + btoa(s);
}
export function decode(kind: 'map' | 'run', input: string) {
  const prefix = '1876-' + kind + '-';
  if (!input.startsWith(prefix) || input.length > (kind === 'map' ? 34000 : 96000)) throw Error('Bad code');
  const bytes = Uint8Array.from(atob(input.slice(prefix.length)), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}
