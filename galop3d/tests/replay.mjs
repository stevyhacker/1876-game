// Exercise the actual replay renderer on both sides of the track. Set
// "movie" to capture a clean 60 fps sequence for checking the full stride.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const phone = process.argv.includes('phone'),
  movie = process.argv.includes('movie');
const dest = fileURLToPath(new URL(movie ? '../dist/frames/' : '../dist/shots/', import.meta.url));
mkdirSync(dest, { recursive: true });
const script = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {stage} from './galop3d/src/stage.ts';
import {JumpReplay} from './galop3d/src/replay.ts';
import {Race} from './v3/src/race.ts';
const phone=innerWidth<600;
const g=new Race(0,phone?1:0), canvas=document.querySelector('canvas');
const view=stage(canvas), jump=new JumpReplay();
g.boost=!phone;
if(phone)g.steer(1);
const obstacle=g.next.at;
while(!jump.ready && g.elapsed<35){
 if(g.player.d<obstacle && obstacle-g.player.d<=g.player.speed*.48 && g.player.height===0)g.jump();
 g.step();
 jump.record(g.player);
}
if(!jump.ready) throw Error('No clean jump recorded');
view.set(g);
window.draw=f=>{
 const shot=jump.sample(f/60);
 view.draw(g,false,1/120,shot);
 return [canvas.toDataURL('image/jpeg',.96).split(',')[1],shot.rider.height];
};
`,
  },
  alias: { three: './katun3d/node_modules/three/build/three.module.js' },
  loader: { '.bin': 'binary' },
  bundle: true,
  write: false,
});
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await b.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    hasTouch: phone,
    isMobile: phone,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.setContent(
    '<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><canvas></canvas></body>',
  );
  assert.equal(await page.evaluate(() => innerWidth), phone ? 390 : 1280);
  await page.addScriptTag({ content: script.outputFiles[0].text });
  const frames = movie ? Array.from({ length: 288 }, (_, i) => i) : [0, 24, 144, 287];
  for (const i of frames) {
    const [a, y] = await page.evaluate((f) => window.draw(f), i);
    if (i === 144) assert.ok(y > 0.5);
    if (i === 0 || i === 287) assert.equal(y, 0);
    const prefix = movie ? '' : phone ? 'mobile-replay-' : 'desk-replay-';
    writeFileSync(dest + prefix + String(i).padStart(3, '0') + '.jpg', Buffer.from(a, 'base64'));
  }
  assert.deepEqual(errors, []);
  console.log('Replay rendered', frames.length, 'frames', phone ? 'touch' : 'desktop');
} finally {
  await b.close();
}
