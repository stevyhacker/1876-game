import {
  button,
  clean,
  el,
  notify,
  earn,
  t,
  steam,
  read,
  write,
  modal,
  closeDesk,
  pic,
  fmt,
} from '../core/desk.ts';
import { word } from '../../mobile/core/platform.ts';
import { conditions, type Stage } from '../../mobile/odbrana/campaign.ts';
import { postcard } from '../../mobile/odbrana/art.ts';
import { clamp } from '../../src/math.ts';
import type { Pair } from '../../v2/src/field.ts';
import {
  type Chart,
  template,
  toStage,
  decodeChart,
  parseChart,
  chartSize,
  troops,
  width,
  height,
  validLayout,
} from './chart.ts';
import { plot, nearestKnot, insert, addRoad, removeKnot } from './draught.ts';
import { studio, tools } from './studio.ts';
import { exchangeMap } from './exchange.ts';
import { total } from './profile.ts';

type Entry = { chart: Chart; proved: boolean; published?: string; original: boolean };
const store = 'odbrana.maps.1';
const fresh = (i: number): Entry => ({
  chart: template(t('Straža', 'Watch') + ' ' + fmt(i)),
  proved: false,
  original: true,
});
const initial = () => {
  const from = read<{ list: Entry[]; active: number }>(store, { list: [], active: 0 });
  const list: Entry[] = [];
  if (Array.isArray(from.list))
    for (const row of from.list.slice(0, 40)) {
      try {
        const chart = decodeChart(row.chart);
        const published =
          typeof row.published === 'string' && /^[1-9]\d{0,19}$/.test(row.published)
            ? row.published
            : undefined;
        list.push({ chart, proved: row.proved === true, original: row.original === true, published });
      } catch {
        /* Skip damaged drafts. */
      }
    }
  if (!list.length) list.push(fresh(1));
  return { list, active: Number.isInteger(from.active) ? clamp(from.active, 0, list.length - 1) : 0 };
};
const book = initial();
const failure = () =>
  notify(t('Provjeri položaj, razmak i broj odreda.', 'Check spacing, positions and squad counts.'));
export class Editor {
  private wave = 0;
  private lane = 0;
  private tab = 1;
  private undo: Entry[] = [];
  private redo: Entry[] = [];
  private subscribed: Chart[] = [];
  private sharing = false;
  private root: HTMLElement;
  private play: (m: Stage) => void;
  constructor(parent: HTMLElement, play: (m: Stage) => void) {
    this.root = parent;
    this.play = play;
  }
  private get row() {
    return book.list[book.active];
  }
  private get chart() {
    return this.row.chart;
  }
  save() {
    write(store, book);
  }
  won() {
    this.row.proved = true;
    this.save();
    if (this.row.original) earn('CARTOGRAPHER');
  }
  show() {
    const c = this.chart;
    this.wave = Math.min(this.wave, c.waves.length - 1);
    this.lane = Math.min(this.lane, c.roads.length - 1);
    const m = toStage(c, total);
    this.root.innerHTML = studio(c, this.row.proved, !!this.undo.length, !!this.redo.length);
    el('.o-toolbox', this.root).innerHTML = tools(c, this.tab, this.lane, this.wave, m.sites.length);
    el('.o-chart-label', this.root).innerHTML =
      `<b>${c.roads.length} ${t('puta', 'roads')}</b> · ${m.sites.length} ${t('mjesta', 'sites')} · ${c.waves.length} ${t('tal.', 'waves')}<span>${word(conditions[c.weather])}</span>`;
    const canvas = el<HTMLCanvasElement>('#o-chart');
    plot(c, m, canvas, this.tab, this.lane);
    this.bind(canvas, m);
    const input = el<HTMLInputElement>('#o-mapname');
    input.oninput = () => {
      const name = input.value.trim();
      try {
        const next = decodeChart({ ...this.chart, name });
        if (!input.dataset.edited) {
          this.remember();
          input.dataset.edited = '1';
        }
        this.row.chart = next;
        this.row.proved = false;
        this.save();
        input.removeAttribute('aria-invalid');
      } catch {
        input.setAttribute('aria-invalid', 'true');
      }
    };
    input.onblur = () => {
      input.value = this.chart.name;
      input.removeAttribute('aria-invalid');
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.stopPropagation();
        input.blur();
      }
    };
    for (const node of this.root.querySelectorAll<HTMLSelectElement | HTMLInputElement>('[data-prop]')) {
      const k = node.dataset.prop!;
      if (node.type === 'range')
        node.oninput = () => {
          node.previousElementSibling!.textContent = node.value + (k === 'force' ? '%' : '');
        };
      node.onchange = () => {
        const next = structuredClone(this.chart);
        if (k === 'join') next.roads[this.lane].join = +node.value;
        else if (k === 'boss') next.boss = (node.value as Chart['boss']) || null;
        else if (k === 'weather') next.weather = node.value as Chart['weather'];
        else if (k === 'terrain') next.terrain = Number(node.value) as Chart['terrain'];
        else if (k === 'money' || k === 'force') next[k] = Number(node.value);
        this.commit(next);
      };
    }
  }
  private remember() {
    this.undo.push(structuredClone(this.row));
    if (this.undo.length > 64) this.undo.shift();
    this.redo = [];
    const ctrl = this.root.querySelector<HTMLButtonElement>('[data-pc="edit-undo"]');
    if (ctrl) ctrl.disabled = false;
  }
  private commit(next: Chart) {
    if (JSON.stringify(next) === JSON.stringify(this.chart)) {
      this.show();
      return;
    }
    try {
      decodeChart(next);
      this.remember();
      this.row.chart = next;
      this.row.proved = false;
      this.save();
    } catch {
      if (next.plots)
        notify(
          t(
            'Ostavi pet slobodnih mjesta ili odaberi automatski raspored.',
            'Keep five clear sites or switch to auto-placement.',
          ),
        );
      else failure();
    }
    this.show();
  }
  private bind(canvas: HTMLCanvasElement, m: Stage) {
    const sites = this.tab === 2;
    if (this.tab !== 1 && !sites) return;
    const c = this.chart;
    const pos = (e: PointerEvent): Pair => {
      const r = canvas.getBoundingClientRect();
      return [
        clamp(Math.round((width * (e.clientX - r.left)) / r.width), 52, width - 32),
        clamp(Math.round((height * (e.clientY - r.top)) / r.height), 36, height - 36),
      ];
    };
    const find = (e: PointerEvent) => {
      const p = pos(e),
        r = canvas.getBoundingClientRect();
      p[0] = (width * (e.clientX - r.left)) / r.width;
      return nearestKnot(c, m, p, sites);
    };
    let drag: { lane: number; index: number; pointer: number; moved: boolean; next: Chart } | null = null;
    canvas.style.cursor = 'crosshair';
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onpointerdown = (e) => {
      if (drag || e.button === 1) return;
      e.preventDefault();
      const knot = find(e),
        next = structuredClone(c);
      if (sites && !next.plots) next.plots = m.sites.map((p) => [p.x, p.y]);
      if (e.button === 2) {
        if (!knot) return;
        if (sites) next.plots!.splice(knot.index, 1);
        else if (!removeKnot(next, knot.lane, knot.index)) return;
        this.commit(next);
        return;
      }
      if (knot) {
        this.lane = knot.lane;
        drag = { ...knot, moved: false, pointer: e.pointerId, next };
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = 'grabbing';
      } else {
        if (sites) next.plots!.push(pos(e));
        else insert(next, this.lane, pos(e));
        this.commit(next);
      }
    };
    canvas.onpointermove = (e) => {
      if (!drag) {
        canvas.style.cursor = find(e) ? 'grab' : 'crosshair';
        return;
      }
      if (drag.pointer !== e.pointerId) return;
      const { lane, index, next } = drag,
        p = pos(e);
      drag.moved = true;
      if (sites) next.plots![index] = p;
      else {
        const nodes = next.roads[lane].nodes;
        if (index === 0) p[0] = 0;
        else if (!lane && index === nodes.length - 1) p[0] = 1410;
        nodes[index] = p;
      }
      if (validLayout(next.roads))
        try {
          // Keep auto-sites fixed while dragging. Regenerate only on drop.
          const draft = toStage(
            { ...next, plots: next.plots ?? m.sites.map((p) => [p.x, p.y]) },
            total,
            true,
          );
          plot(next, draft, canvas, this.tab, lane);
        } catch {
          /* Retain last valid preview. */
        }
    };
    canvas.onpointerup = (e) => {
      if (drag?.pointer !== e.pointerId) return;
      const d = drag;
      drag = null;
      if (d.moved) this.commit(d.next);
      else this.show();
    };
    canvas.onpointercancel = () => {
      drag = null;
      this.show();
    };
  }
  private open(i: number) {
    closeDesk();
    book.active = i;
    this.wave = this.lane = 0;
    this.tab = 1;
    this.undo = [];
    this.redo = [];
    this.show();
    this.save();
  }
  private add(row: Entry) {
    if (book.list.length >= 40) {
      closeDesk();
      notify(t('Zbirka je puna.', 'The library is full.'));
      return;
    }
    book.list.push(row);
    this.open(book.list.length - 1);
  }
  private async library() {
    const title = t('Zbirka karata', 'Map library');
    const shelf = (rows: Entry[]) =>
      rows
        .map(
          ({ chart, proved }, i) => `<div class="o-volume">
      ${button('edit-open:' + i, clean(chart.name) + (proved ? ' ✓' : ''), 'small' + (book.active === i ? ' chosen' : ''))}
      <span>${chart.roads.length} · ${chart.waves.length}</span>
      ${button('edit-copy:' + i, t('Kopija', 'Copy'), 'small')}
      ${button('edit-remove:' + i, t('Ukloni', 'Remove'), 'small p-text', '', book.list.length <= 1)}</div>`,
        )
        .join('');
    modal(
      title,
      `<p class="p-sub">${t('Naziv · putevi · talasi', 'Name · roads · waves')} · ${book.list.length}/40</p>${typeof __DIORAMA__ !== 'undefined' && __DIORAMA__ ? button('edit-exchange', pic('map', t('Razmjena karata', 'Map exchange')), 'small primary') : ''}${shelf(book.list)}
      ${steam.workshop ? `<div class="p-strip"><h3>Steam Workshop</h3>${button('edit-browse', t('Pretraži', 'Browse'), 'small')}</div><div class="o-subs">…</div>` : ''}`,
    );
    if (!steam.workshop) return;
    const pane = el('.o-subs');
    try {
      const files = await window.highlands!.library();
      if (!pane.isConnected) return;
      this.subscribed = files.flatMap((r) => {
        try {
          return [decodeChart(r.map)];
        } catch {
          return [];
        }
      });
      pane.innerHTML =
        this.subscribed.map((m, i) => button('edit-sub:' + i, clean(m.name), 'small')).join('') ||
        t('Nema preuzetih karata.', 'No installed maps.');
    } catch {
      pane.textContent = t('Radionica je nedostupna.', 'Workshop is unavailable.');
    }
  }
  private async load() {
    try {
      let text: string | null = null;
      if (window.highlands) text = await window.highlands.importChart();
      else {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        const file = await new Promise<File | undefined>((resolve) => {
          input.onchange = () => resolve(input.files?.[0]);
          input.oncancel = () => resolve(undefined);
          input.click();
        });
        if (file && file.size > chartSize) throw Error('size');
        if (file) text = await file.text();
      }
      if (text !== null) this.add({ chart: parseChart(text), proved: false, original: false });
    } catch {
      notify(t('Neispravna karta.', 'Invalid map file.'));
    }
  }
  private async export() {
    try {
      const text = JSON.stringify(this.chart, null, 2);
      if (window.highlands) {
        if (!(await window.highlands.exportChart(text))) return;
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        a.download = 'Odbrana.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      }
      notify(t('Karta izvezena.', 'Map exported.'));
    } catch {
      notify(t('Izvoz nije uspio.', 'Export failed.'));
    }
  }
  private async upload() {
    if (!steam.workshop || !this.row.proved || !this.row.original || this.sharing) return;
    this.sharing = true;
    const row = this.row;
    closeDesk();
    try {
      const cover = document.createElement('canvas');
      cover.width = 768;
      cover.height = 432;
      postcard(cover, toStage(row.chart, total));
      const result = await window.highlands!.shareChart(
        JSON.stringify(row.chart),
        cover.toDataURL('image/png'),
        row.published,
      );
      row.published = result.id;
      this.save();
      if (result.pending) {
        notify(t('Karta nije poslata. Pokušaj ponovo.', 'Map upload interrupted. Try again.'));
        return;
      }
      notify(
        result.agreement
          ? t('Prihvati Steam uslove za objavu.', 'Accept the Steam terms to finish.')
          : t('Sačuvano privatno.', 'Saved privately.'),
      );
    } catch {
      notify(t('Slanje nije uspjelo.', 'The upload failed.'));
    } finally {
      this.sharing = false;
    }
  }
  key(code: string, e: KeyboardEvent) {
    if ((e.target as HTMLElement).matches('input,select')) return false;
    if (code === 'F5') {
      this.command('edit-play', 0);
      return true;
    }
    if (e.ctrlKey && (code === 'KeyZ' || code === 'KeyY')) {
      this.command(code === 'KeyY' || e.shiftKey ? 'edit-redo' : 'edit-undo', 0);
      return true;
    }
    return false;
  }
  command(id: string, n: number) {
    const next = structuredClone(this.chart);
    const row = next.waves[this.wave];
    switch (id) {
      case 'edit-tab':
        this.tab = n;
        break;
      case 'edit-play':
        this.save();
        this.play(toStage(this.chart, total));
        return;
      case 'edit-lane':
        this.lane = n;
        break;
      case 'edit-addroad':
        addRoad(next);
        this.lane = next.roads.length - 1;
        break;
      case 'edit-cutroad':
        if (!this.lane) return;
        next.roads.splice(this.lane, 1);
        for (const w of next.waves) w.splice(this.lane, 1);
        this.lane = 0;
        break;
      case 'edit-auto':
        next.plots = null;
        break;
      case 'edit-prev':
        this.wave--;
        break;
      case 'edit-next':
        this.wave++;
        break;
      case 'edit-addwave':
        next.waves.splice(++this.wave, 0, row.slice());
        break;
      case 'edit-cutwave':
        next.waves.splice(this.wave, 1);
        break;
      case 'edit-addunit':
        row[this.lane] += troops[n];
        break;
      case 'edit-delete':
        row[this.lane] = row[this.lane].slice(0, n) + row[this.lane].slice(n + 1);
        break;
      case 'edit-exchange':
        if (typeof __DIORAMA__ !== 'undefined' && __DIORAMA__)
          exchangeMap(this.chart, this.row.proved, (value) =>
            this.add({ chart: decodeChart(value), proved: false, original: false }),
          );
        return;
      case 'edit-load':
        void this.load();
        return;
      case 'edit-export':
        void this.export();
        return;
      case 'edit-library':
        void this.library();
        return;
      case 'edit-open':
        this.open(n);
        return;
      case 'edit-copy':
        this.add({
          chart: structuredClone(book.list[n].chart),
          proved: false,
          original: book.list[n].original,
        });
        return;
      case 'edit-new':
        this.add(fresh(book.list.length + 1));
        return;
      case 'edit-undo':
      case 'edit-redo': {
        const undo = id === 'edit-undo',
          item = (undo ? this.undo : this.redo).pop();
        if (!item) return;
        (undo ? this.redo : this.undo).push(structuredClone(this.row));
        // Authorship and the Workshop ID belong to the draft, not to a revision.
        this.row.chart = item.chart;
        this.row.proved = item.proved;
        this.save();
        this.show();
        return;
      }
      case 'edit-remove':
        modal(
          t('Ukloni kartu?', 'Remove this map?'),
          `<p>${clean(book.list[n].chart.name)}</p><div class="p-strip">${button('edit-library', t('Otkaži', 'Cancel'))}${button('edit-confirm:' + n, t('Ukloni', 'Remove'), 'primary')}</div>`,
          true,
        );
        return;
      case 'edit-confirm':
        if (book.list.length > 1) {
          book.list.splice(n, 1);
          this.open(Math.max(0, book.active - (book.active >= n ? 1 : 0)));
        }
        return;
      case 'edit-sub':
        this.add({ chart: structuredClone(this.subscribed[n]), proved: false, original: false });
        return;
      case 'edit-browse':
        window.highlands?.setWindow('browse');
        return;
      case 'edit-share':
        if (steam.workshop)
          modal(
            'Steam Workshop',
            `<p>${clean(this.chart.name)}</p><p>${t('Prvo pobijedi na svojoj karti. Karta se šalje kao privatna.', 'Win a playtest on your own map first. It will be uploaded privately.')}</p>
          <p>${t('Slanjem prihvataš uslove usluge Steam Workshop.', 'By submitting this item, you agree to the Steam Workshop terms of service.')}</p>
          <div class="p-strip">${button('edit-terms', t('Uslovi', 'Read terms'), 'small')}${button('edit-upload', pic('flag', t('Pošalji privatno', 'Upload privately')), 'primary', '', !this.row.original || !this.row.proved || this.sharing)}</div>`,
            true,
          );
        return;
      case 'edit-upload':
        void this.upload();
        return;
      case 'edit-terms':
        window.highlands?.setWindow('terms');
        return;
      default:
        return;
    }
    this.commit(next);
  }
}
