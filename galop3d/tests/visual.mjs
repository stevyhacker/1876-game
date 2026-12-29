// Repeat the same six-horse run with the real renderer. No clock, camera or
// diagnostic hooks are shipped with the standalone game.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote runner');
const dir = resolve('galop3d/dist', process.argv[2] || 'visual');
await mkdir(dir, { recursive: true });
const movie = process.argv.includes('--movie');
const bench = process.argv.includes('--bench');
const contact = process.argv.includes('--contact');
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {stage} from './galop3d/src/stage.ts';
 import {Race} from './v3/src/race.ts';
 const race = new Race();
 const p = race.player;
 const stageView = stage(document.querySelector("canvas"));
 stageView.set(race);
 const gl=window.renderer.getContext();
 const pixel=new Uint8Array(4);
 function draw(delta,menu=false){
   for(let i=0;i<delta;i++)race.step();
   const time=performance.now();
   stageView.draw(race,menu,delta/120);
   const submit=performance.now()-time;
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   return {ms:performance.now()-time,submit,d:p.d, ...window.renderer.info.render};
 }
 window.draw=draw;window.misses=()=>p.misses;
 let last=-1;
 window.hit=(gate,tick)=>{
  const obstacle=race.track.obstacles[gate];
  for(const rival of race.pack.slice(1))rival.finish=1;
  if(last!==gate){
   last=gate;
   Object.assign(p,{x:0,lane:0,vx:0,speed:14,d:obstacle.at-7,gate,height:0,vy:0,rattle:0,wet:0,landed:0});
  }
  while(race.elapsed<0)race.step();
  return draw(tick);
 };
 `,
  },
  plugins: [
    {
      name: 'measure',
      setup(b) {
        b.onLoad({ filter: /galop3d[\\/]src[\\/]stage.ts$/ }, async ({ path }) => ({
          contents: (await readFile(path, 'utf8'))
            .replace(
              'const renderer = new WebGLRenderer',
              'const renderer = window.renderer = new WebGLRenderer',
            )
            .replace(
              'renderer.render(scene, camera);',
              'renderer.info.autoReset=false; renderer.info.reset(); renderer.render(scene, camera);',
            ),
          loader: 'ts',
        }));
      },
    },
  ],
  alias: { three: './katun3d/node_modules/three/build/three.module.js' },
  loader: { '.bin': 'binary' },
  bundle: true,
  write: false,
});
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  for (const phone of movie ? [false] : [false, true]) {
    const w = phone ? 390 : movie ? 960 : 1152,
      h = phone ? 844 : movie ? 540 : 648;
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      hasTouch: phone,
      isMobile: phone,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 180));
    });
    await page.setContent(
      '<meta name="viewport" content="width=device-width"><body style="margin:0"><canvas></canvas></body>',
    );
    await page.addScriptTag({ content: outputFiles[0].text });
    assert.deepEqual(errors, []);
    const shot = async (n) =>
      page.screenshot({ path: resolve(dir, (phone ? 'touch-' : '') + n + '.jpg'), quality: 92 });
    if (!bench && !movie) {
      await page.evaluate(() => draw(0, true));
      await shot('hero');
      await page.evaluate(() => draw(0));
      await shot('grid');
    }
    if (bench) {
      // Both starts are on the same unassisted run. Tick 1440 starts
      // just before the first rail with all five rivals on the course.
      const result = await page.evaluate(
        (start) => {
          draw(0);
          const rows = [];
          for (let i = 0; i < 32; i++) {
            const r = draw(i ? 3 : start);
            if (i >= 4) rows.push(r);
          }
          return rows;
        },
        contact ? 1440 : 430,
      );
      assert.equal(await page.evaluate(() => window.misses()), Number(contact));
      const median = (k, q = 0.5) =>
        +result
          .map((r) => r[k])
          .sort((a, b) => a - b)
          [Math.floor(q * result.length)].toFixed(2);
      console.log(
        JSON.stringify({
          w,
          h,
          calls: median('calls'),
          tris: median('triangles'),
          submit: median('submit'),
          ms: median('ms'),
          p95: median('ms', 0.95),
        }),
      );
      await writeFile(resolve(dir, w + '.json'), JSON.stringify(result));
    } else if (!phone) {
      for (let gate = 0; gate < 3; gate++) {
        let t = 0;
        const keys = movie ? Array.from({ length: 56 }, (_, i) => i * 3) : [33, 57, 65, 76, 89, 115];
        for (const key of keys) {
          const metrics = await page.evaluate(([gate, delta]) => hit(gate, delta), [gate, key - t]);
          assert.ok(metrics.d > -1);
          t = key;
          await shot('impact-' + gate + '-' + String(key).padStart(3, '0'));
        }
        assert.equal(await page.evaluate(() => window.misses()), gate + 1);
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
