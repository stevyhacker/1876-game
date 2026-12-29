import { button, clean, el, modal, notify, read, t, time, write } from '../core/desk.ts';
import { weekAt } from '../../mobile/odbrana/campaign.ts';
import type { ValleyFront } from './highlands.ts';
import { callsign, decode, encode, proofOf, rank, verify, type Entry, type Proof } from './competition.ts';

// Only the optional community host opts in. Offline, Steam and embedded builds exchange
// codes by hand. The only data submitted is a deliberate share from this dialog.
const hosted = () =>
  !!document.querySelector('meta[name="odbrana-community"]') && /^https?:$/.test(location.protocol);
async function request(path: string, body?: unknown) {
  const res = await fetch('/community/' + path, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error('Community unavailable');
  return res.json();
}
const boardKey = 'odbrana.valley.board.1';
type Standing = { week: number; best?: Proof; record?: Entry; rivals: Entry[] };
function current(): Standing {
  const week = weekAt();
  const value = read<Standing | null>(boardKey, null);
  return value?.week === week && Array.isArray(value.rivals) ? value : { week, rivals: [] };
}
export function remember(b: ValleyFront) {
  const s = current();
  if (s.week !== b.config.week || !b.score) return;
  const entry = { name: t('Ti', 'You'), score: b.score, won: b.mode === 'won', at: b.clock };
  if (!s.record || rank(entry, s.record) < 0) {
    s.best = proofOf(b);
    s.record = entry;
    write(boardKey, s);
  }
}
function list(rows: Entry[]) {
  return (
    rows
      .slice()
      .sort(rank)
      .slice(0, 20)
      .map(
        (e, j) =>
          `<div class="o-standing"><span>${j + 1}</span><b>${clean(e.name)} ${e.won ? '★' : ''}</b><small>${time(e.at / 60)}</small><strong>${Number(e.score)}</strong></div>`,
      )
      .join('') || '<p>' + t('Nema rezultata za ovu sedmicu.', 'No scores this week yet.') + '</p>'
  );
}
function form(code: string, map: boolean, canSend: boolean) {
  const label = t('Nadimak', 'Call sign');
  return `<div class="o-code">
    <p>${
      map
        ? t(
            'Pošalji svoju kartu ili zalijepi tuđu šifru da dodaš kopiju u zbirku.',
            'Share your map or paste a friend’s code to save a new copy in your library.',
          )
        : t(
            'Pobjede vode, zatim bodovi i vrijeme. Zalijepi šifru za provjeru tuđeg rezultata.',
            'Wins rank first, then score and time. Paste a rival’s code to verify their run.',
          )
    }</p>
    <label${!code || (map && (!hosted() || !canSend)) ? ' hidden' : ''}>${label}<input id="o-alias" maxlength="18" value="${clean(String(read('odbrana.alias', 'Soko')))}" autocomplete="off"></label>
    ${
      code
        ? '<div class="p-strip">' +
          button('local-copy', t('Kopiraj šifru', 'Copy code'), 'small') +
          (hosted() && canSend
            ? button(
                'local-post',
                map ? t('Podijeli kartu', 'Share map') : t('Pošalji rezultat', 'Submit run'),
                'small primary',
              )
            : '') +
          '</div>'
        : ''
    }
    <textarea id="o-code" rows="2" aria-label="${t('Šifra', 'Code')}" placeholder="${t('Zalijepi šifru', 'Paste code')}" maxlength="96000" spellcheck="false"></textarea>
    ${button('local-read', map ? t('Uvezi kartu', 'Import map') : t('Provjeri rezultat', 'Verify score'), 'small')}
    <div class="o-network"></div></div>`;
}
function bind<T extends Entry | { name: string; chart: { name: string } }>(
  code: string,
  path: 'maps' | 'scores',
  receive: (s: string) => void,
  payload: unknown,
  render: (data: T[]) => string,
  open?: (v: unknown) => void,
) {
  const area = el<HTMLTextAreaElement>('#o-code');
  const alias = el<HTMLInputElement>('#o-alias');
  const root = el('.o-code');
  function name() {
    const n = alias.value.trim();
    if (!callsign(n)) throw Error('name');
    write('odbrana.alias', n);
    return n;
  }
  const feed = el('.o-network', root);
  async function refresh() {
    if (!hosted()) return;
    try {
      const data: T[] = await request(path);
      if (!feed.isConnected) return;
      feed.innerHTML = '<h3>' + t('Zajednica', 'Community') + '</h3>' + render(data);
      for (const btn of feed.querySelectorAll<HTMLButtonElement>('button[data-map]'))
        btn.onclick = () => {
          const row = data[Number(btn.dataset.map)];
          try {
            if (row && 'chart' in row) open?.(row.chart);
          } catch {
            notify(t('Neispravna karta.', 'Invalid map.'));
          }
        };
    } catch {
      feed.textContent = t(
        'Zajednica nije dostupna. Šifre i dalje rade.',
        'Community offline. Codes still work.',
      );
    }
  }
  root.onclick = async (ev) => {
    const b = (ev.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    try {
      if (b.dataset.pc === 'local-read') return receive(area.value.trim());
      if (b.dataset.pc === 'local-copy') {
        const text = path === 'scores' ? encode('run', { name: name(), proof: payload }) : code;
        area.value = text;
        area.focus();
        area.select();
        try {
          await navigator.clipboard.writeText(text);
          notify(t('Kopirano', 'Copied'));
        } catch {
          notify(t('Kopiraj izabranu šifru.', 'Copy the selected code.'));
        }
      } else if (b.dataset.pc === 'local-post') {
        b.disabled = true;
        await request(path, { name: name(), data: payload });
        if (!root.isConnected) return;
        notify(t('Poslato', 'Shared'));
        await refresh();
      }
    } catch (error) {
      notify(
        error instanceof Error && error.message === 'name'
          ? t('Provjeri nadimak.', 'Check your call sign.')
          : t(
              'Neispravna šifra ili zahtjev. Provjeri sedmicu i izdanje.',
              'Invalid code or request. Check the week and game edition.',
            ),
      );
    } finally {
      b.disabled = false;
    }
  };
  void refresh();
}
export function standings() {
  const s = current();
  const body = list(s.record ? [s.record, ...s.rivals] : s.rivals);
  modal(
    t('Sedmični poredak', 'Weekly standings'),
    '<h3>' +
      t('Na ovom uređaju', 'On this device') +
      '</h3>' +
      body +
      form(s.best ? 'run' : '', false, !!s.best),
  );
  bind(
    s.best ? 'run' : '',
    'scores',
    (code) => {
      const { name, proof } = decode('run', code);
      const entry = verify(name, proof);
      const existing = s.rivals.find((v) => v.name === name);
      if (!existing || rank(entry, existing) < 0)
        s.rivals = [entry, ...s.rivals.filter((v) => v.name !== name)].sort(rank).slice(0, 20);
      write(boardKey, s);
      standings();
    },
    s.best,
    list,
  );
}
export function exchangeMap(chart: unknown, proved: boolean, add: (map: unknown) => void) {
  const code = encode('map', chart);
  modal(
    t('Razmjena karata', 'Map exchange'),
    form(code, true, proved) +
      (hosted() && !proved
        ? '<p>' +
          t(
            'Prvo pobijedi na karti za dijeljenje sa zajednicom.',
            'Win a playtest first to share with the community.',
          ) +
          '</p>'
        : ''),
  );
  bind<{ name: string; chart: { name: string } }>(
    code,
    'maps',
    (s) => add(decode('map', s)),
    chart,
    (rows) =>
      rows
        .map(
          (r, j) =>
            `<button class="p-btn small" data-map="${j}">${clean(r.chart.name)} · ${clean(r.name)}</button>`,
        )
        .join(''),
    add,
  );
}
