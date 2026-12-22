import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { profile } from '../host/profile.mjs';
import { connect, installed, share, unlock } from '../host/steam.mjs';
import { descriptor, validate, stage } from '../steam/depot.mjs';
import { host, catalog } from '../scripts/host.mjs';
import { pc, all, edition } from '../scripts/edition.mjs';

const dir = (t) => {
  const path = fs.mkdtempSync(join(tmpdir(), '1876-contract-'));
  t.after(() => fs.rmSync(path, { force: true, recursive: true }));
  return path;
};
const fake = () => ({
  cloud: {
    data: null,
    allow: true,
    writes: 0,
    isEnabledForAccount: () => true,
    isEnabledForApp() {
      return this.allow;
    },
    fileExists() {
      return this.data !== null;
    },
    readFile() {
      return this.data;
    },
    writeFile(k, value) {
      assert.equal(k, 'progress.json');
      this.writes++;
      this.data = value;
      return true;
    },
  },
  apps: { isSubscribed: () => true },
  utils: { getAppId: () => 101 },
  localplayer: { getSteamId: () => ({ steamId64: 76561100000000000n }) },
});
test('per SKU save, invalid IPC keys, backup recovery and checksum', (t) => {
  const base = dir(t),
    a = profile(base, 'odbrana');
  for (const bad of ['__proto__', '../path', 'tokens', 'pc..///', '1876.\\..'])
    assert.equal(a.set(bad, 'true'), false);
  assert.equal(a.set('pc.prefs', 'not json'), false);
  assert.ok(a.set('pc.prefs', '{"effects":65}'));
  a.flush();
  a.set('pc.prefs', '{"effects":75}');
  a.flush();
  const current = profile(base, 'odbrana').boot();
  assert.equal(current.mirror['pc.prefs'], '{"effects":75}');
  assert.equal(current.cloud, false);
  assert.deepEqual(profile(base, 'odbrana-demo').boot().mirror, {});
  const path = join(base, 'progress.json');
  fs.writeFileSync(path, fs.readFileSync(path, 'utf8').replace('75', '55'));
  const restore = profile(base, 'odbrana').boot();
  assert.equal(restore.mirror['pc.prefs'], '{"effects":65}');
  assert.equal(restore.recovery, 'backup');
  assert.equal(profile(base, 'odbrana').boot().recovery, undefined);
});
test('mock Cloud picks latest valid save and respects opt-out', (t) => {
  const client = fake(),
    a = dir(t),
    b = dir(t);
  const first = profile(a, 'katun', client);
  first.set('katun.city', '1');
  first.flush();
  assert.equal(client.cloud.writes, 1);
  const second = profile(b, 'katun', client);
  assert.equal(second.boot().mirror['katun.city'], '1');
  second.set('katun.city', '2');
  second.flush();
  const synced = profile(a, 'katun', client);
  assert.equal(synced.boot().mirror['katun.city'], '2');
  assert.ok(fs.existsSync(join(a, 'progress.json.before-cloud')));
  client.cloud.allow = false;
  synced.set('katun.city', '3');
  synced.flush();
  assert.equal(client.cloud.writes, 2);
  client.cloud.allow = true;
  client.cloud.data = 'corrupt';
  const damaged = profile(a, 'katun', client);
  assert.equal(damaged.boot().mirror['katun.city'], '3');
  assert.equal(damaged.boot().cloud, false);
  damaged.flush();
  assert.equal(client.cloud.writes, 2);
});
test('inert without valid Steam launch, achievements from allow list only', () => {
  const ids = { app: 101 };
  let count = 0;
  const load = () => {
    count++;
    return { init: () => fake(), electronEnableSteamOverlay() {} };
  };
  assert.equal(connect(load, ids, {}), null);
  assert.equal(connect(load, null, { SteamAppId: '101' }), null);
  assert.equal(connect(load, ids, { SteamAppId: '102' }), null);
  assert.equal(connect(load, { app: 480 }, { SteamAppId: '480' }), null);
  assert.equal(count, 0);
  const { api, user } = connect(load, ids, { SteamAppId: '101' });
  assert.equal(user, '76561100000000000');
  const activated = [];
  api.achievement = { isActivated: (n) => activated.includes(n), activate: (n) => !!activated.push(n) };
  for (const n of ['FIRST', 'FIRST', 'NEVER']) unlock(api, ['FIRST'], n);
  assert.deepEqual(activated, ['FIRST']);
});
test('mock Workshop has an isolated map directory, private visibility and no duplicate item on update', async (t) => {
  const root = dir(t),
    page = [],
    map = { name: 'Osoje', roads: [1, 2], waves: [1] },
    preview = Buffer.from('synthetic');
  const api = {
    overlay: { activateToWebPage: (url) => page.push(url) },
    workshop: {
      createItem: async (a) => {
        assert.equal(a, 123);
        return { itemId: 17n, needsToAcceptAgreement: true };
      },
      updateItem: async (id, opts, a) => {
        assert.equal(id, 17n);
        assert.equal(a, 123);
        assert.equal(opts.visibility, 2);
        assert.deepEqual(fs.readdirSync(opts.contentPath), ['map.json']);
        assert.deepEqual(JSON.parse(fs.readFileSync(join(opts.contentPath, 'map.json'), 'utf8')), map);
        assert.deepEqual(fs.readFileSync(opts.previewPath), preview);
        return { itemId: id, needsToAcceptAgreement: false };
      },
      getSubscribedItems: () => [11n, 22n, 33n, 44n],
      installInfo: (i) => ({ folder: join(root, String(i)) }),
      state: (i) => (i === 22n ? 8 : 4),
    },
  };
  const item = await share(api, 123, root, map, preview);
  assert.equal(item.id, '17');
  assert.equal(item.agreement, true);
  api.workshop.createItem = () => assert.fail('Unexpected item creation');
  assert.equal((await share(api, 123, root, map, preview, item.id)).agreement, false);
  assert.equal(page.length, 2);
  assert.deepEqual(fs.readdirSync(root), []);
  for (const i of ['11', '22', '33', '44']) fs.mkdirSync(join(root, i));
  fs.writeFileSync(join(root, '11/map.json'), JSON.stringify(map));
  fs.writeFileSync(join(root, '22/map.json'), JSON.stringify(map));
  fs.writeFileSync(join(root, '33/map.json'), 'bad');
  fs.symlinkSync(join(root, '11/map.json'), join(root, '44/map.json'));
  assert.deepEqual(installed(api, JSON.parse, 2048), [{ id: '11', map }]);
});
test('preview-only SteamPipe config rejects placeholder and duplicate IDs', () => {
  const r = { odbrana: { app: 101, depot: 102, workshop: true }, 'odbrana-demo': { app: 201, depot: 202 } };
  const ids = validate(r, 'odbrana-demo');
  assert.equal(ids.parent, 101);
  assert.equal(ids.workshop, false);
  const vdf = descriptor('odbrana-demo', ids);
  assert.match(vdf, /"Preview" "1"/);
  assert.doesNotMatch(vdf, /SetLive/i);
  assert.throws(() => validate({}, 'odbrana'));
  assert.throws(() => validate({ odbrana: { app: 480, depot: 481 } }, 'odbrana'));
  assert.throws(() => validate({ ...r, katun: { app: 101, depot: 303 } }, 'odbrana'));
  assert.throws(() => validate({ ...r, katun: { app: null, depot: null, login: 'unexpected' } }, 'odbrana'));
  assert.throws(() => validate({ ...r, katun: { app: 301, depot: null } }, 'odbrana'));
  const template = JSON.parse(fs.readFileSync(join(pc, 'steam', 'ids.example.json'), 'utf8'));
  assert.equal(template.odbrana.workshop, false);
  assert.equal(validate({ ...template, odbrana: r.odbrana }, 'odbrana').workshop, true);
  assert.throws(() => validate({ ...template, 'odbrana-demo': r['odbrana-demo'] }, 'odbrana-demo'));
});
test('build both host modes offline and check content boundaries', async (t) => {
  const base = dir(t);
  for (const sku of all) {
    assert.ok(
      fs.existsSync(join(pc, 'dist', sku, 'build.json')),
      'Missing renderer for ' + sku + '. Run npm run pc:build first.',
    );
    const rows = await catalog(sku);
    assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
    const out = join(base, sku),
      file = join(out, 'main.cjs');
    await host(sku, null, out);
    const preload = () => fs.readFileSync(join(out, 'preload.cjs'), 'utf8');
    assert.doesNotMatch(preload(), /chart:(list|share)/);
    assert.equal(preload().includes('chart:open'), sku === 'odbrana');
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /steamworks|createItem|activateToWebPage/);
    await host(sku, { app: 101, parent: 201, workshop: sku === 'odbrana' }, out);
    const code = fs.readFileSync(file, 'utf8');
    assert.match(code, /steamworks/);
    assert.equal(preload().includes('chart:share'), sku === 'odbrana');
    if (sku.endsWith('-demo')) assert.doesNotMatch(code, /chart:open/);
    else assert.match(code, new RegExp(rows[0][0]));
  }
});

test('a Workshop retry reuses the new ID after a connection loss and does not depend on the overlay', async (t) => {
  const root = dir(t),
    map = { name: 'Crni vrh', roads: [1], waves: [1] },
    image = Buffer.from('thumbnail');
  let attempts = 0;
  const api = {
    workshop: {
      createItem: async () => {
        attempts++;
        return { itemId: 31n };
      },
      updateItem: async () => {
        throw Error('Lost connection');
      },
      getSubscribedItems: () => {
        throw Error('Offline');
      },
    },
  };
  assert.deepEqual(installed(api, JSON.parse, 4096), []);
  const first = await share(api, 100, root, map, image);
  assert.deepEqual(first, { id: '31', agreement: false, pending: true });
  api.workshop.updateItem = async (id) => ({ itemId: id, needsToAcceptAgreement: false });
  const retry = await share(api, 100, root, map, image, first.id);
  assert.deepEqual(retry, { id: '31', agreement: false });
  assert.equal(attempts, 1);
  assert.deepEqual(fs.readdirSync(root), []);
  await assert.rejects(() => share(api, 100, root, map, image, '18446744073709551616'), /Invalid item/);
});
test('failed Cloud write keeps the local save and retries the same record', (t) => {
  const root = dir(t),
    client = fake(),
    alerts = [];
  const put = client.cloud.writeFile;
  client.cloud.writeFile = () => false;
  const state = profile(root, 'junak', client, (message) => alerts.push(message));
  assert.ok(state.set('junak.pc.1.campaign', '{"mission":9}'));
  state.flush();
  assert.deepEqual(alerts, ['cloud']);
  assert.equal(profile(root, 'junak').boot().mirror['junak.pc.1.campaign'], '{"mission":9}');
  client.cloud.writeFile = put;
  state.flush();
  assert.equal(client.cloud.writes, 1);
  assert.equal(profile(dir(t), 'junak', client).boot().mirror['junak.pc.1.campaign'], '{"mission":9}');
});

test('restore display preferences within a new monitor work area', async (t) => {
  const { display } = await import('../host/display.mjs');
  const base = dir(t),
    area = { width: 1920, height: 1080 },
    file = join(base, 'window.json');
  fs.writeFileSync(file, '{');
  const config = display(base, area);
  assert.equal(config.options.width, 1728);
  const events = {};
  let fullscreen = false;
  config.bind({
    on: (key, fn) => (events[key] = fn),
    isFullScreen: () => fullscreen,
    isMaximized: () => false,
    isMinimized: () => false,
    getContentSize: () => [1470, 790],
  });
  events.resize();
  fullscreen = true;
  events.close();
  const restored = display(base, { width: 1366, height: 768 }).options;
  assert.equal(restored.fullscreen, true);
  assert.equal(restored.width, 1366);
  assert.equal(restored.height, 736);
  assert.equal(display(base, area).options.width, 1470);
});

test('SteamPipe preview paths resolve to the correct SDK files in all six depots without a Steam client', async (t) => {
  const root = dir(t);
  const values = Object.fromEntries(all.map((key, i) => [key, { app: 1001 + i * 2, depot: 1002 + i * 2 }]));
  for (const sku of all) {
    const info = edition(sku);
    const ids = validate(values, sku);
    await stage(root, info, ids);
    const descriptorFile = fs.readFileSync(join(root, 'scripts', sku + '.vdf'), 'utf8');
    assert.equal(descriptorFile, descriptor(sku, ids));
    const content = join(root, 'scripts', descriptorFile.match(/"ContentRoot" "([^"]+)"/)[1]);
    const sdk = join(content, 'resources', 'steamworks');
    assert.equal(content, join(root, 'content', sku));
    assert.ok(fs.existsSync(join(sdk, 'index.js')) && fs.existsSync(join(sdk, 'LICENSE')));
    assert.match(fs.readFileSync(join(sdk, 'index.js'), 'utf8'), /steamworksjs.win32-x64-msvc.node/);
    assert.ok(fs.statSync(join(sdk, 'dist', 'win64', 'steamworksjs.win32-x64-msvc.node')).size > 0);
    const lib = fs.readFileSync(join(content, 'steam_api64.dll'));
    assert.equal(lib.subarray(0, 2).toString(), 'MZ');
    assert.deepEqual(lib, fs.readFileSync(join(sdk, 'dist', 'win64', 'steam_api64.dll')));
    assert.equal(fs.existsSync(join(content, 'steam_appid.txt')), false);
    assert.equal(ids.parent, values[info.game].app);
  }
});
