// Only injected into the hosted editions, after the game's own script.
(() => {
  if (location.origin !== 'https://play.bogosavljevic.me') return;
  if (navigator.globalPrivacyControl || [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack]
    .some((value) => value === '1' || value === 'yes' || value === 1)) return;

  const { game, field } = document.currentScript.dataset;
  const script = document.createElement('script');
  script.src = 'https://insights.bizstats.me/script.js';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  Object.assign(script.dataset, {
    websiteId: 'b79caa10-9e4f-40c5-bf5d-cda3b52af1dd',
    tag: game,
    autoTrack: 'false',
    excludeSearch: 'true',
    excludeHash: 'true',
    doNotTrack: 'true',
  });

  // A 3D game may create its field only after the graphics chooser closes.
  // Observe before loading Umami so a quick start survives a slow connection.
  let started = false;
  let ready = false;
  const observer = new MutationObserver(check);
  function check() {
    const area = document.getElementById(field);
    if (!area) return;
    observer.disconnect();
    if (area.hidden) {
      observer.observe(area, { attributes: true, attributeFilter: ['hidden'] });
      return;
    }
    started = true;
    if (ready) window.umami.track('game_start', { game });
  }
  observer.observe(document.getElementById('app'), { childList: true });
  check();
  script.onerror = () => observer.disconnect();
  script.onload = async () => {
    if (!window.umami) return observer.disconnect();
    await window.umami.track();
    ready = true;
    if (started) window.umami.track('game_start', { game });
  };
  document.head.append(script);
})();
