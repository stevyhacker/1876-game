// Executed before the games resolve their storage and language preferences.
// Native profiles are scoped by SKU and Steam user. Local previews are scoped by SKU.
const desktop = window.highlands;
const scope =
  (typeof __DIORAMA__ !== 'undefined' && __DIORAMA__ ? 'pc1876.3d.' : 'pc1876.') +
  __GAME__ +
  (__DEMO__ ? '.trial.' : '.full.');
const boot = desktop?.boot();
const mirror = boot?.mirror ?? (Object.create(null) as Record<string, string>);
try {
  if (!desktop)
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(scope)) mirror[k.slice(scope.length)] = localStorage.getItem(k)!;
    }
} catch {
  /* A preview in a read-only browser can still play a session. */
}
if (!mirror['1876.language'])
  mirror['1876.language'] = JSON.stringify(/^(cnr|sr|bs|hr)(-|$)/.test(navigator.language) ? 'cnr' : 'en');
window.game1876 = { mirror, namespace: scope };
window.Native1876 = {
  postMessage(s: string) {
    const { key, value, type } = JSON.parse(s);
    if (type === 'save') {
      if (desktop) desktop.put(key, value);
      else localStorage.setItem(scope + key, value);
    } else if (type === 'exit') desktop?.setWindow('quit');
    else if (type === 'reload') {
      if (desktop) desktop.setWindow('reload');
      else location.reload();
    }
  },
};
document.documentElement.classList.add('pc', __GAME__, __DEMO__ ? 'trial' : 'edition');
desktop?.notice((reason) => window.dispatchEvent(new CustomEvent('pc-alert', { detail: reason })));
export const steam = boot ?? { connected: false, cloud: false, workshop: false, store: false, mirror };
