import type { Aim, Party } from './arms.ts';

type Data = Record<string, number | boolean | string>;
type Event =
  | 'view_choice'
  | 'menu_ready'
  | 'start_selected'
  | 'gameplay_ready'
  | 'first_action'
  | 'first_strike'
  | 'first_hit'
  | 'first_damage'
  | 'first_parry'
  | 'first_kill'
  | 'first_letter'
  | 'mission_won'
  | 'defeat'
  | 'retry'
  | 'performance_sample'
  | 'visible_30s'
  | 'visible_60s'
  | 'context_lost'
  | 'early_exit';
type Delivery = (name: string, data: Data) => unknown;
type Host = Window & {
  patch?: { track?: Delivery; quality?: string };
  umami?: { track?: Delivery };
};

function permitted() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const win = window as Window & { doNotTrack?: string };
  return (
    !nav.globalPrivacyControl &&
    ![nav.doNotTrack, win.doNotTrack, nav.msDoNotTrack].some((v) => v === '1' || v === 'yes')
  );
}

// One bounded set per page. No retries of already delivered events, click
// streams, save contents, identifiers or new network endpoints.
export function monitor() {
  const host = window as Host;
  const web = location.origin === 'https://play.bogosavljevic.me';
  if (!permitted() || (!web && !host.patch?.track)) return null;
  const recorded = new Set<Event>();
  const pending: [string, Data][] = [];
  let attempts = 0,
    timer = 0;
  let stage = 'loading',
    path = 'menu';
  let last = 0,
    visible = 0,
    frames = 0,
    slow = 0;
  let hp = 0,
    kills = 0,
    letters = 0,
    parries = 0,
    attacks = 0,
    surge = 0;
  function flush() {
    timer = 0;
    if (!permitted()) {
      pending.length = 0;
      return;
    }
    const api = web ? host.umami : host.patch;
    if (!api?.track) {
      if (++attempts < 60) timer = window.setTimeout(flush, 250);
      else pending.length = 0;
      return;
    }
    for (const [name, data] of pending.splice(0)) {
      try {
        void Promise.resolve(api.track(name, data)).catch(() => {});
      } catch {
        // A blocked tracker or detached frame must never stop a run.
      }
    }
  }
  function mark(event: Event, fields: Data = {}) {
    if (recorded.has(event)) return;
    recorded.add(event);
    pending.push([
      'junak_' + event,
      {
        game: 'posljednji-junak-3d',
        build: __BUILD__,
        path,
        layout: matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop',
        elapsed_ms: Math.round(performance.now()),
        visible_ms: Math.round(visible),
        ...fields,
      },
    ]);
    if (!timer) flush();
    if (!['performance_sample', 'context_lost', 'early_exit', 'visible_30s', 'visible_60s'].includes(event))
      stage = event;
  }
  const reset = () => {
    last = 0;
  };
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('webglcontextlost', () => mark('context_lost', { last_step: stage }), true);
  window.addEventListener(
    'pagehide',
    () => {
      if (visible < 60000) mark('early_exit', { last_step: stage });
    },
    { once: true },
  );
  function snapshot(s: Party) {
    hp = s.hp;
    kills = s.kills;
    letters = s.quest?.done ?? 0;
    parries = s.duel?.parries ?? 0;
    attacks = s.duel?.attacks ?? 0;
    surge = s.duel?.surge ?? 0;
  }
  function ready(s: Party, practice: boolean, resuming: boolean) {
    path = practice ? 'practice' : s.ally ? 'coop' : s.mode;
    snapshot(s);
    reset();
    mark('gameplay_ready', {
      mission: (s.quest?.id ?? -1) + 1,
      resuming,
      renderer: document.documentElement.classList.contains('accelerated') ? '3d' : '2d',
      guided: !!s.tutorial,
    });
  }
  function action(s: Party, input: Aim) {
    if (recorded.has('first_action')) return;
    const command =
      input.action ||
      (input.dash
        ? 'dash'
        : input.call
          ? 'rally'
          : input.x || input.y
            ? 'move'
            : s.quest?.path.length
              ? 'route'
              : '');
    if (command) mark('first_action', { action: command });
  }
  function frame(now: number, s: Party) {
    const delta = last ? now - last : 0;
    last = now;
    if (delta > 0 && delta <= 1000 && visible < 60000) {
      visible += delta;
      if (!recorded.has('performance_sample')) {
        frames++;
        if (delta > 50) slow++;
        if (visible >= 5000)
          mark('performance_sample', {
            fps: Math.round((frames * 1000) / visible),
            slow_pct: Math.round((100 * slow) / frames),
            quality: host.patch?.quality ?? 'auto',
          });
      }
      if (visible >= 30000)
        mark(visible >= 60000 ? 'visible_60s' : 'visible_30s', {
          interacted: recorded.has('first_action'),
          letter: recorded.has('first_letter'),
        });
    }
    const d = s.duel;
    if (d && d.attacks > attacks) mark('first_strike', { attack: d.swing });
    if (d && d.surge > surge) mark('first_hit');
    if (d && d.parries > parries) mark('first_parry');
    if (s.hp < hp) mark('first_damage', { attacked: recorded.has('first_strike') });
    if (s.kills > kills) mark('first_kill');
    if (s.quest?.id === 0 && s.quest.done > letters) mark('first_letter');
    if (s.end)
      mark(s.end === 'won' ? 'mission_won' : 'defeat', {
        kills: s.kills,
        objectives: s.quest?.done ?? 0,
        mission: (s.quest?.id ?? -1) + 1,
        seconds: Math.floor(s.now),
      });
    snapshot(s);
  }
  return { mark, ready, action, frame, reset };
}

export const stats = __JUNAK_HOSTED__ ? monitor() : null;
