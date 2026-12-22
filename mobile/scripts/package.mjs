// Packages only the offline, full-access development builds. Never invokes
// release signing, device installers, store APIs or hosting services.
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  mkdtempSync,
  renameSync,
  rmdirSync,
} from 'node:fs';
import assert from 'node:assert/strict';
const target = process.argv[2];
if (!['android', 'ios', 'all'].includes(target))
  throw Error('Use npm run mobile:package -- android, ios or all');
const apps = [
  ['odbrana', 'Odbrana', 'Odbrana'],
  ['katun', 'Katun', 'Katun'],
  ['junak', 'Junak', 'Posljednji junak'],
];
const root = fileURLToPath(new URL('../../', import.meta.url));
const android = join(root, 'mobile/android'),
  ios = join(root, 'mobile/ios');
const dir = join(root, '.artifacts/mobile'),
  out = join(dir, 'packages');
mkdirSync(out, { recursive: true });
function run(file, args, cwd = root) {
  execFileSync(file, args, { cwd, stdio: 'inherit' });
}
function get(file, args) {
  return execFileSync(file, args, { maxBuffer: 16 * 1024 * 1024, encoding: 'utf8' }).trim();
}
const game = (id) => readFileSync(join(root, 'mobile/dist', id, 'index.html'));
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
function requireGame(id, bytes) {
  assert.equal(hash(bytes), hash(game(id)), 'Packaged content differs from the ' + id + ' offline build');
}
function pack(zipName, folder, items) {
  // Build into a new file, so a previous ZIP cannot leave obsolete members.
  const work = mkdtempSync(join(out, '.zip-'));
  const archive = join(work, zipName);
  run('zip', ['-q', '-X', '-r', archive, ...items], folder);
  run('unzip', ['-tq', archive]);
  renameSync(archive, join(out, zipName));
  rmdirSync(work);
  return zipName;
}
function manifest(platform, files) {
  const list = files.map((name) => hash(readFileSync(join(out, name))) + '  ' + name);
  writeFileSync(join(out, platform + '-SHA256SUMS.txt'), list.join('\n') + '\n');
  console.log(list.join('\n'));
}

function androidPackages() {
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    (process.platform === 'darwin' ? join(homedir(), 'Library/Android/sdk') : join(homedir(), 'Android/Sdk'));
  process.env.ANDROID_HOME = sdk;
  const tools = join(sdk, 'build-tools');
  const version = readdirSync(tools)
    .filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(tools, name, 'apksigner')))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .at(-1);
  if (!version) throw Error('Install Android SDK build-tools and set ANDROID_HOME');
  const exe = (name) => join(tools, version, name);
  run(
    './gradlew',
    [
      '--console=plain',
      '--no-daemon',
      '-Pstore=false',
      '-PgameService=',
      'clean',
      'assembleDebug',
      ...apps.map(([, scheme]) => 'lint' + scheme + 'Debug'),
    ],
    android,
  );
  const names = [];
  for (const [id, , label] of apps) {
    const apk = join(android, 'app/build/outputs/apk', id, 'debug', 'app-' + id + '-debug.apk');
    run(exe('apksigner'), ['verify', '--verbose', apk]);
    const metadata = get(exe('aapt'), ['dump', 'badging', apk]);
    assert.ok(metadata.startsWith(`package: name='me.bogosavljevic.${id}.debug'`));
    assert.ok(metadata.includes(`application-label:'${label}'`));
    assert.ok(metadata.includes("launchable-activity: name='me.bogosavljevic.games.GameActivity'"));
    assert.doesNotMatch(metadata, /uses-permission(?:-sdk-23)?:/);
    const assetFiles = get('unzip', ['-Z1', apk])
      .split('\n')
      .filter((n) => n.startsWith('assets/'));
    assert.deepEqual(assetFiles, ['assets/index.html']);
    requireGame(id, execFileSync('unzip', ['-p', apk, 'assets/index.html'], { maxBuffer: 16 * 1024 * 1024 }));
    const name = id + '-debug.apk';
    copyFileSync(apk, join(out, name));
    names.push(name);
  }
  manifest('android', [...names, pack('1876-android.zip', out, names)]);
}
function applePackages() {
  const derived = join(dir, 'XcodeBuild'),
    names = [];
  run('xcodegen', ['generate', '--spec', join(ios, 'project.yml')]);
  for (const sdk of ['iphonesimulator', 'iphoneos']) {
    const platform = sdk === 'iphoneos' ? 'iOS' : 'iOS Simulator';
    const folder = join(derived, 'Build/Products', 'Debug-' + sdk);
    const bundles = [];
    for (const [id, scheme, label] of apps) {
      run('xcodebuild', [
        '-quiet',
        '-project',
        join(ios, 'Montenegro1876.xcodeproj'),
        '-scheme',
        scheme,
        '-sdk',
        sdk,
        '-configuration',
        'Debug',
        '-destination',
        'generic/platform=' + platform,
        '-derivedDataPath',
        derived,
        '-jobs',
        '4',
        'CODE_SIGNING_ALLOWED=NO',
        'CODE_SIGNING_REQUIRED=NO',
        'STORE_ENABLED=NO',
        'GAME_SERVICE=',
        'build',
      ]);
      const bundle = scheme + '.app',
        location = join(folder, bundle);
      const info = join(location, 'Info.plist'),
        privacy = join(location, 'PrivacyInfo.xcprivacy');
      run('plutil', ['-lint', info, privacy]);
      const props = JSON.parse(get('plutil', ['-convert', 'json', '-o', '-', info]));
      assert.equal(props.GameID, id);
      assert.equal(props.CFBundleIdentifier, 'me.bogosavljevic.' + id);
      assert.equal(props.CFBundleDisplayName, label);
      assert.equal(props.StoreEnabled, 'NO');
      assert.equal(props.ServiceOrigin, '');
      assert.equal(props.DTPlatformName, sdk);
      assert.ok(existsSync(join(location, 'Assets.car')));
      assert.ok(!existsSync(join(location, '_CodeSignature')));
      const arch = get('lipo', ['-archs', join(location, scheme)]).split(' ');
      assert.ok(arch.includes('arm64'));
      requireGame(id, readFileSync(join(location, 'index.html')));
      console.log(scheme, platform, arch.join(' '));
      bundles.push(bundle);
      names.push(pack(scheme + '-' + sdk + '-unsigned.zip', folder, [bundle]));
    }
    names.push(
      pack(sdk === 'iphoneos' ? '1876-ios-device-unsigned.zip' : '1876-ios-simulator.zip', folder, bundles),
    );
  }
  manifest('ios', names);
}

run(process.execPath, [resolve(root, 'mobile/scripts/build.mjs')]);
if (target !== 'ios') androidPackages();
if (target !== 'android') applePackages();
console.log('Validated test packages in ' + out);
