// Launch the unpacked standalones with fresh profiles on a remote test machine.
import { _electron as electron } from 'playwright';
import { mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';

const windows = process.platform === 'win32';
assert(windows || process.platform === 'linux');
const platform = windows ? 'windows-x64' : 'linux-x64';
const root = resolve(process.env.PACKAGED_ROOT || '.artifacts/diorama/packages');
for (const name of ['Galop3D', 'Katun3D']) {
  const home = await mkdtemp(join(tmpdir(), '1876-standalone-'));
  const args = ['--local-profile=smoke'];
  if (process.env.PC_SOFTWARE_GL === '1') args.push('--use-gl=angle', '--use-angle=swiftshader');
  const errors = [];
  let app;
  try {
    app = await electron.launch({
      executablePath: join(root, name + '-' + platform, name + (windows ? '.exe' : '')),
      args,
      chromiumSandbox: true,
      env: { ...process.env, APPDATA: home, XDG_CONFIG_HOME: home },
    });
    app.context().on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 120));
    });
    app.context().on('weberror', (e) => errors.push(e.error().message));
    await app.context().setOffline(true);
    const p = await app.firstWindow();
    p.setDefaultTimeout(90000);
    if (name === 'Galop3D') {
      await p.locator('[data-go=race]').click();
      await p.locator('.hud').waitFor();
      await p.keyboard.press('p');
      await p.locator('[data-go=resume]').click();
      await p.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 15);
      await p.keyboard.press('Space');
    } else {
      await p.locator('.trail-start').click();
      await p.locator('.walking').waitFor();
      await p.locator('.k-bells').click();
      await p.locator('.k-bells').filter({ hasText: '1/3' }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(name, platform, 'offline gameplay passed');
  } catch (e) {
    console.error(name, errors);
    throw e;
  } finally {
    await app?.close();
    await rm(home, { recursive: true, force: true, maxRetries: 5 });
  }
}
