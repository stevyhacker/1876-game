import { desktop3D } from './standalone.mjs';
import { downloadArtifact } from '@electron/get';
import { createPackage } from '@electron/asar';
import extract from 'extract-zip';
import { mkdir, readFile, writeFile, rm, rename, chmod, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { all, root, pc, edition } from './edition.mjs';
import { host } from './host.mjs';
import { brand } from './pe.mjs';
import { settings, stage } from '../steam/depot.mjs';

const electron = '45.8.1';
const args = process.argv.slice(2),
  platform = args.includes('--linux') ? 'linux' : 'win32';
const diorama = args.includes('--3d');
const steam = args.find((x) => x.startsWith('--steam='));
if (steam && diorama) throw Error('The 3D games are offline builds.');
if (steam && platform !== 'win32') throw Error('PC Steam depots target Windows x64.');
if (args.some((x) => x.startsWith('-') && x !== steam && !['--linux', '--no-archive', '--3d'].includes(x)))
  throw Error('Bad command line');
const platformName = platform === 'linux' ? 'linux-x64' : 'windows-x64';
const skus = args.filter((x) => !x.startsWith('-'));
if (!skus.length) skus.push(...all.filter((sku) => !diorama || !sku.startsWith('katun')));
const productRoot = diorama ? join(root, '.artifacts', 'diorama') : join(root, '.artifacts');
const out = join(productRoot, steam ? 'steampipe' : 'packages');
const archives = join(productRoot, 'releases');
async function checksum(file) {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}
for (const sku of skus) {
  const info = diorama ? desktop3D(sku) : edition(sku),
    ids = steam ? await settings(resolve(steam.slice(8)), sku) : null;
  const art = await downloadArtifact({ version: electron, artifactName: 'electron', platform, arch: 'x64' });
  const label = info.exe + '-' + platformName;
  const dest = steam ? join(out, 'content', sku) : join(out, label);
  const source = join(pc, 'dist', 'host', info.sku + (diorama ? '-' + platform : ''));
  const executable = info.exe + (platform === 'win32' ? '.exe' : '');
  // All derived paths are built solely from edition() and fixed platform names.
  await rm(source, { recursive: true, force: true });
  await host(sku, ids, source, diorama);
  await rm(dest, { recursive: true, force: true });
  await mkdir(dest, { recursive: true });
  await extract(art, { dir: dest });
  const resources = join(dest, 'resources');
  await rm(join(resources, 'default_app.asar'), { force: true });
  await createPackage(source, join(resources, 'app.asar'));
  await rename(join(dest, platform === 'win32' ? 'electron.exe' : 'electron'), join(dest, executable));
  if (platform === 'win32') await brand(join(dest, executable), join(source, 'icon.png'), info);
  else {
    // A user-extracted tar cannot install Chromium's privileged helper.
    // Leave system policy and ownership untouched.
    await rm(join(dest, 'chrome-sandbox'), { force: true });
    await rename(join(dest, executable), join(dest, executable + '.bin'));
    await chmod(join(dest, executable + '.bin'), 0o755);
    const script = (await readFile(join(pc, 'host', 'linux.sh'), 'utf8')).replace('@BIN@', executable);
    await writeFile(join(dest, executable), script, { mode: 0o755 });
  }
  if (ids) {
    await stage(out, info, ids);
  }
  await writeFile(
    join(dest, 'Readme.txt'),
    [
      info.title + '   ' + info.version,
      '',
      'Extract the entire folder, then run ' + executable + '. Keep the files together.',
      'Raspakuj cijelu fasciklu i pokreni ' + executable + '. Zadrži sve datoteke na okupu.',
      '',
      ...(sku === 'galop'
        ? ['A / D   Change lane / Promijeni stazu', 'Space   Jump / Skok', 'Shift   Sprint / Galop']
        : ['F1   Field guide / Uputstvo']),
      'F11   Fullscreen / Cijeli ekran',
      'Esc   Back or pause / Nazad ili pauza',
      '',
      'Save folder / Sačuvane igre',
      (platform === 'win32' ? '%APPDATA%\\Montenegro1876\\' : '~/.config/Montenegro1876/') +
        info.sku +
        (sku === 'galop' ? '' : platform === 'win32' ? '\\Profiles' : '/Profiles'),
      '',
      ids ? 'Steam edition' : 'Offline edition · Bez mreže',
      sku === 'galop'
        ? 'Credits and licences in index.html · Grab3D Bay Horse, CC0'
        : 'Credits and licences in Settings / Zasluge i licence u podešavanjima',
    ].join('\r\n'),
    'utf8',
  );
  if (!steam && !args.includes('--no-archive')) {
    await mkdir(archives, { recursive: true });
    const filename = label + (platform === 'win32' ? '.zip' : '.tar.gz'),
      file = join(archives, filename);
    await rm(file, { force: true });
    const job =
      platform === 'win32'
        ? spawnSync('zip', ['-5', '-q', '-r', file, label], { cwd: out, stdio: 'inherit' })
        : spawnSync('tar', ['-czf', file, label], { cwd: out, stdio: 'inherit' });
    if (job.error || job.status !== 0) throw job.error ?? Error('Archive failed');
    const sum = await checksum(file);
    await writeFile(file + '.sha256', sum + '  ' + filename + '\n');
    console.log(filename, Math.round((await stat(file)).size / 1048576) + ' MiB', sum);
  } else console.log(sku, executable, await checksum(join(resources, 'app.asar')));
}
