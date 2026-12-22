// Runs only on a browser runner. All app and API URLs are local to that machine.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const engine = process.argv[2] || 'chromium';
if (!['chromium', 'webkit', 'firefox'].includes(engine)) throw Error('Choose chromium, webkit or firefox');
if (process.platform === 'darwin') throw Error('Use a remote Linux browser runner');
const root = fileURLToPath(new URL('../../', import.meta.url));
const suites = [
  'odbrana',
  'katun',
  'junak',
  'vows',
  'store',
  'weekly',
  'consent',
  'audio',
  'file-host',
  'language',
  'display',
  'barter',
  'campaign',
  'settlement',
  'journey',
];
const requested = process.argv.slice(3);
for (const name of requested.length ? requested : suites) {
  if (!suites.includes(name)) throw Error('Unknown suite ' + name);
  console.log('Testing', name, 'on', engine);
  execFileSync(process.execPath, ['mobile/tests/' + name + '.mjs', engine], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ENGINE: engine },
  });
}
