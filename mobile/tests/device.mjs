// Remote-only checks. Restrict operations to the chosen emulator and debug package.
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { battlefieldVisible, hud, unsafeControls } from './safe-rectangle.mjs';
const id = process.argv[2] || 'odbrana',
  serial = process.env.GAME_SERIAL || 'emulator-5582';
if (
  !/^emulator-\d+$/.test(serial) ||
  !['odbrana', 'katun', 'junak'].includes(id) ||
  process.platform === 'darwin'
)
  throw Error('Use a remote test emulator');
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args], { maxBuffer: 1024 * 1024 * 48 });
const shell = (...args) =>
  adb('shell', ...args)
    .toString()
    .trim();
const pkg = 'me.bogosavljevic.' + id + '.debug';
const target = pkg + '/me.bogosavljevic.games.GameActivity';
const start = () => shell('am', 'start', '-W', '-n', target);
const stop = () => shell('am', 'force-stop', pkg);
const key = (name) => shell('input', 'keyevent', name);
const folder = 'device/' + id;
mkdirSync(folder, { recursive: true });
const snap = async (file) => {
  await wait(950);
  // Under software rendering the accessibility tree can precede the first
  // painted frame. A single-colour launch surface compresses to a few KB.
  const cover = file === 'launch' || file === 'english';
  for (let i = 0; i < 10; i++) {
    const image = adb('exec-out', 'screencap', '-p');
    const pixels = image.readUInt32BE(16) * image.readUInt32BE(20);
    if (!cover || image.length > pixels / 10) {
      writeFileSync(folder + '/' + file + '.png', image);
      return;
    }
    await wait(300);
  }
  throw Error('The illustrated cover never appeared on the Android display');
};
let wire, port;
const close = () => {
  if (wire) {
    wire.close();
    wire = null;
  }
  if (port) {
    try {
      adb('forward', '--remove', 'tcp:' + port);
    } catch {
      /* The device may have gone offline. */
    }
    port = undefined;
  }
};
async function connect() {
  close();
  const pid = shell('pidof', pkg);
  assert.match(pid, /^[0-9]+$/);
  port = adb('forward', 'tcp:0', 'localabstract:webview_devtools_remote_' + pid)
    .toString()
    .trim();
  for (let n = 0; n < 45; n++) {
    try {
      const list = await fetch('http://127.0.0.1:' + port + '/json', {
        signal: AbortSignal.timeout(1200),
      }).then((x) => x.json());
      const current = list.find((e) => e.url === 'https://appassets.androidplatform.net/index.html');
      if (current && current.title) {
        await wait(900);
        wire = new WebSocket(current.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
          wire.onopen = resolve;
          wire.onerror = reject;
        });
        return;
      }
    } catch {}
    await wait(350);
  }
  throw Error('WebView unavailable');
}
let seq = 0;
function check(expression) {
  return new Promise((resolve, reject) => {
    const number = ++seq;
    const timeout = setTimeout(() => reject(Error('No response for ' + expression.slice(0, 100))), 32000);
    wire.onmessage = ({ data }) => {
      const msg = JSON.parse(data);
      if (msg.id !== number) return;
      clearTimeout(timeout);
      if (msg.error || msg.result.exceptionDetails) return reject(Error(JSON.stringify(msg).slice(0, 350)));
      resolve(msg.result.result.value);
    };
    wire.send(
      JSON.stringify({ id: number, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }),
    );
  });
}
const visible = async (selector) => {
  const s = JSON.stringify(selector);
  for (let i = 0; i < 34; i++) {
    const pt = await check(`(()=>{
   // showModal() makes background controls inert without setting the attribute.
   const modal=document.querySelector('dialog[open]')
   // WebView can expose the new sheet before its opening transform settles.
   // Only sample physical tap coordinates once the target has stopped moving.
   if(modal?.getAnimations().some(a=>a.animationName==='open-sheet'&&(a.pending||a.playState==='running')))return
   const el=[...document.querySelectorAll(${s})].find(e=>
     (!modal||modal.contains(e))&&e.offsetWidth>0&&e.offsetHeight>0&&
     getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]'))
   if(!el)return
   let r=el.getBoundingClientRect()
   const onTop=()=>el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   if(!onTop()){el.scrollIntoView({block:"center"});r=el.getBoundingClientRect()}
   if(!onTop())return
   return [r.x+r.width/2,r.y+r.height/2].map(n=>Math.round(n*devicePixelRatio))
  })()`);
    if (pt) return pt;
    await wait(190);
  }
  throw Error('No visible ' + selector);
};
const tap = async (s) => {
  const pos = await visible(s);
  shell('input', 'tap', ...pos.map(String));
  await wait(350);
};
const act = (a) => tap('[data-action="' + a + '"]');
const state = (k) => check('JSON.parse(localStorage.getItem(' + JSON.stringify(k) + '))');
const restart = async () => {
  close();
  stop();
  await wait(400);
  start();
  await connect();
  await wait(1100);
};
const background = async () => {
  key('KEYCODE_HOME');
  await wait(800);
  start();
  await wait(500);
};
async function checkHud(edge) {
  const { safeArea, ratio } = await check(
    '({ safeArea: JSON.parse(Native1876.initialState()).safeArea, ratio: devicePixelRatio })',
  );
  assert.equal(safeArea.length, 4);
  assert.ok(safeArea.every((inset) => Number.isInteger(inset) && inset >= 0));
  if (process.env.CHECK_CUTOUT === '1')
    assert.ok(safeArea[edge] > 0, 'Expected camera cutout on ' + ['top', 'right', 'bottom', 'left'][edge]);
  const input = { labels: hud[id], edges: safeArea.map((pixels) => pixels / ratio) };
  const errors = await check('(' + unsafeControls + ')(' + JSON.stringify(input) + ')');
  assert.deepEqual(errors, [], id + ' HUD outside the safe rectangle ' + safeArea);
  console.log('Safe controls', id, safeArea, 'at', ratio, 'pixels per CSS pixel');
}
async function rotateCheck(gameplay = false, landscape) {
  if (gameplay) await checkHud(0);
  if (process.env.CHECK_ROTATION !== '1') return;
  const rotation = shell('wm', 'user-rotation');
  assert.match(rotation, /^(free|lock [0-3])$/);
  const waitFor = async (wide, edge) => {
    for (let n = 0; n < 36; n++) {
      if ((await check('innerWidth>innerHeight')) === wide) {
        await wait(470);
        if (gameplay) await checkHud(edge);
        return;
      }
      await wait(220);
    }
    throw Error('The test display failed to rotate');
  };
  try {
    shell('wm', 'user-rotation', 'lock', '1');
    await waitFor(true, 3);
    if (landscape) await landscape();
    else await snap(gameplay ? 'game-left' : 'rotated');
    if (gameplay) {
      shell('wm', 'user-rotation', 'lock', '3');
      // Landscape to reverse landscape keeps the same viewport size.
      await wait(1150);
      await waitFor(true, 1);
      await snap('game-right');
    }
    shell('wm', 'user-rotation', 'lock', '0');
    await waitFor(false, 0);
  } finally {
    shell('wm', 'user-rotation', ...rotation.split(' '));
  }
}
async function odbrana() {
  const slot = 'odbrana:mobile:1:story';
  await act('map');
  await visible('[data-action="brief:0"]');
  await snap('maps');
  await rotateCheck();
  await act('brief:0');
  await act('start:story');
  if (await check('!!document.querySelector(\'[data-action="replace:story"]\')')) await act('replace:story');
  await visible('[data-action="site:0"]');
  const intact = '(' + battlefieldVisible + ')()';
  assert.ok(await check(intact), 'Old mill must paint the road and all build sites on entry');
  await check('document.querySelectorAll("#arena canvas").forEach(layer => { layer.width = layer.width })');
  for (let i = 0; i < 20 && !(await check(intact)); i++) await wait(250);
  assert.ok(await check(intact), 'Lost battlefield did not recover');
  await snap('recovered');
  console.log('Recovered both drawing layers without a restart');
  await rotateCheck(true);
  await act('scout:0');
  await visible('.scouting .ruby');
  assert.match(await check('document.querySelector(".scouting").innerText'), /Pješaci/);
  await snap('preview');
  key('KEYCODE_BACK');
  await visible('#arena:not([inert]) .wave-info');
  await act('site:0');
  await snap('builder');
  await act('place:0');
  await act('site:1');
  await act('place:1');
  await act('send');
  await wait(2800);
  await snap('wave');
  await act('scout');
  await visible('.scouting .ruby');
  assert.match(await check('document.querySelector(".scouting").innerText'), /Izviđači/);
  await snap('next-wave');
  await tap('.scouting .ruby');
  await background();
  await visible('[data-action=retry]');
  const prior = await state(slot);
  assert.ok(prior.at > 30 && prior.moves.length === 3);
  await snap('paused');
  key('KEYCODE_BACK');
  await wait(530);
  assert.ok(await check('document.querySelector("#library").hidden'));
  await act('skill');
  await wait(1000);
  await background();
  const saved = await state(slot);
  assert.ok(saved.at > prior.at);
  assert.ok(saved.moves.some((m) => m[1] === 'skill'));
  await restart();
  const fromDevice = await check(
    'JSON.parse(JSON.parse(Native1876.initialState()).mirror[' + JSON.stringify(slot) + '])',
  );
  assert.equal(fromDevice.at, saved.at);
  assert.deepEqual(fromDevice.moves, saved.moves);
  await act('play');
  await visible('[data-action=pause]');
  await background();
  const restored = await state(slot);
  assert.ok(restored.at >= saved.at);
  assert.deepEqual(restored.moves, saved.moves);
  key('KEYCODE_BACK');
  await snap('continued');
  console.log('Restored', saved.at, 'ticks,', saved.moves.length, 'orders');
}
try {
  await restart();
  const native = await check('JSON.parse(Native1876.initialState())');
  assert.equal(native.store, false);
  assert.equal(native.service, '');
  console.log('Full access, offline', await check('document.title'));
  const cover = (lang) => visible('html[lang=' + lang + '] #cover [data-action=play]');
  if ((await check('document.documentElement.lang')) === 'en') {
    await act('screen');
    await wait(1200);
  }
  await cover('cnr-Latn');
  await snap('launch');
  await act('screen');
  await wait(1400);
  await cover('en');
  const openSettings = () => act(id === 'odbrana' ? 'settings' : 'options');
  const extra = () => check('document.documentElement.hasAttribute("data-camera-space")');
  const wasExtra = await extra();
  await openSettings();
  await act('camera-space');
  assert.equal(await extra(), !wasExtra);
  await restart();
  await cover('en');
  assert.equal(await extra(), !wasExtra);
  await openSettings();
  await snap('camera-setting');
  await act('camera-space');
  assert.equal(await extra(), wasExtra);
  await act(id === 'odbrana' ? 'back' : 'close');
  await cover('en');
  assert.equal(await check('JSON.parse(Native1876.initialState()).mirror["1876.language"]'), '"en"');
  assert.match(await check('document.querySelector("#cover .start").textContent'), /play|resume/i);
  console.log('English menu and native language setting restored', await check('document.title'));
  await snap('english');
  await act('screen');
  await wait(1400);
  await cover('cnr-Latn');
  if (id === 'odbrana') await odbrana();
  else
    await (
      await import('./' + id + '-device.mjs')
    ).test({
      act,
      tap,
      visible,
      check,
      state,
      restart,
      background,
      key,
      snap,
      wait,
      shell,
      adb,
      rotateCheck,
    });
  console.log('PASS', pkg);
} catch (err) {
  await snap('failure').catch(() => {});
  if (wire) console.log(await check('document.body.innerText.slice(0,450)').catch(() => null));
  throw err;
} finally {
  close();
}
