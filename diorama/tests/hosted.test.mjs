import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { settings, root } from '../../pc/scripts/edition.mjs';
import { hostedAssets, version } from '../hosted.mjs';
import { junakWebAssets } from '../../play/web-assets.mjs';

const options = settings('junak');
const bundle = async (contents) =>
  (
    await build({
      ...options,
      format: 'iife',
      globalName: 'api',
      platform: 'node',
      define: {
        ...options.define,
        __DIORAMA__: 'true',
        __JUNAK_HOSTED__: 'true',
        __BUILD__: JSON.stringify(version),
      },
      stdin: { contents, resolveDir: root },
    })
  ).outputFiles[0].text;

test('Hosted copies use one hash-verified game script and defer the original score. The portable copy stays sealed.', () => {
  const patch = hostedAssets();
  const web = junakWebAssets();
  const standalone = readFileSync(new URL('../dist/junak/index.html', import.meta.url), 'utf8');
  assert.match(standalone, /data:audio\/mpeg;base64,/);
  assert.doesNotMatch(standalone, /junak-[A-Z0-9]{8}\.(wav|mp3)|performance_sample|early_exit/);
  const index = patch.get('index.html').toString();
  assert.doesNotMatch(index, /data:audio\/mpeg|insights\.bizstats/);
  assert.ok(Buffer.byteLength(index) < 1500000);
  const site = web.get('posljednji-junak-3d.html').toString();
  assert.match(site, /data-game="posljednji-junak-3d" data-field="j-field"/);
  const script = index.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(site.includes(script));
  const digest = createHash('sha256').update(script).digest('base64');
  for (const html of [site, index]) {
    assert.ok(html.includes("script-src 'sha256-" + digest + "'"));
    assert.ok(html.includes('three-license') && html.includes('SIL Open Font License'));
    assert.match(html, /media-src 'self' data: blob:/);
    assert.match(html, /connect-src 'self' data: blob:/);
    assert.doesNotMatch(html, /interactive-widget/);
  }
  assert.equal(patch.size, web.size);
  for (const [file, bytes] of patch) {
    if (file === 'index.html') continue;
    assert.ok(index.includes(file));
    assert.deepEqual(bytes, web.get(file));
    assert.ok(standalone.includes(bytes.toString('base64')), file);
  }
});

test('First solo route stops to fight, then reaches the letter. Replays and co-op keep the ambush.', async () => {
  const code = await bundle(`
    export { newRoster, deploy, resumable, step } from './pc/junak/party.ts';
    export { current } from './v5/src/mission.ts';
    export { send } from './diorama/src/junak/orders.ts';
  `);
  const { deploy, newRoster, step, current, send, resumable } = runInNewContext(code + ';api', {
    structuredClone,
    AbortController,
    TextDecoder,
    TextEncoder,
  });
  const idle = { x: 0, y: 0 };
  const player = newRoster();
  for (const attacks of [false, true]) {
    const run = deploy(player, 'campaign');
    assert.ok(run.tutorial);
    assert.equal(run.enemies.filter((m) => m.band === 0).length, 2);
    send(run, current(run));
    for (let i = 0; i < 450 && !run.quest.done; i++) {
      step(run, attacks && i % 40 === 0 ? { ...idle, action: 'cut' } : idle, idle);
      run.events.length = 0;
    }
    assert.equal(run.quest.done, Number(attacks));
    assert.equal(run.kills, attacks ? 2 : 0);
    if (attacks) assert.ok(resumable(JSON.parse(JSON.stringify(run))));
  }
  for (const joined of [true, false]) {
    player.joined = joined;
    player.stars[0] = joined ? 0 : 1;
    const run = deploy(player, 'campaign');
    assert.ok(!run.tutorial);
    step(run, idle, idle);
    assert.equal(run.enemies.filter((m) => m.band === 0).length, 11);
  }
});

test('Hosted milestones are bounded, skip suspended frames, respect privacy and ignore saved stats', async () => {
  const code = await bundle("export {stats} from './pc/junak/insights.ts'");
  const events = [];
  const host = new EventTarget();
  host.patch = { track: (key, props) => events.push([key, props]) };
  const session = (navigator) =>
    runInNewContext(code + ';api.stats', {
      window: host,
      location: { origin: 'https://test.patchusercontent.com' },
      document: Object.assign(new EventTarget(), {
        documentElement: { classList: { contains: () => true } },
      }),
      matchMedia: () => ({ matches: false }),
      performance,
      navigator,
    });
  assert.equal(session({ doNotTrack: '1' }), null);
  assert.equal(session({ globalPrivacyControl: true }), null);
  const stats = session({});
  const s = {
    mode: 'campaign',
    hp: 80,
    kills: 3,
    quest: { id: 0, done: 1, path: [] },
    duel: { attacks: 4, parries: 1, surge: 0 },
  };
  stats.mark('menu_ready');
  stats.mark('menu_ready');
  stats.ready(s, false, true);
  stats.frame(1, s);
  stats.reset();
  stats.frame(30001, s);
  stats.action(s, { x: 1, y: 0 });
  s.hp = 65;
  stats.frame(30017, s);
  host.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(
    events.map(([name]) => name),
    [
      'junak_menu_ready',
      'junak_gameplay_ready',
      'junak_first_action',
      'junak_first_damage',
      'junak_early_exit',
    ],
  );
  assert.equal(events.at(-1)[1].last_step, 'first_damage');
  assert.equal(events.at(-1)[1].visible_ms, 16);
});
