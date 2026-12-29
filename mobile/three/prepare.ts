// Run before platform.ts reads the save mirror. Never replace the Android bridge.
const android = window.Native1876;
if (android?.initialState) window.game1876 = JSON.parse(android.initialState());
const host = window.game1876;
if (!host?.mirror || host.store || host.service) throw Error('Expected an offline game host');
host.mirror['1876.language'] ??= JSON.stringify(/^(cnr|sr|bs|hr)(-|$)/.test(navigator.language) ? 'cnr' : 'en');
document.documentElement.classList.add('pc', __GAME__, 'edition', 'native3');
export const mirror = host.mirror;
