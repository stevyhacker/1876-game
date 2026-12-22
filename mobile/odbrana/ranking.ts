import { clean, online, read, service, t, write } from '../core/platform.ts';
import { weekAt } from './campaign.ts';
import type { Front, Tape } from './front.ts';

// Rankings are a separate, explicit action. No play is submitted in the
// background. Keep a single local best so a network failure costs no progress.
type Candidate = { week: number; points: number; replay: Tape };
type Identity = { week: number; code: string; alias: string; recorded: number };
const entry = 'odbrana:ranking:best',
  key = 'odbrana:ranking:id';
function identity() {
  const value = read<Identity | null>(key, null);
  return value && value.week === weekAt() && /^[0-9a-f]{64}$/.test(value.code) ? value : null;
}
function pending() {
  const value = read<Candidate | null>(entry, null);
  return value?.week === weekAt() && value.points > (identity()?.recorded ?? 0) ? value : null;
}
export function retain(b: Front) {
  if (!online || b.mode !== 'won' || b.config.mode !== 'weekly' || b.config.week !== weekAt()) return;
  if (b.score <= Math.max(identity()?.recorded ?? 0, pending()?.points ?? 0)) return;
  write(entry, { week: b.config.week, points: b.score, replay: b.snapshot() });
}
export function invite() {
  const candidate = online && pending();
  return candidate
    ? t('Pošalji najbolje poteze za rang listu', 'Submit best replay for ranking') + ' · ' + candidate.points
    : '';
}
function register() {
  const old = identity();
  if (old) return old;
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const code = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const value = { week: weekAt(), code, alias: '', recorded: 0 };
  // Save before the request, so a lost response can be retried with the same ID.
  write(key, value);
  return value;
}
type Rank = { alias: string; score: number };
export async function rankings(submit = false) {
  const target = document.querySelector<HTMLElement>(submit ? '[data-action=submit]' : '#scores');
  if (!online || !target) return;
  const candidate = submit ? pending() : null;
  if (submit && !candidate) {
    target.hidden = true;
    return;
  }
  if (submit) (target as HTMLButtonElement).disabled = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const user = candidate ? register() : identity();
    const req = candidate
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ replay: candidate.replay, player: user!.code }),
        }
      : {};
    const res = await fetch(service + '/v1/scores', {
      ...req,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    if (!res.ok) throw Error('Ranking unavailable');
    const { scores, player, alias, week } = await res.json();
    if (week !== weekAt() || !Array.isArray(scores)) throw Error('Expired');
    if (candidate && user) {
      if (player !== user.code || typeof alias !== 'string') throw Error('Incorrect receipt');
      write(key, { ...user, alias, recorded: Math.max(candidate.points, identity()?.recorded ?? 0) });
      if (!pending()) write(entry, null);
      target.textContent = t('Upisano', 'Recorded') + ' · ' + alias;
      if (document.getElementById('scores')) void rankings();
    } else {
      const own = identity()?.alias;
      target.innerHTML = scores.length
        ? scores
            .map(
              (r: Rank, i: number) =>
                `<div class="figures"><span>${i + 1} · ${clean(r.alias)} ${own === r.alias ? '★' : ''}</span><strong>${Number(r.score)}</strong></div>`,
            )
            .join('')
        : t('Još nema rezultata.', 'No scores yet.');
    }
  } catch {
    target.textContent = submit
      ? t('Pokušaj ponovo · snimak je sačuvan', 'Retry · replay saved')
      : t('Lista nije dostupna. Pokušaj kasnije.', 'Offline. Try again later.');
    if (submit) (target as HTMLButtonElement).disabled = false;
  } finally {
    clearTimeout(timer);
  }
}
