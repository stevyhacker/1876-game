// Remote-only checks. Restrict operations to the chosen emulator and debug package.
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const id = process.argv[2] || 'odbrana3d',
  serial = process.env.GAME_SERIAL || 'emulator-5582';
if (
  !/^emulator-\d+$/.test(serial) ||
  !['odbrana3d', 'katun3d', 'junak3d'].includes(id) ||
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
const folder = 'device/' + (process.env.GAME_SIZE || 'default') + '/' + id;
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
const act = (a) => tap('[data-pc="' + a + '"]');
const restart = async () => {
  close();
  stop();
  await wait(3500);
  start();
  await wait(2600);
  await connect();
  await wait(1100);
};
const background = async () => {
  key('KEYCODE_HOME');
  await wait(800);
  start();
  await wait(500);
};
try{
 start();await wait(2700);await connect();
 const ready=async()=>{
 let once=true;
 for(let i=0;i<60;i++){
  const result=await check('document.querySelector("#enable-3d")?"go":document.querySelector("#retry")?"retry":document.querySelector("[data-pc=settings]")?"ready":null').catch(async e=>{if(!once)throw e;once=false;await connect();return null});
  if(result==='retry' && once){once=false;await wait(2500);await tap('#retry');await wait(2000);await connect();continue}
  if(result==='go'){await tap('#enable-3d');await wait(1200)}
  if(result==='ready')return;
  await wait(450);
 }
 throw Error('No menu. '+await check('document.body.innerText.slice(0,200)'));
 };
 await ready();
 console.log(id,await check('[document.documentElement.className,document.documentElement.lang,innerWidth,innerHeight]'));
 if(await check('document.documentElement.lang!=="en"')){await act('language');await wait(2800);await ready()}
 await snap('launch');
 await act('settings');await act('privacy');await visible('.game-privacy');
 assert.equal(await check('document.querySelector(".game-privacy").innerText.includes("Katun 1876 3D")'),true)
 key('KEYCODE_BACK');await wait(750);
 assert.equal(await check('!!document.querySelector("dialog[open]")'),false);
 if(id==='junak3d'){
   await act('begin');await visible('[data-pc="play:0"]');await snap('atlas');
   await act('play:0');await visible('[data-pc="pause"]');await snap('battle');
   await act('cut:1');
   await tap('#j-radar');await visible('dialog[open]');await snap('map');
 }else if(id==='odbrana3d'){
   await act('campaign');await visible('[data-pc="launch:story"]');await snap('atlas');await act('launch:story');
   await act('pad:0');await visible('[data-pc="build:0"]');await snap('build');await act('build:0');
   await act('send');await wait(3600);await snap('defense');
 }else{
   await tap('.trail-start');await visible('.k-stick');await snap('trail');
   const [x,y]=await visible('.k-stick');shell('input','swipe',String(x),String(y),String(x+20),String(y-90),'900');await snap('walk');
   await tap('.k-switch');await visible('.k-primary');await snap('farm');
   await tap('.k-primary [data-pc="build"]');await visible('.k-buildlist');await snap('build');key('KEYCODE_BACK');
 }
 shell('wm','user-rotation','lock','1');await wait(1700);await snap('landscape');
 assert.equal(await check('innerWidth > innerHeight'),true)
 await background();await wait(900);
 const keyList=await check('Object.keys(JSON.parse(Native1876.initialState()).mirror)')
 console.log('after interruption',keyList)
 assert(keyList.some(k=>k.startsWith(id.slice(0,-2)+'.')));
 shell('wm','user-rotation','lock','0');await wait(2000);await restart();await ready();
 await snap('relaunch');
 console.log(await check('document.querySelector("#app").innerText.slice(0,156)'))
 if(id==='junak3d'){await act('begin');await visible('[data-pc="pause"]')}
 if(id==='odbrana3d'){await act('resume:story');await visible('[data-pc="pause"]')}
 if(id==='katun3d'){await tap('.trail-start,.p-launch [data-pc="begin"],.p-launch button');await visible('#k-world')}
 await snap('resume');console.log('PASS',id)
}catch(e){console.log('failed',id,e.message.slice(0,280));await snap('failure').catch(()=>{});process.exitCode=1}
finally{close();shell('wm','user-rotation','lock','0');stop()}
