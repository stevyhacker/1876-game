// The only route owned by this edition. Keep the collection and Steam backend separate.
export default {
  worker: {
    name: 'katun-1876-3d',
    compatibilityDate: '2026-12-08',
    domains: ['katun.bogosavljevic.me'],
    workersDev: false,
    assets: { htmlHandling: 'drop-trailing-slash', notFoundHandling: '404-page' },
  },
};
