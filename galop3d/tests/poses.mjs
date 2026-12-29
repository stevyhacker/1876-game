// Render a full gallop followed by four moments from a single jump, using
// the same model, pose function and materials as the standalone game.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
const shots = fileURLToPath(new URL('../dist/shots/', import.meta.url));
await mkdir(shots, { recursive: true });
const script = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {Scene,OrthographicCamera,HemisphereLight,DirectionalLight,WebGLRenderer} from 'three';
import {mount} from './galop3d/src/mount.ts';
import {paint} from './galop3d/src/paint.ts';
import {Race} from './v3/src/race.ts';
const renderer=new WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1600,960);
document.body.append(renderer.domElement);
const scene=new Scene();
const key=new DirectionalLight(0xffefdb,2.5);
key.position.set(-3,6,4);
scene.add(key,new HemisphereLight(0xfff9ef,0xdfcccc,1.57));
const camera=new OrthographicCamera(-2.22,2.22,3.29,-.262,.1,40);
camera.position.set(-6,0,0);
camera.lookAt(0,0,0);
const model=mount(scene,paint(.52),0,0);
const r=new Race(0,0).player;
renderer.setScissorTest(true);
for(let i=0;i<12;i++){
 const t=(i-8+.5)/4 * (2*r.horse.leap/9.81);
 r.stride = i<8?i/8:.145+.52*t;
 r.height = i<8?0:t*(r.horse.leap-4.905*t);
 r.vy=i<8?0:r.horse.leap-9.81*t;
 r.speed=17;
 model.pose(r,i*.05);
 renderer.setScissor(i%4*400,640-320*Math.floor(i/4),400,320);
 renderer.setViewport(i%4*400,640-320*Math.floor(i/4),400,320);
 renderer.setClearColor((i+Math.floor(i/4))%2?0xe6dac6:0xf5ebd5);
 renderer.render(scene,camera);
}
`,
  },
  alias: { three: './katun3d/node_modules/three/build/three.module.js' },
  loader: { '.bin': 'binary' },
  bundle: true,
  write: false,
});
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 960 } });
  page.on('pageerror', (e) => console.log(e));
  await page.setContent('<body style="margin:0"></body>');
  await page.addScriptTag({ content: script.outputFiles[0].text });
  await page.locator('canvas').screenshot({ path: shots + 'poses.jpg', quality: 94 });
} finally {
  await b.close();
}
