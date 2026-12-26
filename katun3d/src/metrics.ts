import { quality } from './quality.ts';

// A bounded, per-page funnel. No persistent identifiers, input values,
// locations, save contents or application-level network endpoint.
type Fields = Record<string, string | number | boolean>;
type EventName =
  | 'menu_ready'
  | 'start_selected'
  | 'gameplay_ready'
  | 'first_action'
  | 'first_lamb'
  | 'rescue_complete'
  | 'farm_view'
  | 'goal_selected'
  | 'first_goal'
  | 'spring_complete'
  | 'season_advanced'
  | 'performance_sample'
  | 'context_lost'
  | 'early_exit'
  | 'visible_30s'
  | 'visible_60s';
const recorded = new Set<EventName>();
let start = -1;
let stage = 'loading';
let path = 'title';
const queue: [string, Fields][] = [];
let attempts = 0;
let timer = 0;
let lastFrame = 0,
  visible = 0,
  frames = 0,
  slow = 0;

function allowed() {
  if (__KATUN_HOST__ === 'offline') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const page = window as Window & { doNotTrack?: string };
  if (
    nav.globalPrivacyControl ||
    [nav.doNotTrack, page.doNotTrack].some((v) => ['1', 'yes'].includes(String(v)))
  )
    return false;
  return __KATUN_HOST__ === 'patch' || location.origin === 'https://katun.bogosavljevic.me';
}

// The site's consent-aware loader is asynchronous. Give it time to
// initialize without requiring tracking to succeed for the game to run.
function flush() {
  timer = 0;
  if (!allowed()) {
    queue.length = 0;
    return;
  }
  if (!window.umami?.track) {
    if (attempts++ < 60) timer = window.setTimeout(flush, 250);
    else queue.length = 0;
    return;
  }
  for (const [event, data] of queue.splice(0)) {
    try {
      void Promise.resolve(window.umami.track(event, data)).catch(() => {});
    } catch {
      /* Analytics is optional. */
    }
  }
}

export function milestone(event: EventName, extra: Fields = {}) {
  if (__KATUN_HOST__ === 'offline' || recorded.has(event) || !allowed()) return;
  recorded.add(event);
  const now = performance.now();
  const data = {
    game: 'katun-3d',
    build: __BUILD__,
    layout: matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop',
    quality: quality(),
    path,
    elapsed_ms: Math.round(now),
    play_ms: start < 0 ? 0 : Math.max(0, Math.round(now - start)),
    ...extra,
  };
  const key = 'katun_' + event;
  if (__KATUN_HOST__ === 'patch') {
    try {
      window.patch?.track?.(key, data);
    } catch {
      /* The embed can outlive its parent. */
    }
  } else {
    queue.push([key, data]);
    if (!timer) flush();
  }
  if (!['performance_sample', 'context_lost', 'early_exit', 'visible_30s', 'visible_60s'].includes(event))
    stage = event;
}

export function readyMenu(resuming: boolean) {
  if (__KATUN_HOST__ === 'offline' || recorded.has('menu_ready')) return;
  milestone('menu_ready', { resuming });
  if (!allowed()) return;
  window.addEventListener(
    'pagehide',
    () => {
      if (performance.now() < 60000) milestone('early_exit', { last_step: stage });
    },
    { once: true },
  );
  window.addEventListener('webglcontextlost', () => milestone('context_lost', { last_step: stage }), true);
}

export function readyGame(walk: boolean, resuming: boolean, creative: boolean) {
  if (__KATUN_HOST__ === 'offline' || start >= 0 || !allowed()) return;
  start = performance.now();
  path = creative ? 'creative' : walk ? 'rescue' : 'farm';
  milestone('gameplay_ready', {
    resuming,
    renderer: document.getElementById('k-world')?.dataset.renderer || 'unknown',
  });
  document.addEventListener('visibilitychange', () => {
    lastFrame = 0;
  });
}

// Use Katun's actual draw loop. It stops behind dialogs, on the menu and
// in hidden tabs. Ignore large gaps on resume. These are visible seconds,
// not a claim that the player interacted for every one of those seconds.
export function gameFrame(now: number) {
  if (__KATUN_HOST__ === 'offline' || start < 0 || visible >= 60000) return;
  const delta = lastFrame ? now - lastFrame : 0;
  lastFrame = now;
  if (delta <= 0 || delta > 1000) return;
  const before = visible;
  visible += delta;
  if (before < 5000) {
    frames++;
    if (delta > 50) slow++;
    if (visible >= 5000)
      milestone('performance_sample', {
        fps: Math.round((frames * 1000) / visible),
        slow_pct: Math.round((100 * slow) / frames),
      });
  }
  if ((before < 30000 && visible >= 30000) || visible >= 60000) {
    milestone(visible >= 60000 ? 'visible_60s' : 'visible_30s', {
      interacted: recorded.has('first_action'),
      found_lamb: recorded.has('first_lamb'),
      rescued: recorded.has('rescue_complete'),
      goal_reached: recorded.has('first_goal'),
    });
  }
}
