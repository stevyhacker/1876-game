// Run on a UI runner with Playwright Chromium installed. Each case gets a fresh profile.
import { spawnSync } from 'node:child_process';
const cases = {
  odbrana: [
    ['defense-ui', 'odbrana', 1920, 1080],
    ['defense-ui', 'odbrana-demo', 1152, 700, 'sr-Latn-ME'],
    ['editor-ui'],
    ['landscapes'],
    ['watches'],
  ],
  katun: [
    ['farm-ui', 'katun', 1600, 900],
    ['farm-ui', 'katun-demo', 1024, 640, 'sr-Latn-ME'],
    ['pasture-ui'],
    ['summer'],
  ],
  junak: [
    ['hero-ui', 'junak', 1920, 1080],
    ['hero-ui', 'junak-demo', 1024, 640, 'sr-Latn-ME'],
    ['controller'],
    ['projection'],
    ['courier'],
  ],
};
const given = process.argv.slice(2);
for (const key of given.length ? given : Object.keys(cases)) {
  if (!Object.hasOwn(cases, key)) throw Error('Unknown PC game ' + key);
  for (const [file, ...args] of [
    ...cases[key],
    ['preferences', key, key + '-demo'],
    ['steam-ui', key, key + '-demo'],
    ['layout', key],
  ]) {
    console.log('Running', file, ...args);
    const result = spawnSync(process.execPath, ['pc/tests/' + file + '.mjs', ...args], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exitCode = 1;
  }
}
