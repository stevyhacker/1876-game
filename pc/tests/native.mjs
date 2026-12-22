// Run on an isolated runner only. No live Steam client, test AppID or network.
import { _electron as electron } from 'playwright';
import { readFile, mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const windows = process.platform === 'win32';
const platform = windows ? 'windows-x64' : 'linux-x64';
const diorama = process.env.PC_DIORAMA === '1';
const dir = resolve('.artifacts', diorama ? 'diorama' : '.', 'native-' + platform);
await mkdir(dir, { recursive: true });
const root = resolve(
  process.env.PACKAGED_ROOT || (diorama ? '.artifacts/diorama/packages' : '.artifacts/packages'),
);
const names = { odbrana: 'Odbrana', katun: 'Katun1876', junak: 'PosljednjiJunak' };
// Optional smoke measurement inside the extracted game, after UI and world warm-up.
// rAF intervals measure the renderer's schedule in this session, not display scanout.
async function cadence(app, page, sku) {
  if (process.env.PC_SAMPLE !== '1') return;
  const status = await app.evaluate(({ app }) => app.getGPUFeatureStatus());
  const stats = await page.evaluate(async () => {
    const frames = [];
    let choices = 0;
    const start = performance.now();
    await new Promise((done, reject) => {
      const guard = setTimeout(() => reject(new Error('Game stopped drawing')), 12000);
      function frame() {
        const now = performance.now();
        if (document.visibilityState !== 'visible') return reject(new Error('Hidden game'));
        frames.push(now);
        const choice = document.querySelector('#j-curtain:not([hidden]) [data-pc="card:0"]');
        if (choice) {
          choice.click();
          choices++;
        }
        if (now - start < 5200) requestAnimationFrame(frame);
        else {
          clearTimeout(guard);
          done();
        }
      }
      requestAnimationFrame(frame);
    });
    const ms = frames.at(-1) - frames[0];
    const intervals = frames
      .slice(1)
      .map((v, i) => v - frames[i])
      .sort((a, b) => a - b);
    const round = (v) => Math.round(v * 10) / 10;
    return {
      viewport: [innerWidth, innerHeight, devicePixelRatio],
      terrain: document.querySelector('#j-world')
        ? document.querySelector('#j-terrain, .d-stage')
          ? 'gpu'
          : 'canvas'
        : undefined,
      seconds: round(ms / 1000),
      callbacks: intervals.length,
      hz: round((1000 * intervals.length) / ms),
      medianMs: round(intervals[Math.floor(intervals.length / 2)]),
      p95Ms: round(intervals[Math.floor(intervals.length * 0.95)]),
      over50Ms: intervals.filter((dt) => dt > 50).length,
      choices,
      paused: !!document.querySelector('dialog[open]'),
    };
  });
  console.log(
    'Sample',
    JSON.stringify({ sku, platform, canvas: status['2d_canvas'] ?? status.canvas ?? 'unknown', ...stats }),
  );
  assert.ok(stats.callbacks > 0 && !stats.paused);
  if (sku.startsWith('junak')) {
    console.log('Active game time', await page.locator('#j-time span').innerText());
    // A co-op level can offer both players a choice in succession.
    for (let i = 0; i < 5 && (await page.locator('.j-gain').isVisible()); i++) await page.keyboard.press('1');
    assert.equal(await page.locator('.j-gain').isVisible(), false);
  }
}
async function check(sku) {
  const home = await mkdtemp(join(tmpdir(), '1876-qa-'));
  const slot = 'check-' + Date.now().toString(36);
  const [game, demo] = sku.split('-'),
    name = names[game] + (diorama ? '3D' : '') + (demo ? 'Demo' : '');
  const expectedSku = game + (diorama ? '-3d' : '') + (demo ? '-demo' : '');
  const exe = join(root, name + '-' + platform, name + (windows ? '.exe' : ''));
  await stat(exe);
  const errors = [],
    requests = [];
  const args = ['--local-profile=' + slot];
  // Xvfb has no hardware device. Opt into Electron's bundled renderer for CI only.
  if (diorama && process.env.PC_SOFTWARE_GL === '1') args.push('--use-gl=angle', '--use-angle=swiftshader');
  // Playwright otherwise disables the Chromium sandbox on Linux.
  const chromiumSandbox = true;
  let app, page, base;
  const open = async () => {
    app = await electron.launch({
      executablePath: exe,
      args,
      chromiumSandbox,
      timeout: 30000,
      env: {
        ...process.env,
        APPDATA: home,
        XDG_CONFIG_HOME: home,
        ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
      },
    });
    app.on('window', (p) => {
      p.on('pageerror', (e) => {
        errors.push(e.message.slice(0, 200));
        console.warn(errors.at(-1));
      });
      p.on('console', (m) => {
        if (m.type() === 'error') console.warn(m.text().slice(0, 180));
      });
      p.on('request', (r) => {
        if (/^https?:/.test(r.url())) requests.push(r.url().slice(0, 140));
      });
    });
    page = await app.firstWindow({ timeout: 15000 });
    page.setDefaultTimeout(diorama ? 30000 : 7000);
    if (diorama) {
      await page.waitForFunction(() => document.querySelector('#classic, #cover canvas.d-stage'), undefined, {
        timeout: 45000,
      });
      if (await page.locator('#enable-3d').isVisible()) {
        await page.locator('#enable-3d').click();
        await page.locator('#cover canvas.d-stage').waitFor({ timeout: 45000 });
      }
      const gpu = await app.evaluate(({ app }) => app.getGPUFeatureStatus());
      const renderer = await page.evaluate(() => {
        const gl = document.querySelector('canvas.d-stage')?.getContext('webgl2');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return gl ? (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL2') : 'unavailable';
      });
      console.log('Native render device', sku, gpu.webgl, renderer);
      assert.notEqual(renderer, 'unavailable', 'Device did not expose WebGL 2');
    }
    // Electron may finish its initial navigation while Playwright is
    // attaching. Wait for a game element and the bridge, including on resume.
    await page.waitForFunction(
      () =>
        window.highlands &&
        document.querySelector('#cover .panorama') &&
        document.querySelector('[data-pc="settings"]'),
      undefined,
      { timeout: 30000 },
    );
    const conf = await app.evaluate(({ app, BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0],
        prefs = win.webContents.getLastWebPreferences();
      return {
        path: app.getPath('userData'),
        packaged: app.isPackaged,
        isolated: prefs.contextIsolation,
        sandbox: prefs.sandbox,
        noSandboxSwitch: app.commandLine.hasSwitch('no-sandbox'),
        node: prefs.nodeIntegration,
      };
    });
    base = conf.path;
    console.log(sku, platform, conf);
    assert.ok(conf.packaged && conf.isolated && conf.sandbox && !conf.node);
    assert.equal(conf.noSandboxSwitch, false, 'Expected an ordinary sandboxed launch');
    if (windows || process.env.REQUIRE_SLOT === '1')
      assert.equal(base.split(/[\\/]/).pop(), slot, 'Isolated user profile must be selected');
    const world = await page.evaluate(() => [
      typeof window.require,
      typeof window.process,
      typeof window.highlands,
      window.highlands?.boot()?.connected,
      document.title,
    ]);
    assert.deepEqual(world.slice(0, 4), ['undefined', 'undefined', 'object', false]);
    assert.deepEqual(
      await page.evaluate(() => [typeof window.highlands.importChart, typeof window.highlands.shareChart]),
      [sku === 'odbrana' ? 'function' : 'undefined', 'undefined'],
    );
    console.log(world[4]);
  };
  async function titleArt() {
    // A readable, opaque landscape must return without a resize or key press,
    // even when Windows changes presentation devices just after launch.
    await page.waitForFunction(
      () => {
        const stage = document.querySelector('#cover canvas.d-stage');
        if (stage) {
          const gl = stage.getContext('webgl2');
          if (!gl || gl.isContextLost() || stage.width < innerWidth * 0.32) return false;
          const px = new Uint8Array(4);
          let hi = 0,
            lo = 765;
          for (let i = 1; i < 9; i++) {
            gl.readPixels(
              (stage.width * i) / 10,
              (stage.height * i) / 10,
              1,
              1,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              px,
            );
            hi = Math.max(hi, px[0] + px[1] + px[2]);
            lo = Math.min(lo, px[0] + px[1] + px[2]);
          }
          if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL draw error on the cover');
          return hi - lo > 30;
        }
        const a = document.querySelector('#cover .panorama');
        if (!a || a.width < innerWidth * 0.4 || a.height < innerHeight * 0.4) return false;
        const c = a.getContext('2d');
        if (c.isContextLost()) return false;
        const colour = (x, y) => c.getImageData(x * a.width, y * a.height, 1, 1).data;
        const p = colour(0.12, 0.08),
          q = colour(0.54, 0.85);
        return (
          p[3] > 230 &&
          q[3] > 230 &&
          Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 40
        );
      },
      undefined,
      { timeout: 10000, polling: 120 },
    );
    // Read the composed result. An SVG with correct bounds can be entirely
    // invisible if its startup texture was lost during a device switch.
    const button = await page.locator('.primary .ink:visible').first().boundingBox();
    assert.ok(button?.width > 80 && button.height > 24);
    const crop = await page.screenshot({ clip: button, timeout: 20000 });
    const ink = await app.evaluate(({ nativeImage }, png) => {
      const pixels = nativeImage.createFromBuffer(Buffer.from(png, 'base64')).toBitmap();
      let red = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const b = pixels[i],
          g = pixels[i + 1],
          r = pixels[i + 2];
        if (r > 116 && g < 90 && b < 70 && r > g * 1.8) red++;
      }
      return red / (pixels.length / 4);
    }, crop.toString('base64'));
    assert.ok(ink > 0.34, 'Missing title ink ' + sku + ' ' + ink);
    console.log(sku, 'title ink', Math.round(ink * 100) + '%');
  }
  const shot = async (tag) => {
    await page.waitForTimeout(350);
    if (diorama) {
      const result = await page.evaluate(() =>
        Array.from(document.querySelectorAll('canvas.d-stage'), (el) => el.getContext('webgl2')?.getError()),
      );
      assert.ok(
        result.every((error) => error === 0),
        'WebGL draw error ' + sku + ' ' + tag + ' ' + result,
      );
    }
    // Encoding a frame on a remote Windows desktop may outlast an
    // individual interaction. Keep the input and simulation limits separate.
    const start = Date.now();
    await page.screenshot({ path: join(dir, sku + '-' + tag + '.png'), timeout: 20000 });
    const ms = Date.now() - start;
    if (ms > 2000) console.warn(sku, tag, 'slow screenshot', ms, 'ms');
  };
  const pick = (id) =>
    page
      .locator(
        'dialog[open] [data-pc="' +
          id +
          '"]:visible, body:not(:has(dialog[open])) [data-pc="' +
          id +
          '"]:visible',
      )
      .first();
  const click = (id) => pick(id).click();
  const press = (key) => page.keyboard.press(key);
  const close = async () => {
    if (app) {
      await app.close();
      app = null;
    }
  };
  try {
    await open();
    await page.waitForTimeout(800);
    await titleArt();
    await shot('menu');
    await click('settings');
    const slider = page.locator('[data-level=effects]');
    await slider.fill('35');
    await press('Escape');
    await press('F11');
    await page.waitForTimeout(540);
    const full = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
    assert.ok(full, 'F11 fullscreen');
    await press('F11');
    await page.waitForTimeout(490);
    await click('settings');
    const lang = () => page.evaluate(() => document.documentElement.lang);
    const before = await lang();
    await Promise.all([page.waitForEvent('load'), page.locator('#p-modal [data-pc=language]').click()]);
    await titleArt();
    assert.notEqual(await lang(), before);
    await shot('translated');
    await click('settings');
    await Promise.all([page.waitForEvent('load'), page.locator('#p-modal [data-pc=language]').click()]);
    await titleArt();
    assert.equal(await lang(), before);
    console.log(sku, 'cover art present on launch and after both language changes.');
    if (game === 'odbrana') {
      assert.equal(await pick('editor').count(), demo ? 0 : 1);
      if (!demo) {
        // Stub only the path selection, keeping the actual native file handlers.
        const exchange = join(base, 'Sokolov krš.json');
        await app.evaluate(({ dialog }, path) => {
          dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
          dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
        }, exchange);
        await click('editor');
        const name = page.locator('#o-mapname');
        await name.fill('Sokolov krš');
        await press('Enter');
        await click('edit-addroad');
        await click('edit-export');
        await page.waitForFunction(() =>
          document.querySelector('#p-notice')?.textContent?.match(/exported|izvezena/i),
        );
        const chart = JSON.parse(await readFile(exchange, 'utf8'));
        assert.equal(chart.name, 'Sokolov krš');
        assert.equal(chart.roads.length, 3);
        await click('edit-new');
        assert.notEqual(await name.inputValue(), 'Sokolov krš');
        await click('edit-load');
        await page.waitForFunction(() => document.querySelector('#o-mapname')?.value === 'Sokolov krš');
        await shot('import');
        await press('Escape');
        await pick('campaign').waitFor();
        console.log('Native map file roundtrip passed with local path selection.');
      }
      await click('campaign');
      await shot('campaign');
      await click('launch:story');
      await click('pad:0');
      await press('1');
      await press('Space');
      await press('f');
      await page.waitForTimeout(950);
      await shot('battle');
      await cadence(app, page, sku);
      assert.equal(await pick('hero').locator('.hero-face img').isVisible(), true);
      assert.match(await page.locator('#o-wave').textContent(), /^1/);
      await press('Escape');
      await click('home');
    }
    if (game === 'katun') {
      assert.equal(await pick('regions').count(), demo ? 0 : 1);
      await click('begin');
      await click('goal:0');
      await click('goal:2');
      await click('goal:1');
      await press('Enter');
      await click('pace:4');
      await pick('next').click({ timeout: 18000 });
      await page.waitForTimeout(2000);
      await shot('farm');
      await cadence(app, page, sku);
      await click('pause');
      await click('home');
    }
    if (game === 'junak') {
      await click('begin');
      await shot('atlas');
      assert.equal(await page.locator('.j-pin').count(), demo ? 3 : 6);
      await click('join');
      await click('play:0');
      await page.keyboard.down('w');
      await page.keyboard.down('ArrowRight');
      if (diorama) {
        // Software GL on a headless machine can take longer than a key hold
        // to deliver its first frame. Wait for the simulated clock to advance.
        const time = page.locator('#j-time span');
        const before = await time.textContent();
        await page.waitForFunction(
          (start) => {
            const now = document.querySelector('#j-time span')?.textContent;
            return now && now !== start;
          },
          before,
          { timeout: 45000 },
        );
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              let frames = 5;
              const walk = () => (--frames ? requestAnimationFrame(walk) : resolve(true));
              requestAnimationFrame(walk);
            }),
        );
      } else await page.waitForTimeout(635);
      await page.keyboard.up('w');
      await page.keyboard.up('ArrowRight');
      await press('Space');
      await page.waitForTimeout(260);
      await shot('pair');
      await cadence(app, page, sku);
      await press('Escape');
      await click('home');
    }
    await press('F11');
    await page.waitForTimeout(450);
    await close();
    const file = join(base, 'Profiles', 'local', 'progress.json');
    const gameSave = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(gameSave.body.sku, expectedSku);
    assert.equal(JSON.parse(gameSave.body.values['pc.prefs']).effects, 35);
    await open();
    assert.equal(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()),
      true,
      'Fullscreen survives relaunch',
    );
    await press('F11');
    await page.waitForTimeout(430);
    await click('settings');
    assert.equal(await sliderValue(page), '35');
    await press('Escape');
    if (game === 'odbrana') {
      await click('resume:story');
      await page.waitForTimeout(280);
      assert.match(await page.locator('#o-wave').textContent(), /^1/);
    }
    if (game === 'katun') {
      await click('begin');
      assert.match(await page.locator('#k-date').innerText(), /Ljeto|Summer/);
    }
    if (game === 'junak') {
      const run = JSON.parse(gameSave.body.values['junak.pc.1.campaign']);
      assert.equal(run.ally.number, 2);
      assert.equal(run.dashId, 1);
      assert.ok(run.now > 0.15 && run.hero.travel > 40 && run.ally.hero.travel > 16);
      await click('begin');
      await pick('pause').waitFor();
      assert.equal(await page.locator('.j-player').count(), 2);
    }
    await shot('restored');
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log(sku, 'packaged game passed. Native language reload, F11, save, restart, offline.');
  } finally {
    await close();
    if (base?.endsWith(slot) && base.includes('Montenegro1876') && base.includes(expectedSku))
      await rm(base, { recursive: true, force: true, maxRetries: 3 });
    await rm(home, { recursive: true, force: true, maxRetries: 3 });
  }
}
async function sliderValue(page) {
  return page.locator('[data-level=effects]').inputValue();
}
for (const sku of process.argv.slice(2)) await check(sku);
