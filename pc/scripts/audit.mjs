import { desktop3D, standalone, desktopIcon, separate } from './standalone.mjs';
// Compare the actual distributed archives with the renderer and the expected
// host surface. Run after packaging, even if a packaging directory exists.
import { extractFile, listPackage } from '@electron/asar';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { all, edition, pc, root } from './edition.mjs';

const argv = process.argv.slice(2),
  linux = argv.includes('--linux'),
  diorama = argv.includes('--3d'),
  dir = diorama ? join(root, 'diorama') : pc,
  list = argv.filter((s) => s !== '--linux' && s !== '--3d');
if (!list.length) list.push(...all.filter((s) => !diorama || !s.startsWith('katun')));
const sum = (b) => createHash('sha256').update(b).digest('hex');
const fileHash = async (path) => {
  const hash = createHash('sha256');
  for await (const b of createReadStream(path)) hash.update(b);
  return hash.digest('hex');
};
function extract(bin, args) {
  const p = spawnSync(bin, args, { maxBuffer: 24 * 1024 * 1024 });
  if (p.status || p.error) throw p.error ?? Error(p.stderr.toString().slice(0, 250));
  return p.stdout;
}
const temp = await mkdtemp(join(tmpdir(), '1876-audit-'));
try {
  for (const sku of list) {
    const { exe, version, title, sku: id } = diorama ? desktop3D(sku) : edition(sku);
    const label = exe + '-' + (linux ? 'linux' : 'windows') + '-x64';
    const name = label + (linux ? '.tar.gz' : '.zip');
    const path = join(root, '.artifacts', diorama ? 'diorama' : '.', 'releases', name);
    assert.equal((await readFile(path + '.sha256', 'utf8')).trim(), (await fileHash(path)) + '  ' + name);
    const files = extract(linux ? 'tar' : 'unzip', linux ? ['-tzf', path] : ['-Z1', path])
      .toString()
      .trim()
      .split('\n');
    for (const f of files) {
      assert.ok(f.startsWith(label + '/') && !f.includes('../'));
      assert.doesNotMatch(
        f,
        /\/(?:steam[^/]*|\.env[^/]*|\.git|node_modules|progress.json|default_app.asar)|\.(?:pdb|p8|jks|pem|keystore|log)$/i,
      );
    }
    assert.equal(files.length, new Set(files).size);
    for (const required of [
      exe + (linux ? '' : '.exe'),
      'Readme.txt',
      'LICENSE',
      'LICENSES.chromium.html',
      'resources/app.asar',
    ])
      assert.ok(files.includes(label + '/' + required), 'Missing ' + required + ' in ' + name);
    if (linux) {
      assert.ok(files.includes(label + '/' + exe + '.bin'));
      assert.ok(!files.includes(label + '/chrome-sandbox'));
      const launcher = extract('tar', ['-Oxzf', path, label + '/' + exe]).toString();
      assert.equal(launcher, (await readFile(join(pc, 'host', 'linux.sh'), 'utf8')).replace('@BIN@', exe));
      assert.doesNotMatch(launcher, /--no-sandbox|--disable-setuid-sandbox/);
    }
    const inner = label + '/resources/app.asar',
      asar = join(temp, sku + '.asar');
    const bytes = extract(linux ? 'tar' : 'unzip', linux ? ['-Oxzf', path, inner] : ['-p', path, inner]);
    await writeFile(asar, bytes);
    assert.deepEqual(
      listPackage(asar)
        .map((f) => f.replace(/^[/\\]/, ''))
        .sort(),
      ['icon.png', 'index.html', 'main.cjs', 'package.json', 'preload.cjs'],
    );
    const get = (f) => extractFile(asar, f);
    const pkg = JSON.parse(get('package.json'));
    assert.equal(pkg.name, 'game-1876-' + id);
    assert.equal(pkg.productName, title);
    assert.equal(pkg.version, version);
    if (diorama && separate(sku)) {
      const { sha256 } = await standalone(sku);
      assert.equal(sha256, sum(get('index.html')));
    } else {
      const meta = JSON.parse(await readFile(join(dir, 'dist', sku, 'build.json')));
      assert.equal(meta.sku, id);
      assert.equal(meta.sha256, sum(get('index.html')));
      assert.equal(meta.sha256, await fileHash(join(dir, 'dist', sku, 'index.html')));
    }
    assert.equal(sum(get('icon.png')), await fileHash(desktopIcon(diorama ? desktop3D(sku) : edition(sku))));
    const host = get('main.cjs').toString(),
      preload = get('preload.cjs').toString();
    assert.doesNotMatch(host, /steamworks|createItem|activateToWebPage|SteamAppId/);
    assert.doesNotMatch(preload, /chart:(list|share)/);
    for (const code of [host, preload]) assert.equal(code.includes('chart:open'), sku === 'odbrana');
    console.log(name, 'verified', files.length, 'entries, renderer', sum(get('index.html')).slice(0, 12));
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
