// The game bundle is completely self-contained. Both hosts accept only typed
// commands from their own local document. A development build needs no account.
export type Edition = 'odbrana' | 'katun' | 'junak';
type StoreItem = 'campaign' | 'chronicles' | 'valley' | 'adventure';
interface Bridge {
  initialState?: () => string;
  postMessage: (s: string) => void;
}
interface Host {
  namespace?: string;
  safeArea?: number[];
  store?: boolean;
  owned?: string[];
  service?: string;
  mirror?: Record<string, string>;
}
declare global {
  interface Window {
    Native1876?: Bridge;
    game1876?: Host;
    webkit?: { messageHandlers?: { native1876?: Bridge } };
    onMountainEvent?: (message: { type: string; payload?: string[] | number[] | string }) => void;
  }
}
function nativeConfig(): Host {
  try {
    return JSON.parse(window.Native1876?.initialState?.() ?? '{}');
  } catch {
    return {};
  }
}
const config = window.game1876 ?? nativeConfig();
const mirror = config.mirror;
const temporary = new Map<string, string>();
const native = window.Native1876 ?? window.webkit?.messageHandlers?.native1876;
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(temporary.get(key) ?? mirror?.[key] ?? (config.namespace ? null : localStorage.getItem(key)) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
let persistent = true;
export function write(key: string, value: unknown) {
  const body = JSON.stringify(value);
  if (body === undefined) return false;
  let mirrored = false;
  if (native && mirror) {
    try {
      native.postMessage(JSON.stringify({ type: 'save', value: body, key }));
      mirror[key] = body;
      mirrored = true;
    } catch {
      /* Browser storage remains a fallback. */
    }
  }
  if (mirrored && config.namespace) { temporary.delete(key); return true; }
  try {
    localStorage.setItem((config.namespace ?? '') + key, body);
    temporary.delete(key);
    return true;
  } catch {
    if (mirrored) {
      temporary.delete(key);
      return true;
    }
    temporary.set(key, body);
    if (persistent) {
      persistent = false;
      window.dispatchEvent(new Event('mountain-storage-error'));
    }
    return false;
  }
}
const language = read<string>('1876.language', 'cnr');
export const english = language === 'en';
export const t = (local: string, en: string) => (english ? en : local);
// Android sends physical pixels in CSS edge order. The web layout uses CSS
// pixels, which can change independently when the display density changes.
const edges = ['top', 'right', 'bottom', 'left'];
function isSafeArea(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)
  );
}
let safePixels = isSafeArea(config.safeArea) ? config.safeArea : undefined;
function applySafeArea() {
  if (!safePixels) return false;
  const style = document.documentElement.style;
  let changed = false;
  for (const [i, edge] of edges.entries()) {
    const key = '--cutout-' + edge;
    const value = Math.ceil(safePixels[i] / window.devicePixelRatio) + 'px';
    if (style.getPropertyValue(key) !== value) {
      style.setProperty(key, value);
      changed = true;
    }
  }
  return changed;
}
let extraSpace = read<boolean>('1876.cameraSpace', false) === true;
export const cameraLabel = () => t('Prostor za kameru', 'Camera clearance');
export const cameraValue = () => (extraSpace ? t('Više', 'Extra') : 'Auto');
export function toggleCameraSpace() {
  extraSpace = !extraSpace;
  document.documentElement.toggleAttribute('data-camera-space', extraSpace);
  write('1876.cameraSpace', extraSpace);
}
export const word = (s: [string, string]) => s[english ? 1 : 0];
export const clean = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const owned = new Set(config.owned ?? []);
export const isDevice = !!native;
export const shop = config.store === true;
export const service = config.service?.replace(/\/$/, '') ?? '';
export const online = !!service;
export const full = (item: StoreItem) => !shop || owned.has(item);
let haptic = read('1876.haptic', true);
export const tactile = () => haptic;
export const vibration = () => {
  haptic = !haptic;
  write('1876.haptic', haptic);
};
function send(type: string, value = '') {
  native?.postMessage(JSON.stringify({ type, value }));
}
export const pulse = (power: 'soft' | 'firm' | 'win' = 'soft') => {
  if (haptic) send('haptic', power);
};
export const purchase = (id: StoreItem) => {
  if (shop) send('buy', id);
};
export const background = () => send('exit');
export const restore = () => {
  if (shop) send('restore');
};
// Rebuild the localized document, then return to the same settings sheet or
// paused game. Consume the destination once. A later cold launch uses the menu.
let changing = false;
export let translatedView = '';
const viewKey = () => '1876.view:' + edition;
export const switchLanguage = (view = 'menu') => {
  if (changing) return;
  const target = english ? 'cnr' : 'en';
  if (!write('1876.language', target)) return;
  changing = true;
  window.dispatchEvent(new Event('mountain-suspend'));
  if (edition) write(viewKey(), { target, view, at: Date.now() });
  // Let the host finish the preceding save before loading the local document.
  if (native) send('reload');
  else location.reload();
};
export const metricsEnabled = () => read<boolean>('1876.metrics', false) === true;
export function optIn(value: boolean) {
  write('1876.metrics', value);
}
export function changeLanguageLabel() {
  return english ? 'Crnogorski' : 'English';
}
export function languageButton(node: HTMLButtonElement) {
  const label = changeLanguageLabel();
  node.lang = english ? 'cnr-Latn' : 'en';
  node.textContent = label;
  node.title = label;
  node.setAttribute('aria-label', label);
}
export type Metric =
  | 'open'
  | 'play'
  | 'return1'
  | 'return7'
  | 'win'
  | 'fail'
  | 'again'
  | 'finish'
  | 'minutes';
let edition: Edition;
export function record(event: Metric, value = 1) {
  if (!online || !metricsEnabled()) return;
  void fetch(service + '/v1/usage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: JSON.stringify({ app: edition, event, value }),
    keepalive: true,
  }).catch(() => {});
}
export function bootstrap(app: Edition, layout: () => void) {
  edition = app;
  document.documentElement.toggleAttribute('data-android', !!window.Native1876);
  document.documentElement.toggleAttribute('data-camera-space', extraSpace);
  applySafeArea();
  const updateInsets = () => {
    if (applySafeArea()) layout();
  };
  window.addEventListener('resize', updateInsets);
  const pending = read<{ target: string; view: string; at: number } | null>(viewKey(), null);
  if (pending) {
    write(viewKey(), null);
    const elapsed = Date.now() - pending.at;
    if (pending.target === language && typeof pending.view === 'string' && elapsed >= 0 && elapsed < 45000)
      translatedView = pending.view;
  }
  document.documentElement.lang = english ? 'en' : 'cnr-Latn';
  const suspend = () => window.dispatchEvent(new Event('mountain-suspend'));
  window.onMountainEvent = ({ type, payload }) => {
    if (type === 'safe-area' && isSafeArea(payload)) {
      safePixels = payload;
      updateInsets();
    }
    if (type === 'back') window.dispatchEvent(new Event('mountain-back'));
    if (type === 'suspend') suspend();
    if (type === 'resume') window.dispatchEvent(new Event('mountain-resume'));
    if (type === 'owned' && Array.isArray(payload)) {
      owned.clear();
      for (const item of payload) if (typeof item === 'string') owned.add(item);
      window.dispatchEvent(new Event('mountain-owned'));
    }
    if (type === 'storage-error') window.dispatchEvent(new Event('mountain-storage-error'));
    if (type === 'store-error') window.dispatchEvent(new Event('mountain-store-error'));
  };
  window.addEventListener('pagehide', suspend);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
  });
  if (shop) send('inventory');
  let sessionDay = translatedView ? Math.floor(Date.now() / 86400000) : -1;
  function opened() {
    if (document.hidden || !online || !metricsEnabled()) return;
    const day = Math.floor(Date.now() / 86400000);
    if (sessionDay === day) return;
    sessionDay = day;
    const history = read('1876.cohort', { first: day, last: -1 });
    record('open');
    if (day !== history.last) {
      const elapsed = day - history.first;
      if (elapsed === 1 || elapsed === 7) record(elapsed === 1 ? 'return1' : 'return7');
      write('1876.cohort', { first: history.first, last: day });
    }
  }
  opened();
  if (online) {
    document.addEventListener('visibilitychange', opened);
    window.addEventListener('mountain-resume', opened);
    window.addEventListener('mountain-consent', opened);
  }
}
export function analyticsButton() {
  return !online
    ? ''
    : t('Dijeli anonimnu statistiku', 'Share anonymous statistics') +
        ' · ' +
        (metricsEnabled() ? t('Da', 'On') : t('Ne', 'Off'));
}
export function toggleMetrics() {
  optIn(!metricsEnabled());
  if (!metricsEnabled()) write('1876.cohort', null);
  window.dispatchEvent(new Event('mountain-consent'));
}
