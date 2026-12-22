// The browser edition can run in a gallery where the Storage getters
// themselves throw. Never replace or modify browser globals.
export const browserSession = {
  getItem(key: string) {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      /* Resume on the title after changing language. */
    }
  },
  removeItem(key: string) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      /* No return marker. */
    }
  },
};

export function canSave() {
  // Probe our own namespace only. Some browsers allow reads but reject writes.
  const key = 'pc1876.katun.full.3d.probe';
  try {
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
