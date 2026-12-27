import { journal, roads, units, valleys, type Journal } from './valleys.ts';
import type { Battle } from './war.ts';

// A damaged quick save must not block access to the campaign or its records.
export function restoreJournal(value: unknown): Journal {
  const data = value as Partial<Journal> | null;
  const book = journal();
  for (const i of valleys.keys()) {
    const stars = data?.stars?.[i] ?? 0;
    const time = data?.times?.[i] ?? 0;
    if (Number.isInteger(stars) && stars >= 0 && stars <= 3) book.stars[i] = stars;
    if (Number.isFinite(time) && time > 0) book.times[i] = time;
  }
  if (data?.record && Number.isFinite(data.record) && data.record > 0) book.record = data.record;
  return book;
}

const finite = (...values: number[]) => values.every(Number.isFinite);
const role = (name: unknown, side: number) =>
  typeof name === 'string' && Object.hasOwn(units, name) && (side === 1 ? name !== 'chief' : name !== 'vuk');

export function restoreBattle(value: unknown): Battle | null {
  const s = value as Battle | null;
  if (!s || s.end || !Number.isInteger(s.level) || !valleys[s.level]) return null;
  if (!['campaign', 'practice', 'frontier'].includes(s.mode) || typeof s.started !== 'boolean') return null;
  if (!finite(s.now, s.supply, s.home, s.enemy, s.morale, s.boost, s.recall, s.crossing)) return null;
  if (!finite(s.control, s.wave, s.due, s.cycle, s.serial, s.deployed, s.fallen)) return null;
  if (!Array.isArray(s.posts) || s.posts.length !== roads.length) return null;
  for (const p of s.posts) {
    if (!p || !finite(p.meter, p.owner, p.cart, p.tower, p.support ?? 0)) return null;
    p.support ??= 0; // Saved before reinforcements were introduced.
  }
  if (!Array.isArray(s.orders) || !Array.isArray(s.units)) return null;
  for (const order of s.orders) {
    if (!Array.isArray(order) || !Number.isFinite(order[0]) || !roads.includes(order[1])) return null;
    if (!role(order[2], -1)) return null;
  }
  for (const u of s.units) {
    if (!u || !roads.includes(u.lane) || ![1, -1].includes(u.side) || !role(u.role, u.side)) return null;
    if (!finite(u.id, u.at, u.life, u.max, u.pace, u.travel, u.swing, u.cool) || u.max <= 0) return null;
    if (!finite(u.stun, u.recoil, u.push, u.runup, u.cross, u.from, u.to)) return null;
  }
  // Particles are disposable. Keep the battle if only the visual effects are missing.
  if (!Array.isArray(s.fx) || s.fx.some((e) => !e || !finite(e.at, e.age, e.size, e.life) || e.life <= 0))
    s.fx = [];
  return s;
}
