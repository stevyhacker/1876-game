import type { ValleyFront } from './highlands.ts';
import { rules } from './highlands.ts';

type Host = { track?: (name: string, data: Record<string, string | number>) => unknown };
type Source = Window & { umami?: Host; patch?: Host; doNotTrack?: string };
const emitted = new Set<string>();

// Existing first-party or Patch adapters only. No player identifiers, custom map names,
// entered text, local scores, move lists, new SDK or network endpoints.
export function observe(b: ValleyFront, touch: boolean) {
  const win = window as Source;
  const portal = location.origin === 'https://play.bogosavljevic.me';
  const adapter = () => (portal ? win.umami : win.patch);
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const off = () =>
    nav.globalPrivacyControl ||
    [nav.doNotTrack, win.doNotTrack, nav.msDoNotTrack].some((s) => s === '1' || s === 'yes');
  if (__DEMO__ || off() || (!portal && !adapter()?.track) || b.field.id >= 48) return;
  const before = b.moves.length;
  const start = performance.now();
  let seconds = 0,
    frames = 0,
    last = start;
  const mark = (name: string, extra: Record<string, number> = {}) => {
    if (emitted.has(name) || off()) return;
    const sink = adapter();
    if (!sink?.track) return;
    emitted.add(name);
    try {
      void Promise.resolve(
        sink.track('odbrana_' + name, {
          build: __BUILD__,
          rules,
          mode: b.config.mode,
          map: b.field.id + 1,
          input: touch ? 'touch' : 'pointer',
          renderer: document.documentElement.classList.contains('accelerated') ? '3d' : 'fallback',
          ...extra,
        }),
      ).catch(() => {});
    } catch {
      /* Analytics cannot interrupt a battle. */
    }
  };
  return (playing: boolean, rendered: boolean) => {
    const now = performance.now();
    const dt = Math.min(1, (now - last) / 1000);
    last = now;
    if (b.moves.length <= before && !b.endless) return;
    if (b.endless && !b.wave) return;
    mark('first_action', {
      from_load_ms: Math.round(performance.now()),
      from_field_ms: Math.round(performance.now() - start),
    });
    if (!playing || !b.wave) return;
    seconds += dt;
    if (rendered) frames++;
    if (b.report.blocks) mark('roadblock');
    if (b.report.interrupts) mark('interrupt');
    if (b.cleared) mark('first_wave');
    if (seconds >= 10 && !emitted.has('frame_sample'))
      mark('frame_sample', { render_fps: Math.round(frames / seconds) });
    for (const s of [30, 60, 300]) if (seconds >= s) mark('active_' + s);
    if (b.over)
      mark(b.mode === 'won' ? 'victory' : 'defeat', { waves: b.cleared, seconds: Math.floor(seconds) });
  };
}
